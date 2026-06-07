import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";

import { getSupabase } from "@/lib/supabase/client";

export const Route = createFileRoute("/admin_/login")({
  head: () => ({ meta: [{ title: "Admin Login — Zeina" }] }),
  component: LoginPage,
});

// Default seed admin (created by scripts/setup-supabase.mjs). Shown as a hint on
// local/dev; change the password from Supabase before going live.
const DEMO_EMAIL = "admin@zeina.local";
const DEMO_PASSWORD = "zeina2024";

function LoginPage() {
  const navigate = useNavigate({ from: "/admin/login" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Please enter both email and password");
      return;
    }
    setSubmitting(true);
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.session) {
        toast.error(error?.message ?? "Invalid email or password");
        return;
      }
      const role = (data.session.user.app_metadata as { role?: string } | undefined)?.role;
      if (role !== "admin") {
        await supabase.auth.signOut();
        toast.error("This account does not have admin access");
        return;
      }
      toast.success("Welcome back!");
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
            <Lock size={24} className="text-foreground" />
          </div>
          <h1 className="font-serif text-3xl">Admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to access your dashboard</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEmail(DEMO_EMAIL);
            setPassword(DEMO_PASSWORD);
          }}
          className="mt-6 block w-full rounded-md border border-dashed border-border bg-secondary/50 p-3 text-left text-xs transition-colors hover:border-foreground/40"
        >
          <span className="eyebrow block text-[0.6rem]">Demo credentials — click to fill</span>
          <span className="mt-1 block font-mono text-foreground">Email: {DEMO_EMAIL}</span>
          <span className="block font-mono text-foreground">Password: {DEMO_PASSWORD}</span>
        </button>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="eyebrow block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm focus:border-foreground/50 focus:outline-none"
              placeholder="admin@zeina.local"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="eyebrow block">Password</label>
            <div className="relative mt-1">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2.5 pr-10 text-sm focus:border-foreground/50 focus:outline-none"
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-foreground py-2.5 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90 disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Accounts are managed in Supabase. Contact your administrator to add or reset access.
        </p>
      </div>
    </div>
  );
}
