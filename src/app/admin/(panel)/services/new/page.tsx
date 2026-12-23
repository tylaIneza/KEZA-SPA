import type { Metadata } from "next";
import { ServiceForm } from "@/components/admin/service-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "New service" };

export default async function NewService() {
  await requireAdmin("ADMIN");
  const categories = await db.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } });
  return <><PageTitle title="New service" /><ServiceForm s={null} categories={categories} /></>;
}
