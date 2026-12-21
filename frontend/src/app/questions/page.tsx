"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, CheckCircle2, Clock, Search, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface QuestionItem {
  id: number;
  slug: string;
  title: string;
  difficulty: string;
  main_topic: string;
  pattern_tags: string[];
  estimated_minutes: number;
  is_verified: boolean;
  user_status: string;
  is_bookmarked: boolean;
}

interface Topic {
  slug: string;
  name: string;
  question_count: number;
}

const DIFF_COLORS: Record<string, string> = {
  easy: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  hard: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  very_hard: "bg-purple-500/15 text-purple-300 border-purple-500/30",
};

function QuestionsContent() {
  const searchParams = useSearchParams();
  const initialBookmarked = searchParams.get("bookmarked") === "true";

  const [items, setItems] = useState<QuestionItem[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [topic, setTopic] = useState("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(initialBookmarked);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "12",
        difficulty,
        topic,
        bookmarked_only: String(bookmarkedOnly),
      });
      if (search.trim()) params.set("search", search.trim());
      const res = await apiFetch<{ items: QuestionItem[]; total: number; total_pages: number }>(
        `/questions?${params.toString()}`
      );
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } finally {
      setLoading(false);
    }
  }, [page, difficulty, topic, search, bookmarkedOnly]);

  useEffect(() => {
    apiFetch<Topic[]>("/topics").then(setTopics).catch(() => {});
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">DSA Question Library</h1>
          <p className="text-sm text-zinc-400">
            {total} verified problems · Every problem includes Understand Mode, multiple approaches &amp; dry runs.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search questions..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-sm text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <select
          value={difficulty}
          onChange={(e) => {
            setPage(1);
            setDifficulty(e.target.value);
          }}
          className="px-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-sm text-white"
        >
          <option value="all">All Difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
          <option value="very_hard">Very Hard</option>
        </select>

        <select
          value={topic}
          onChange={(e) => {
            setPage(1);
            setTopic(e.target.value);
          }}
          className="px-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-sm text-white"
        >
          <option value="all">All Topics</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name} ({t.question_count})
            </option>
          ))}
        </select>

        <button
          onClick={() => {
            setPage(1);
            setBookmarkedOnly(!bookmarkedOnly);
          }}
          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer ${
            bookmarkedOnly
              ? "bg-violet-600/20 border-violet-500/40 text-violet-300"
              : "bg-[#101018] border-zinc-800 text-zinc-300 hover:bg-zinc-900"
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>Bookmarked Only</span>
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-zinc-800 bg-[#0E0E16] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-zinc-400">Loading questions...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-400">No questions match your current filters.</div>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {items.map((q) => (
              <Link
                key={q.id}
                href={`/questions/${q.slug}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-zinc-900/60 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {q.user_status?.startsWith("solved") && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <span className="font-medium text-white text-sm">{q.title}</span>
                    {q.is_verified && (
                      <span title="Execution-verified">
                        <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="capitalize">{q.main_topic.replace(/-/g, " ")}</span>
                    {q.pattern_tags.slice(0, 2).map((p) => (
                      <span key={p} className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="flex items-center gap-1 text-xs text-zinc-400">
                    <Clock className="w-3.5 h-3.5" />
                    {q.estimated_minutes}m
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
                      DIFF_COLORS[q.difficulty] || "bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {q.difficulty.replace("_", " ")}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded border border-zinc-800 disabled:opacity-40 hover:bg-zinc-900 cursor-pointer"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded border border-zinc-800 disabled:opacity-40 hover:bg-zinc-900 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuestionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-400">Loading library...</div>}>
      <QuestionsContent />
    </Suspense>
  );
}
