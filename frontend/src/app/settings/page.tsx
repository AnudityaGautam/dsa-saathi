"use client";

import React, { useState, useEffect } from "react";
import { Settings } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    experience_level: "beginner",
    preferred_language: "python",
    current_dsa_knowledge: "basics",
    learning_goal: "campus_placement",
    target_duration_days: 90,
    daily_practice_minutes: 45,
    explanation_style: "analogy_first",
    theme_preference: "dark",
  });
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (user?.profile) {
      setForm({
        experience_level: user.profile.experience_level,
        preferred_language: user.profile.preferred_language,
        current_dsa_knowledge: user.profile.current_dsa_knowledge,
        learning_goal: user.profile.learning_goal,
        target_duration_days: user.profile.target_duration_days,
        daily_practice_minutes: user.profile.daily_practice_minutes,
        explanation_style: user.profile.explanation_style,
        theme_preference: user.profile.theme_preference,
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/auth/onboarding", { method: "PUT", body: JSON.stringify(form) });
    await refreshUser();
    setSaved("Preferences updated!");
    setTimeout(() => setSaved(""), 2500);
  };

  if (!user) return <div className="p-8 text-sm text-zinc-400">Sign in to manage settings.</div>;

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2">
        <Settings className="w-6 h-6 text-violet-400" />
        <span>Profile &amp; Learning Preferences</span>
      </h1>

      <form onSubmit={handleSave} className="rounded-2xl border border-zinc-800 bg-[#101018] p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Skill Level</label>
            <select value={form.experience_level} onChange={(e) => setForm({ ...form, experience_level: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white">
              <option value="absolute_beginner">Absolute Beginner</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="competitive">Competitive Programming</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Preferred Language</label>
            <select value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white">
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Learning Goal</label>
            <select value={form.learning_goal} onChange={(e) => setForm({ ...form, learning_goal: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white">
              <option value="fundamentals">Fundamentals</option>
              <option value="internship">Internship Prep</option>
              <option value="campus_placement">Campus Placement</option>
              <option value="product_companies">Product Companies</option>
              <option value="competitive_programming">Competitive Programming</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Daily Minutes</label>
            <input type="number" min={15} max={300} value={form.daily_practice_minutes} onChange={(e) => setForm({ ...form, daily_practice_minutes: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white" />
          </div>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer">
          Save Preferences
        </button>
        {saved && <span className="ml-3 text-xs text-emerald-400">{saved}</span>}
      </form>
    </div>
  );
}
