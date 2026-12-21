"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Flame,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const TOP_NAV = [
  { href: "/questions", label: "Problems" },
  { href: "/patterns", label: "Explore Patterns" },
  { href: "/roadmaps", label: "Study Plan" },
  { href: "/mock-interviews", label: "Interview" },
  { href: "/visualiser", label: "Visualiser" },
  { href: "/revision", label: "Revision" },
  { href: "/dashboard", label: "Progress" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, theme, toggleTheme, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = theme === "dark";
  const isWorkspace = pathname.startsWith("/questions/") && pathname !== "/questions";

  return (
    <div className={`min-h-screen flex flex-col ${isDark ? "bg-[#121212] text-zinc-100" : "bg-zinc-50 text-zinc-900"}`}>
      {!isWorkspace && (
        <header
          className={`sticky top-0 z-40 h-12 px-4 lg:px-8 border-b flex items-center justify-between gap-4 ${
            isDark ? "bg-[#1A1A1A] border-zinc-800" : "bg-white border-zinc-200"
          }`}
        >
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 font-bold text-sm tracking-tight">
              <span className="w-6 h-6 rounded-md bg-[#FFA116] text-black flex items-center justify-center font-extrabold text-xs">
                DS
              </span>
              <span className={isDark ? "text-white" : "text-zinc-900"}>DSA Saathi</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {TOP_NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? isDark
                          ? "text-white bg-zinc-800"
                          : "text-zinc-900 bg-zinc-100"
                        : isDark
                        ? "text-zinc-400 hover:text-zinc-100"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 ${
                    pathname.startsWith("/admin")
                      ? "text-[#FFA116] bg-zinc-800"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user?.profile && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#FFA116]">
                <Flame className="w-3.5 h-3.5" />
                {user.profile.current_streak}
              </span>
            )}

            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/settings"
                  className="px-2.5 py-1 rounded-md bg-zinc-800/80 hover:bg-zinc-800 text-xs font-medium text-zinc-200"
                >
                  @{user.username}
                </Link>
                <button
                  onClick={() => {
                    logout();
                    router.push("/login");
                  }}
                  className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 text-xs">
                <Link href="/register" className="text-zinc-400 hover:text-white px-2 py-1">
                  Register
                </Link>
                <span className="text-zinc-700">or</span>
                <Link
                  href="/login"
                  className="px-3 py-1 rounded-md bg-[#FFA116] hover:bg-amber-400 text-black font-semibold"
                >
                  Sign in
                </Link>
              </div>
            )}

            <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-1.5" aria-label="Menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>
      )}

      {mobileOpen && !isWorkspace && (
        <div className={`md:hidden border-b p-3 space-y-1 ${isDark ? "bg-[#1A1A1A] border-zinc-800" : "bg-white border-zinc-200"}`}>
          {TOP_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              {item.label}
            </Link>
          ))}
          {!user && (
            <div className="pt-2 flex gap-2">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-1.5 rounded bg-[#FFA116] text-black text-xs font-semibold">
                Sign in
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-1.5 rounded border border-zinc-700 text-xs">
                Register
              </Link>
            </div>
          )}
        </div>
      )}

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
