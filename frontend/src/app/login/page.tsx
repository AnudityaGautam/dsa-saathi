"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, setToken } from "@/lib/api";

export default function LoginPage() {
  const { login, refreshUser } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "otp">("password");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [gmail, setGmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [info, setInfo] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(identifier, password);
      if (user.profile && !user.profile.onboarding_completed) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await apiFetch<{ sent: boolean; message: string; dev_code?: string }>("/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ email: gmail }),
      });
      if (res.sent) {
        setOtpSent(true);
        setInfo(res.message);
      } else {
        setOtpSent(Boolean(res.dev_code));
        setInfo(res.dev_code ? `${res.message} (Dev code: ${res.dev_code})` : res.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: { profile?: { onboarding_completed: boolean } } }>(
        "/auth/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({ email: gmail, code: otpCode }),
        }
      );
      setToken(res.access_token);
      await refreshUser();
      if (res.user?.profile && !res.user.profile.onboarding_completed) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#18181F] p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white">Sign in to DSA Saathi</h1>
          <p className="text-sm text-zinc-400">Use your password or a 6-digit Gmail verification code.</p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => { setMode("password"); setError(""); setInfo(""); }}
            className={`py-2 rounded-md cursor-pointer ${mode === "password" ? "bg-zinc-800 text-white" : "text-zinc-400"}`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => { setMode("otp"); setError(""); setInfo(""); }}
            className={`py-2 rounded-md cursor-pointer ${mode === "otp" ? "bg-zinc-800 text-white" : "text-zinc-400"}`}
          >
            Gmail Code (OTP)
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-xs">
            {info}
          </div>
        )}

        {mode === "password" ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email or Username</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="student@dsasaathi.dev"
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white focus:outline-none focus:border-[#FFA116]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white focus:outline-none focus:border-[#FFA116]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#FFA116] hover:bg-amber-400 disabled:opacity-50 text-black font-semibold text-sm cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Gmail / Email Address</label>
              <input
                type="email"
                required
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white focus:outline-none focus:border-[#FFA116]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#FFA116] hover:bg-amber-400 disabled:opacity-50 text-black font-semibold text-sm cursor-pointer"
            >
              {loading ? "Sending code..." : "Send 6-Digit Gmail Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">6-Digit Code sent to {gmail}</label>
              <input
                type="text"
                required
                maxLength={6}
                minLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-center tracking-widest font-mono text-lg text-white focus:outline-none focus:border-[#FFA116]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify Code & Sign In"}
            </button>
            <button
              type="button"
              onClick={() => setOtpSent(false)}
              className="w-full text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Use a different email
            </button>
          </form>
        )}

        <div className="text-xs text-zinc-400 text-center">
          New to DSA Saathi?{" "}
          <Link href="/register" className="text-[#FFA116] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
