import type { Lang } from "./i18n";

/** Extracts the first numeric value of a free-text measurement ("76 cm", "1,83 m"). */
function extractNumber(raw: string): number | null {
  const match = raw.replace(",", ".").match(/\d+(\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

const looksImperial = (raw: string) => /("|''|′|″|\bin\b|inch|ft|')/i.test(raw);

/** 183 cm → 6'0" (keeps the original text when not numeric or already imperial). */
export function cmToFeetInches(raw: string): string {
  const text = raw.trim();
  if (!text || looksImperial(text)) return text;
  let cm = extractNumber(text);
  if (cm === null) return text;
  if (cm < 3) cm = cm * 100; // value expressed in meters, e.g. "1.83 m"
  if (cm < 50 || cm > 260) return text;
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return `${feet}'${inches}"`;
}

/** 76 cm → 30" */
export function cmToInches(raw: string): string {
  const text = raw.trim();
  if (!text || looksImperial(text)) return text;
  const cm = extractNumber(text);
  if (cm === null || cm < 20 || cm > 250) return text;
  return `${Math.round(cm / 2.54)}"`;
}

/** 42 EU → 9 US (rounded to the nearest half size). */
export function euToUsShoe(raw: string): string {
  const text = raw.trim();
  if (!text || /\bus\b/i.test(text)) return text;
  const eu = extractNumber(text);
  if (eu === null || eu < 30 || eu > 52) return text;
  const us = Math.round((eu - 33) * 2) / 2;
  if (us <= 0) return text;
  return `${Number.isInteger(us) ? us : us.toFixed(1)} US`;
}

export type MeasurementKind = "height" | "body" | "shoes" | "text";

/** Returns the display value for the active language (EN → imperial / US). */
export function formatMeasurement(
  raw: string,
  kind: MeasurementKind,
  lang: Lang
): string {
  const text = raw.trim();
  if (!text) return "";
  if (lang !== "en") return text;
  switch (kind) {
    case "height":
      return cmToFeetInches(text);
    case "body":
      return cmToInches(text);
    case "shoes":
      return euToUsShoe(text);
    default:
      return text;
  }
}
