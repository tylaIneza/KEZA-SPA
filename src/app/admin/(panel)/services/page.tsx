import type { Metadata } from "next";
import Link from "next/link";
import { saveCategory, toggleService } from "@/app/actions/admin/catalog";
import { ActionForm } from "@/components/admin/form";
import { Card, Check, Empty, Field, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatRwf } from "@/lib/format";

export const metadata: Metadata = { title: "Services" };

export default async function Services() {
  await requireAdmin("ADMIN");
  const cats = await db.serviceCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { services: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } } });
  const fields = (c?: (typeof cats)[number]) => (
    <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-5">
      <Field label="English" name="nameEn" value={c?.nameEn} required /><Field label="Kinyarwanda" name="nameRw" value={c?.nameRw} /><Field label="French" name="nameFr" value={c?.nameFr} />
      <Field label="Order" name="sortOrder" type="number" min={0} value={c?.sortOrder ?? 9} /><div className="pb-3"><Check name="active" label="Visible" checked={c?.active ?? true} /></div>
    </div>
  );
  return (
    <>
      <PageTitle title="Services" sub="Changes appear on the website immediately."><Link className="a-btn-gold" href="/admin/services/new">Add service</Link></PageTitle>
      <div className="space-y-5">
        {cats.map((c) => (
          <Card key={c.id} title={c.nameEn} sub={c.active ? undefined : "This category is hidden on the website."}>
            {c.services.length ? (
              <div className="overflow-x-auto"><table className="a-table">
                <thead><tr><th>Service</th><th className="text-right">Price</th><th>Duration</th><th>Home service</th><th>Homepage</th><th>Website</th></tr></thead>
                <tbody>{c.services.map((s) => (
                  <tr key={s.id} className={s.active ? "" : "opacity-60"}>
                    <td><Link className="a-link" href={`/admin/services/${s.id}`}>{s.nameEn}</Link></td><td className="whitespace-nowrap text-right tabular-nums">{formatRwf(s.priceRwf)}</td>
                    <td className="whitespace-nowrap">{s.durationMinutes ? `${s.durationMinutes} min` : "Not set"}</td><td>{s.homeServiceAvailable ? "Yes" : "No"}</td><td>{s.featured ? "Featured" : "—"}</td>
                    <td><ActionForm compact variant="plain" className="-my-2" submit={s.active ? "Visible · Hide" : "Hidden · Show"} action={toggleService.bind(null, s.id, !s.active)} /></td>
                  </tr>))}</tbody>
              </table></div>
            ) : <Empty>No services in this category.</Empty>}
            <details className="mt-4 text-sm"><summary className="cursor-pointer text-mist hover:text-white">Edit category</summary><ActionForm className="mt-4" submit="Save category" variant="outline" action={saveCategory.bind(null, c.id)}>{fields(c)}</ActionForm></details>
          </Card>
        ))}
        <Card title="Add a category" sub="New categories appear on the menu and booking pages."><ActionForm submit="Add category" variant="outline" resetOnOk action={saveCategory.bind(null, null)}>{fields()}</ActionForm></Card>
      </div>
    </>
  );
}
