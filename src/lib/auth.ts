import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "./db";
import type { AdminRole } from "@/generated/prisma/client";

export const SESSION_COOKIE = "keza_admin";
const SESSION_HOURS = 12;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

let dummyHash: string | undefined;
const sha256 =(s: string) => createHash("sha256").update(s).digest("hex");

export async function clientIp(): Promise<string> {
  const h = await headers();
  // Behind Nginx, set `proxy_set_header X-Real-IP $remote_addr;` (see DEPLOYMENT.md)
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function ipHash(): Promise<string> {
  return sha256(`${process.env.SESSION_SECRET ?? ""}:${await clientIp()}`).slice(0, 32);
}

export type LoginResult = { ok: true } | { ok: false; error: "invalid" | "locked" };

export async function login(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const user = await db.adminUser.findUnique({ where: { email } });
  // Constant work whether or not the user exists, to avoid revealing which emails are valid
  dummyHash ??= await bcrypt.hash(randomBytes(16).toString("hex"), 12);
  const hash = user?.passwordHash ?? dummyHash;
  const valid = await bcrypt.compare(password, hash);

  if (!user || !user.active) return { ok: false, error: "invalid" };
  if (user.lockedUntil && user.lockedUntil > new Date()) return { ok: false, error: "locked" };

  if (!valid) {
    const failed = user.failedLogins + 1;
    await db.adminUser.update({
      where: { id: user.id },
      data: {
        failedLogins: failed >= MAX_FAILED ? 0 : failed,
        lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    return { ok: false, error: failed >= MAX_FAILED ? "locked" : "invalid" };
  }

  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  // Update the user first: locking the parent row before inserting the child avoids deadlocks between sign-ins
  await db.$transaction([
    db.adminUser.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } }),
    db.adminSession.create({
      data: {
        id: sha256(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_HOURS * 3_600_000),
        ipHash: await ipHash(),
        userAgent: h.get("user-agent")?.slice(0, 255) ?? null,
      },
    }),
  ]);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return { ok: true };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type AdminUserInfo = { id: string; name: string; email: string; role: AdminRole };

export async function getAdmin(): Promise<AdminUserInfo | null> {
  await connection(); // never prerender or prefetch signed-in content; it is always rendered for a real request
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db.adminSession.findUnique({
    where: { id: sha256(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  if (Date.now() - session.lastUsedAt.getTime() > 5 * 60_000) {
    await db.adminSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } });
  }
  const { id, name, email, role } = session.user;
  return { id, name, email, role };
}

const rank: Record<AdminRole, number> = { STAFF: 1, ADMIN: 2, OWNER: 3 };

/** Use in every admin page and server action. Redirects to the login page if not signed in. */
export async function requireAdmin(minRole: AdminRole = "STAFF"): Promise<AdminUserInfo> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (rank[admin.role] < rank[minRole]) redirect("/admin?denied=1");
  return admin;
}

export function hasRole(admin: AdminUserInfo, minRole: AdminRole) {
  return rank[admin.role] >= rank[minRole];
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export function passwordProblem(pw: string): string | null {
  if (pw.length < 12) return "Password must be at least 12 characters.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Password must contain letters and numbers.";
  return null;
}
