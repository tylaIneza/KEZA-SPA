import type { Settings } from "./data";
import { siteUrl } from "./seo";

type Hour = { dayOfWeek: number; openTime: string; closeTime: string; closed: boolean };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** schema.org DaySpa (a LocalBusiness) — helps Google show the spa for local searches. */
export function localBusinessJsonLd(s: Settings, hours: Hour[], services: { name: string; price: number }[]) {
  const sameAs = [s.facebookUrl, s.instagramUrl, s.tiktokUrl, s.xUrl].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "DaySpa",
    "@id": `${siteUrl()}/#business`,
    name: s.businessName,
    description: "Massage and wellness spa in Kicukiro, Kigali, with home service throughout Kigali.",
    url: siteUrl(),
    image: `${siteUrl()}/og-image.jpg`,
    logo: `${siteUrl()}/brand/icon-512.png`,
    telephone: `+${s.phoneNumber}`,
    ...(s.email ? { email: s.email } : {}),
    ...(services.length
      ? {
          priceRange: `${Math.min(...services.map((x) => x.price)).toLocaleString("en-US")} – ${Math.max(...services.map((x) => x.price)).toLocaleString("en-US")} RWF`,
        }
      : {}),
    currenciesAccepted: "RWF",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Near the Chinese restaurant",
      addressLocality: "Kicukiro, Kigali",
      addressCountry: "RW",
    },
    ...(s.latitude && s.longitude ? { geo: { "@type": "GeoCoordinates", latitude: s.latitude, longitude: s.longitude } } : {}),
    areaServed: { "@type": "City", name: "Kigali" },
    openingHoursSpecification: hours
      .filter((h) => !h.closed)
      .map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAYS[h.dayOfWeek],
        opens: h.openTime,
        closes: h.closeTime === "24:00" ? "23:59" : h.closeTime,
      })),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Spa services",
      itemListElement: services.map((x) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: x.name },
        price: x.price,
        priceCurrency: "RWF",
      })),
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/** Safe JSON for <script type="application/ld+json"> (prevents </script> injection). */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
