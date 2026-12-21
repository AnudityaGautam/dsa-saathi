"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";

type VisCategory = "array" | "linked_list" | "stack_queue" | "tree" | "graph" | "dp" | "recursion";

interface StepFrame {
  description: string;
  items?: number[];
  highlight?: number[];
  found?: number;
  aux?: Record<string, unknown>;
}

function generateFrames(category: VisCategory, customArr: number[]): StepFrame[] {
  const arr = customArr.length > 0 ? [...customArr] : [5, 2, 8, 1, 9, 3];

  if (category === "array") {
    const a = [...arr];
    const frames: StepFrame[] = [{ description: "Initial array for Bubble Sort", items: [...a] }];
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        frames.push({ description: `Compare index ${j} (${a[j]}) and ${j + 1} (${a[j + 1]})`, items: [...a], highlight: [j, j + 1] });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          frames.push({ description: `Swap ${a[j + 1]} and ${a[j]}`, items: [...a], highlight: [j, j + 1] });
        }
      }
    }
    frames.push({ description: "Array sorted!", items: [...a] });
    return frames;
  }

  if (category === "linked_list") {
    return [
      { description: "Original list: 10 -> 20 -> 30 -> 40 -> NULL", items: [10, 20, 30, 40], aux: { prev: "NULL", curr: 10 } },
      { description: "Reverse pointer of 10 to NULL, move prev=10, curr=20", items: [10, 20, 30, 40], highlight: [0], aux: { prev: 10, curr: 20 } },
      { description: "Reverse pointer of 20 -> 10, move prev=20, curr=30", items: [20, 10, 30, 40], highlight: [0, 1], aux: { prev: 20, curr: 30 } },
      { description: "Reverse pointer of 30 -> 20, move prev=30, curr=40", items: [30, 20, 10, 40], highlight: [0, 1, 2], aux: { prev: 30, curr: 40 } },
      { description: "Reversed list: 40 -> 30 -> 20 -> 10 -> NULL", items: [40, 30, 20, 10], aux: { head: 40 } },
    ];
  }

  if (category === "stack_queue") {
    return [
      { description: "Empty Stack []", items: [] },
      { description: "Push 10 onto Stack", items: [10], highlight: [0] },
      { description: "Push 25 onto Stack", items: [10, 25], highlight: [1] },
      { description: "Push 40 onto Stack", items: [10, 25, 40], highlight: [2] },
      { description: "Pop top element (40) -> Stack [10, 25]", items: [10, 25], highlight: [1] },
    ];
  }

  if (category === "tree") {
    return [
      { description: "BFS Level 0: Visit root [3]", items: [3, 9, 20, 15, 7], highlight: [0], aux: { queue: [3] } },
      { description: "BFS Level 1: Visit [9, 20]", items: [3, 9, 20, 15, 7], highlight: [1, 2], aux: { queue: [9, 20] } },
      { description: "BFS Level 2: Visit [15, 7]", items: [3, 9, 20, 15, 7], highlight: [3, 4], aux: { queue: [15, 7] } },
    ];
  }

  if (category === "graph") {
    return [
      { description: "Dijkstra start at Node 0: dist = [0, INF, INF, INF]", items: [0, 999, 999, 999], highlight: [0] },
      { description: "Pop (0, 0): Relax edges -> dist[1]=4, dist[2]=1", items: [0, 4, 1, 999], highlight: [1, 2] },
      { description: "Pop (1, 2): Relax edge 2->1 -> dist[1]=3, dist[3]=6", items: [0, 3, 1, 6], highlight: [1, 3] },
      { description: "Pop (3, 1): Relax edge 1->3 -> dist[3]=4 (Optimal)", items: [0, 3, 1, 4], highlight: [3] },
    ];
  }

  if (category === "dp") {
    return [
      { description: "Climbing Stairs DP: dp[0]=1, dp[1]=1", items: [1, 1, 0, 0, 0, 0], highlight: [0, 1] },
      { description: "dp[2] = dp[1] + dp[0] = 2", items: [1, 1, 2, 0, 0, 0], highlight: [2] },
      { description: "dp[3] = dp[2] + dp[1] = 3", items: [1, 1, 2, 3, 0, 0], highlight: [3] },
      { description: "dp[4] = dp[3] + dp[2] = 5", items: [1, 1, 2, 3, 5, 0], highlight: [4] },
      { description: "dp[5] = dp[4] + dp[3] = 8", items: [1, 1, 2, 3, 5, 8], highlight: [5] },
    ];
  }

  return [
    { description: "Call fib(4) -> branches to fib(3) + fib(2)", items: [4], aux: { callStack: ["fib(4)"] } },
    { description: "Call fib(3) -> branches to fib(2) + fib(1)", items: [4, 3], aux: { callStack: ["fib(4)", "fib(3)"] } },
    { description: "Base case fib(1) = 1, fib(0) = 0 -> unwinds", items: [4, 3, 1, 0], aux: { callStack: ["fib(4)", "fib(3)", "fib(1)"] } },
    { description: "Return fib(4) = 3", items: [3], aux: { result: 3 } },
  ];
}

