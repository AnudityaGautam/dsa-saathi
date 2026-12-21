"use client";

import React, { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface PatternItem {
  id: number;
  slug: string;
  name: string;
  summary: string;
  when_to_use: string;
  how_to_recognise: string[];
  typical_clues: string[];
  templates: Record<string, string>;
  common_mistakes: string[];
  complexity_notes: string;
  related_patterns: string[];
}

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<PatternItem[]>([]);
  const [selected, setSelected] = useState<PatternItem | null>(null);
  const [lang, setLang] = useState<"python" | "cpp" | "java">("python");

  useEffect(() => {
    apiFetch<PatternItem[]>("/patterns")
      .then((res) => {
        setPatterns(res);
        if (res.length > 0) setSelected(res[0]);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Compass className="w-6 h-6 text-cyan-400" />
          <span>Recognise the Pattern</span>
        </h1>
        <p className="text-sm text-zinc-400">
          Master the 16 reusable algorithmic patterns so you can classify any unseen interview problem in 30 seconds.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          {patterns.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                selected?.id === p.id
                  ? "bg-violet-600/15 border-violet-500/40 text-white"
                  : "bg-[#101018] border-zinc-800 text-zinc-300 hover:bg-zinc-900"
              }`}
            >
              <div className="font-semibold text-sm">{p.name}</div>
              <div className="text-xs text-zinc-400 line-clamp-1 mt-0.5">{p.summary}</div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-[#101018] p-6 space-y-5 text-sm">
            <div>
              <h2 className="text-xl font-bold text-white">{selected.name}</h2>
              <p className="text-zinc-300 mt-1 leading-relaxed">{selected.summary}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                <div className="font-semibold text-cyan-400">When to Use</div>
                <p className="text-zinc-300">{selected.when_to_use}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                <div className="font-semibold text-violet-400">Typical Question Clues</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.typical_clues.map((c) => (
                    <span key={c} className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Reusable Template</span>
                <div className="flex gap-1">
                  {(["python", "cpp", "java"] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className={`px-2.5 py-1 rounded text-xs uppercase cursor-pointer ${
                        lang === l ? "bg-cyan-600 text-white" : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <pre className="p-4 rounded-xl bg-[#09090E] border border-zinc-800 font-mono text-xs text-emerald-300 overflow-x-auto">
                {selected.templates?.[lang] || "// Template unavailable"}
              </pre>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-rose-400 mb-1">Common Mistakes</div>
                <ul className="list-disc list-inside text-zinc-300 space-y-1">
                  {selected.common_mistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-emerald-400 mb-1">Complexity</div>
                <p className="text-zinc-300">{selected.complexity_notes}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
