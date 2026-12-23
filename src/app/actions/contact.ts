"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { isLocale } from "@/i18n/config";

export type ContactState = { ok: boolean; errors?: Record<string, string>; error?: string };

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(191).email().optional().or(z.literal("")),
  message: z.string().trim().min(5).max(3000),
  lang: z.string().optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export async function submitContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(form.entries());
  if (typeof raw.website === "string" && raw.website.length > 0) return { ok: true }; // bot — silently ignore
  if (!rateLimit(`contact:${await clientIp()}`, 5, 60 * 60_000)) return { ok: false, error: "rateLimited" };

  const parsed = schema.safeParse(raw);
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0]);
      errors[k] = k === "name" ? "name" : k === "email" ? "email" : k === "message" ? "message" : "required";
    }
    return { ok: false, errors };
  }
  const d = parsed.data;
  let phone: string | null = null;
  if (d.phone) {
    phone = normalizePhone(d.phone);
    if (!phone) return { ok: false, errors: { phone: "phone" } };
  }
  if (!phone && !d.email) return { ok: false, errors: { phone: "phone" } };

  await db.contactMessage.create({
    data: { name: d.name, phone, email: d.email || null, message: d.message, language: isLocale(d.lang) ? d.lang : "en" },
  });
  return { ok: true };
}
