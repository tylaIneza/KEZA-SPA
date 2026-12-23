"use client";

import { useActionState } from "react";
import { submitContact, type ContactState } from "@/app/actions/contact";
import type { Dictionary } from "@/i18n/en";
import { CheckIcon } from "@/components/icons";

export function ContactForm({ lang, t }: { lang: string; t: Pick<Dictionary, "contact" | "validation"> }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContact, { ok: false });
  const err = (k: string) => {
    const code = state.errors?.[k];
    return code ? (t.validation as Record<string, string>)[code] ?? t.validation.required : null;
  };

  if (state.ok) {
    return (
      <div className="card flex items-start gap-4 p-8" role="status">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-ink"><CheckIcon /></span>
        <p className="pt-2 text-white">{t.contact.sent}</p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-5 p-6 sm:p-8" noValidate>
      <h2 className="font-display text-3xl text-white">{t.contact.formTitle}</h2>
      <input type="hidden" name="lang" value={lang} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <label htmlFor="c-name" className="label">{t.contact.name}</label>
        <input id="c-name" name="name" required maxLength={120} autoComplete="name" className="field" aria-invalid={!!err("name")} />
        {err("name") && <p className="mt-1.5 text-sm text-red-400">{err("name")}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-phone" className="label">{t.contact.phoneLabel}</label>
          <input id="c-phone" name="phone" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="078 000 0000" className="field" aria-invalid={!!err("phone")} />
          {err("phone") && <p className="mt-1.5 text-sm text-red-400">{err("phone")}</p>}
        </div>
        <div>
          <label htmlFor="c-email" className="label">{t.contact.emailLabel}</label>
          <input id="c-email" name="email" type="email" maxLength={191} autoComplete="email" className="field" aria-invalid={!!err("email")} />
          {err("email") && <p className="mt-1.5 text-sm text-red-400">{err("email")}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="c-msg" className="label">{t.contact.message}</label>
        <textarea id="c-msg" name="message" required rows={5} maxLength={3000} className="field resize-y" aria-invalid={!!err("message")} />
        {err("message") && <p className="mt-1.5 text-sm text-red-400">{err("message")}</p>}
      </div>
      {state.error && <p className="text-sm text-red-400" role="alert">{(t.validation as Record<string, string>)[state.error] ?? t.validation.generic}</p>}
      <button type="submit" className="btn-gold w-full sm:w-auto" disabled={pending}>
        {pending ? t.contact.sending : t.contact.send}
      </button>
    </form>
  );
}
