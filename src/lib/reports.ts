import "server-only";
import { db } from "./db";
import {
  addDays, dateRange, endOfMonth, isValidDateString, kigaliDateString, startOfKigaliDay, startOfMonth, startOfWeek,
} from "./time";

export type Period = "day" | "week" | "month" | "custom";
export type Range = { period: Period; from: string; to: string; prev?: string; next?: string };
export type Search = Record<string, string | string[] | undefined>;

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Kigali reporting periods: calendar day, Monday–Sunday week, calendar month, or custom (max 366 days). */
export function resolveRange(sp: Search, fallback: Period = "week"): Range {
  const today = kigaliDateString();
  const p = one(sp.period);
  const period: Period = p === "day" || p === "week" || p === "month" || p === "custom" ? p : fallback;
  if (period === "custom") {
    let from = isValidDateString(one(sp.from)) ? one(sp.from) : addDays(today, -29);
    let to = isValidDateString(one(sp.to)) ? one(sp.to) : today;
    if (from > to) [from, to] = [to, from];
    if (addDays(from, 365) < to) to = addDays(from, 365);
    return { period, from, to };
  }
  const d = isValidDateString(one(sp.date)) ? one(sp.date) : today;
  let from = d;
  let to = d;
  if (period === "week") {
    from = startOfWeek(d);
    to = addDays(from, 6);
  } else if (period === "month") {
    from = startOfMonth(d);
    to = endOfMonth(d);
  }
  return { period, from, to, prev: addDays(from, -1), next: to < today ? addDays(to, 1) : undefined };
}

export function rangeQuery(r: Range) {
  return r.period === "custom" ? `period=custom&from=${r.from}&to=${r.to}` : `period=${r.period}&date=${r.from}`;
}

export const utcRange = (r: { from: string; to: string }) => ({ gte: startOfKigaliDay(r.from), lt: startOfKigaliDay(addDays(r.to, 1)) });

type N = bigint | number;

export async function visitorTotals(from?: string, to?: string) {
  const a = from ?? "0000-00-00";
  const b = to ?? "9999-99-99";
  const [row] = await db.$queryRaw<{ visitors: N; views: N }[]>`
    SELECT COUNT(DISTINCT visitorId) AS visitors, COUNT(*) AS views
    FROM VisitorEvent WHERE type = 'PAGEVIEW' AND kigaliDate BETWEEN ${a} AND ${b}`;
  return { visitors: Number(row.visitors), views: Number(row.views) };
}

export type Point = { key: string; visitors: number; views: number };

