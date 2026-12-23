import type { Metadata } from "next";
import Image from "next/image";
import { addPhoto, deletePhoto, movePhoto, savePhoto } from "@/app/actions/admin/site";
import { ActionForm } from "@/components/admin/form";
import { Card, Check, Empty, Field, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Gallery" };

export default async function Gallery() {
  await requireAdmin("ADMIN");
  const photos = await db.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const captions = (p?: (typeof photos)[number]) => (
    <div className="space-y-3">
      <Field label="Description (English)" name="captionEn" value={p?.captionEn} maxLength={255} />
      <Field label="Description (Kinyarwanda)" name="captionRw" value={p?.captionRw} maxLength={255} />
      <Field label="Description (French)" name="captionFr" value={p?.captionFr} maxLength={255} />
      <Check name="featured" label="Show on the homepage" checked={p?.featured} />
    </div>
  );
  return (
    <>
      <PageTitle title="Gallery" sub="The homepage shows up to 6 photos. Use only photos you have the right to publish." />
      <Card title="Add a photo" className="mb-5 max-w-xl">
        <ActionForm resetKey={photos.length} action={addPhoto} submit="Upload photo">
          <div className="mb-3"><Field label="Photo (JPG, PNG, WebP or AVIF, up to 8 MB)" name="photo" type="file" required /></div>
          {captions()}
        </ActionForm>
      </Card>
      {!photos.length && <Card><Empty>No photos yet. The homepage gallery appears after your first upload.</Empty></Card>}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {photos.map((p, i) => (
          <Card key={p.id}>
            <Image src={p.url} alt={p.captionEn ?? "Gallery photo"} width={600} height={450} className="mb-4 aspect-[4/3] w-full rounded-lg object-cover" />
            <ActionForm action={savePhoto.bind(null, p.id)} submit="Save" variant="outline">{captions(p)}</ActionForm>
            <div className="mt-4 flex flex-wrap gap-x-4 border-t border-line pt-3">
              {i > 0 && <ActionForm compact variant="plain" submit="← Earlier" action={movePhoto.bind(null, p.id, -1)} />}
              {i < photos.length - 1 && <ActionForm compact variant="plain" submit="Later →" action={movePhoto.bind(null, p.id, 1)} />}
              <ActionForm compact variant="danger" submit="Delete" confirm="Delete this photo permanently?" action={deletePhoto.bind(null, p.id)} />
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
