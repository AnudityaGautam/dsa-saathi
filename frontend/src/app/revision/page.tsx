"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface RevisionItem {
  id: number;
  question_id: number;
  slug: string;
  title: string;
  difficulty: string;
  main_topic: string;
  stage: number;
  interval_days: number;
  next_revision_date: string;
  is_due: boolean;
}

export default function RevisionPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<RevisionItem[]>([]);
  const [dueCount, setDueCount] = useState(0);

  const load = async () => {
    if (!user) return;
    const res = await apiFetch<{ items: RevisionItem[]; due_count: number }>("/revision");
    setItems(res.items);
    setDueCount(res.due_count);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [user]);

  const markReview = async (questionId: number, outcome: string) => {
    await apiFetch("/revision/review", {
      method: "POST",
      body: JSON.stringify({ question_id: questionId, outcome }),
    });
    await load();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold text-white">Spaced Revision Engine</h1>
        <p className="text-sm text-zinc-400">Sign in to manage your spaced repetition schedule.</p>
        <Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <RefreshCw className="w-6 h-6 text-cyan-400" />
          <span>Spaced Revision Queue</span>
        </h1>
        <p className="text-sm text-zinc-400">
          {dueCount} question(s) due today · Intervals adapt automatically based on recall confidence.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-8 text-center text-sm text-zinc-400">
          No questions scheduled yet. Solve a question or confirm understanding in Understand Mode to schedule revisions.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-zinc-800 bg-[#101018] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Link href={`/questions/${item.slug}`} className="font-semibold text-white hover:text-violet-300">
                    {item.title}
                  </Link>
                  {item.is_due && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] font-semibold">
                      Due Now
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Stage {item.stage}/4 · Interval {item.interval_days}d · Next: {item.next_revision_date}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => markReview(item.question_id, "solved_independently")}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-xs text-emerald-300 cursor-pointer"
                >
                  Recalled Cleanly
                </button>
                <button
                  onClick={() => markReview(item.question_id, "needs_revision")}
                  className="px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-xs text-amber-300 cursor-pointer"
                >
                  Needs Revision
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
