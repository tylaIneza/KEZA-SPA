"use server";

import { refresh } from "next/cache";
import type { ActionState } from "@/components/admin/form";
import { requireAdmin } from "@/lib/auth";
import { bookingLocalParts, bookingTimes, lockBookings, overlappingConfirmed, STATUS_TRANSITIONS } from "@/lib/booking";
import { db } from "@/lib/db";
import { fail, int, ok, orNull, str } from "@/lib/form";
import { isValidDateString } from "@/lib/time";
import type { BookingStatus, LocationType, MessageStatus, Prisma } from "@/generated/prisma/client";

const FULL = "This time is already full: another confirmed appointment overlaps it. Reschedule one of them first.";

async function hasRoom(tx: Prisma.TransactionClient, b: { startAt: Date; endAt: Date; locationType: LocationType; id: string }) {
  const s = await tx.siteSetting.findUniqueOrThrow({ where: { id: 1 } });
  const capacity = b.locationType === "SPA" ? s.spaCapacity : s.homeCapacity;
  return (await overlappingConfirmed(tx, b.startAt, b.endAt, b.locationType, b.id)) < capacity;
}

export async function setBookingStatus(id: string, to: BookingStatus, _p: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const res = await db.$transaction(async (tx) => {
    await lockBookings(tx); // must be first, so the reads below see the latest committed bookings
    const b = await tx.booking.findUnique({ where: { id } });
    if (!b) return fail("Booking not found.");
    if (!STATUS_TRANSITIONS[b.status].includes(to)) return fail("This booking was already changed. Reload the page.");
    if (to === "CONFIRMED" && !(await hasRoom(tx, b))) return fail(FULL);
    await tx.booking.update({ where: { id }, data: { status: to } });
    await tx.bookingEvent.create({ data: { bookingId: id, adminId: me.id, fromStatus: b.status, toStatus: to, note: orNull(f, "note", 500) } });
    return ok("Status updated.");
  });
  refresh();
  return res;
}

export async function rescheduleBooking(id: string, _p: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const date = str(f, "date");
  const time = str(f, "time");
  const duration = int(f, "duration", 5, 600);
  if (!isValidDateString(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !duration) return fail("Enter a valid date, time and duration.");
  const times = bookingTimes(date, time, duration);
  if (times.startAt.getTime() < Date.now()) return fail("Choose a time in the future.");
  const res = await db.$transaction(async (tx) => {
    await lockBookings(tx);
    const b = await tx.booking.findUnique({ where: { id } });
    if (!b) return fail("Booking not found.");
    if (b.status !== "PENDING" && b.status !== "CONFIRMED") return fail("Only pending or confirmed bookings can be rescheduled.");
    if (b.status === "CONFIRMED" && !(await hasRoom(tx, { ...b, ...times }))) return fail(FULL);
    const old = bookingLocalParts(b.startAt);
    await tx.booking.update({ where: { id }, data: { ...times, durationMinutes: duration } });
    await tx.bookingEvent.create({ data: { bookingId: id, adminId: me.id, note: `Rescheduled from ${old.date} ${old.time} to ${date} ${time} (${duration} min)` } });
    return ok("Rescheduled. Remember to tell the customer.");
  });
  refresh();
  return res;
}

export async function saveBookingDetails(id: string, _p: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const fee = int(f, "transportFeeRwf");
  const paidRaw = str(f, "paidAmountRwf");
  const paid = paidRaw ? int(f, "paidAmountRwf") : null;
  if (fee == null || (paidRaw && paid == null)) return fail("Amounts must be whole numbers in RWF.");
  const b = await db.booking.findUnique({ where: { id } });
  if (!b) return fail("Booking not found.");
  if (b.locationType === "SPA" && fee > 0) return fail("Transport applies only to home and hotel bookings.");
  const notes = [
    fee !== b.transportFeeRwf && `Transport ${b.transportFeeRwf} → ${fee} RWF`,
    paid !== b.paidAmountRwf && `Payment ${b.paidAmountRwf ?? "none"} → ${paid ?? "none"} RWF`,
  ].filter(Boolean);
  await db.$transaction([
    db.booking.update({
      where: { id },
      data: { transportFeeRwf: fee, totalPriceRwf: b.servicePriceRwf + fee, paidAmountRwf: paid, adminNotes: orNull(f, "adminNotes") },
    }),
    ...(notes.length ? [db.bookingEvent.create({ data: { bookingId: id, adminId: me.id, note: notes.join("; ") } })] : []),
  ]);
  refresh();
  return ok();
}

export async function saveCustomerNotes(id: string, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin();
  await db.customer.update({ where: { id }, data: { notes: orNull(f, "notes") } });
  refresh();
  return ok();
}

export async function setMessageStatus(id: number, status: MessageStatus, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin();
  await db.contactMessage.update({ where: { id }, data: { status } });
  refresh();
  return ok("Updated.");
}
