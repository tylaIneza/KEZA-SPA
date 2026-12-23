import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "../globals.css";
import { fontVars } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Admin | KEZA SPA", template: "%s | KEZA SPA Admin" },
  robots: { index: false, follow: false },
  icons: { icon: "/brand/favicon-48.png" },
};
// Signed-in pages always wait for the server; instant prefetched navigation is intentionally off
export const instant = false;
export const viewport: Viewport = { themeColor: "#080808", width: "device-width", initialScale: 1 };

export default function AdminRoot({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body className="min-h-dvh">
        <Suspense fallback={<p className="p-10 text-center text-mist">Loading…</p>}>{children}</Suspense>
      </body>
    </html>
  );
}
