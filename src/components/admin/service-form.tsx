import Image from "next/image";
import { saveService } from "@/app/actions/admin/catalog";
import type { Service, ServiceCategory } from "@/generated/prisma/client";
import { ActionForm } from "./form";
import { Card, Check, Field, Select } from "./ui";

export function ServiceForm({ s, categories }: { s: Service | null; categories: ServiceCategory[] }) {
  return (
    <ActionForm resetKey={s?.updatedAt.toISOString()} action={saveService.bind(null, s?.id ?? null)} submit={s ? "Save service" : "Create service"}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Service">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (RWF)" name="priceRwf" type="number" min={1} value={s?.priceRwf} required />
            <Field label="Duration (minutes)" name="durationMinutes" type="number" min={5} max={600} value={s?.durationMinutes} help="Empty = not shown; the default is used for booking." />
            <Select label="Category" name="categoryId" value={s?.categoryId} options={categories.map((c) => [c.id, c.nameEn])} />
            <Field label="Number on menu" name="menuNumber" type="number" min={1} max={999} value={s?.menuNumber} />
            <Field label="Order in list" name="sortOrder" type="number" min={0} max={9999} value={s?.sortOrder ?? 99} />
          </div>
          <div className="mt-5 space-y-3">
            <Check name="active" label="Show on the website" checked={s?.active ?? true} />
            <Check name="featured" label="Feature on the homepage" checked={s?.featured} />
            <Check name="homeServiceAvailable" label="Available for home service" checked={s?.homeServiceAvailable ?? true} />
          </div>
        </Card>
        <Card title="Photo">
          {s?.imageUrl && <Image src={s.imageUrl} alt="" width={480} height={300} className="mb-4 aspect-[16/10] w-full max-w-xs rounded-lg object-cover" />}
          <Field label="Upload a photo (JPG, PNG, WebP or AVIF, up to 8 MB)" name="image" type="file" />
          {s?.imageUrl && <div className="mt-3"><Check name="removeImage" label="Remove the current photo" /></div>}
        </Card>
        {([["En", "English"], ["Rw", "Kinyarwanda"], ["Fr", "French"]] as const).map(([k, l]) => (
          <Card key={k} title={l}>
            <div className="space-y-3">
              <Field label="Name" name={`name${k}`} value={s?.[`name${k}`]} maxLength={120} required={k === "En"} />
              <Field label="Description" name={`description${k}`} value={s?.[`description${k}`]} rows={4} />
            </div>
          </Card>
        ))}
      </div>
    </ActionForm>
  );
}
