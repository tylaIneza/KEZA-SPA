import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/admin/session";
import { ActionForm } from "@/components/admin/form";
import { Field } from "@/components/admin/ui";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export const instant = false; // signed-in state is always checked on the server first

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="hero-bg flex min-h-dvh items-center justify-center p-5">
      <div className="a-card w-full max-w-sm !p-8">
        <Image src="/brand/logo.png" alt="KEZA SPA" width={920} height={444} className="mx-auto h-auto w-44" priority />
        <h1 className="mt-6 text-center font-display text-2xl font-semibold">Admin sign in</h1>
        <ActionForm action={loginAction} submit="Sign in" className="mt-6">
          <div className="space-y-4">
            <Field label="Email" name="email" type="email" required autoComplete="username" />
            <Field label="Password" name="password" type="password" required autoComplete="current-password" />
          </div>
        </ActionForm>
      </div>
    </main>
  );
}
