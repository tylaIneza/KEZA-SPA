import type { Metadata } from "next";
import Link from "next/link";
import { saveContent } from "@/app/actions/admin/site";
import { ActionForm } from "@/components/admin/form";
import { Card, PageTitle } from "@/components/admin/ui";
import { localeNames, locales } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { baseDictionary, editableKeys } from "@/lib/data";
import { db } from "@/lib/db";
import { one } from "@/lib/reports";

export const metadata: Metadata = { title: "Website text" };

const SECTIONS: Record<string, string> = {
  home: "Homepage", about: "About", massage: "Massage", waxing: "Waxing", menu: "Menu", homeService: "Home service", contact: "Contact",
  booking: "Booking", validation: "Error messages", chat: "Live chat", nav: "Navigation", common: "Buttons and labels", footer: "Footer", seo: "Google text", days: "Days",
};
const words = (k: string) => k.split(".").slice(1).map((p) => (/^\d+$/.test(p) ? `#${+p + 1}` : p.replace(/([A-Z])/g, " $1").toLowerCase())).join(" · ");

export default async function Content({ searchParams }: PageProps<"/admin/content">) {
  await requireAdmin("ADMIN");
  const want = one((await searchParams).section);
  const section = want in SECTIONS ? want : "home";
  const saved = new Map((await db.contentBlock.findMany({ where: { key: { startsWith: `${section}.` } } })).map((b) => [`${b.locale}:${b.key}`, b.value]));
  // The currency label comes from Settings, so it is not edited here
  const keys = editableKeys().filter((k) => k.key.startsWith(`${section}.`) && k.key !== "common.currency");
  const read = (o: unknown, path: string) => String(path.split(".").reduce<unknown>((c, p) => (c as Record<string, unknown>)?.[p], o) ?? "");
  return (
    <>
      <PageTitle title="Website text" sub="Empty a box to restore the original wording. Keep words in { } exactly as they are." />
      <nav aria-label="Sections" className="mb-5 flex flex-wrap gap-2">
        {Object.entries(SECTIONS).map(([k, l]) => <Link key={k} href={`/admin/content?section=${k}`} aria-current={k === section ? "true" : undefined} className={k === section ? "a-btn-gold" : "a-btn"}>{l}</Link>)}
      </nav>
      <Card title={SECTIONS[section]}>
        <ActionForm key={section} action={saveContent.bind(null, section)} submit="Save text">
          <div className="space-y-6">
            {keys.map(({ key, en }) => (
              <fieldset key={key}>
                <legend className="mb-2 text-sm capitalize text-white">{words(key)}</legend>
                <div className="grid gap-3 lg:grid-cols-3">
                  {locales.map((l) => (
                    <label key={l}><span className="mb-1 block text-xs text-mist">{localeNames[l]}</span>
                      <textarea name={`${l}:${key}`} rows={en.length > 80 ? 5 : 1} className="a-field" defaultValue={saved.get(`${l}:${key}`) ?? read(baseDictionary(l), key)} />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
