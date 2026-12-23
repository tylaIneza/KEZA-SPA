import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/admin/session";
import { AdminNav, type NavItem } from "@/components/admin/nav";
import { hasRole, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const instant = false; // signed-in state is always checked on the server first

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  const [pending, unread] = await Promise.all([
    db.booking.count({ where: { status: "PENDING" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/bookings", label: "Bookings", badge: pending },
    { href: "/admin/chat", label: "Live chat" },
    { href: "/admin/customers", label: "Customers" },
    { href: "/admin/messages", label: "Messages", badge: unread },
  ];
  if (hasRole(me, "ADMIN")) {
    items.push(
      { href: "/admin/analytics", label: "Visitors" }, { href: "/admin/reports", label: "Reports" },
      { href: "/admin/services", label: "Services" }, { href: "/admin/gallery", label: "Gallery" },
      { href: "/admin/testimonials", label: "Reviews" }, { href: "/admin/content", label: "Website text" },
      { href: "/admin/settings", label: "Settings" },
    );
  }
  if (me.role === "OWNER") items.push({ href: "/admin/team", label: "Team" });
  items.push({ href: "/admin/account", label: "My password" });
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-charcoal p-4 lg:border-b-0 lg:border-r">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:sticky lg:top-4 lg:block">
          <Link href="/admin" className="px-3 font-display text-xl font-semibold tracking-widest text-gold-gradient">KEZA SPA</Link>
          <AdminNav items={items} />
          <div className="flex w-full flex-wrap items-center gap-x-4 border-t border-line px-3 pt-3 text-sm">
            <p className="text-mist lg:w-full">{me.name}</p>
            <a href="/" target="_blank" rel="noopener" className="a-btn-plain">View website</a>
            <form action={logoutAction}><button className="a-btn-plain">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
