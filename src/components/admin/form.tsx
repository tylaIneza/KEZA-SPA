"use client";

import { Fragment, startTransition, useActionState, useState, type ReactNode } from "react";

export type ActionState = { ok: boolean; message: string } | null;
export type AdminAction = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** Form bound to a server action. Keeps what was typed (no automatic reset) and shows the result beside the button. */
export function ActionForm({
  action, children, submit = "Save changes", className = "", variant = "gold", confirm, compact = false, resetOnOk = false, resetKey,
}: {
  action: AdminAction;
  children?: ReactNode;
  submit?: ReactNode;
  className?: string;
  variant?: "gold" | "outline" | "danger" | "plain";
  /** When set, a second click is required before anything happens. */
  confirm?: string;
  compact?: boolean;
  resetOnOk?: boolean;
  /** Change this to reload the fields with fresh values while keeping the result message. */
  resetKey?: string | number | null;
}) {
  const [state, run, pending] = useActionState(action, null);
  const [armed, setArmed] = useState(false);
  const btn = { gold: "a-btn-gold", outline: "a-btn", danger: "a-btn-danger", plain: "a-btn-plain" }[variant];
  return (
    <form
      action={run}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !armed) return setArmed(true);
        setArmed(false);
        const form = e.currentTarget;
        const data = new FormData(form);
        startTransition(() => run(data));
        if (resetOnOk) form.reset();
      }}
    >
      <Fragment key={resetKey ?? ""}>{children}</Fragment>
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "" : "mt-5"}`}>
        {armed && <span className="text-sm text-neutral-200">{confirm}</span>}
        <button type="submit" disabled={pending} className={btn}>{pending ? "Working…" : armed ? "Yes, continue" : submit}</button>
        {armed && <button type="button" className="a-btn-plain" onClick={() => setArmed(false)}>No, go back</button>}
        {state && !pending && !armed && (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-300" : "text-red-300"}`}>{state.ok ? "✓" : "⚠"} {state.message}</p>
        )}
      </div>
    </form>
  );
}
