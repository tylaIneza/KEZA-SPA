import "server-only";
import { BookingStatus, type Prisma } from "@/generated/prisma/client";
import { one, type Search } from "./reports";
import { addDays, isValidDateString, startOfKigaliDay } from "./time";

/** Shared by the bookings list and its CSV export, so both always show the same rows. */
export function bookingWhere(sp: Search): Prisma.BookingWhereInput {
  const q = one(sp.q).trim().slice(0, 100);
  const digits = q.replace(/\D/g, "").replace(/^0+/, "");
  const status = one(sp.status);
  const loc = one(sp.location);
  const service = parseInt(one(sp.service));
  const from = one(sp.from);
  const to = one(sp.to);
  return {
    ...(q ? { OR: [{ reference: { contains: q } }, { customer: { fullName: { contains: q } } }, ...(digits.length >= 4 ? [{ customer: { phone: { contains: digits } } }] : [])] } : {}),
    ...(status in BookingStatus ? { status: status as BookingStatus } : {}),
    ...(loc === "SPA" || loc === "HOME" || loc === "HOTEL" ? { locationType: loc } : loc === "MOBILE" ? { locationType: { in: ["HOME", "HOTEL"] } } : {}),
    ...(service > 0 ? { serviceId: service } : {}),
    ...(isValidDateString(from) || isValidDateString(to)
      ? { startAt: { ...(isValidDateString(from) ? { gte: startOfKigaliDay(from) } : {}), ...(isValidDateString(to) ? { lt: startOfKigaliDay(addDays(to, 1)) } : {}) } }
      : {}),
  };
}
