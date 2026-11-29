import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  DM_Sans,
  Inter,
  JetBrains_Mono,
  Outfit,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Syne,
} from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/siteConfig";
import { getProfileData, getSiteAppearance } from "@/sanity/lib/data";
import { SessionProviderWrapper } from "@/components/SessionProviderWrapper";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppearanceProvider } from "@/components/AppearanceProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { ShortlistProvider } from "@/components/ShortlistProvider";
import { SiteChrome } from "@/components/SiteChrome";

// Pair 1: Editorial Serif (Cormorant Garamond + Inter)
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

// Pair 2: Modern Sans (Outfit + Plus Jakarta Sans)
const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

// Pair 3: Tech & Brutalist Archive (Space Grotesk + JetBrains Mono)
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// Pair 4: Luxury Classic / Film (Playfair Display + DM Sans)
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-dm-sans",
  display: "swap",
});

// Preserved for Comp Card print masthead compatibility
const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-syne",
  display: "swap",
});

const allFontVariables = [
  cormorant.variable,
  inter.variable,
  outfit.variable,
  jakarta.variable,
  spaceGrotesk.variable,
  jetbrainsMono.variable,
  playfair.variable,
  dmSans.variable,
  syne.variable,
].join(" ");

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

// Synchronous No-FOUC theme bootstrapper honoring defaultMode & allowThemeToggle
const themeInitScript = `
(function() {
  try {
    var root = document.documentElement;
    var defaultMode = root.getAttribute('data-default-mode') || 'light';
    var allowToggle = root.getAttribute('data-allow-theme-toggle') !== 'false';
    var isAdmin = window.location && window.location.pathname.indexOf('/admin') === 0;
    var stored = localStorage.getItem('atelier-editorial-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var shouldBeDark = false;

    if (!allowToggle && !isAdmin) {
      shouldBeDark = defaultMode === 'dark' || (defaultMode === 'system' && prefersDark);
    } else if (stored === 'dark' || stored === 'light') {
      shouldBeDark = stored === 'dark';
    } else {
      shouldBeDark = defaultMode === 'dark' || (defaultMode === 'system' && prefersDark);
    }

    if (shouldBeDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ profile }, appearance] = await Promise.all([
    getProfileData(),
    getSiteAppearance(),
  ]);

  const ssrDarkClass = appearance.defaultMode === "dark" ? " dark" : "";

  return (
    <html
      lang="es"
      suppressHydrationWarning
      data-font={appearance.fontPair}
      data-palette={appearance.palette}
      data-accent={appearance.accentColor}
      data-radius={appearance.radius}
      data-grain={appearance.filmGrain ? "true" : "false"}
      data-glass={appearance.glassSurfaces ? "true" : "false"}
      data-ambilight={appearance.ambilightGlow ? "true" : "false"}
      data-default-mode={appearance.defaultMode}
      data-allow-theme-toggle={appearance.allowThemeToggle ? "true" : "false"}
      className={`${allFontVariables}${ssrDarkClass}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <SessionProviderWrapper>
          <AppearanceProvider appearance={appearance}>
            <ThemeProvider>
              <LanguageProvider>
                <ShortlistProvider>
                  <SiteChrome profile={profile}>{children}</SiteChrome>
                </ShortlistProvider>
              </LanguageProvider>
            </ThemeProvider>
          </AppearanceProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
