import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const DEFAULT_DEVELOPER_EMAIL = "maximilianosorieketon@gmail.com";

export function getDeveloperEmail(): string {
  return (
    process.env.DEVELOPER_EMAIL?.trim().toLowerCase() ||
    DEFAULT_DEVELOPER_EMAIL
  );
}

export function isDeveloperEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === getDeveloperEmail();
}

export function getAllowedEmails(): string[] {
  const raw = process.env.ALLOWED_EMAILS || "";
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAllowed(email?: string | null): boolean {
  if (!email) return false;
  const allowed = getAllowedEmails();
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

export function isGoogleOAuthConfigured(): boolean {
  const id = process.env.GOOGLE_CLIENT_ID || "";
  const secret = process.env.GOOGLE_CLIENT_SECRET || "";
  return Boolean(
    id &&
      secret &&
      !id.startsWith("your_google_client_id") &&
      secret !== "your_google_client_secret"
  );
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "placeholder-google-client-id",
      clientSecret:
        process.env.GOOGLE_CLIENT_SECRET || "placeholder-google-client-secret",
    }),
  ],
  secret:
    process.env.NEXTAUTH_SECRET ||
    "atelier-editorial-fallback-secret-replace-in-env",
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/admin",
  },
};

export async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;

  if (!email) {
    return {
      authorized: false as const,
      status: 401,
      error: "No autenticado. Iniciá sesión con Google.",
    };
  }

  if (!isEmailAllowed(email)) {
    return {
      authorized: false as const,
      status: 403,
      error: `Acceso restringido para ${email}. Correo no incluido en ALLOWED_EMAILS.`,
    };
  }

  return {
    authorized: true as const,
    email,
    user: session.user,
  };
}
