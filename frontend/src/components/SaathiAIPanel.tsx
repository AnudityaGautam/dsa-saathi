"use client";

import React, { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SaathiAIPanelProps {
  questionId: number;
  language: string;
  code: string;
  executionStatus: string;
  stderr: string;
  stdout: string;
  onAIAssisted?: () => void;
}

const QUICK_ACTIONS = [
  { id: "hint", label: "Give me a hint" },
  { id: "explain_mistake", label: "Explain my mistake" },
  { id: "why_approach_wrong", label: "Why is my approach wrong?" },
  { id: "optimise_code", label: "Optimise my code" },
  { id: "generate_edge_cases", label: "Generate edge cases" },
  { id: "explain_beginner", label: "Explain like a beginner" },
  { id: "interview_prep", label: "Interview follow-ups" },
  { id: "compare_approaches", label: "Compare approaches" },
];

export function SaathiAIPanel({
  questionId,
  language,
  code,
  executionStatus,
  stderr,
  stdout,
  onAIAssisted,
}: SaathiAIPanelProps) {
  const [messages, setMessages] = useState<Array<{ role: string; content: string; provider?: string }>>([
    {
      role: "assistant",
      content:
        "Hi! I am **SAATHI AI**, your DSA mentor. Ask me for a progressive hint, why your code failed, edge cases, or interview follow-ups.",
    },
  ]);
  const [input, setInput] = useState("");
  const [hintLevel, setHintLevel] = useState(1);
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState<number | null>(null);

  const sendAction = async (action: string, userMessage = "") => {
    setLoading(true);
    const label = userMessage || QUICK_ACTIONS.find((a) => a.id === action)?.label || action;
    setMessages((m) => [...m, { role: "user", content: label }]);

    try {
      const res = await apiFetch<{ reply: string; provider_used: string; remaining_quota: number }>("/ai/assist", {
        method: "POST",
        body: JSON.stringify({
          question_id: questionId,
          action,
          language,
          code,
          execution_status: executionStatus,
          stderr,
          stdout,
          hint_level: action === "hint" ? hintLevel : 1,
          user_message: userMessage,
        }),
      });
      if (action === "hint") setHintLevel((h) => Math.min(5, h + 1));
      setQuota(res.remaining_quota);
      setMessages((m) => [...m, { role: "assistant", content: res.reply, provider: res.provider_used }]);
      onAIAssisted?.();
    } catch (err: unknown) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Please sign in to use SAATHI AI.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Bot className="w-4 h-4 text-violet-400" />
          <span>SAATHI AI Mentor</span>
        </div>
        {quota !== null && <span className="text-[11px] text-zinc-400">{quota} requests left today</span>}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.id}
            disabled={loading}
            onClick={() => sendAction(a.id)}
            className="px-2.5 py-1 rounded-md bg-zinc-800/90 hover:bg-violet-600/25 border border-zinc-700/80 text-[11px] text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-[260px] max-h-[420px] overflow-y-auto space-y-3 p-3 rounded-xl bg-[#09090E] border border-zinc-800">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
              m.role === "user"
                ? "bg-violet-600/20 border border-violet-500/30 text-violet-100 ml-8"
                : "bg-zinc-900 border border-zinc-800 text-zinc-200 mr-4"
            }`}
          >
            {m.content}
            {m.provider && (
              <div className="mt-1.5 text-[10px] text-zinc-500 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {m.provider}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="text-xs text-zinc-400 animate-pulse">SAATHI AI is thinking...</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || loading) return;
          const msg = input.trim();
          setInput("");
          sendAction("chat", msg);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask SAATHI AI about your code or approach..."
          className="flex-1 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-violet-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
