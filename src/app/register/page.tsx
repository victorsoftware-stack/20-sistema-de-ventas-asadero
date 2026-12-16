"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Flame, Lock, Mail, Phone, User } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useAuth } from "@/components/providers/auth-provider";

export default function RegisterPage() {
  const { t } = useI18n();
  const { setUser } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.cart.validationError);
        return;
      }

      setUser(data.user);
      router.push("/orders");
      router.refresh();
    } catch {
      setErrorMsg(t.cart.validationError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#e2d4c5] bg-white/95 p-7 shadow-xl backdrop-blur-sm dark:border-[#3a2b24] dark:bg-[#1e1714]/95">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#d94e28] to-[#b83214] text-white shadow-lg">
            <Flame className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-rustic text-2xl font-bold">
            {t.auth.registerTitle}
          </h1>
          <p className="mt-1 text-sm text-[#665047] dark:text-[#bba99a]">
            {t.auth.registerSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
              {t.auth.name}
            </label>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7064]" />
              <input
                type="text"
                required
                minLength={2}
                data-testid="register-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
              {t.auth.email}
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7064]" />
              <input
                type="email"
                required
                data-testid="register-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
              {t.auth.phone}
            </label>
            <div className="relative mt-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7064]" />
              <input
                type="tel"
                data-testid="register-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-[#665047] dark:text-[#bba99a]">
              {t.auth.password}
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7064]" />
              <input
                type="password"
                required
                minLength={8}
                data-testid="register-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#e2d4c5] bg-[#fbf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#c8431f] focus:outline-none dark:border-[#3a2b24] dark:bg-[#14100e]"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#665047] dark:text-[#bba99a]">
              {t.auth.passwordHint}
            </p>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            data-testid="register-submit"
            className="w-full rounded-xl bg-[#c8431f] px-4 py-3 text-sm font-bold text-white shadow transition hover:bg-[#b23615] disabled:opacity-50"
          >
            {loading ? t.auth.loading : t.auth.signUp}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#665047] dark:text-[#bba99a]">
          {t.auth.hasAccount}{" "}
          <Link
            href="/login"
            className="font-bold text-[#c8431f] underline dark:text-[#f59e0b]"
          >
            {t.auth.signIn}
          </Link>
        </p>
      </div>
    </div>
  );
}
