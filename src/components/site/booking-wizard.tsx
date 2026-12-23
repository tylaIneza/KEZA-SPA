"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { submitBooking, type BookingInput } from "@/app/actions/booking";
import type { Dictionary } from "@/i18n/en";
import { formatRwf, displayTime, interpolate } from "@/lib/format";
import { bookingMessage, whatsappLink } from "@/lib/whatsapp";
import { ArrowLeft, ArrowRight, CheckIcon, HomeIcon, HotelIcon, PinIcon, SpaIcon, WhatsAppIcon } from "@/components/icons";
import { trackEvent } from "./tracker";

export type WizardService = {
  id: number;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  priceRwf: number;
  durationMinutes: number | null;
  homeServiceAvailable: boolean;
};

type Props = {
  lang: string;
  services: WizardService[];
  fees: { district: string; feeRwf: number }[];
  districts: string[];
  homeServiceEnabled: boolean;
  maxDaysAhead: number;
  closedWeekdays: number[];
  whatsapp: string;
  currency: string;
  t: Pick<Dictionary, "booking" | "validation" | "common" | "days">;
};

type Loc = "SPA" | "HOME" | "HOTEL";
type Slot = { time: string; available: boolean };

function kigaliToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
}
function addDays(d: string, n: number) {
  return new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}
