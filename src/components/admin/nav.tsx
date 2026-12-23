"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChatBadge } from "./chat";

export type NavItem = { href: string; label: string; badge?: number };

export function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="a-btn lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>{open ? "Close menu" : "Menu"}</button>
      <nav id="admin-nav" aria-label="Admin" className={`${open ? "block" : "hidden"} w-full lg:block`}>
        <ul className="space-y-0.5 py-2 lg:py-6">
          {items.map((i) => {
            const active = i.href === "/admin" ? path === i.href : path.startsWith(i.href);
            return (
              <li key={i.href}>
                <Link href={i.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-gold/15 text-gold-light" : "text-neutral-300 hover:bg-white/5 hover:text-white"}`}>
                  {i.label}
                  {i.href === "/admin/chat" && <ChatBadge />}
                  {!!i.badge && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-medium text-ink">{i.badge}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
