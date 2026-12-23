import "server-only";
import nodemailer from "nodemailer";
import { db } from "./db";
import { formatRwf } from "./format";
import { formatPhone } from "./phone";
import { siteUrl } from "./seo";
import { formatKigaliDate, formatKigaliTime } from "./time";

export const mailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function sendMail(to: string, subject: string, intro: string, rows: [string, string][], link?: { label: string; url: string }) {
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && process.env.SMTP_ALLOW_PLAIN !== "1", // never send the password unencrypted
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replace(/\s/g, "") }, // Google shows app passwords with spaces
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  try {
    await transport.sendMail({
      from: { name: "KEZA SPA website", address: process.env.SMTP_USER! },
      to,
      subject,
      text: [intro, "", ...rows.map(([k, v]) => `${k}: ${v}`), ...(link ? ["", `${link.label}: ${link.url}`] : [])].join("\n"),
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#151515;max-width:560px"><p>${esc(intro)}</p><table cellpadding="6" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
        .join("")}</table>${link ? `<p><a href="${esc(link.url)}" style="display:inline-block;background:#d6a52a;color:#080808;padding:11px 20px;border-radius:8px;text-decoration:none">${esc(link.label)}</a></p>` : ""}</div>`,
    });
  } finally {
    transport.close();
  }
}

const WHERE = { SPA: "At KEZA SPA", HOME: "Home service", HOTEL: "Hotel / private place" };

/** Emails the owner about a new booking. Never throws; the result is written to the booking's history. */
export async function notifyNewBooking(id: string) {
  try {
    const [s, b] = await Promise.all([db.siteSetting.findUnique({ where: { id: 1 } }), db.booking.findUnique({ where: { id }, include: { customer: true } })]);
    if (!b || !s?.notifyBookings || !s.notifyEmail || !mailConfigured()) return;
    const when = `${formatKigaliDate(b.startAt)}, ${formatKigaliTime(b.startAt)}`;
    const place = [b.placeName, b.address, b.sector, b.district].filter(Boolean).join(", ");
    const rows: [string, string][] = [
      ["Reference", b.reference], ["Service", b.serviceName], ["When", `${when} (Kigali time)`], ["Phone", formatPhone(b.customer.phone)],
      ["Where", WHERE[b.locationType]], ...(place ? ([["Address", place]] as [string, string][]) : []),
      ["Total", formatRwf(b.totalPriceRwf)], ...(b.customerNotes ? ([["Instructions", b.customerNotes]] as [string, string][]) : []),
    ];
    const intro = b.status === "CONFIRMED" ? "A new booking was confirmed automatically." : "A new booking is waiting for your approval.";
    let sent = false;
    for (const wait of [0, 5_000, 20_000]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try {
        await sendMail(s.notifyEmail, `New booking ${b.reference}: ${b.serviceName}, ${when}`, intro, rows, { label: "Open booking", url: `${siteUrl()}/admin/bookings/${b.id}` });
        sent = true;
        break;
      } catch (e) {
        console.error("Booking email failed:", (e as Error).message);
      }
    }
    await db.bookingEvent.create({ data: { bookingId: id, note: sent ? "Email alert sent" : "Email alert could not be sent" } });
  } catch (e) {
    console.error("Booking alert failed", e);
  }
}
