import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { htmlLang, isLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary, getSettings } from "@/lib/data";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { Tracker } from "@/components/site/tracker";
import { siteUrl } from "@/lib/seo";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});
const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#080808",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "en") as Locale;
  const t = await getDictionary(l);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.seo.homeTitle, template: "%s | KEZA SPA" },
    description: t.seo.homeDescription,
    applicationName: "KEZA SPA",
    icons: {
      icon: [{ url: "/brand/favicon-48.png", sizes: "48x48" }, { url: "/brand/icon-512.png", sizes: "512x512" }],
      apple: "/brand/apple-icon.png",
    },
    formatDetection: { telephone: false },
  };
}

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [t, settings] = await Promise.all([getDictionary(lang), getSettings()]);

  return (
    <html lang={htmlLang[lang]} className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">
          {t.common.skipToContent}
        </a>
        <SiteHeader lang={lang} nav={t.nav} whatsapp={settings.whatsappNumber} whatsappLabel={t.common.whatsapp} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter lang={lang} t={t} settings={settings} />
        <FloatingWhatsApp number={settings.whatsappNumber} lang={lang} label={t.common.chatWhatsapp} />
        <Tracker lang={lang} />
      </body>
    </html>
  );
}
