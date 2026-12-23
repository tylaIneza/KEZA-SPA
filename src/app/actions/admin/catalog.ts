"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/form";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { bool, fail, int, ok, str } from "@/lib/form";
import { deleteImage, saveImage } from "@/lib/uploads";

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "item";

async function freeSlug(name: string, taken: (slug: string) => Promise<unknown>) {
  const root = slugify(name);
  for (let i = 1; ; i++) {
    const slug = i === 1 ? root : `${root}-${i}`;
    if (!(await taken(slug))) return slug;
  }
}

export async function saveService(id: number | null, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const nameEn = str(f, "nameEn", 120);
  const priceRwf = int(f, "priceRwf", 1);
  const categoryId = int(f, "categoryId", 1);
  const durRaw = str(f, "durationMinutes");
  const durationMinutes = durRaw ? int(f, "durationMinutes", 5, 600) : null;
  if (!nameEn) return fail("Enter the English name.");
  if (priceRwf == null) return fail("Enter the price as a whole number in RWF.");
  if (durRaw && durationMinutes == null) return fail("Duration must be between 5 and 600 minutes, or empty.");
  if (!categoryId || !(await db.serviceCategory.findUnique({ where: { id: categoryId } }))) return fail("Choose a category.");

  const old = id ? await db.service.findUnique({ where: { id } }) : null;
  if (id && !old) return fail("Service not found.");
  let imageUrl = old?.imageUrl ?? null;
  const file = f.get("image");
  if (file instanceof File && file.size > 0) {
    const up = await saveImage(file, 1600);
    if (!up.ok) return up;
    imageUrl = up.url;
  } else if (bool(f, "removeImage")) imageUrl = null;

  const data = {
    nameEn,
    nameRw: str(f, "nameRw", 120) || nameEn,
    nameFr: str(f, "nameFr", 120) || nameEn,
    descriptionEn: str(f, "descriptionEn"),
    descriptionRw: str(f, "descriptionRw"),
    descriptionFr: str(f, "descriptionFr"),
    priceRwf, categoryId, durationMinutes, imageUrl,
    menuNumber: int(f, "menuNumber", 1, 999),
    sortOrder: int(f, "sortOrder", 0, 9999) ?? 0,
    active: bool(f, "active"),
    featured: bool(f, "featured"),
    homeServiceAvailable: bool(f, "homeServiceAvailable"),
  };
  if (id) await db.service.update({ where: { id }, data });
  else await db.service.create({ data: { ...data, slug: await freeSlug(nameEn, (slug) => db.service.findUnique({ where: { slug } })) } });
  if (old?.imageUrl && old.imageUrl !== imageUrl) await deleteImage(old.imageUrl);
  updateTag(TAGS.services);
  if (!id) redirect("/admin/services");
  return ok("Saved. The website is updated.");
}

export async function toggleService(id: number, active: boolean, _p: ActionState, _f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  await db.service.update({ where: { id }, data: { active } });
  updateTag(TAGS.services);
  return ok(active ? "Now visible." : "Now hidden.");
}

export async function saveCategory(id: number | null, _p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("ADMIN");
  const nameEn = str(f, "nameEn", 120);
  if (!nameEn) return fail("Enter the English name.");
  const data = {
    nameEn, nameRw: str(f, "nameRw", 120) || nameEn, nameFr: str(f, "nameFr", 120) || nameEn,
    sortOrder: int(f, "sortOrder", 0, 9999) ?? 0, active: bool(f, "active"),
  };
  if (id) await db.serviceCategory.update({ where: { id }, data });
  else await db.serviceCategory.create({ data: { ...data, slug: await freeSlug(nameEn, (slug) => db.serviceCategory.findUnique({ where: { slug } })) } });
  updateTag(TAGS.services);
  return ok();
}
