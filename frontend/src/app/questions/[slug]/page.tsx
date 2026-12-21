"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import Editor from "@monaco-editor/react";
import {
  ArrowLeft,
  Bookmark,
  Bot,
  Brain,
  CheckCircle2,
  Code2,
  FileText,
  Play,
  RotateCcw,
  Send,
  Timer,
  XCircle,
} from "lucide-react";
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
  const [leftTab, setLeftTab] = useState<"problem" | "understand" | "solutions" | "ai" | "notes">(
    searchParams.get("tab") === "understand" ? "understand" : "problem"
  );
  const [consoleTab, setConsoleTab] = useState<"testcase" | "result">("testcase");
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [solutionLang, setSolutionLang] = useState<"python" | "cpp" | "java">("python");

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

  const [elapsedSec, setElapsedSec] = useState(0);
  const [leftWidthPct, setLeftWidthPct] = useState(48);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const pct = Math.min(70, Math.max(30, (e.clientX / window.innerWidth) * 100));
      setLeftWidthPct(pct);
    };
    const onUp = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging]);

  useEffect(() => {
    apiFetch<WorkspaceQuestion>(`/questions/${params.slug}`)
      .then((q) => {
        setQuestion(q);
        setBookmarked(q.is_bookmarked);
        setNote(q.user_note || "");
        const pref = (user?.profile?.preferred_language as "python" | "cpp" | "java") || "python";
        setLanguage(pref);
        setSolutionLang(pref);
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
          // ignore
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
      setDraftStatus("Saved");
      setTimeout(() => setDraftStatus(""), 2000);
    } catch {
      // ignore
    }
  };

  const handleRun = async () => {
    if (!question) return;
    setRunning(true);
    setConsoleTab("result");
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
      setActiveCaseIdx(0);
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
    setConsoleTab("result");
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
      setActiveCaseIdx(0);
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
    return <div className="p-8 text-sm text-zinc-400">Loading problem workspace...</div>;
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col overflow-hidden bg-[#09090E]">
      {/* LeetCode-style Top Action Bar */}
      <div className="h-11 px-4 border-b border-zinc-800 bg-[#0E0E16] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/questions" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Problem List</span>
          </Link>
          <span className="text-zinc-700">|</span>
          <span className="text-xs font-semibold text-zinc-200 truncate">{question.id}. {question.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={running}
            onClick={handleRun}
            className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3 h-3 text-cyan-400" />
            <span>Run</span>
          </button>
          <button
            disabled={running}
            onClick={handleSubmit}
            className="px-3.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3 h-3" />
            <span>{running ? "Running..." : "Submit"}</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-3 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1 font-mono text-zinc-300">
            <Timer className="w-3.5 h-3.5 text-violet-400" />
            {mm}:{ss}
          </span>
          <button
            onClick={handleToggleBookmark}
            className={`p-1 rounded cursor-pointer ${bookmarked ? "text-amber-400" : "text-zinc-400 hover:text-white"}`}
            title="Bookmark"
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Pane */}
        <div
          style={{ width: typeof window !== "undefined" && window.innerWidth >= 1024 ? `${leftWidthPct}%` : undefined }}
          className="w-full lg:shrink-0 border-r border-zinc-800 flex flex-col h-1/2 lg:h-full bg-[#0C0C13]"
        >
          <div className="px-3 py-2 border-b border-zinc-800 flex items-center gap-1 overflow-x-auto shrink-0">
            {[
              { id: "problem", label: "Description", icon: FileText },
              { id: "understand", label: "Understand Mode", icon: Brain },
              { id: "solutions", label: "Solutions", icon: Code2 },
              { id: "ai", label: "SAATHI AI", icon: Bot },
              { id: "notes", label: "Notes", icon: FileText },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setLeftTab(t.id as typeof leftTab)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium shrink-0 cursor-pointer ${
                    leftTab === t.id
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {leftTab === "problem" && (
              <div className="space-y-4 text-sm">
                <div>
                  <h1 className="text-xl font-bold text-white">{question.id}. {question.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-xs capitalize text-emerald-400 font-medium">
                      {question.difficulty.replace("_", " ")}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs capitalize text-zinc-300">
                      {question.main_topic.replace(/-/g, " ")}
                    </span>
                    {question.pattern_tags.map((p) => (
                      <span key={p} className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 text-xs">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/25 flex items-center justify-between gap-3">
                  <div className="text-xs text-zinc-200">
                    <span className="font-semibold text-violet-300">Stuck or new to this topic?</span> Learn the analogy, pattern clues &amp; dry run before coding.
                  </div>
                  <button
                    onClick={() => setLeftTab("understand")}
                    className="px-3 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Understand Mode →
                  </button>
                </div>

                <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{question.problem_statement}</p>

                <div className="space-y-3">
                  {question.examples.map((ex, i) => (
                    <div key={i} className="p-3.5 rounded-lg bg-[#09090E] border border-zinc-800 font-mono text-xs space-y-1.5">
                      <div className="text-zinc-400 font-sans font-semibold">Example {i + 1}:</div>
                      <div><span className="text-zinc-500">Input:</span> <pre className="inline text-zinc-200">{ex.input}</pre></div>
                      <div><span className="text-zinc-500">Output:</span> <pre className="inline text-emerald-300">{ex.output}</pre></div>
                      {ex.explanation && <div className="text-zinc-400 font-sans pt-0.5">Explanation: {ex.explanation}</div>}
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                    <div className="font-semibold text-zinc-300 mb-1">Input Format</div>
                    <div className="text-zinc-400 whitespace-pre-line">{question.input_format}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                    <div className="font-semibold text-zinc-300 mb-1">Output Format</div>
                    <div className="text-zinc-400 whitespace-pre-line">{question.output_format}</div>
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-zinc-200 text-xs mb-1.5">Constraints:</div>
                  <ul className="list-disc list-inside text-xs text-zinc-400 space-y-1">
                    {question.constraints.map((c, i) => (
                      <li key={i}><code className="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-200">{c}</code></li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {leftTab === "understand" && <UnderstandMode question={question} />}

            {leftTab === "solutions" && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">Verified Solutions</span>
                  <div className="flex gap-1">
                    {(["python", "cpp", "java"] as const).map((l) => (
                      <button
                        key={l}
                        onClick={() => setSolutionLang(l)}
                        className={`px-2.5 py-1 rounded uppercase cursor-pointer ${
                          solutionLang === l ? "bg-violet-600 text-white" : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                {question.approaches.map((app) => (
                  <div key={app.id} className="rounded-xl border border-zinc-800 bg-[#09090E] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-violet-300">{app.title}</span>
                      <span className="text-emerald-400 font-mono">Time: {app.time_complexity} · Space: {app.space_complexity}</span>
                    </div>
                    <p className="text-zinc-300">{app.intuition}</p>
                    <pre className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 overflow-x-auto font-mono">
                      {app.code?.[solutionLang] || "// Not available"}
                    </pre>
                  </div>
                ))}
              </div>
            )}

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

        {/* Draggable Divider */}
        <div
          onMouseDown={() => setDragging(true)}
          className="hidden lg:block w-1.5 bg-zinc-900 hover:bg-violet-500/60 cursor-col-resize transition-colors shrink-0"
          title="Drag to resize"
        />

        {/* Right Pane: Code Editor + Testcase/Result */}
        <div className="flex-1 flex flex-col h-1/2 lg:h-full min-w-0 bg-[#09090E]">
          <div className="px-3 py-1.5 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as "python" | "cpp" | "java")}
                className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white"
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
                className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white"
              >
                <option value="optimal">Optimal Draft</option>
                <option value="brute_force">Brute-Force Draft</option>
                <option value="better">Better Draft</option>
              </select>

              {draftStatus && <span className="text-[11px] text-emerald-400">{draftStatus}</span>}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleSaveDraft}
                className="px-2.5 py-1 rounded border border-zinc-800 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Save
              </button>
              <button
                onClick={() => setCode(question.starter_code?.[language] || "")}
                className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                title="Reset to starter code"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[180px]">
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

          {/* LeetCode-style Testcase / Test Result Panel */}
          <div className="h-52 border-t border-zinc-800 bg-[#0E0E16] flex flex-col shrink-0">
            <div className="px-3 py-1.5 border-b border-zinc-800 flex items-center gap-2 text-xs">
              <button
                onClick={() => setConsoleTab("testcase")}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  consoleTab === "testcase" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Testcase
              </button>
              <button
                onClick={() => setConsoleTab("result")}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  consoleTab === "result" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Test Result
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 text-xs space-y-2.5">
              {consoleTab === "testcase" ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {question.sample_test_cases.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setUseCustomInput(false);
                          setActiveCaseIdx(idx);
                        }}
                        className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                          !useCustomInput && activeCaseIdx === idx
                            ? "bg-zinc-700 text-white"
                            : "bg-zinc-900 text-zinc-400"
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => setUseCustomInput(true)}
                      className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                        useCustomInput ? "bg-violet-600/30 text-violet-200" : "bg-zinc-900 text-zinc-400"
                      }`}
                    >
                      Custom Input
                    </button>
                  </div>

                  {useCustomInput ? (
                    <textarea
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      rows={3}
                      placeholder="Paste custom stdin here..."
                      className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-xs text-white"
                    />
                  ) : (
                    question.sample_test_cases[activeCaseIdx] && (
                      <div className="grid grid-cols-2 gap-2 font-mono">
                        <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
                          <div className="text-zinc-500 mb-1">stdin</div>
                          <pre className="text-zinc-200 whitespace-pre-wrap">{question.sample_test_cases[activeCaseIdx].input_data}</pre>
                        </div>
                        <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
                          <div className="text-zinc-500 mb-1">expected</div>
                          <pre className="text-emerald-300 whitespace-pre-wrap">{question.sample_test_cases[activeCaseIdx].expected_output}</pre>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : execResult ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex items-center gap-1.5 text-sm font-bold ${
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
                      {execResult.passed_count}/{execResult.total_count} passed · Runtime: {execResult.runtime_ms} ms
                    </span>
                  </div>
                  {execResult.stderr && (
                    <pre className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 overflow-x-auto">
                      {execResult.stderr}
                    </pre>
                  )}
                  {execResult.results.length > 0 && (
                    <>
                      <div className="flex gap-1.5">
                        {execResult.results.map((r, i) => (
                          <button
                            key={i}
                            onClick={() => setActiveCaseIdx(i)}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                              activeCaseIdx === i ? "bg-zinc-700 text-white" : "bg-zinc-900 text-zinc-400"
                            }`}
                          >
                            <span className={r.status === "Accepted" ? "text-emerald-400" : "text-rose-400"}>● </span>
                            Case {i + 1}
                          </button>
                        ))}
                      </div>
                      {execResult.results[activeCaseIdx] && (
                        <div className="grid grid-cols-2 gap-2 font-mono">
                          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
                            <div className="text-zinc-500 mb-1">Output</div>
                            <pre className="text-zinc-200 whitespace-pre-wrap">
                              {execResult.results[activeCaseIdx].actual_output || "(empty)"}
                            </pre>
                          </div>
                          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
                            <div className="text-zinc-500 mb-1">Expected</div>
                            <pre className="text-emerald-300 whitespace-pre-wrap">
                              {execResult.results[activeCaseIdx].expected_output || "(custom)"}
                            </pre>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="text-zinc-500">Click Run or Submit in the top bar to see test results here.</div>
              )}
            </div>
          </div>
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
