"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Editor from "@monaco-editor/react";
import { Bookmark, Bot, Brain, CheckCircle2, FileText, Play, RotateCcw, Send, Terminal, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { UnderstandMode, QuestionDetail } from "@/components/UnderstandMode";
import { SaathiAIPanel } from "@/components/SaathiAIPanel";

interface WorkspaceQuestion extends QuestionDetail {
  starter_code: Record<string, string>;
  sample_test_cases: Array<{ id: number; input_data: string; expected_output: string; explanation: string }>;
  user_status: string;
  is_bookmarked: boolean;
  user_note: string;
}

interface ExecResult {
  status: string;
  passed_count: number;
  total_count: number;
  runtime_ms: number;
  stderr: string;
  results: Array<{
    status: string;
    actual_output: string;
    expected_output: string;
    runtime_ms: number;
    error_message: string;
  }>;
}

const MONACO_LANG: Record<string, string> = {
  python: "python",
  cpp: "cpp",
  java: "java",
};

function WorkspaceContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const { user, theme } = useAuth();

  const [question, setQuestion] = useState<WorkspaceQuestion | null>(null);
  const [leftTab, setLeftTab] = useState<"problem" | "understand" | "ai" | "notes">(
    searchParams.get("tab") === "understand" ? "understand" : "problem"
  );
  const [language, setLanguage] = useState<"python" | "cpp" | "java">("python");
  const [approachKind, setApproachKind] = useState("optimal");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecResult | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [note, setNote] = useState("");
  const [aiAssisted, setAiAssisted] = useState(false);
  const [draftStatus, setDraftStatus] = useState("");

  useEffect(() => {
    apiFetch<WorkspaceQuestion>(`/questions/${params.slug}`)
      .then((q) => {
        setQuestion(q);
        setBookmarked(q.is_bookmarked);
        setNote(q.user_note || "");
        const pref = (user?.profile?.preferred_language as "python" | "cpp" | "java") || "python";
        setLanguage(pref);
        setCode(q.starter_code?.[pref] || "");
      })
      .catch(() => {});
  }, [params.slug, user?.profile?.preferred_language]);

  const loadDraftOrStarter = useCallback(
    async (q: WorkspaceQuestion, lang: string, appKind: string) => {
      if (user) {
        try {
          const d = await apiFetch<{ code: string | null }>(
            `/drafts/${q.id}?approach_kind=${appKind}&language=${lang}`
          );
          if (d.code !== null) {
            setCode(d.code);
            return;
          }
        } catch {
          // fallback to starter
        }
      }
      setCode(q.starter_code?.[lang] || "");
    },
    [user]
  );

  const handleLanguageChange = (lang: "python" | "cpp" | "java") => {
    setLanguage(lang);
    if (question) loadDraftOrStarter(question, lang, approachKind);
  };

  const handleSaveDraft = async () => {
    if (!question || !user) return;
    try {
      await apiFetch("/drafts", {
        method: "PUT",
        body: JSON.stringify({ question_id: question.id, approach_kind: approachKind, language, code }),
      });
      setDraftStatus("Draft saved");
      setTimeout(() => setDraftStatus(""), 2000);
    } catch {
      // ignore
    }
  };

  const handleRun = async () => {
    if (!question) return;
    setRunning(true);
    try {
      const res = await apiFetch<ExecResult>("/run", {
        method: "POST",
        body: JSON.stringify({
          question_id: question.id,
          language,
          code,
          custom_input: useCustomInput ? customInput : null,
        }),
      });
      setExecResult(res);
    } catch (err: unknown) {
      setExecResult({
        status: "Error",
        passed_count: 0,
        total_count: 0,
        runtime_ms: 0,
        stderr: err instanceof Error ? err.message : "Sign in to execute code.",
        results: [],
      });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!question) return;
    setRunning(true);
    await handleSaveDraft();
    try {
      const res = await apiFetch<ExecResult>("/submit", {
        method: "POST",
        body: JSON.stringify({
          question_id: question.id,
          language,
          code,
          ai_assisted: aiAssisted,
        }),
      });
      setExecResult(res);
    } catch (err: unknown) {
      setExecResult({
        status: "Error",
        passed_count: 0,
        total_count: 0,
        runtime_ms: 0,
        stderr: err instanceof Error ? err.message : "Sign in to submit code.",
        results: [],
      });
    } finally {
      setRunning(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!question || !user) return;
    const res = await apiFetch<{ bookmarked: boolean }>(`/bookmarks/${question.id}`, { method: "POST" });
    setBookmarked(res.bookmarked);
  };

  const handleSaveNote = async () => {
    if (!question || !user) return;
    await apiFetch("/notes", {
      method: "PUT",
      body: JSON.stringify({ question_id: question.id, content: note }),
    });
    setDraftStatus("Note saved");
    setTimeout(() => setDraftStatus(""), 2000);
  };

  if (!question) {
    return <div className="p-8 text-sm text-zinc-400">Loading workspace...</div>;
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col lg:flex-row overflow-hidden">
      {/* Left Pane: Problem / Understand Mode / SAATHI AI / Notes */}
      <div className="w-full lg:w-1/2 border-r border-zinc-800 flex flex-col h-1/2 lg:h-full bg-[#0C0C13]">
        <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex gap-1">
            {[
              { id: "problem", label: "Problem", icon: FileText },
              { id: "understand", label: "Understand Mode", icon: Brain },
              { id: "ai", label: "SAATHI AI", icon: Bot },
              { id: "notes", label: "Notes", icon: FileText },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setLeftTab(t.id as typeof leftTab)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    leftTab === t.id
                      ? "bg-violet-600/20 text-violet-300 border border-violet-500/30"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={handleToggleBookmark}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              bookmarked ? "border-amber-500/40 bg-amber-500/15 text-amber-400" : "border-zinc-800 text-zinc-400"
            }`}
            title="Bookmark question"
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {leftTab === "problem" && (
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-xs capitalize text-cyan-300">
                    {question.difficulty.replace("_", " ")}
                  </span>
                  <span className="text-xs text-zinc-400 capitalize">{question.main_topic.replace(/-/g, " ")}</span>
                </div>
                <h1 className="text-xl font-bold text-white">{question.title}</h1>
              </div>

              <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{question.problem_statement}</p>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-zinc-900/70 border border-zinc-800">
                  <div className="font-semibold text-zinc-300 mb-1">Input Format</div>
                  <div className="text-zinc-400 whitespace-pre-line">{question.input_format}</div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900/70 border border-zinc-800">
                  <div className="font-semibold text-zinc-300 mb-1">Output Format</div>
                  <div className="text-zinc-400 whitespace-pre-line">{question.output_format}</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-zinc-200">Examples</div>
                {question.examples.map((ex, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#09090E] border border-zinc-800 font-mono text-xs space-y-1">
                    <div><span className="text-zinc-400">Input:</span> <pre className="inline text-zinc-200">{ex.input}</pre></div>
                    <div><span className="text-zinc-400">Output:</span> <pre className="inline text-emerald-300">{ex.output}</pre></div>
                    {ex.explanation && <div className="text-zinc-400 font-sans pt-1">{ex.explanation}</div>}
                  </div>
                ))}
              </div>

              <div>
                <div className="font-semibold text-zinc-200 mb-1">Constraints</div>
                <ul className="list-disc list-inside text-xs text-zinc-400 space-y-0.5">
                  {question.constraints.map((c, i) => (
                    <li key={i}><code>{c}</code></li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {leftTab === "understand" && <UnderstandMode question={question} />}

          {leftTab === "ai" && (
            <SaathiAIPanel
              questionId={question.id}
              language={language}
              code={code}
              executionStatus={execResult?.status || ""}
              stderr={execResult?.stderr || ""}
              stdout={execResult?.results?.[0]?.actual_output || ""}
              onAIAssisted={() => setAiAssisted(true)}
            />
          )}

          {leftTab === "notes" && (
            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">Personal Study Notes</div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={12}
                placeholder="Write key observations, mistakes to avoid, or pattern reminders..."
                className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              />
              <button
                onClick={handleSaveNote}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Pane: Monaco Code Editor + Console */}
      <div className="w-full lg:w-1/2 flex flex-col h-1/2 lg:h-full bg-[#09090E]">
        <div className="px-4 py-2 border-b border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as "python" | "cpp" | "java")}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            >
              <option value="python">Python 3</option>
              <option value="cpp">C++ 17</option>
              <option value="java">Java</option>
            </select>

            <select
              value={approachKind}
              onChange={(e) => {
                setApproachKind(e.target.value);
                loadDraftOrStarter(question, language, e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            >
              <option value="optimal">Optimal Draft</option>
              <option value="brute_force">Brute-Force Draft</option>
              <option value="better">Better Draft</option>
            </select>

            {draftStatus && <span className="text-[11px] text-emerald-400">{draftStatus}</span>}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCode(question.starter_code?.[language] || "")}
              className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              title="Reset to starter code"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleSaveDraft}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-700 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              disabled={running}
              onClick={handleRun}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-cyan-400" />
              <span>Run</span>
            </button>
            <button
              disabled={running}
              onClick={handleSubmit}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{running ? "Running..." : "Submit"}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-[220px]">
          <Editor
            height="100%"
            language={MONACO_LANG[language]}
            value={code}
            onChange={(v) => setCode(v || "")}
            theme={theme === "dark" ? "vs-dark" : "light"}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              tabSize: 4,
            }}
          />
        </div>

        {/* Execution Console */}
        <div className="h-52 border-t border-zinc-800 bg-[#0E0E16] p-3 overflow-y-auto space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-zinc-300">
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>Console &amp; Test Results</span>
            </div>
            <label className="flex items-center gap-1.5 text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={useCustomInput}
                onChange={(e) => setUseCustomInput(e.target.checked)}
              />
              <span>Use Custom Input</span>
            </label>
          </div>

          {useCustomInput && (
            <textarea
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              rows={2}
              placeholder="Paste custom stdin here..."
              className="w-full p-2 rounded bg-zinc-900 border border-zinc-700 font-mono text-xs text-white"
            />
          )}

          {execResult ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span
                  className={`flex items-center gap-1 font-semibold ${
                    execResult.status === "Accepted" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {execResult.status === "Accepted" ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  {execResult.status}
                </span>
                <span className="text-zinc-400">
                  Passed {execResult.passed_count}/{execResult.total_count} · {execResult.runtime_ms} ms
                </span>
              </div>
              {execResult.stderr && (
                <pre className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 overflow-x-auto">
                  {execResult.stderr}
                </pre>
              )}
              {execResult.results.slice(0, 3).map((r, i) => (
                <div key={i} className="p-2 rounded bg-zinc-900 border border-zinc-800 grid grid-cols-2 gap-2 font-mono">
                  <div>
                    <span className="text-zinc-500">Output:</span>{" "}
                    <span className="text-zinc-200">{r.actual_output || "(empty)"}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Expected:</span>{" "}
                    <span className="text-emerald-300">{r.expected_output || "(custom)"}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-zinc-500">Click Run to test sample cases, or Submit to evaluate all test cases.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function QuestionWorkspacePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-400">Loading workspace...</div>}>
      <WorkspaceContent />
    </Suspense>
  );
}