export default function VisualiserPage() {
  const [category, setCategory] = useState<VisCategory>("array");
  const [inputText, setInputText] = useState("5, 2, 8, 1, 9, 3");
  const [frames, setFrames] = useState<StepFrame[]>(() => generateFrames("array", [5, 2, 8, 1, 9, 3]));
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  const rebuild = (cat: VisCategory, text: string) => {
    const parsed = text
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n))
      .slice(0, 12);
    setFrames(generateFrames(cat, parsed));
    setIdx(0);
    setPlaying(false);
  };

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setIdx((p) => {
        if (p + 1 >= frames.length) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, speedMs);
    return () => clearInterval(t);
  }, [playing, speedMs, frames.length]);

  const frame = frames[idx] || frames[0];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Interactive Algorithm Visualiser</h1>
        <p className="text-sm text-zinc-400">
          Step through arrays, linked lists, stacks, trees, graphs, DP tables, and recursion stacks.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "array", label: "Arrays & Sorting" },
          { id: "linked_list", label: "Linked Lists" },
          { id: "stack_queue", label: "Stack & Queue" },
          { id: "tree", label: "Trees (BFS)" },
          { id: "graph", label: "Graphs (Dijkstra)" },
          { id: "dp", label: "Dynamic Programming" },
          { id: "recursion", label: "Recursion Stack" },
        ].map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setCategory(c.id as VisCategory);
              rebuild(c.id as VisCategory, inputText);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              category === c.id
                ? "bg-violet-600 text-white"
                : "bg-[#101018] border border-zinc-800 text-zinc-300 hover:bg-zinc-900"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {category === "array" && (
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 max-w-sm px-3 py-2 rounded-lg bg-[#101018] border border-zinc-800 text-xs text-white"
            placeholder="Comma-separated numbers"
          />
          <button
            onClick={() => rebuild(category, inputText)}
            className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white cursor-pointer"
          >
            Apply Array
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-[#0E0E16] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-cyan-300">
            Step {idx + 1} / {frames.length}: <span className="text-white">{frame?.description}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPlaying(!playing)}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? "Pause" : "Play"}</span>
            </button>
            <button
              onClick={() => { setPlaying(false); setIdx((i) => Math.min(frames.length - 1, i + 1)); }}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setPlaying(false); setIdx(0); }}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <select
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            >
              <option value={1400}>Slow</option>
              <option value={900}>Normal</option>
              <option value={400}>Fast</option>
            </select>
          </div>
        </div>

        {/* Visual Stage */}
        <div className="min-h-[200px] flex flex-wrap items-end justify-center gap-3 p-6 rounded-xl bg-[#09090E] border border-zinc-800">
          {(frame?.items || []).map((val, i) => {
            const isHi = frame?.highlight?.includes(i);
            return (
              <div key={i} className="flex flex-col items-center gap-2">
                <div
                  style={{ height: category === "array" ? `${Math.max(32, Math.min(140, val * 12))}px` : "56px" }}
                  className={`min-w-[48px] px-3 rounded-lg flex items-center justify-center font-mono font-bold text-sm border transition-all duration-300 ${
                    isHi
                      ? "bg-violet-600/30 border-violet-400 text-violet-200 scale-105"
                      : "bg-zinc-900 border-zinc-700 text-zinc-200"
                  }`}
                >
                  {val === 999 ? "INF" : val}
                </div>
                <span className="text-[10px] text-zinc-500">[{i}]</span>
              </div>
            );
          })}
        </div>

        {frame?.aux && (
          <pre className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-emerald-300 overflow-x-auto">
            {JSON.stringify(frame.aux, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
