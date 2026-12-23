import "server-only";

// ── Classification helpers (no personal data is stored) ──

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python-requests|axios|node-fetch|go-http-client|java\/|httpclient|scrapy|ahrefs|semrush|mj12|dotbot|petalbot|yandex|baiduspider|applebot|duckduckbot|sogou|exabot|seznam|phantomjs|selenium|puppeteer|playwright/i;

export function isBot(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 20) return true;
  return BOT_RE.test(ua);
}

export function deviceOf(ua: string): "MOBILE" | "TABLET" | "DESKTOP" {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "TABLET";
  if (/mobi|iphone|ipod|android.*mobile|windows phone|opera mini|iemobile/i.test(ua)) return "MOBILE";
  return "DESKTOP";
}

export type Source = "GOOGLE" | "FACEBOOK" | "INSTAGRAM" | "WHATSAPP" | "TIKTOK" | "OTHER_SEARCH" | "OTHER_SOCIAL" | "REFERRAL" | "DIRECT";

export const SOURCE_LABELS: Record<Source, string> = {
  GOOGLE: "Google",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  TIKTOK: "TikTok",
  OTHER_SEARCH: "Other search engines",
  OTHER_SOCIAL: "Other social media",
  REFERRAL: "Other websites",
  DIRECT: "Direct",
};

/** Classify by utm_source first, then by referrer host. Referrers from our own site count as direct. */
export function classifySource(referrerHost: string | null, utmSource: string | null, ownHost: string): Source {
  const u = (utmSource || "").toLowerCase();
  if (u) {
    if (u.includes("google")) return "GOOGLE";
    if (u.includes("facebook") || u === "fb" || u.includes("meta")) return "FACEBOOK";
    if (u.includes("instagram") || u === "ig") return "INSTAGRAM";
    if (u.includes("whatsapp") || u === "wa") return "WHATSAPP";
    if (u.includes("tiktok")) return "TIKTOK";
  }
  const h = (referrerHost || "").toLowerCase();
  if (!h || h === ownHost || h.endsWith(`.${ownHost}`) || h === "localhost") return "DIRECT";
  if (/(^|\.)google\./.test(h)) return "GOOGLE";
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com|l\.facebook\.com|lm\.facebook\.com)$/.test(h) || h.includes("facebook.")) return "FACEBOOK";
  if (h.includes("instagram.")) return "INSTAGRAM";
  if (h.includes("whatsapp.") || h === "wa.me") return "WHATSAPP";
  if (h.includes("tiktok.")) return "TIKTOK";
  if (/(bing|yahoo|duckduckgo|yandex|baidu|ecosia|qwant|brave)\./.test(h)) return "OTHER_SEARCH";
  if (/(twitter|x\.com|t\.co|linkedin|lnkd|youtube|pinterest|snapchat|reddit|threads)/.test(h)) return "OTHER_SOCIAL";
  return "REFERRAL";
}

/** Strip query strings and anything that could contain personal data; keep a clean path. */
export function cleanPath(p: string): string {
  try {
    const url = new URL(p, "https://x.invalid");
    let path = url.pathname.slice(0, 200);
    path = path.replace(/\/+$/, "") || "/";
    return path;
  } catch {
    return "/";
  }
}

export const VISITOR_COOKIE = "keza_vid";
export const SESSION_COOKIE_A = "keza_sid";
export const SESSION_MINUTES = 30;
