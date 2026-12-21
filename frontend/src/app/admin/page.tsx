"use client";

import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface QualityReport {
  total_questions: number;
  published_count: number;
  verified_count: number;
  by_difficulty: Record<string, number>;
  target_distribution: Record<string, number>;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [report, setReport] = useState<QualityReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role === "admin") {
      apiFetch<QualityReport>("/admin/quality-report")
        .then(setReport)
        .catch((e) => setError(e.message));
    }
  }, [user]);

  if (!user || user.role !== "admin") {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center text-sm text-zinc-400">
        Admin privileges required to access Content Quality &amp; Management.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2">
        <Shield className="w-6 h-6 text-cyan-400" />
        <span>Admin Content &amp; Quality Panel</span>
      </h1>

      {error && <div className="p-3 rounded bg-rose-500/10 text-rose-300 text-xs">{error}</div>}

      {report && (
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5">
            <div className="text-xs text-zinc-400">Populated Questions</div>
            <div className="text-3xl font-bold text-white mt-1">{report.total_questions}</div>
            <div className="text-xs text-zinc-500 mt-1">Long-term target: {report.target_distribution.total}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5">
            <div className="text-xs text-zinc-400">Execution-Verified</div>
            <div className="text-3xl font-bold text-emerald-400 mt-1">{report.verified_count}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#101018] p-5">
            <div className="text-xs text-zinc-400">Published</div>
            <div className="text-3xl font-bold text-cyan-400 mt-1">{report.published_count}</div>
          </div>
        </div>
      )}

      {report && (
        <div className="rounded-xl border border-zinc-800 bg-[#101018] p-6 space-y-3">
          <h2 className="font-semibold text-white text-sm">Difficulty Distribution vs Long-Term Target</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {Object.entries(report.by_difficulty).map(([k, count]) => (
              <div key={k} className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                <div className="capitalize text-zinc-400">{k.replace("_", " ")}</div>
                <div className="text-lg font-bold text-white">{count} <span className="text-xs text-zinc-500 font-normal">/ {report.target_distribution[k]}</span></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
