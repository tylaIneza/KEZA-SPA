"use server";

import { updateTag } from "next/cache";
import type { ActionState } from "@/components/admin/form";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { bool, fail, isEmail, ok, str } from "@/lib/form";
import { mailConfigured, sendMail } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";

export async function saveAlerts(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const notifyEmail = str(f, "notifyEmail", 191) || null;
  const notifyBookings = bool(f, "notifyBookings");
  if (notifyEmail && !isEmail(notifyEmail)) return fail("The email address is not valid.");
  if (notifyBookings && !notifyEmail) return fail("Enter the address that should receive the alerts.");
  await db.siteSetting.update({ where: { id: 1 }, data: { notifyEmail, notifyBookings } });
  updateTag(TAGS.settings);
  return ok();
}

export async function sendTestEmail(_p: ActionState, _f: FormData): Promise<ActionState> {
  const me = await requireAdmin("ADMIN");
  if (!mailConfigured()) return fail("Sending is not set up yet. Add the SMTP details first.");
  const to = (await db.siteSetting.findUnique({ where: { id: 1 } }))?.notifyEmail;
  if (!to) return fail("Save an email address first.");
  if (!rateLimit(`testmail:${me.id}`, 5, 10 * 60_000)) return fail("Too many tests. Please wait 10 minutes.");
  try {
    await sendMail(to, "KEZA SPA test email", "It works. New booking alerts will arrive at this address.", []);
    return ok(`Sent to ${to}. Check the inbox and the spam folder.`);
  } catch (e) {
    const code = (e as { code?: string }).code;
    return fail(code === "EAUTH" ? "The email account refused the sign-in. Check SMTP_USER and the App Password." : "Could not send. Check the SMTP details and the internet connection.");
  }
}
