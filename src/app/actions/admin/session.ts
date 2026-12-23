"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/form";
import { clientIp, hashPassword, login, logout, passwordProblem, requireAdmin, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, isEmail, ok, str } from "@/lib/form";
import { rateLimit } from "@/lib/rate-limit";
import type { AdminRole } from "@/generated/prisma/client";

export async function loginAction(_p: ActionState, f: FormData): Promise<ActionState> {
  if (!rateLimit(`login:${await clientIp()}`, 15, 15 * 60_000)) return fail("Too many attempts. Please wait 15 minutes.");
  const r = await login(str(f, "email", 191), String(f.get("password") ?? "").slice(0, 200));
  if (!r.ok) return fail(r.error === "locked" ? "This account is locked for 15 minutes after too many attempts." : "Incorrect email or password.");
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

export async function changePassword(_p: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  if (!rateLimit(`pw:${me.id}`, 10, 15 * 60_000)) return fail("Too many attempts. Please wait 15 minutes.");
  const user = await db.adminUser.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(String(f.get("current") ?? ""), user.passwordHash))) return fail("Your current password is incorrect.");
  const next = String(f.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return fail(problem);
  if (next !== String(f.get("repeat") ?? "")) return fail("The two new passwords do not match.");
  await db.$transaction([
    db.adminUser.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } }),
    db.adminSession.deleteMany({ where: { userId: me.id } }),
  ]);
  redirect("/admin/login");
}

const roles = ["OWNER", "ADMIN", "STAFF"];

export async function createAdmin(_p: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin("OWNER");
  const email = str(f, "email", 191).toLowerCase();
  const name = str(f, "name", 120);
  const role = str(f, "role");
  const pw = String(f.get("password") ?? "");
  if (!name || !isEmail(email) || !roles.includes(role)) return fail("Enter a name, a valid email and a role.");
  const problem = passwordProblem(pw);
  if (problem) return fail(problem);
  if (await db.adminUser.findUnique({ where: { email } })) return fail("An account with this email already exists.");
  await db.adminUser.create({ data: { email, name, role: role as AdminRole, passwordHash: await hashPassword(pw) } });
  refresh();
  return ok("Account created.");
}

export async function updateAdmin(id: string, _p: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin("OWNER");
  if (id === me.id) return fail("You cannot change your own role or access.");
  const role = str(f, "role");
  if (!roles.includes(role)) return fail("Choose a role.");
  const pw = String(f.get("password") ?? "");
  if (pw) {
    const problem = passwordProblem(pw);
    if (problem) return fail(problem);
  }
  const active = f.get("active") === "on";
  await db.adminUser.update({
    where: { id },
    data: { role: role as AdminRole, active, ...(pw ? { passwordHash: await hashPassword(pw), failedLogins: 0, lockedUntil: null } : {}) },
  });
  if (!active || pw) await db.adminSession.deleteMany({ where: { userId: id } });
  refresh();
  return ok();
}
