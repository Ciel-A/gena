import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isDeveloperEmail, requireAdminSession } from "@/lib/auth";
import { getSanityReadClient, getSanityWriteClient } from "@/sanity/lib/client";
import { SITE_APPEARANCE_QUERY } from "@/sanity/lib/queries";
import { SITE_APPEARANCE_ID } from "@/sanity/schemaTypes/siteAppearance";
import {
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  type SiteAppearance,
} from "@/lib/themePresets";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let client = null;
  try {
    client = getSanityWriteClient();
  } catch {
    client = getSanityReadClient(false);
  }

  if (!client) {
    return NextResponse.json({ appearance: DEFAULT_APPEARANCE });
  }

  try {
    const raw = await client.fetch<Partial<SiteAppearance> | null>(
      SITE_APPEARANCE_QUERY,
      {},
      { cache: "no-store" }
    );
    return NextResponse.json({ appearance: normalizeAppearance(raw) });
  } catch {
    return NextResponse.json({ appearance: DEFAULT_APPEARANCE });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const isDev = isDeveloperEmail(auth.email);

  try {
    const body = (await request.json()) as {
      appearance?: Partial<SiteAppearance>;
    };
    const incoming = body.appearance;
    if (!incoming || typeof incoming !== "object") {
      return NextResponse.json(
        { error: "Configuración de apariencia inválida." },
        { status: 400 }
      );
    }

    const writeClient = getSanityWriteClient();

    const existing = await writeClient.fetch<Partial<SiteAppearance> | null>(
      `*[_id == $id][0]{ presetId, fontPair, palette, defaultMode, allowThemeToggle, accentColor, heroLayout, gridStyle, cardRatio, density, radius, hoverEffect, showCardMeta, filmGrain, glassSurfaces, ambilightGlow, lockAppearanceForClients }`,
      { id: SITE_APPEARANCE_ID },
      { cache: "no-store" }
    );

    // Enforce developer lock: non-developers cannot edit when locked or toggle the lock flag
    if (existing?.lockAppearanceForClients && !isDev) {
      return NextResponse.json(
        {
          error:
            "403 Forbidden — La apariencia del sitio está bloqueada por el desarrollador.",
        },
        { status: 403 }
      );
    }

    if (
      !isDev &&
      typeof incoming.lockAppearanceForClients === "boolean" &&
      incoming.lockAppearanceForClients !==
        Boolean(existing?.lockAppearanceForClients)
    ) {
      return NextResponse.json(
        {
          error:
            "403 Forbidden — Solo el desarrollador puede modificar el candado de apariencia.",
        },
        { status: 403 }
      );
    }

    const merged = normalizeAppearance({
      ...existing,
      ...incoming,
      lockAppearanceForClients: isDev
        ? typeof incoming.lockAppearanceForClients === "boolean"
          ? incoming.lockAppearanceForClients
          : Boolean(existing?.lockAppearanceForClients)
        : Boolean(existing?.lockAppearanceForClients),
    });

    await writeClient.createOrReplace({
      _id: SITE_APPEARANCE_ID,
      _type: "siteAppearance",
      ...merged,
    });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/medidas");
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      appearance: merged,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Error al guardar la apariencia en Sanity.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
