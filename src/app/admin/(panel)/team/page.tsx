import type { Metadata } from "next";
import { createAdmin, updateAdmin } from "@/app/actions/admin/session";
import { ActionForm } from "@/components/admin/form";
import { Card, Check, Field, PageTitle, Select } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatKigaliDate, formatKigaliTime } from "@/lib/time";

export const metadata: Metadata = { title: "Team" };
const ROLES = [["STAFF", "Staff: bookings, customers, messages"], ["ADMIN", "Admin: everything except team"], ["OWNER", "Owner: full access"]] as const;

export default async function Team() {
  const me = await requireAdmin("OWNER");
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true } });
  return (
    <>
      <PageTitle title="Team" sub="Give each person their own account." />
      <div className="grid gap-5 lg:grid-cols-2">
        {users.map((u) => (
          <Card key={u.id} title={u.name} sub={`${u.email} · ${u.lastLoginAt ? `Last sign-in ${formatKigaliDate(u.lastLoginAt)}, ${formatKigaliTime(u.lastLoginAt)}` : "Never signed in"}`}>
            {u.id === me.id ? <p className="text-sm text-mist">This is you ({u.role.toLowerCase()}).</p> : (
              <ActionForm resetKey={`${u.role}${u.active}`} action={updateAdmin.bind(null, u.id)} variant="outline">
                <div className="space-y-3"><Select label="Role" name="role" value={u.role} options={ROLES} /><Field label="New password (optional)" name="password" type="password" autoComplete="new-password" /><Check name="active" label="Can sign in" checked={u.active} /></div>
              </ActionForm>
            )}
          </Card>
        ))}
        <Card title="Add a person">
          <ActionForm resetKey={users.length} action={createAdmin} submit="Create account">
            <div className="space-y-3"><Field label="Name" name="name" required maxLength={120} /><Field label="Email" name="email" type="email" required autoComplete="off" /><Select label="Role" name="role" value="STAFF" options={ROLES} /><Field label="Password" name="password" type="password" required autoComplete="new-password" help="At least 12 characters, with letters and numbers." /></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
