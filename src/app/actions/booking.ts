"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import {
  bookingTimes, generateReference, isSlotBookable, KIGALI_DISTRICTS, lockBookings, overlappingConfirmed, serviceDuration, transportFeeFor,
} from "@/lib/booking";
import { notifyNewBooking } from "@/lib/notify";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { isValidDateString } from "@/lib/time";
import { VISITOR_COOKIE } from "@/lib/analytics";
import { isLocale } from "@/i18n/config";

export type BookingInput = {
  serviceId: number;
  location: "SPA" | "HOME" | "HOTEL";
  date: string;
  time: string;
  phone: string;
  district?: string;
  sector?: string;
  address?: string;
  placeName?: string;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string;
  lang: string;
  website?: string; // honeypot
};

export type BookingResult =
  | { ok: true; reference: string; status: "PENDING" | "CONFIRMED"; transportFeeRwf: number; totalPriceRwf: number }
  | { ok: false; error: string; field?: string };

const schema = z.object({
  serviceId: z.number().int().positive(),
  location: z.enum(["SPA", "HOME", "HOTEL"]),
  date: z.string().refine(isValidDateString),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  phone: z.string().trim().min(6).max(30),
  district: z.string().trim().max(60).optional(),
  sector: z.string().trim().max(80).optional(),
  address: z.string().trim().max(500).optional(),
  placeName: z.string().trim().max(160).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
  lang: z.string().max(5),
  website: z.string().max(0).optional(),
});

const fieldError: Record<string, string> = {
  phone: "phone",
  district: "district",
  address: "address",
  date: "invalidDate",
  time: "invalidDate",
};

export async function submitBooking(input: BookingInput): Promise<BookingResult> {
  if (input?.website) return { ok: false, error: "generic" };
  if (!rateLimit(`booking:${await clientIp()}`, 8, 60 * 60_000)) return { ok: false, error: "rateLimited" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const k = String(parsed.error.issues[0]?.path[0] ?? "");
    return { ok: false, error: fieldError[k] ?? "generic", field: k };
  }
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, error: "phone", field: "phone" };

  const settings = await getSettings();
  const service = await db.service.findFirst({ where: { id: d.serviceId, active: true, category: { active: true } } });
  if (!service) return { ok: false, error: "serviceUnavailable" };

  const mobile = d.location !== "SPA";
  let transportFeeRwf = 0;
  if (mobile) {
    if (!settings.homeServiceEnabled || !service.homeServiceAvailable) return { ok: false, error: "homeUnavailable" };
    if (!d.district || !(KIGALI_DISTRICTS as readonly string[]).includes(d.district)) return { ok: false, error: "district", field: "district" };
    if (!d.address || d.address.length < 4) return { ok: false, error: "address", field: "address" };
    transportFeeRwf = (await transportFeeFor(d.district)) ?? 0;
  }

  const duration = await serviceDuration(service.durationMinutes);
  if (!(await isSlotBookable(d.date, d.time, duration, d.location))) return { ok: false, error: "slotTaken", field: "time" };
  const { startAt, endAt } = bookingTimes(d.date, d.time, duration);
  const visitorId = (await cookies()).get(VISITOR_COOKIE)?.value?.slice(0, 40) ?? null;

  try {
    const result = await db.$transaction(async (tx) => {
      await lockBookings(tx);
      // Re-check inside the lock: never allow more confirmed bookings than capacity
      const capacity = d.location === "SPA" ? settings.spaCapacity : settings.homeCapacity;
      const overlapping = await overlappingConfirmed(tx, startAt, endAt, d.location);
      if (overlapping >= capacity) return null;
      const status = settings.autoConfirm ? ("CONFIRMED" as const) : ("PENDING" as const);

      const customer = await tx.customer.upsert({
        where: { phone },
        update: {}, // keep any name the team already has
        create: { phone, fullName: "" } // customers book with their phone number only,
      });
      const reference = await generateReference(tx);
      const booking = await tx.booking.create({
        data: {
          reference,
          customerId: customer.id,
          serviceId: service.id,
          serviceName: service.nameEn,
          servicePriceRwf: service.priceRwf,
          transportFeeRwf,
          totalPriceRwf: service.priceRwf + transportFeeRwf,
          durationMinutes: duration,
          startAt,
          endAt,
          status,
          locationType: d.location,
          district: mobile ? d.district : null,
          sector: mobile ? d.sector || null : null,
          address: mobile ? d.address : null,
          placeName: mobile ? d.placeName || null : null,
          latitude: mobile && d.latitude != null ? d.latitude : null,
          longitude: mobile && d.longitude != null ? d.longitude : null,
          customerNotes: d.notes || null,
          language: isLocale(d.lang) ? d.lang : "en",
          source: "WEB",
          visitorId,
        },
      });
      await tx.bookingEvent.create({
        data: { bookingId: booking.id, toStatus: status, note: status === "CONFIRMED" ? "Created online (auto-confirmed)" : "Created online" },
      });
      return { id: booking.id, reference, status, totalPriceRwf: booking.totalPriceRwf };
    });
    if (!result) return { ok: false, error: "slotTaken", field: "time" };
    const { id, ...shown } = result;
    after(() => notifyNewBooking(id)); // sent after the customer has their answer; never delays or blocks a booking
    return { ok: true, ...shown, transportFeeRwf };
  } catch (e) {
    console.error("Booking failed", e);
    return { ok: false, error: "generic" };
  }
}
