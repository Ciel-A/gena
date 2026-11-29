import { NextResponse } from "next/server";
import {
  createAlbumUnlockToken,
  fetchAlbumStoredPassword,
  getAlbumUnlockCookieName,
  safeComparePassword,
} from "@/lib/albumAuth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      slug?: string;
      password?: string;
    };
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const password =
      typeof body.password === "string" ? body.password.trim() : "";

    if (!slug || !password) {
      return NextResponse.json(
        { error: "Ingresá la contraseña de acceso." },
        { status: 400 }
      );
    }

    const storedPassword = await fetchAlbumStoredPassword(slug);
    if (!storedPassword) {
      return NextResponse.json({ ok: true });
    }

    if (!safeComparePassword(password, storedPassword)) {
      return NextResponse.json(
        { error: "Contraseña incorrecta." },
        { status: 401 }
      );
    }

    const token = createAlbumUnlockToken(slug, storedPassword);
    const cookieName = getAlbumUnlockCookieName(slug);

    const response = NextResponse.json({ ok: true });
    response.cookies.set(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24, // 24 hours
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "No se pudo validar la contraseña." },
      { status: 500 }
    );
  }
}
