import type { Metadata } from "next";
import { changePassword } from "@/app/actions/admin/session";
import { ActionForm } from "@/components/admin/form";
import { Card, Field, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "My password" };

export default async function Account() {
  const me = await requireAdmin();
  return (
    <>
      <PageTitle title="My password" sub={me.email} />
      <Card className="max-w-md">
        <ActionForm action={changePassword} submit="Change password">
          <div className="space-y-3">
            <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
            <Field label="New password" name="next" type="password" required autoComplete="new-password" help="At least 12 characters, with letters and numbers." />
            <Field label="Repeat new password" name="repeat" type="password" required autoComplete="new-password" />
          </div>
        </ActionForm>
        <p className="mt-4 text-xs text-mist">You will be signed out on every device and asked to sign in again.</p>
      </Card>
    </>
  );
}
