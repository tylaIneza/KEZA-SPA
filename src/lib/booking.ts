import "server-only";
import { randomInt } from "node:crypto";
import { db } from "./db";
import { getOpeningHours, getSettings, getTransportFees } from "./data";
import {
  addDays, dayOfWeek, hmToMinutes, kigaliDateString, kigaliMinutes, kigaliToUtc, minutesToHm, startOfKigaliDay,
} from "./time";
import type { BookingStatus, LocationType, Prisma } from "@/generated/prisma/client";

export const KIGALI_DISTRICTS = ["Gasabo", "Kicukiro", "Nyarugenge"] as const;

/** Spa appointments and mobile (home/hotel) appointments have separate capacity pools. */
export function poolOf(loc: LocationType): LocationType[] {
  return loc === "SPA" ? ["SPA"] : ["HOME", "HOTEL"];
}

type DayContext = {
  date: string;
  openMin: number;
  closeMin: number;
  closed: boolean;
  reason?: "closed" | "blocked" | "past" | "tooFar";
};

async function dayContext(date: string): Promise<DayContext> {
  const settings = await getSettings();
  const hours = await getOpeningHours();
  const h = hours[dayOfWeek(date)];
  const ctx: DayContext = { date, openMin: hmToMinutes(h.openTime), closeMin: hmToMinutes(h.closeTime), closed: h.closed };
  if (h.closed) return { ...ctx, closed: true, reason: "closed" };
  const today = kigaliDateString();
  if (date < today) return { ...ctx, closed: true, reason: "past" };
  if (date > addDays(today, settings.maxDaysAhead)) return { ...ctx, closed: true, reason: "tooFar" };
  const blocked = await db.blockedDate.findUnique({ where: { date } });
  if (blocked) return { ...ctx, closed: true, reason: "blocked" };
  return ctx;
}

/** Latest end of an appointment, in minutes from this day's midnight. Runs into the next day when the spa stays open overnight. */
async function latestEnd(ctx: DayContext): Promise<number> {
  if (ctx.closeMin < 1440) return ctx.closeMin;
  const next = addDays(ctx.date, 1);
  const h = (await getOpeningHours())[dayOfWeek(next)];
  if (h.closed || hmToMinutes(h.openTime) > 0) return ctx.closeMin;
  if (await db.blockedDate.findUnique({ where: { date: next } })) return ctx.closeMin;
  return 1440 + hmToMinutes(h.closeTime);
}

export async function serviceDuration(serviceDurationMinutes: number | null) {
  const s = await getSettings();
  return serviceDurationMinutes && serviceDurationMinutes > 0 ? serviceDurationMinutes : s.defaultDurationMinutes;
}

export type Slot = { time: string; available: boolean };

/** Available start times for a service on a Kigali date, at a location type. */
export async function getAvailability(date: string, durationMinutes: number, location: LocationType) {
  const settings = await getSettings();
  const ctx = await dayContext(date);
  if (ctx.closed) return { closed: true as const, reason: ctx.reason, slots: [] as Slot[] };

  const capacity = location === "SPA" ? settings.spaCapacity : settings.homeCapacity;
  const dayStart = startOfKigaliDay(date);
  const endLimit = await latestEnd(ctx);
  const searchEnd = kigaliToUtc(date, 1440 + durationMinutes); // include early bookings of the next day
  const confirmed = await db.booking.findMany({
    where: {
      status: "CONFIRMED",
      locationType: { in: poolOf(location) },
      startAt: { lt: searchEnd },
      endAt: { gt: dayStart },
    },
    select: { startAt: true, endAt: true },
  });

  const now = Date.now();
  const earliest = now + settings.minNoticeMinutes * 60_000;
  const step = Math.max(5, settings.slotIntervalMinutes);
  const slots: Slot[] = [];
  for (let m = ctx.openMin; m < ctx.closeMin && m + durationMinutes <= endLimit; m += step) {
    const start = kigaliToUtc(date, m);
    const end = new Date(start.getTime() + durationMinutes * 60_000);
    let available = start.getTime() >= earliest;
    if (available) {
      const overlapping = confirmed.filter((b) => b.startAt < end && b.endAt > start).length;
      available = overlapping < capacity;
    }
    slots.push({ time: minutesToHm(m), available });
  }
  return { closed: false as const, slots };
}

/** Number of confirmed bookings overlapping [start, end) in the same capacity pool. */
export async function overlappingConfirmed(
  tx: Prisma.TransactionClient,
  start: Date,
  end: Date,
  location: LocationType,
  excludeId?: string,
) {
  return tx.booking.count({
    where: {
      status: "CONFIRMED",
      locationType: { in: poolOf(location) },
      startAt: { lt: end },
      endAt: { gt: start },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

/** Serialise booking writes so two confirmations can never take the same last slot. */
export async function lockBookings(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT id FROM SiteSetting WHERE id = 1 FOR UPDATE`;
}

export async function isSlotBookable(date: string, time: string, durationMinutes: number, location: LocationType) {
  const avail = await getAvailability(date, durationMinutes, location);
  if (avail.closed) return false;
  return avail.slots.some((s) => s.time === time && s.available);
}

/** Transport fee for a district, or null if the district is unknown. */
export async function transportFeeFor(district: string | null | undefined): Promise<number | null> {
  if (!district) return null;
  const fees = await getTransportFees();
  const f = fees.find((x) => x.district.toLowerCase() === district.toLowerCase());
  return f ? f.feeRwf : null;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export async function generateReference(tx: Prisma.TransactionClient): Promise<string> {
  for (let i = 0; i < 10; i++) {
    let code = "";
    for (let j = 0; j < 6; j++) code += ALPHABET[randomInt(ALPHABET.length)];
    const ref = `KZ-${code}`;
    const exists = await tx.booking.findUnique({ where: { reference: ref }, select: { id: true } });
    if (!exists) return ref;
  }
  throw new Error("Could not generate a unique booking reference");
}

export function bookingTimes(date: string, time: string, durationMinutes: number) {
  const startAt = kigaliToUtc(date, hmToMinutes(time));
  const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);
  return { startAt, endAt };
}

/** Kigali "YYYY-MM-DD" and "HH:MM" of a booking start. */
export function bookingLocalParts(startAt: Date) {
  return { date: kigaliDateString(startAt), time: minutesToHm(kigaliMinutes(startAt)) };
}

export const STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED", "PENDING"],
  REJECTED: ["PENDING"],
  CANCELLED: ["PENDING"],
  COMPLETED: ["CONFIRMED"],
};
