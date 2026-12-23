import type { Metadata } from "next";
import Image from "next/image";
import { blockDate, saveBookingRules, saveBusiness, saveHomeService, saveHours, saveLogo, unblockDate } from "@/app/actions/admin/site";
import { saveAlerts, sendTestEmail } from "@/app/actions/admin/alerts";
import { ActionForm } from "@/components/admin/form";
import { Card, Check, Field, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailConfigured } from "@/lib/notify";
import { formatPhone } from "@/lib/phone";
import { formatDateString, kigaliDateString } from "@/lib/time";

export const metadata: Metadata = { title: "Settings" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function SettingsPage() {
  await requireAdmin("ADMIN");
  const [s, hours, fees, blocked] = await Promise.all([
    db.siteSetting.findUniqueOrThrow({ where: { id: 1 } }),
    db.openingHour.findMany(),
    db.transportFee.findMany({ orderBy: { sortOrder: "asc" } }),
    db.blockedDate.findMany({ where: { date: { gte: kigaliDateString() } }, orderBy: { date: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Settings" sub="Changes appear on the website immediately." />
      <div className="space-y-5">
        <Card title="Business details">
          <ActionForm action={saveBusiness} resetKey={s.whatsappNumber + s.phoneNumber}>
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="WhatsApp number" name="whatsappNumber" value={formatPhone(s.whatsappNumber)} required help="Used by every WhatsApp button on the website." />
              <Field label="Phone number" name="phoneNumber" value={formatPhone(s.phoneNumber)} required />
              <Field label="Email" name="email" type="email" value={s.email} />
              <Field label="Business name" name="businessName" value={s.businessName} required maxLength={120} />
              <Field label="Category line" name="businessCategory" value={s.businessCategory} maxLength={120} />
              <Field label="Currency" name="currency" value={s.currency} maxLength={3} required help="The label shown after prices." />
              <Field label="Tagline (English)" name="taglineEn" value={s.taglineEn} required /><Field label="Tagline (Kinyarwanda)" name="taglineRw" value={s.taglineRw} required /><Field label="Tagline (French)" name="taglineFr" value={s.taglineFr} required />
              <Field label="Address (English)" name="addressEn" value={s.addressEn} required /><Field label="Address (Kinyarwanda)" name="addressRw" value={s.addressRw} required /><Field label="Address (French)" name="addressFr" value={s.addressFr} required />
              <Field label="Google Maps search" name="mapQuery" value={s.mapQuery} required help="Place shown on the embedded map." />
              <Field label="Google Maps link" name="mapLink" type="url" value={s.mapLink} help="From Share → Copy link in Google Maps." />
              <div className="grid grid-cols-2 gap-3"><Field label="Latitude" name="latitude" value={s.latitude?.toString()} /><Field label="Longitude" name="longitude" value={s.longitude?.toString()} /></div>
              <Field label="Facebook link" name="facebookUrl" type="url" value={s.facebookUrl} /><Field label="Instagram link" name="instagramUrl" type="url" value={s.instagramUrl} /><Field label="TikTok link" name="tiktokUrl" type="url" value={s.tiktokUrl} /><Field label="X link" name="xUrl" type="url" value={s.xUrl} />
            </div>
          </ActionForm>
        </Card>
        <div className="grid gap-5 xl:grid-cols-2">
          <Card title="Logo">
            <Image src={s.logoUrl ?? "/brand/logo.png"} alt="Current logo" width={460} height={222} className="mb-4 h-24 w-auto object-contain" />
            <ActionForm resetKey={s.logoUrl} action={saveLogo} submit="Update logo">
              <Field label="New logo (transparent PNG looks best)" name="logo" type="file" />
              {s.logoUrl && <div className="mt-3"><Check name="reset" label="Go back to the original KEZA SPA logo" /></div>}
            </ActionForm>
          </Card>
          <Card title="Home service" sub="The transport charge is added on top of the service price.">
            <ActionForm action={saveHomeService}>
              <Check name="homeServiceEnabled" label="Accept home and hotel bookings" checked={s.homeServiceEnabled} />
              <div className="mt-4 grid grid-cols-3 gap-3">{fees.map((t) => <Field key={t.id} label={`${t.district} (RWF)`} name={`fee${t.id}`} type="number" min={0} value={t.feeRwf} required />)}</div>
              <div className="mt-3 grid gap-3 md:grid-cols-3"><Field label="Notice (English)" name="homeServiceNoteEn" rows={2} value={s.homeServiceNoteEn} /><Field label="Notice (Kinyarwanda)" name="homeServiceNoteRw" rows={2} value={s.homeServiceNoteRw} /><Field label="Notice (French)" name="homeServiceNoteFr" rows={2} value={s.homeServiceNoteFr} /></div>
            </ActionForm>
          </Card>
          <Card title="Opening hours" sub="Kigali time. Midnight is 00:00. For open 24 hours, use 00:00 to 00:00.">
            <ActionForm action={saveHours}>
              <div className="space-y-2">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const h = hours.find((x) => x.dayOfWeek === d);
                  return (
                    <div key={d} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 text-sm sm:grid-cols-[6rem_1fr_1fr_auto]">
                      <span className="col-span-3 sm:col-span-1">{DAYS[d]}</span>
                      <input type="time" name={`open${d}`} aria-label={`${DAYS[d]} opens`} defaultValue={h?.openTime ?? "09:00"} required className="a-field" />
                      <input type="time" name={`close${d}`} aria-label={`${DAYS[d]} closes`} defaultValue={(h?.closeTime ?? "24:00").replace("24:00", "00:00")} required className="a-field" />
                      <Check name={`closed${d}`} label="Closed" checked={h?.closed} />
                    </div>
                  );
                })}
              </div>
            </ActionForm>
          </Card>
          <Card title="Booking rules">
            <ActionForm action={saveBookingRules}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Default duration (minutes)" name="defaultDurationMinutes" type="number" min={5} max={600} value={s.defaultDurationMinutes} required help="For services without their own duration." />
                <Field label="Time slots every (minutes)" name="slotIntervalMinutes" type="number" min={5} max={240} value={s.slotIntervalMinutes} required />
                <Field label="Appointments at once, at the spa" name="spaCapacity" type="number" min={1} max={100} value={s.spaCapacity} required />
                <Field label="Appointments at once, home and hotel" name="homeCapacity" type="number" min={1} max={100} value={s.homeCapacity} required />
                <Field label="Minimum notice (minutes)" name="minNoticeMinutes" type="number" min={0} value={s.minNoticeMinutes} required />
                <Field label="Book up to (days ahead)" name="maxDaysAhead" type="number" min={1} max={90} value={s.maxDaysAhead} required />
              </div>
              <div className="mt-4"><Check name="autoConfirm" label="Confirm bookings automatically, without my approval" checked={s.autoConfirm} /></div>
            </ActionForm>
          </Card>
          <Card title="Booking email alerts" sub="Get an email every time a customer books.">
            {!mailConfigured() && <p className="mb-4 text-sm text-amber-200">Sending is not set up yet, so no emails go out. Add the SMTP details to the server settings file (.env), then restart the website.</p>}
            <ActionForm action={saveAlerts}>
              <Field label="Send alerts to" name="notifyEmail" type="email" value={s.notifyEmail} maxLength={191} help="Alerts include customer phone numbers and addresses, so check the spelling." />
              <div className="mt-4"><Check name="notifyBookings" label="Email me about new bookings" checked={s.notifyBookings} /></div>
            </ActionForm>
            <ActionForm className="mt-3" compact variant="outline" submit="Send test email" action={sendTestEmail} />
          </Card>
          <Card title="Closed dates" sub="Holidays or private days when no bookings are accepted.">
            {blocked.length > 0 && <ul className="mb-5 space-y-2 text-sm">{blocked.map((b) => <li key={b.id} className="flex items-center justify-between gap-3"><span>{formatDateString(b.date)}{b.reason && <span className="text-mist"> · {b.reason}</span>}</span><ActionForm compact variant="plain" submit="Reopen" action={unblockDate.bind(null, b.id)} /></li>)}</ul>}
            <ActionForm resetKey={blocked.length} action={blockDate} submit="Close this date" variant="outline"><div className="grid grid-cols-2 gap-3"><Field label="Date" name="date" type="date" required /><Field label="Reason (private)" name="reason" maxLength={200} /></div></ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
