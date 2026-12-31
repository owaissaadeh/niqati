"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;
/**
 * نموذج موحّد بيعرض الخطأ أو النجاح. بنبعث من onSubmit لأن React بيفرّغ النموذج بعد action،
 * والمستخدم ما لازم يخسر اللي كتبه إذا طلع خطأ.
 */
export function Form({ action, submit, children, className = "form", confirmText, btn = "btn", clear }: { action: Action; submit: string; children: React.ReactNode; className?: string; confirmText?: string; btn?: string; clear?: boolean }) {
  const [state, run, busy] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (clear && state?.ok) ref.current?.reset(); }, [state, clear]);
  return (
    <form
      ref={ref}
      action={run}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || (confirmText && !confirm(confirmText))) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
    >
      {children}
      {state?.error && <p className="msg bad" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg ok" role="status">{state.ok}</p>}
      <button className={btn} disabled={busy}>{busy ? "لحظة…" : submit}</button>
    </form>
  );
}
export function ConfirmButton({ action, text, children, className = "btn danger sm" }: { action: () => Promise<void>; text: string; children: React.ReactNode; className?: string }) {
  return <form action={action} onSubmit={(e) => { if (!confirm(text)) e.preventDefault(); }}><button className={className}>{children}</button></form>;
}
