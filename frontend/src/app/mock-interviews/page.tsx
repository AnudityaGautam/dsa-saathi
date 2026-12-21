"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Timer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface MockSession {
  id: number;
  duration_minutes: number;
  questions: Array<{ id: number; slug: string; title: string; difficulty: string; main_topic: string }>;
}

interface MockHistoryItem {
  id: number;
  duration_minutes: number;
  status: string;
  score: number;
  feedback: Record<string, string>;
  started_at: string;
}

export default function MockInterviewsPage() {
  const { user } = useAuth();
  const [duration, setDuration] = useState(45);
  const [difficulty, setDifficulty] = useState("medium");
  const [active, setActive] = useState<MockSession | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [notes, setNotes] = useState({ understanding_notes: "", approach_notes: "", complexity_notes: "" });
  const [result, setResult] = useState<{ score: number; feedback: Record<string, string> } | null>(null);
  const [history, setHistory] = useState<MockHistoryItem[]>([]);

  useEffect(() => {
    if (user) {
      apiFetch<MockHistoryItem[]>("/mock-interviews").then(setHistory).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!active || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [active, secondsLeft]);

  const startMock = async () => {
    setResult(null);
    const res = await apiFetch<MockSession>("/mock-interviews/start", {
      method: "POST",
      body: JSON.stringify({ duration_minutes: duration, topic_filter: "mixed", difficulty_filter: difficulty }),
    });
    setActive(res);
    setSecondsLeft(res.duration_minutes * 60);
  };

  const finishMock = async () => {
    if (!active) return;
    const res = await apiFetch<{ score: number; feedback: Record<string, string> }>(`/mock-interviews/${active.id}/finish`, {
      method: "POST",
      body: JSON.stringify(notes),
    });
    setResult(res);
    setActive(null);
    apiFetch<MockHistoryItem[]>("/mock-interviews").then(setHistory).catch(() => {});
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold text-white">Mock Coding Interviews</h1>
        <p className="text-sm text-zinc-400">Sign in to start timed 30, 45, or 60-minute mock interviews.</p>
        <Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold">Sign in</Link>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Timer className="w-6 h-6 text-violet-400" />
          <span>Mock Coding Interviews</span>
        </h1>
        <p className="text-sm text-zinc-400">Simulate real placement interviews with timed questions and structured rubric feedback.</p>
      </div>

      {!active && (
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-6 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Duration</label>
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white">
              <option value={30}>30 Minutes (1 Question)</option>
              <option value={45}>45 Minutes (2 Questions)</option>
              <option value={60}>60 Minutes (2 Questions)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
          <button onClick={startMock} className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer">
            Start Mock Interview
          </button>
        </div>
      )}

      {active && (
        <div className="rounded-2xl border border-violet-500/30 bg-[#10101A] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="text-lg font-bold text-white">Active Interview Session</div>
            <div className="px-4 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 font-mono text-lg text-cyan-400">
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-400 uppercase">Assigned Problems (Open in new tab to code &amp; submit)</div>
            <div className="grid sm:grid-cols-2 gap-3">
              {active.questions.map((q) => (
                <Link
                  key={q.id}
                  href={`/questions/${q.slug}`}
                  target="_blank"
                  className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-violet-500/40"
                >
                  <div className="font-semibold text-white">{q.title}</div>
                  <div className="text-xs text-zinc-400 capitalize mt-1">{q.difficulty} · {q.main_topic.replace(/-/g, " ")}</div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <textarea
              rows={3}
              placeholder="Problem understanding & constraints..."
              value={notes.understanding_notes}
              onChange={(e) => setNotes({ ...notes, understanding_notes: e.target.value })}
              className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
            <textarea
              rows={3}
              placeholder="Approach selection & trade-offs..."
              value={notes.approach_notes}
              onChange={(e) => setNotes({ ...notes, approach_notes: e.target.value })}
              className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
            <textarea
              rows={3}
              placeholder="Time & Space complexity analysis..."
              value={notes.complexity_notes}
              onChange={(e) => setNotes({ ...notes, complexity_notes: e.target.value })}
              className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
          </div>

          <button onClick={finishMock} className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer">
            Finish &amp; Generate Feedback
          </button>
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3">
          <div className="text-lg font-bold text-white">Interview Score: {result.score} / 100</div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {Object.entries(result.feedback).map(([k, v]) => (
              <div key={k} className="p-3 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="font-semibold text-cyan-300 capitalize">{k.replace(/_/g, " ")}</div>
                <div className="text-zinc-300 mt-1">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5 space-y-3">
          <h2 className="font-semibold text-white text-sm">Past Mock Interviews</h2>
          <div className="divide-y divide-zinc-800 text-xs">
            {history.map((h) => (
              <div key={h.id} className="py-2.5 flex justify-between">
                <span className="text-zinc-300">{h.duration_minutes}m · {h.status}</span>
                <span className="font-semibold text-violet-300">Score: {h.score}/100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
