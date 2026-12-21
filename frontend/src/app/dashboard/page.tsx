"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Crown, Flame, Lock, RefreshCw, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface DashboardData {
  stats: {
    total_questions: number;
    total_attempted: number;
    total_solved: number;
    independent_solves: number;
    ai_assisted_solves: number;
    due_revisions: number;
    bookmarks_count: number;
    accuracy: number;
    current_streak: number;
    longest_streak: number;
    total_practice_minutes: number;
  };
  difficulty_progress: Record<string, { solved: number; total: number }>;
  topic_mastery: Array<{ slug: string; name: string; solved_count: number; mastery_score: number }>;
  readiness: {
    total_score: number;
    explanation: string;
    breakdown: Record<string, { score: number; max: number }>;
  };
  recent_questions: Array<{ id: number; slug: string; title: string; difficulty: string; status: string }>;
  achievements?: Array<{
    slug: string;
    title: string;
    description: string;
    icon: string;
    earned: boolean;
    earned_at: string | null;
    progress: number;
    target: number;
  }>;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    if (user) {
      apiFetch<DashboardData>("/dashboard").then(setData).catch(() => {});
    }
  }, [user]);

  if (authLoading) return <div className="p-8 text-sm text-zinc-400">Loading...</div>;
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Sign in to view your Dashboard</h1>
        <p className="text-sm text-zinc-400">Track topic mastery, streaks, spaced revisions, and placement readiness.</p>
        <Link href="/login" className="inline-block px-5 py-2.5 rounded-lg bg-violet-600 text-white text-sm font-semibold">
          Sign in
        </Link>
      </div>
    );
  }

  if (!data) return <div className="p-8 text-sm text-zinc-400">Loading analytics...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {user.full_name}</h1>
          <p className="text-sm text-zinc-400">
            Goal: <span className="capitalize text-zinc-200">{user.profile?.learning_goal?.replace(/_/g, " ")}</span> ·{" "}
            Level: <span className="capitalize text-zinc-200">{user.profile?.experience_level?.replace(/_/g, " ")}</span>
          </p>
        </div>
        <Link href="/questions" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold self-start">
          Practice Next Question
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-4 space-y-1">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Solved</div>
          <div className="text-2xl font-bold text-white">{data.stats.total_solved} <span className="text-xs text-zinc-500 font-normal">/ {data.stats.total_questions}</span></div>
          <div className="text-[11px] text-zinc-400">{data.stats.independent_solves} independent · {data.stats.ai_assisted_solves} AI-assisted</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-4 space-y-1">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 text-amber-400" /> Current Streak</div>
          <div className="text-2xl font-bold text-white">{data.stats.current_streak} days</div>
          <div className="text-[11px] text-zinc-400">Longest: {data.stats.longest_streak} days</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-4 space-y-1">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5 text-cyan-400" /> Revisions Due</div>
          <div className="text-2xl font-bold text-white">{data.stats.due_revisions}</div>
          <Link href="/revision" className="text-[11px] text-cyan-400 hover:underline">Open Revision Queue →</Link>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-4 space-y-1">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5"><Target className="w-3.5 h-3.5 text-violet-400" /> Placement Readiness</div>
          <div className="text-2xl font-bold text-white">{data.readiness.total_score}%</div>
          <div className="text-[11px] text-zinc-400">Accuracy: {data.stats.accuracy}%</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5 space-y-4">
          <h2 className="font-semibold text-white text-sm">Difficulty Progression</h2>
          <div className="space-y-3">
            {Object.entries(data.difficulty_progress).map(([diff, val]) => {
              const pct = val.total > 0 ? Math.round((val.solved / val.total) * 100) : 0;
              return (
                <div key={diff} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize text-zinc-300">{diff.replace("_", " ")}</span>
                    <span className="text-zinc-400">{val.solved} / {val.total}</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-white text-sm flex items-center gap-2"><Award className="w-4 h-4 text-violet-400" /> Readiness Breakdown</h2>
            <span className="text-xs font-bold text-violet-300">{data.readiness.total_score} / 100</span>
          </div>
          <p className="text-xs text-zinc-400">{data.readiness.explanation}</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(data.readiness.breakdown).map(([k, v]) => (
              <div key={k} className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex justify-between">
                <span className="capitalize text-zinc-300">{k.replace(/_/g, " ")}</span>
                <span className="text-cyan-300 font-semibold">{v.score}/{v.max}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white text-sm flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#FFA116]" />
            <span>Milestone Badges &amp; Achievements</span>
          </h2>
          <span className="text-xs text-zinc-400">
            {(data.achievements || []).filter((a) => a.earned).length} / {(data.achievements || []).length} Unlocked
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(data.achievements || []).map((ach) => {
            const pct = Math.min(100, Math.round((ach.progress / Math.max(1, ach.target)) * 100));
            const Icon =
              ach.icon === "crown" ? Crown : ach.icon === "trophy" ? Trophy : ach.icon === "zap" ? Zap : ach.icon === "flame" ? Flame : ach.icon === "sparkles" ? Sparkles : Award;
            return (
              <div
                key={ach.slug}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  ach.earned
                    ? "bg-[#FFA116]/10 border-[#FFA116]/40 text-white"
                    : "bg-zinc-900/60 border-zinc-800 text-zinc-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-5 h-5 ${ach.earned ? "text-[#FFA116]" : "text-zinc-600"}`} />
                  {ach.earned ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                      Unlocked
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-zinc-600" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">{ach.title}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{ach.description}</div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span>Progress</span>
                    <span>{ach.progress} / {ach.target}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full ${ach.earned ? "bg-[#FFA116]" : "bg-violet-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5 space-y-4">
        <h2 className="font-semibold text-white text-sm">Topic Mastery (%)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.topic_mastery}>
              <XAxis dataKey="name" stroke="#71717a" fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis stroke="#71717a" fontSize={11} domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: "#111118", borderColor: "#27272a", fontSize: 12 }} />
              <Bar dataKey="mastery_score" fill="#7c3aed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
