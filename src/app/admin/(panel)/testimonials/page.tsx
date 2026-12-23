import type { Metadata } from "next";
import { deleteTestimonial, saveTestimonial } from "@/app/actions/admin/site";
import { ActionForm } from "@/components/admin/form";
import { Card, Check, Field, PageTitle, Select } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Reviews" };

export default async function Testimonials() {
  await requireAdmin("ADMIN");
  const rows = await db.testimonial.findMany({ orderBy: { id: "desc" } });
  const fields = (r?: (typeof rows)[number]) => (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Client name" name="name" value={r?.name} required maxLength={120} />
        <Select label="Rating" name="rating" value={r?.rating ?? 5} options={[5, 4, 3, 2, 1].map((n) => [n, `${n} / 5`])} />
        <Select label="Language" name="language" value={r?.language ?? "en"} options={[["en", "English"], ["rw", "Kinyarwanda"], ["fr", "French"]]} />
      </div>
      <Field label="Review" name="text" rows={3} value={r?.text} required maxLength={1500} />
      <Check name="published" label="Show on the website" checked={r?.published} />
    </div>
  );
  return (
    <>
      <PageTitle title="Reviews" sub="Add only real reviews, with the client's permission." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Add a review"><ActionForm resetKey={rows.length} action={saveTestimonial.bind(null, null)} submit="Add review">{fields()}</ActionForm></Card>
        {rows.map((r) => (
          <Card key={r.id} title={r.name}>
            <ActionForm action={saveTestimonial.bind(null, r.id)} submit="Save" variant="outline">{fields(r)}</ActionForm>
            <ActionForm className="mt-3" compact variant="plain" submit="Delete" confirm="Delete this review?" action={deleteTestimonial.bind(null, r.id)} />
          </Card>
        ))}
      </div>
    </>
  );
}
