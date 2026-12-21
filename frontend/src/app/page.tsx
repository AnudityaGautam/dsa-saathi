"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Brain, CheckCircle2, Code2, Compass, Cpu, PlayCircle, Sparkles, Terminal } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface DailyChallenge {
  date: string;
  question: {
    id: number;
    slug: string;
    title: string;
    difficulty: string;
    main_topic: string;
    pattern_tags: string[];
    estimated_minutes: number;
  };
}

export default function HomePage() {
  const [daily, setDaily] = useState<DailyChallenge | null>(null);

  useEffect(() => {
    apiFetch<DailyChallenge>("/questions/daily-challenge")
      .then(setDaily)
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 space-y-16">
      {/* Hero */}
      <section className="relative rounded-2xl border border-zinc-800 bg-gradient-to-b from-[#13131F] to-[#0B0B12] p-8 md:p-12 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-violet-600/15 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-cyan-500/10 blur-3xl rounded-full pointer-events-none" />

        <div className="relative max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built for beginners, placement aspirants &amp; problem solvers</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            DSA, Finally Made <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">Understandable.</span>
          </h1>
          <p className="text-zinc-300 text-base md:text-lg leading-relaxed">
            Stop memorizing solutions you forget in a week. DSA Saathi teaches you <strong>how to think</strong>,{" "}
            <strong>how to spot the pattern</strong>, <strong>why brute-force fails</strong>, and{" "}
            <strong>how to debug mistakes</strong> with interactive dry runs and SAATHI AI.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/questions"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
            >
              <span>Explore Question Library</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/questions/pair-sum-indices?tab=understand"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-100 text-sm font-medium transition-colors"
            >
              <Brain className="w-4 h-4 text-cyan-400" />
              <span>Try Understand Mode</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-sm font-medium transition-colors"
            >
              <span>Start Free Onboarding</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Daily Challenge */}
      {daily && (
        <section className="rounded-xl border border-zinc-800 bg-[#111119] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Daily DSA Challenge · {daily.date}
            </div>
            <h2 className="text-xl font-semibold text-white">{daily.question.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 capitalize">{daily.question.difficulty.replace("_", " ")}</span>
              <span>{daily.question.main_topic.replace(/-/g, " ")}</span>
              <span>· ~{daily.question.estimated_minutes} min</span>
            </div>
          </div>
          <Link
            href={`/questions/${daily.question.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium shrink-0"
          >
            <span>Solve Today&apos;s Challenge</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      )}

      {/* Core Pillars */}
      <section className="grid md:grid-cols-3 gap-5">
        {[
          {
            icon: Brain,
            title: "11-Stage Understand Mode",
            desc: "Real-life analogy, pattern clues, guiding questions, brute-force to optimal evolution, line-by-line breakdown, and interactive dry runs.",
            color: "text-violet-400",
          },
          {
            icon: Terminal,
            title: "In-Browser Monaco + Isolated Execution",
            desc: "Write C++, Python, or Java with saved drafts per approach, custom input, sample tests, and sandboxed execution verdicts.",
            color: "text-cyan-400",
          },
          {
            icon: Cpu,
            title: "SAATHI AI Personal Mentor",
            desc: "Explains your exact compiler/logic mistake, gives progressive 1–5 hints without spoiling, and generates tricky edge cases.",
            color: "text-emerald-400",
          },
          {
            icon: PlayCircle,
            title: "Interactive Algorithm Visualiser",
            desc: "Step forward, pause, or rewind arrays, stacks, trees, graphs, recursion trees, and DP tables at your own pace.",
            color: "text-amber-400",
          },
          {
            icon: Compass,
            title: "Recognise the Pattern Library",
            desc: "Learn the 16 reusable algorithmic patterns (Two Pointers, Sliding Window, Monotonic Stack, DSU, DP) with ready templates.",
            color: "text-pink-400",
          },
          {
            icon: CheckCircle2,
            title: "Spaced Revision & Roadmaps",
            desc: "30/60/90/120-day adaptive plans, SM-2 spaced revision scheduling, and transparent placement readiness scoring.",
            color: "text-indigo-400",
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="rounded-xl border border-zinc-800/90 bg-[#101018] p-6 space-y-2.5">
              <Icon className={`w-6 h-6 ${f.color}`} />
              <h3 className="font-semibold text-base text-white">{f.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Quick Demo Credentials */}
      <section className="rounded-xl border border-zinc-800 bg-[#0E0E15] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-white">Want to explore immediately?</div>
          <p className="text-xs text-zinc-400">
            Demo Student: <code className="text-cyan-300">student@dsasaathi.dev</code> /{" "}
            <code className="text-cyan-300">Student@123</code> · Or register your own account in seconds.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-sm font-medium text-white shrink-0"
        >
          <Code2 className="w-4 h-4 text-violet-400" />
          <span>Sign In</span>
        </Link>
      </section>
    </div>
  );
}
