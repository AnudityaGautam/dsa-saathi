"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function OnboardingPage() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    experience_level: "beginner",
    preferred_language: "python",
    current_dsa_knowledge: "basics",
    learning_goal: "campus_placement",
    target_duration_days: 90,
    daily_practice_minutes: 45,
    explanation_style: "analogy_first",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/auth/onboarding", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      await refreshUser();
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="rounded-2xl border border-zinc-800 bg-[#101018] p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Personalise Your DSA Saathi</h1>
          <p className="text-sm text-zinc-400 mt-1">
            We adapt explanations, hints, and your roadmap to your current comfort level. You can change this anytime.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Current Level</label>
              <select
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              >
                <option value="absolute_beginner">Absolute Beginner</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="competitive">Competitive Programming</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Preferred Language</label>
              <select
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              >
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Learning Goal</label>
              <select
                value={form.learning_goal}
                onChange={(e) => setForm({ ...form, learning_goal: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              >
                <option value="fundamentals">Build Strong Fundamentals</option>
                <option value="internship">Internship Preparation</option>
                <option value="campus_placement">Campus Placement</option>
                <option value="product_companies">Product-Based Companies</option>
                <option value="competitive_programming">Competitive Programming</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Preferred Explanation Style</label>
              <select
                value={form.explanation_style}
                onChange={(e) => setForm({ ...form, explanation_style: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              >
                <option value="analogy_first">Analogy &amp; Beginner Intuition First</option>
                <option value="visual_intuition">Visual Dry-Run First</option>
                <option value="step_by_step">Step-by-Step Algorithmic</option>
                <option value="concise_technical">Concise Technical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Target Duration (Days)</label>
              <select
                value={form.target_duration_days}
                onChange={(e) => setForm({ ...form, target_duration_days: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              >
                <option value={30}>30 Days (Foundations)</option>
                <option value={60}>60 Days (Beginner → Intermediate)</option>
                <option value={90}>90 Days (Placement Prep)</option>
                <option value={120}>120 Days (Advanced DSA)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Daily Practice Time (Minutes)</label>
              <input
                type="number"
                min={15}
                max={300}
                value={form.daily_practice_minutes}
                onChange={(e) => setForm({ ...form, daily_practice_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm cursor-pointer"
          >
            {saving ? "Saving preferences..." : "Save & Open My Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
