import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceForm } from "@/components/admin/service-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditService({ params }: PageProps<"/admin/services/[id]">) {
  await requireAdmin("ADMIN");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [s, categories] = await Promise.all([db.service.findUnique({ where: { id } }), db.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } })]);
  if (!s) notFound();
  return <><PageTitle title={s.nameEn} sub="A new price applies to new bookings only." /><ServiceForm s={s} categories={categories} /></>;
}
