"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bookmark, CheckCircle2, Circle, Clock, Search, ShieldCheck, Shuffle } from "lucide-react";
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
  easy: "text-emerald-400",
  medium: "text-amber-400",
  hard: "text-rose-400",
  very_hard: "text-purple-400",
};

function QuestionsContent() {
  const router = useRouter();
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
        page_size: "15",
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

  const pickRandom = () => {
    if (items.length === 0) return;
    const rand = items[Math.floor(Math.random() * items.length)];
    router.push(`/questions/${rand.slug}`);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Problems</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {total} execution-verified problems · Click any problem to code, run tests, or open Understand Mode.
          </p>
        </div>
        <button
          onClick={pickRandom}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold self-start cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Pick One</span>
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => {
            setPage(1);
            setTopic("all");
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 cursor-pointer transition-colors ${
            topic === "all"
              ? "bg-white text-zinc-900"
              : "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          All Topics
        </button>
        {topics.map((t) => (
          <button
            key={t.slug}
            onClick={() => {
              setPage(1);
              setTopic(t.slug);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 cursor-pointer transition-colors ${
              topic === t.slug
                ? "bg-white text-zinc-900"
                : "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {t.name} <span className="opacity-60 ml-1">{t.question_count}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search questions by title or keyword..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <select
          value={difficulty}
          onChange={(e) => {
            setPage(1);
            setDifficulty(e.target.value);
          }}
          className="px-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-xs text-white"
        >
          <option value="all">Difficulty: All</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
          <option value="very_hard">Very Hard</option>
        </select>

        <button
          onClick={() => {
            setPage(1);
            setBookmarkedOnly(!bookmarkedOnly);
          }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
            bookmarkedOnly
              ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
              : "bg-[#101018] border-zinc-800 text-zinc-300 hover:bg-zinc-900"
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Bookmarked</span>
        </button>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#0E0E16] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-3 px-4 w-12">Status</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4 hidden md:table-cell">Topic / Pattern</th>
              <th className="py-3 px-4 w-24">Difficulty</th>
              <th className="py-3 px-4 w-20 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-zinc-400">
                  Loading problems...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-zinc-400">
                  No problems match your filters.
                </td>
              </tr>
            ) : (
              items.map((q, idx) => (
                <tr
                  key={q.id}
                  className={`hover:bg-zinc-800/40 transition-colors ${idx % 2 === 1 ? "bg-zinc-900/25" : ""}`}
                >
                  <td className="py-3 px-4">
                    {q.user_status?.startsWith("solved") ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4 text-zinc-700" />
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Link href={`/questions/${q.slug}`} className="font-medium text-zinc-100 hover:text-cyan-300 flex items-center gap-1.5">
                      <span>{q.id}. {q.title}</span>
                      {q.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-cyan-500 shrink-0" />}
                    </Link>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-300 capitalize">
                        {q.main_topic.replace(/-/g, " ")}
                      </span>
                      {q.pattern_tags.slice(0, 1).map((p) => (
                        <span key={p} className="px-2 py-0.5 rounded bg-violet-500/15 text-violet-300">
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className={`py-3 px-4 font-semibold capitalize ${DIFF_COLORS[q.difficulty] || "text-zinc-300"}`}>
                    {q.difficulty.replace("_", " ")}
                  </td>
                  <td className="py-3 px-4 text-right text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {q.estimated_minutes}m
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            Showing page {page} of {totalPages} ({total} problems)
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
