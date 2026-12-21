"use client";

import React, { useEffect, useState } from "react";
import { Brain, Check, ChevronLeft, ChevronRight, Lightbulb, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { apiFetch } from "@/lib/api";

export interface Approach {
  id: number;
  order_index: number;
  kind: string;
  title: string;
  intuition: string;
  problem_observation: string;
  reasoning: string;
  algorithm_steps: string[];
  pseudocode: string;
  code: Record<string, string>;
  line_explanations: Record<string, Array<{ line: number; code: string; explanation: string; variable_changes: string; if_removed: string }>>;
  dry_run_steps: Array<{ step: number; description: string; state: Record<string, unknown> }>;
  time_complexity: string;
  time_complexity_detail: Record<string, string>;
  space_complexity: string;
  space_complexity_detail: Record<string, string>;
  pros: string[];
  cons: string[];
  when_to_use: string;
  edge_cases: string[];
}

export interface QuestionDetail {
  id: number;
  slug: string;
  title: string;
  difficulty: string;
  main_topic: string;
  pattern_tags: string[];
  problem_statement: string;
  input_format: string;
  output_format: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation?: string }>;
  time_complexity_target: string;
  space_complexity_target: string;
  understand_mode: {
    analogy?: string;
    beginner_explanation?: string;
    pattern_clues?: string[];
    data_structures_needed?: string[];
    guiding_questions?: string[];
    hints?: string[];
    similar_question_slugs?: string[];
  };
  approaches: Approach[];
}

const COMPLEXITY_DATA = [1, 2, 4, 8, 16, 32].map((n) => ({
  n,
  "O(1)": 1,
  "O(log n)": Math.round(Math.log2(n) * 10) / 10,
  "O(n)": n,
  "O(n log n)": Math.round(n * Math.log2(n) * 10) / 10,
  "O(n^2)": n * n,
}));

