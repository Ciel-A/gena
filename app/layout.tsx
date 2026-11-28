import type { Metadata } from "next";
import { Syne, Work_Sans } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/siteConfig";
import { getProfileData } from "@/sanity/lib/data";
import { SessionProviderWrapper } from "@/components/SessionProviderWrapper";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteChrome } from "@/components/SiteChrome";

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-work-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getProfileData();
  const brand = profile.name.trim() || siteConfig.brandName;
  const defaultTitle = profile.name.trim()
    ? `${profile.name.trim()} — ${siteConfig.siteSubtitle}`
    : siteConfig.siteTitle;
  const description = profile.bio.trim() || siteConfig.siteDescription;
  const ogImageUrl =
    profile.heroImageUrl.trim() || profile.polaroidImageUrl.trim() || "";

  return {
    title: {
      default: defaultTitle,
      template: `%s | ${brand}`,
    },
    description,
    openGraph: {
      title: defaultTitle,
      description,
      locale: siteConfig.locale,
      type: "website",
      siteName: brand,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                width: 1200,
                height: 630,
                alt: defaultTitle,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImageUrl ? "summary_large_image" : "summary",
      title: defaultTitle,
      description,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('atelier-editorial-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile } = await getProfileData();

  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${syne.variable} ${workSans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <SessionProviderWrapper>
          <ThemeProvider>
            <LanguageProvider>
              <SiteChrome profile={profile}>{children}</SiteChrome>
            </LanguageProvider>
          </ThemeProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
