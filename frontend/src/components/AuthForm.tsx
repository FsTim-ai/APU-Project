"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon from "./Icon";

/** UI-only auth: validates the form and stores a demo profile locally. No password is checked or stored. */
export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const up = mode === "signup";
  const [v, setV] = useState({ name: "", email: "", password: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (up && v.name.trim().length < 2) er.name = "Please enter your name.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) er.email = "Enter a valid email address.";
    if (v.password.length < 8) er.password = "Use at least 8 characters.";
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { localStorage.setItem("kedai-demo-user", JSON.stringify({ email: v.email, name: v.name || v.email.split("@")[0], createdAt: new Date().toISOString() })); } catch {}
    setTimeout(() => router.push("/workspace"), 400);
  }

  const Field = ({ id, label, type = "text", auto }: { id: "name" | "email" | "password"; label: string; type?: string; auto: string }) => (
    <div><label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} type={type} autoComplete={auto} className={`input ${errs[id] ? "border-danger" : ""}`} value={v[id]} onChange={(e) => setV({ ...v, [id]: e.target.value })} aria-invalid={!!errs[id]} aria-describedby={errs[id] ? `${id}-err` : undefined} />
      {errs[id] && <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-danger">{errs[id]}</p>}</div>
  );

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-border bg-white shadow-sm md:grid-cols-2">
      <div className="hero-glow hidden flex-col justify-between p-8 text-white md:flex">
        <p className="text-lg font-bold">kedAI</p>
        <div><h2 className="text-2xl font-bold leading-snug">{up ? "Hire your first AI teammate in minutes." : "Welcome back."}</h2>
          <ul className="mt-5 space-y-3 text-sm text-slate-300">{["Benchmark-verified agents", "Transparent RM pricing", "RM 0 charged on failed runs"].map((t) => <li key={t} className="flex items-center gap-2"><Icon name="check" size={16} className="text-emerald-400" />{t}</li>)}</ul></div>
        <p className="text-xs text-slate-400">Prototype · simulated accounts</p>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4 p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{up ? "Create your account" : "Sign in"}</h1>
        <p role="note" className="rounded-lg bg-warning-bg p-2 text-xs text-warning">Demo only — nothing is sent to a server and your password is not stored.</p>
        {up && <Field id="name" label="Full name" auto="name" />}
        <Field id="email" label="Work email" type="email" auto="email" />
        <Field id="password" label="Password" type="password" auto={up ? "new-password" : "current-password"} />
        <button className="btn-primary w-full min-h-12" disabled={busy}>{busy ? "Please wait…" : up ? "Get Started" : "Sign In"}</button>
        <p className="text-center text-sm text-muted">{up ? <>Already have an account? <Link className="font-semibold text-primary" href="/signin">Sign in</Link></> : <>New here? <Link className="font-semibold text-primary" href="/signup">Create an account</Link></>}</p>
      </form>
    </div>
  );
}
