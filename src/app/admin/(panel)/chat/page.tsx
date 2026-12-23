import type { Metadata } from "next";
import { ChatInbox } from "@/components/admin/chat";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Live chat" };

export default async function ChatPage() {
  await requireAdmin();
  return <><PageTitle title="Live chat" sub="Keep the admin open to hear a sound when a client writes." /><ChatInbox /></>;
}
