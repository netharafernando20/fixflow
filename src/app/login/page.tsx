
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  setLoading(true);
  setError("");

  try {
    // Authenticate user
    const {
      data: { user },
      error: loginError,
    } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError || !user) {
      throw new Error(loginError?.message || "Login failed.");
    }

    // Retrieve the user's role from profiles
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      throw new Error("Unable to retrieve your account role. Contact your administrator.");
    }

    // Redirect according to role
    const destinations: Record<string, string> = {
      admin: "/dashboard",
      technician: "/technician",
      requester: "/requester",
    };

    const destination = destinations[profile.role];

    if (!destination) {
      await supabase.auth.signOut();
      throw new Error("Invalid account role. Contact your administrator.");
    }

    router.replace(destination);
    router.refresh();

  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Something went wrong."
    );
    setLoading(false);
  }
}


  return (
    <main className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2">

        {/* Left branding section */}
        <section className="bg-[#14263f] text-white p-10 md:p-14 flex flex-col justify-between min-h-[580px]">

          <div>
            <div className="flex items-center gap-3">
              <div className="bg-[#00b8a9] p-3 rounded-xl text-2xl">
                🔧
              </div>
              <div>
                <h1 className="text-2xl font-bold">FixFlow</h1>
                <p className="text-sm text-slate-300">
                  Service Management
                </p>
              </div>
            </div>

            <div className="mt-24">
              <p className="text-[#00c7b5] font-semibold text-sm tracking-widest uppercase">
                Welcome to FixFlow
              </p>

              <h2 className="text-4xl font-bold leading-tight mt-5">
                Manage services.
                <br />
                Simplify operations.
              </h2>

              <p className="text-slate-300 mt-6 leading-7">
                A smarter way to manage maintenance requests,
                coordinate technicians and keep every operation
                running smoothly.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-600 pt-6 text-sm text-slate-400">
            © 2026 FixFlow. All rights reserved.
          </div>
        </section>

        {/* Login form */}
        <section className="p-8 md:p-14 flex flex-col justify-center">

          <div className="max-w-md w-full mx-auto">
            <div className="mb-10">
              <p className="text-[#00a99b] font-semibold text-sm">
                ADMIN & TEAM PORTAL
              </p>

              <h2 className="text-3xl font-bold text-[#14263f] mt-3">
                Welcome back!
              </h2>

              <p className="text-slate-500 mt-2">
                Sign in to access your FixFlow workspace.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email address
                </label>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-[#00b8a9] focus:ring-2 focus:ring-[#00b8a9]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 pr-20 outline-none focus:border-[#00b8a9] focus:ring-2 focus:ring-[#00b8a9]/20"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-3 text-sm text-[#009d91] font-semibold"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center text-sm">
                <label className="flex items-center gap-2 text-slate-600">
                  <input type="checkbox" className="accent-[#00b8a9]" />
                  Remember me
                </label>

                <Link
  href="/auth/reset-password"
  className="text-[#009d91] font-semibold"
>
  Forgot password?
</Link>
              </div>
              {error && (
  <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl text-sm">
    {error}
  </div>
)}

              <button
  type="submit"
  disabled={loading}
  className="w-full bg-[#00a99b] hover:bg-[#008f83] disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors shadow-md"
>
  {loading ? "Signing in..." : "Sign In →"}
</button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-8">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="text-[#009d91] font-semibold"
              >
                Contact your administrator
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
