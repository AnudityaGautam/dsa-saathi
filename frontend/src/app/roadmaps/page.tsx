"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckSquare, Square } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface RoadmapTemplate {
  slug: string;
  title: string;
  duration_days: number;
  daily_minutes: number;
  audience: string;
  description: string;
}

interface PlanTask {
  id: number;
  day_number: number;
  title: string;
  question_slugs: string[];
  is_revision_day: boolean;
  is_completed: boolean;
}

interface UserPlan {
  id: number;
  title: string;
  duration_days: number;
  daily_minutes: number;
  is_active: boolean;
  completed_tasks: number;
  total_tasks: number;
  tasks: PlanTask[];
}

export default function RoadmapsPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<RoadmapTemplate[]>([]);
  const [userPlans, setUserPlans] = useState<UserPlan[]>([]);

  const load = async () => {
    if (!user) return;
    const res = await apiFetch<{ templates: RoadmapTemplate[]; user_plans: UserPlan[] }>("/roadmaps");
    setTemplates(res.templates);
    setUserPlans(res.user_plans);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [user]);

  const activate = async (slug: string) => {
    await apiFetch("/roadmaps/activate", { method: "POST", body: JSON.stringify({ template_slug: slug }) });
    await load();
  };

  const toggleTask = async (taskId: number) => {
    await apiFetch(`/roadmaps/tasks/${taskId}/toggle`, { method: "POST" });
    await load();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold text-white">Personalised Learning Roadmaps</h1>
        <p className="text-sm text-zinc-400">Sign in to activate a 30/60/90/120-day DSA roadmap.</p>
        <Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold">Sign in</Link>
      </div>
    );
  }

  const activePlan = userPlans.find((p) => p.is_active) || userPlans[0];

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-violet-400" />
          <span>Placement &amp; DSA Roadmaps</span>
        </h1>
        <p className="text-sm text-zinc-400">Choose a structured track with realistic daily workloads and weekly revision days.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {templates.map((t) => (
          <div key={t.slug} className="rounded-xl border border-zinc-800 bg-[#101018] p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs text-cyan-400 font-semibold">{t.audience}</div>
              <h3 className="font-semibold text-white">{t.title}</h3>
              <p className="text-xs text-zinc-400">{t.description}</p>
              <div className="text-xs text-zinc-500 pt-1">{t.duration_days} days · {t.daily_minutes} min/day</div>
            </div>
            <button
              onClick={() => activate(t.slug)}
              className="w-full py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600 border border-violet-500/30 text-xs font-semibold text-violet-200 hover:text-white cursor-pointer"
            >
              Activate Plan
            </button>
          </div>
        ))}
      </div>

      {activePlan && (
        <div className="rounded-2xl border border-zinc-800 bg-[#0E0E16] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Active Plan: {activePlan.title}</h2>
              <p className="text-xs text-zinc-400">
                Completed {activePlan.completed_tasks} of {activePlan.total_tasks} scheduled days
              </p>
            </div>
          </div>

          <div className="divide-y divide-zinc-800/80 max-h-[420px] overflow-y-auto">
            {activePlan.tasks.map((task) => (
              <div key={task.id} className="py-3 flex items-center justify-between gap-4">
                <button onClick={() => toggleTask(task.id)} className="flex items-center gap-3 text-left cursor-pointer">
                  {task.is_completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-500 shrink-0" />
                  )}
                  <div>
                    <div className={`text-sm font-medium ${task.is_completed ? "line-through text-zinc-500" : "text-white"}`}>
                      {task.title}
                    </div>
                    {task.is_revision_day && <span className="text-[11px] text-amber-400">Weekly Revision Day</span>}
                  </div>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {task.question_slugs.map((slug) => (
                    <Link
                      key={slug}
                      href={`/questions/${slug}`}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-cyan-300"
                    >
                      {slug}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