export function UnderstandMode({ question }: { question: QuestionDetail }) {
  const [beginnerMode, setBeginnerMode] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);
  const [selectedApproachIdx, setSelectedApproachIdx] = useState(
    Math.max(0, question.approaches.length - 1)
  );
  const [codeLang, setCodeLang] = useState<"python" | "cpp" | "java">("python");
  const [selectedLine, setSelectedLine] = useState<number | null>(null);

  // Interactive Dry Run player
  const approach = question.approaches[selectedApproachIdx] || question.approaches[0];
  const drySteps = approach?.dry_run_steps || [];
  const [dryIdx, setDryIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200);
  const [confirmMsg, setConfirmMsg] = useState("");

  useEffect(() => {
    setDryIdx(0);
    setPlaying(false);
    setSelectedLine(null);
  }, [selectedApproachIdx]);

  useEffect(() => {
    if (!playing || drySteps.length === 0) return;
    const timer = setInterval(() => {
      setDryIdx((prev) => {
        if (prev + 1 >= drySteps.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(timer);
  }, [playing, speedMs, drySteps.length]);

  const handleConfirm = async (outcome: string) => {
    try {
      const res = await apiFetch<{ next_revision_date: string }>("/understand-confirm", {
        method: "POST",
        body: JSON.stringify({ question_id: question.id, outcome }),
      });
      setConfirmMsg(`Saved! Next spaced revision scheduled for ${res.next_revision_date}.`);
    } catch {
      setConfirmMsg("Sign in to save your learning confirmation & revision schedule.");
    }
  };

  const um = question.understand_mode || {};
  const codeLines = (approach?.code?.[codeLang] || "").split("\n");
  const lineNotes = approach?.line_explanations?.[codeLang] || [];

  return (
    <div className="space-y-6 text-sm">
      {/* Stage 1: Understand the Question */}
      <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-400" />
            <span>Stage 1: Understand the Question</span>
          </h3>
          <button
            onClick={() => setBeginnerMode(!beginnerMode)}
            className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
              beginnerMode
                ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-300"
                : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {beginnerMode ? "Beginner Mode: ON" : "Explain like I am a beginner"}
          </button>
        </div>

        {um.analogy && (
          <div className="p-3.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-zinc-200">
            <div className="text-xs font-semibold text-violet-300 mb-1">Real-Life Analogy</div>
            {um.analogy}
          </div>
        )}
        {(beginnerMode || um.beginner_explanation) && (
          <p className="text-zinc-300 leading-relaxed">{um.beginner_explanation}</p>
        )}
      </section>

      {/* Stage 2: Identify the Pattern */}
      <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-3">
        <h3 className="font-semibold text-white">Stage 2: Identify the Pattern</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-semibold text-zinc-400 mb-1">Clues in the Problem</div>
            <ul className="list-disc list-inside text-zinc-300 space-y-1">
              {(um.pattern_clues || []).map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-zinc-400 mb-1">Data Structures &amp; Patterns</div>
            <div className="flex flex-wrap gap-1.5">
              {question.pattern_tags.map((p) => (
                <span key={p} className="px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300 text-xs">
                  {p}
                </span>
              ))}
              {(um.data_structures_needed || []).map((d) => (
                <span key={d} className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-200 text-xs">
                  {d}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stage 3: Think Before Coding */}
      <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-3">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          <span>Stage 3: Think Before Coding</span>
        </h3>
        <ul className="list-disc list-inside text-zinc-300 space-y-1">
          {(um.guiding_questions || []).map((gq, i) => (
            <li key={i}>{gq}</li>
          ))}
        </ul>
        <div className="space-y-2 pt-1">
          {(um.hints || []).slice(0, revealedHints).map((h, i) => (
            <div key={i} className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs">
              {h}
            </div>
          ))}
          {revealedHints < (um.hints || []).length && (
            <button
              onClick={() => setRevealedHints((r) => r + 1)}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-amber-300 cursor-pointer"
            >
              Reveal Next Hint ({revealedHints}/{(um.hints || []).length})
            </button>
          )}
        </div>
      </section>

      {/* Stages 4-6: Multiple Approaches */}
      {approach && (
        <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-white">Stages 4–6: Approach Evolution</h3>
            <div className="flex gap-1.5">
              {question.approaches.map((app, idx) => (
                <button
                  key={app.id}
                  onClick={() => setSelectedApproachIdx(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer capitalize ${
                    idx === selectedApproachIdx
                      ? "bg-violet-600 text-white"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  {app.kind.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-base font-semibold text-violet-300">{approach.title}</div>
            <p className="text-zinc-300"><strong>Intuition:</strong> {approach.intuition}</p>
            <p className="text-zinc-300"><strong>Observation:</strong> {approach.problem_observation}</p>
            <p className="text-zinc-300"><strong>Why it works:</strong> {approach.reasoning}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
              <div className="text-zinc-400">Time Complexity</div>
              <div className="text-emerald-400 font-semibold text-sm">{approach.time_complexity}</div>
              <div className="text-zinc-400 mt-1">{approach.time_complexity_detail?.explanation}</div>
            </div>
            <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
              <div className="text-zinc-400">Space Complexity</div>
              <div className="text-cyan-400 font-semibold text-sm">{approach.space_complexity}</div>
              <div className="text-zinc-400 mt-1">{approach.space_complexity_detail?.explanation}</div>
            </div>
          </div>

          {/* Stage 7: Line-by-Line Explanation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Stage 7: Code &amp; Line-by-Line Breakdown</span>
              <div className="flex gap-1">
                {(["python", "cpp", "java"] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setCodeLang(l)}
                    className={`px-2.5 py-1 rounded text-xs uppercase cursor-pointer ${
                      codeLang === l ? "bg-cyan-600 text-white" : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-[#09090E] border border-zinc-800 p-3 font-mono text-xs overflow-x-auto">
              {codeLines.map((line, i) => {
                const lineNum = i + 1;
                const note = lineNotes.find((n) => n.line === lineNum);
                const isSel = selectedLine === lineNum;
                return (
                  <div
                    key={lineNum}
                    onClick={() => setSelectedLine(isSel ? null : lineNum)}
                    className={`flex gap-3 px-2 py-0.5 rounded cursor-pointer ${
                      isSel ? "bg-violet-600/25" : "hover:bg-zinc-800/50"
                    }`}
                  >
                    <span className="text-zinc-600 w-5 text-right select-none">{lineNum}</span>
                    <span className="text-zinc-200 whitespace-pre">{line}</span>
                    {note && <span className="ml-auto text-violet-400 text-[10px]">note</span>}
                  </div>
                );
              })}
            </div>

            {selectedLine !== null && (
              <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/30 text-xs text-zinc-200">
                {(() => {
                  const note = lineNotes.find((n) => n.line === selectedLine);
                  if (!note) {
                    return `Line ${selectedLine}: "${codeLines[selectedLine - 1]?.trim()}" — executes as part of the ${approach.title} step.`;
                  }
                  return (
                    <div className="space-y-1">
                      <div><strong>Line {selectedLine}:</strong> {note.explanation}</div>
                      <div><strong>Variable changes:</strong> {note.variable_changes}</div>
                      <div><strong>If removed:</strong> {note.if_removed}</div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Stage 8: Interactive Dry Run */}
          {drySteps.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">Stage 8: Interactive Dry Run</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { setPlaying(false); setDryIdx((i) => Math.max(0, i - 1)); }}
                    className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
                    title="Step backward"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPlaying(!playing)}
                    className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs flex items-center gap-1 cursor-pointer"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing ? "Pause" : "Play"}</span>
                  </button>
                  <button
                    onClick={() => { setPlaying(false); setDryIdx((i) => Math.min(drySteps.length - 1, i + 1)); }}
                    className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
                    title="Step forward"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setPlaying(false); setDryIdx(0); }}
                    className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
                    title="Reset"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <select
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs"
                  >
                    <option value={1800}>0.7x</option>
                    <option value={1200}>1x</option>
                    <option value={600}>2x</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#09090E] border border-zinc-800 space-y-2">
                <div className="text-xs text-cyan-400 font-semibold">
                  Step {dryIdx + 1} of {drySteps.length}
                </div>
                <div className="text-zinc-200">{drySteps[dryIdx]?.description}</div>
                <pre className="text-xs text-emerald-300 bg-zinc-900/80 p-2.5 rounded overflow-x-auto">
                  {JSON.stringify(drySteps[dryIdx]?.state, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Stage 9: Complexity Growth Visualisation */}
      <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-3">
        <h3 className="font-semibold text-white">Stage 9: Complexity Growth Comparison</h3>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={COMPLEXITY_DATA}>
              <XAxis dataKey="n" stroke="#71717a" fontSize={11} />
              <YAxis stroke="#71717a" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: "#111118", borderColor: "#27272a", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="O(1)" stroke="#10b981" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="O(log n)" stroke="#06b6d4" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="O(n)" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="O(n log n)" stroke="#f59e0b" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="O(n^2)" stroke="#f43f5e" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Stage 11: Learning Confirmation */}
      <section className="rounded-xl border border-zinc-800 bg-[#12121C] p-5 space-y-3">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Stage 11: Confirm Your Understanding</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "understood", label: "I understood" },
            { id: "solved_independently", label: "I solved independently" },
            { id: "needs_revision", label: "I need revision" },
            { id: "could_not_solve", label: "I could not solve independently" },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => handleConfirm(b.id)}
              className="px-3.5 py-2 rounded-lg border border-zinc-700 hover:border-violet-500 hover:bg-violet-600/15 text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{b.label}</span>
            </button>
          ))}
        </div>
        {confirmMsg && <div className="text-xs text-cyan-400">{confirmMsg}</div>}
      </section>
    </div>
  );
}
