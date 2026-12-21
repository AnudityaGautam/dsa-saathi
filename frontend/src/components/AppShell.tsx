"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Brain,
  Code2,
  Compass,
  Flame,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Timer,
  X,
  PlayCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/questions", label: "Questions", icon: Code2 },
  { href: "/questions/pair-sum-indices?tab=understand", label: "Understand Mode", icon: Brain },
  { href: "/visualiser", label: "Visualiser", icon: PlayCircle },
  { href: "/patterns", label: "Pattern Library", icon: Compass },
  { href: "/roadmaps", label: "Roadmaps", icon: BookOpen },
  { href: "/revision", label: "Revision", icon: RefreshCw },
  { href: "/mock-interviews", label: "Mock Interviews", icon: Timer },
  { href: "/questions?bookmarked=true", label: "Bookmarks", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, theme, toggleTheme, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = theme === "dark";

  return (
    <div className={`min-h-screen flex ${isDark ? "bg-[#09090E] text-zinc-100" : "bg-zinc-50 text-zinc-900"}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r ${
          isDark ? "bg-[#0E0E16] border-zinc-800/80" : "bg-white border-zinc-200"
        }`}
      >
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-zinc-800/60">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-violet-500/20">
            DS
          </div>
          <div>
            <div className="font-semibold text-sm tracking-tight">DSA Saathi</div>
            <div className="text-[11px] text-zinc-400">Understand, don&apos;t mug up</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const baseHref = item.href.split("?")[0];
            const active = pathname === baseHref || (baseHref !== "/" && pathname.startsWith(baseHref) && !item.href.includes("?"));
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-violet-600/15 text-violet-400 border border-violet-500/25"
                    : isDark
                    ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
                    : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>Admin Panel</span>
            </Link>
          )}
        </nav>

        <div className={`p-3 border-t ${isDark ? "border-zinc-800/80" : "border-zinc-200"} space-y-2`}>
          <div className="flex items-center justify-between px-2">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? "Light mode" : "Dark mode"}</span>
            </button>
            {user?.profile && (
              <span className="flex items-center gap-1 text-xs text-amber-400 font-medium">
                <Flame className="w-3.5 h-3.5" /> {user.profile.current_streak}d
              </span>
            )}
          </div>

          {user ? (
            <div className={`flex items-center justify-between p-2 rounded-lg ${isDark ? "bg-zinc-900/80" : "bg-zinc-100"}`}>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{user.full_name}</div>
                <div className="text-[11px] text-zinc-400 truncate">@{user.username}</div>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
                className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link
                href="/login"
                className="flex-1 text-center py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={`flex-1 text-center py-1.5 rounded-lg text-xs font-medium border ${
                  isDark ? "border-zinc-700 hover:bg-zinc-800" : "border-zinc-300 hover:bg-zinc-100"
                }`}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`lg:hidden h-14 px-4 flex items-center justify-between border-b ${
            isDark ? "bg-[#0E0E16] border-zinc-800" : "bg-white border-zinc-200"
          }`}
        >
          <Link href="/" className="flex items-center gap-2 font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span>DSA Saathi</span>
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="p-2 text-zinc-400" aria-label="Toggle theme">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2" aria-label="Menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className={`lg:hidden border-b p-3 space-y-1 ${isDark ? "bg-[#0E0E16] border-zinc-800" : "bg-white border-zinc-200"}`}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800/60"
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