const intlLocale: Record<string, string> = { en: "en-GB", fr: "fr-FR", rw: "rw-RW" };
function fmtDate(d: string, lang: string, opts: Intl.DateTimeFormatOptions) {
  const date = new Date(`${d}T12:00:00Z`);
  try {
    return new Intl.DateTimeFormat(intlLocale[lang] ?? "en-GB", { timeZone: "UTC", ...opts }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(date);
  }
}

export function BookingWizard(p: Props) {
  const { t, lang } = p;
  const b = t.booking;
  const sp = useSearchParams();
  const topRef = useRef<HTMLDivElement>(null);

  const initialService = p.services.find((s) => s.slug === sp.get("service"));
  const initialLoc = (["HOME", "HOTEL", "SPA"].includes(sp.get("location") ?? "") ? sp.get("location") : null) as Loc | null;

  const [step, setStep] = useState(initialService ? 1 : 0);
  const [serviceId, setServiceId] = useState<number | null>(initialService?.id ?? null);
  const [loc, setLoc] = useState<Loc | null>(initialLoc && p.homeServiceEnabled ? initialLoc : initialLoc === "SPA" ? "SPA" : null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsClosed, setSlotsClosed] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", district: "", sector: "", address: "", placeName: "", notes: "" });
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<{ reference: string; status: string; total: number; fee: number } | null>(null);
  const startedRef = useRef(false);
  const [reloadKey, setReloadKey] = useState(0);

  const service = p.services.find((s) => s.id === serviceId) ?? null;
  const mobile = loc === "HOME" || loc === "HOTEL";
  const fee = mobile ? p.fees.find((f) => f.district === form.district)?.feeRwf ?? null : 0;
  const steps = b.steps;

  const days = useMemo(() => {
    const today = kigaliToday();
    const n = Math.min(Math.max(p.maxDaysAhead, 1), 90);
    return Array.from({ length: n + 1 }, (_, i) => addDays(today, i));
  }, [p.maxDaysAhead]);

  useEffect(() => {
    if (step > 0 && !startedRef.current) {
      startedRef.current = true;
      trackEvent("BOOKING_START");
    }
  }, [step]);

  // Load time slots whenever service, location or date change
  useEffect(() => {
    if (!serviceId || !loc || !date) return;
    const ctrl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- old slots must disappear before the new request
    setLoadingSlots(true);
    setSlots(null);
    setTime(null);
    fetch(`/api/availability?date=${date}&service=${serviceId}&location=${loc}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        setSlotsClosed(!!j.closed);
        setSlots(Array.isArray(j.slots) ? j.slots : []);
      })
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingSlots(false);
      });
    return () => ctrl.abort();
  }, [serviceId, loc, date, reloadKey]);

  function go(n: number) {
    setStep(n);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function validateDetails(): boolean {
    const e: Record<string, string> = {};
    if (form.fullName.trim().length < 2) e.fullName = t.validation.name;
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) e.phone = t.validation.phone;
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = t.validation.email;
    if (mobile) {
      if (!form.district) e.district = t.validation.district;
      if (form.address.trim().length < 4) e.address = t.validation.address;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function requestPin() {
    if (!navigator.geolocation) return setPinMsg(b.locationFailed);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({ lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) });
        setPinMsg(b.locationSaved);
      },
      () => setPinMsg(b.locationFailed),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function submit() {
    if (!service || !loc || !date || !time) return;
    setSubmitError(null);
    const payload: BookingInput = {
      serviceId: service.id,
      location: loc,
      date,
      time,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      district: mobile ? form.district : undefined,
      sector: mobile ? form.sector.trim() : undefined,
      address: mobile ? form.address.trim() : undefined,
      placeName: mobile ? form.placeName.trim() : undefined,
      latitude: mobile ? pin?.lat ?? null : null,
      longitude: mobile ? pin?.lng ?? null : null,
      notes: form.notes.trim(),
      lang,
    };
    startTransition(async () => {
      const res = await submitBooking(payload);
      if (res.ok) {
        trackEvent("BOOKING_SUBMIT");
        setDone({ reference: res.reference, status: res.status, total: res.totalPriceRwf, fee: res.transportFeeRwf });
        go(5);
      } else {
        const msg = (t.validation as Record<string, string>)[res.error] ?? t.validation.generic;
        setSubmitError(msg);
        if (res.error === "slotTaken") {
          setReloadKey((k) => k + 1); // fetch fresh availability for the same date
          go(2);
        } else if (["name", "phone", "email", "district", "address"].includes(res.error)) {
          go(3);
        }
      }
    });
  }

  const locLabel = (l: Loc | null) => (l === "SPA" ? b.locSpa : l === "HOME" ? b.locHome : l === "HOTEL" ? b.locHotel : "");
  const locationText = mobile
    ? [locLabel(loc), form.placeName, form.address, form.sector, form.district].filter(Boolean).join(", ")
    : `${b.locSpa} — ${b.locSpaDesc}`;

  // ── Success screen ──
  if (step === 5 && done && service && date && time) {
    const msg = bookingMessage(lang, {
      name: form.fullName.trim(),
      service: service.name,
      reference: done.reference,
      date: fmtDate(date, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      time: displayTime(time, lang),
      location: mobile ? `${locLabel(loc)} — ${form.district}${form.sector ? `, ${form.sector}` : ""}` : b.locSpa,
    });
    return (
      <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-28 text-center" role="status">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-gold text-ink"><CheckIcon size={30} /></span>
        <h2 className="h-display mt-6 text-4xl">{b.successTitle}</h2>
        <p className="mt-4 text-neutral-300">
          {done.status === "CONFIRMED" ? b.autoConfirmed : interpolate(b.successBody, { name: form.fullName.trim().split(" ")[0] })}
        </p>
        <div className="mt-8 rounded-2xl border border-gold/50 bg-gold/10 p-6">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">{b.reference}</p>
          <p className="mt-2 font-display text-5xl font-semibold tracking-wider text-white">{done.reference}</p>
          <p className="mt-3 text-sm text-mist">{b.keepReference}</p>
        </div>
        <dl className="card mt-6 divide-y divide-line text-left">
          {[
            [b.service, service.name],
            [b.date, fmtDate(date, lang, { weekday: "long", day: "numeric", month: "long" })],
            [b.time, displayTime(time, lang)],
            [b.location, locationText],
            [b.total, formatRwf(done.total, p.currency)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 px-5 py-3 text-sm">
              <dt className="text-mist">{k}</dt>
              <dd className="text-right text-white">{v}</dd>
            </div>
          ))}
        </dl>
        {done.status !== "CONFIRMED" && <p className="mt-4 text-sm text-gold-light">{b.pendingNote}</p>}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={whatsappLink(p.whatsapp, msg)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("WHATSAPP_CLICK")} className="btn inline-flex bg-[#25D366] text-white hover:brightness-110">
            <WhatsAppIcon size={18} /> {b.sendWhatsapp}
          </a>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setDone(null);
              setServiceId(null);
              setDate(null);
              setTime(null);
              setForm((f) => ({ ...f, notes: "" }));
              go(0);
            }}
          >
            {b.newBooking}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-28">
      {/* Progress */}
      <ol className="mb-10 grid grid-cols-5 gap-2" aria-label="Progress">
        {steps.map((label, i) => (
          <li key={label} className="min-w-0">
            <button
              type="button"
              disabled={i > step}
              onClick={() => i < step && go(i)}
              className="w-full text-left disabled:cursor-default"
              aria-current={i === step ? "step" : undefined}
            >
              <span className={`block h-1 rounded-full transition ${i <= step ? "bg-gold" : "bg-line"}`} />
              <span className={`mt-2 block truncate text-[0.7rem] uppercase tracking-wider sm:text-xs ${i === step ? "text-gold-light" : "text-neutral-500"}`}>
                {i + 1}. {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {/* Summary chip */}
      {service && step > 0 && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-charcoal px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-neutral-500">{b.selected}</p>
            <p className="mt-1 text-white">
              {service.name} · <span className="text-gold-light">{formatRwf(service.priceRwf, p.currency)}</span>
              {loc && step > 1 && <span className="text-mist"> · {locLabel(loc)}</span>}
              {date && time && step > 2 && <span className="text-mist"> · {fmtDate(date, lang, { day: "numeric", month: "short" })} {displayTime(time, lang)}</span>}
            </p>
          </div>
          <button type="button" onClick={() => go(0)} className="text-sm text-gold-light underline-offset-4 hover:underline">{b.change}</button>
        </div>
      )}

      {/* Step 1: service */}
      {step === 0 && (
        <section>
          <h2 className="font-display text-3xl text-white">{b.chooseService}</h2>
          {Array.from(new Set(p.services.map((s) => s.categorySlug))).map((cat) => {
            const list = p.services.filter((s) => s.categorySlug === cat);
            return (
              <div key={cat} className="mt-8">
                <h3 className="eyebrow">{list[0]?.category}</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {list.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setServiceId(s.id);
                        if (loc && loc !== "SPA" && !s.homeServiceAvailable) setLoc(null);
                        go(1);
                      }}
                      className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left transition ${
                        s.id === serviceId ? "border-gold bg-gold/10" : "border-line bg-charcoal hover:border-gold/60"
                      }`}
                    >
                      <span>
                        <span className="block text-white">{s.name}</span>
                        {s.durationMinutes ? <span className="text-xs text-neutral-500">{s.durationMinutes} {t.common.minutes}</span> : null}
                      </span>
                      <span className="shrink-0 text-sm font-medium text-gold-light">{formatRwf(s.priceRwf, p.currency)}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Step 2: location */}
      {step === 1 && service && (
        <section>
          <h2 className="font-display text-3xl text-white">{b.chooseLocation}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {([
              ["SPA", SpaIcon, b.locSpa, b.locSpaDesc],
              ["HOME", HomeIcon, b.locHome, b.locHomeDesc],
              ["HOTEL", HotelIcon, b.locHotel, b.locHotelDesc],
            ] as const).map(([value, Icon, title, desc]) => {
              const disabled = value !== "SPA" && (!p.homeServiceEnabled || !service.homeServiceAvailable);
              return (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setLoc(value);
                    go(2);
                  }}
                  className={`rounded-2xl border p-6 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    loc === value ? "border-gold bg-gold/10" : "border-line bg-charcoal hover:border-gold/60"
                  }`}
                >
                  <Icon size={28} className="text-gold" />
                  <span className="mt-4 block font-display text-2xl text-white">{title}</span>
                  <span className="mt-1 block text-sm text-mist">{disabled ? b.notAtHome : desc}</span>
                </button>
              );
            })}
          </div>
          <NavButtons back={() => go(0)} t={t} />
        </section>
      )}

      {/* Step 3: date & time */}
      {step === 2 && service && loc && (
        <section>
          <h2 className="font-display text-3xl text-white">{b.chooseDate}</h2>
          <div className="-mx-5 mt-5 flex snap-x gap-2 overflow-x-auto px-5 pb-3 sm:mx-0 sm:flex-wrap sm:px-0">
            {days.slice(0, 30).map((d) => {
              const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
              const closed = p.closedWeekdays.includes(dow);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={closed}
                  onClick={() => setDate(d)}
                  className={`flex w-[4.4rem] shrink-0 snap-start flex-col items-center rounded-xl border py-3 transition disabled:opacity-30 ${
                    date === d ? "border-gold bg-gold text-ink" : "border-line bg-charcoal text-white hover:border-gold/60"
                  }`}
                  aria-pressed={date === d}
                  aria-label={fmtDate(d, lang, { weekday: "long", day: "numeric", month: "long" })}
                >
                  <span className={`text-[0.65rem] uppercase tracking-wider ${date === d ? "text-ink/70" : "text-neutral-500"}`}>
                    {fmtDate(d, lang, { weekday: "short" })}
                  </span>
                  <span className="font-display text-2xl font-semibold">{fmtDate(d, lang, { day: "numeric" })}</span>
                  <span className={`text-[0.65rem] ${date === d ? "text-ink/70" : "text-neutral-500"}`}>{fmtDate(d, lang, { month: "short" })}</span>
                </button>
              );
            })}
          </div>
          {days.length > 30 && (
            <div className="mt-3 max-w-xs">
              <input
                type="date"
                className="field"
                min={days[0]}
                max={days[days.length - 1]}
                value={date ?? ""}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                aria-label={b.chooseDate}
              />
            </div>
          )}

          {date && (
            <div className="mt-10">
              <h3 className="font-display text-2xl text-white">{b.chooseTime}</h3>
              {loadingSlots && <p className="mt-4 text-mist">{b.loadingSlots}</p>}
              {!loadingSlots && slots && (slotsClosed || !slots.some((s) => s.available)) && (
                <p className="mt-4 rounded-xl border border-line bg-charcoal px-5 py-4 text-mist">{b.noSlots}</p>
              )}
              {!loadingSlots && slots && slots.some((s) => s.available) && (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                  {slots.filter((s) => s.available).map((s) => (
                    <button
                      key={s.time}
                      type="button"
                      onClick={() => setTime(s.time)}
                      className={`rounded-xl border py-3 text-sm transition ${
                        time === s.time ? "border-gold bg-gold font-medium text-ink" : "border-line bg-charcoal text-white hover:border-gold/60"
                      }`}
                      aria-pressed={time === s.time}
                    >
                      {displayTime(s.time, lang)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {submitError && step === 2 && <p className="mt-6 text-sm text-red-400" role="alert">{submitError}</p>}
          <NavButtons back={() => go(1)} next={date && time ? () => go(3) : undefined} t={t} />
        </section>
      )}

      {/* Step 4: details */}
      {step === 3 && service && loc && (
        <section>
          <h2 className="font-display text-3xl text-white">{b.yourDetails}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="fullName" label={b.fullName} error={errors.fullName}>
              <input id="fullName" className="field" autoComplete="name" maxLength={120} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field id="phone" label={b.phone} help={b.phoneHelp} error={errors.phone}>
              <input id="phone" className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="078 000 0000" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field id="email" label={`${b.email} (${t.common.optional})`} error={errors.email}>
              <input id="email" className="field" type="email" autoComplete="email" maxLength={191} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>

            {mobile && (
              <>
                <Field id="district" label={b.district} error={errors.district}>
                  <select id="district" className="field" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                    <option value="">—</option>
                    {p.districts.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
                <Field id="sector" label={`${b.sector} (${t.common.optional})`}>
                  <input id="sector" className="field" maxLength={80} value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} />
                </Field>
                {loc === "HOTEL" && (
                  <Field id="placeName" label={b.placeName}>
                    <input id="placeName" className="field" maxLength={160} value={form.placeName} onChange={(e) => setForm({ ...form, placeName: e.target.value })} />
                  </Field>
                )}
                <div className="sm:col-span-2">
                  <Field id="address" label={b.address} help={b.addressHelp} error={errors.address}>
                    <input id="address" className="field" autoComplete="street-address" maxLength={500} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </Field>
                </div>
                <div className="sm:col-span-2 rounded-xl border border-line bg-charcoal p-4">
                  <p className="text-sm text-white">{b.pin}</p>
                  <p className="mt-1 text-xs text-mist">{b.pinHelp}</p>
                  <button type="button" onClick={requestPin} className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold/50 px-4 py-2 text-sm text-gold-light hover:bg-gold/10">
                    <PinIcon size={16} /> {b.useLocation}
                  </button>
                  {pinMsg && <p className="mt-2 text-xs text-mist">{pinMsg}{pin ? ` (${pin.lat}, ${pin.lng})` : ""}</p>}
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <Field id="notes" label={`${b.notes} (${t.common.optional})`} help={b.notesHelp}>
                <textarea id="notes" className="field resize-y" rows={3} maxLength={2000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </Field>
            </div>
          </div>
          <NavButtons back={() => go(2)} next={() => validateDetails() && go(4)} t={t} />
        </section>
      )}

      {/* Step 5: review */}
      {step === 4 && service && loc && date && time && (
        <section>
          <h2 className="font-display text-3xl text-white">{b.review}</h2>
          <dl className="card mt-6 divide-y divide-line">
            {[
              [b.service, service.name],
              [b.location, locationText],
              [b.date, fmtDate(date, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
              [b.time, displayTime(time, lang)],
              [b.fullName, form.fullName],
              [b.phone, form.phone],
              ...(form.email ? [[b.email, form.email]] : []),
              ...(form.notes ? [[b.notes, form.notes]] : []),
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-3.5 text-sm sm:grid-cols-[12rem_1fr]">
                <dt className="text-mist">{k}</dt>
                <dd className="break-words text-white">{v}</dd>
              </div>
            ))}
          </dl>

          <dl className="mt-6 space-y-2 rounded-2xl border border-gold/40 bg-gold/5 p-5 text-sm">
            <div className="flex justify-between"><dt className="text-mist">{b.servicePrice}</dt><dd className="text-white">{formatRwf(service.priceRwf, p.currency)}</dd></div>
            {mobile && (
              <div className="flex justify-between">
                <dt className="text-mist">{b.transport} ({form.district})</dt>
                <dd className="text-white">{fee != null ? formatRwf(fee, p.currency) : b.transportConfirm}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-gold/30 pt-3 text-base">
              <dt className="text-gold-light">{b.total}</dt>
              <dd className="font-semibold text-gold-light">{formatRwf(service.priceRwf + (fee ?? 0), p.currency)}</dd>
            </div>
          </dl>

          <p className="mt-4 text-sm text-mist">{b.pendingNote}</p>
          {submitError && <p className="mt-4 text-sm text-red-400" role="alert">{submitError}</p>}
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button type="button" onClick={() => go(3)} className="btn-ghost"><ArrowLeft size={16} /> {t.common.back}</button>
            <button type="button" onClick={submit} disabled={pending} className="btn-gold">
              {pending ? b.submitting : b.submit} {!pending && <ArrowRight size={16} />}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function Field({ id, label, help, error, children }: { id: string; label: string; help?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {help && !error && <p className="mt-1.5 text-xs text-neutral-500">{help}</p>}
      {error && <p className="mt-1.5 text-sm text-red-400" role="alert">{error}</p>}
    </div>
  );
}

function NavButtons({ back, next, t }: { back?: () => void; next?: () => void; t: Pick<Dictionary, "common"> }) {
  return (
    <div className="mt-10 flex justify-between gap-3">
      {back ? <button type="button" onClick={back} className="btn-ghost"><ArrowLeft size={16} /> {t.common.back}</button> : <span />}
      {next !== undefined && (
        <button type="button" onClick={next} className="btn-gold">{t.common.next} <ArrowRight size={16} /></button>
      )}
    </div>
  );
}
