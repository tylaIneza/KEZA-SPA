import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["en", "rw", "fr"];
const LOCALE_COOKIE = "keza_lang";
const ADMIN_COOKIE = "keza_admin";

function preferredLocale(req: NextRequest): string {
  const c = req.cookies.get(LOCALE_COOKIE)?.value;
  if (c && LOCALES.includes(c)) return c;
  const accept = req.headers.get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.split(";")[0].trim().toLowerCase().slice(0, 2);
    if (code === "rw") return "rw";
    if (code === "fr") return "fr";
    if (code === "en") return "en";
  }
  return "en";
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Admin area: fast cookie check here; the real session validation happens server-side on every admin request.
  if (pathname.startsWith("/admin")) {
    if (pathname !== "/admin/login" && !req.cookies.get(ADMIN_COOKIE)) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  // Public pages without a language prefix → redirect to the visitor's language
  const first = pathname.split("/")[1];
  if (!LOCALES.includes(first)) {
    const url = req.nextUrl.clone();
    url.pathname = `/${preferredLocale(req)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except API, media, Next internals and files with an extension (images, robots.txt, sitemap.xml…)
    "/((?!api|media|_next|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