export async function getAnalytics(r: { from: string; to: string }) {
  const { from, to } = r;
  const single = from === to;
  const [totals, series, pages, sources, devices, whatsapp, bookings, converted] = await Promise.all([
    visitorTotals(from, to),
    single
      ? db.$queryRaw<{ k: N; visitors: N; views: N }[]>`
          SELECT kigaliHour AS k, COUNT(DISTINCT visitorId) AS visitors, COUNT(*) AS views
          FROM VisitorEvent WHERE type = 'PAGEVIEW' AND kigaliDate = ${from} GROUP BY kigaliHour`
      : db.$queryRaw<{ k: string; visitors: N; views: N }[]>`
          SELECT kigaliDate AS k, COUNT(DISTINCT visitorId) AS visitors, COUNT(*) AS views
          FROM VisitorEvent WHERE type = 'PAGEVIEW' AND kigaliDate BETWEEN ${from} AND ${to} GROUP BY kigaliDate`,
    db.$queryRaw<{ path: string; visitors: N; views: N }[]>`
      SELECT path, COUNT(DISTINCT visitorId) AS visitors, COUNT(*) AS views
      FROM VisitorEvent WHERE type = 'PAGEVIEW' AND kigaliDate BETWEEN ${from} AND ${to}
      GROUP BY path ORDER BY views DESC, path LIMIT 12`,
    db.$queryRaw<{ k: string; visitors: N }[]>`
      SELECT s.source AS k, COUNT(DISTINCT e.visitorId) AS visitors
      FROM VisitorEvent e JOIN VisitorSession s ON s.id = e.sessionId
      WHERE e.type = 'PAGEVIEW' AND e.kigaliDate BETWEEN ${from} AND ${to} GROUP BY s.source`,
    db.$queryRaw<{ k: string; visitors: N }[]>`
      SELECT s.device AS k, COUNT(DISTINCT e.visitorId) AS visitors
      FROM VisitorEvent e JOIN VisitorSession s ON s.id = e.sessionId
      WHERE e.type = 'PAGEVIEW' AND e.kigaliDate BETWEEN ${from} AND ${to} GROUP BY s.device`,
    db.visitorEvent.count({ where: { type: "WHATSAPP_CLICK", kigaliDate: { gte: from, lte: to } } }),
    db.booking.count({ where: { createdAt: utcRange(r) } }),
    // Visitors seen in the period who also booked in the period
    db.$queryRaw<{ n: N }[]>`
      SELECT COUNT(DISTINCT b.visitorId) AS n FROM Booking b
      WHERE b.createdAt >= ${utcRange(r).gte} AND b.createdAt < ${utcRange(r).lt}
        AND EXISTS (SELECT 1 FROM VisitorEvent e WHERE e.visitorId = b.visitorId AND e.type = 'PAGEVIEW' AND e.kigaliDate BETWEEN ${from} AND ${to})`,
  ]);
  const byKey = new Map(series.map((s) => [String(s.k), s]));
  const keys = single ? Array.from({ length: 24 }, (_, i) => String(i)) : dateRange(from, to);
  const points: Point[] = keys.map((key) => ({
    key,
    visitors: Number(byKey.get(key)?.visitors ?? 0),
    views: Number(byKey.get(key)?.views ?? 0),
  }));
  const bookers = Number(converted[0].n);
  return {
    ...totals,
    points,
    pages: pages.map((p) => ({ path: p.path, visitors: Number(p.visitors), views: Number(p.views) })),
    sources: Object.fromEntries(sources.map((s) => [s.k, Number(s.visitors)])) as Record<string, number>,
    devices: Object.fromEntries(devices.map((s) => [s.k, Number(s.visitors)])) as Record<string, number>,
    whatsapp,
    bookings,
    bookers,
    conversion: totals.visitors ? (bookers / totals.visitors) * 100 : 0,
  };
}

/** Bookings received (created) in the period, plus payments recorded for appointments in the period. */
export async function getBookingReport(r: { from: string; to: string }) {
  const createdAt = utcRange(r);
  const [rows, paid] = await Promise.all([
    db.booking.findMany({ where: { createdAt }, select: { createdAt: true, status: true, locationType: true, district: true, serviceName: true, serviceId: true } }),
    db.booking.aggregate({ where: { startAt: utcRange(r), paidAmountRwf: { not: null } }, _sum: { paidAmountRwf: true }, _count: true }),
  ]);
  const tally = (f: (b: (typeof rows)[number]) => string | null) => {
    const m = new Map<string, number>();
    for (const b of rows) {
      const k = f(b);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  };
  const perDay = new Map(tally((b) => kigaliDateString(b.createdAt)).map((x) => [x.label, x.value]));
  return {
    total: rows.length,
    home: rows.filter((b) => b.locationType !== "SPA").length,
    days: dateRange(r.from, r.to).map((key) => ({ key, value: perDay.get(key) ?? 0 })),
    statuses: Object.fromEntries(tally((b) => b.status).map((x) => [x.label, x.value])) as Record<string, number>,
    services: tally((b) => b.serviceName),
    districts: tally((b) => (b.locationType === "SPA" ? null : b.district ?? "Unknown")),
    revenue: paid._sum.paidAmountRwf ?? 0,
    paidCount: paid._count,
  };
}
