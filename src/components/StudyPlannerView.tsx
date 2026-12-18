import React, { useState } from 'react';
import { CalendarDays, CheckSquare, Loader2, Sparkles, Square } from 'lucide-react';
import type { DifficultyLevel, StudyPlan } from '../types/learnova';

interface StudyPlannerViewProps {
  studyPlans: StudyPlan[];
  aiConfigured: boolean;
  onSavePlan: (plan: Omit<StudyPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<StudyPlan>;
  onToggleTask: (planId: string, taskId: string) => Promise<void>;
}

export function StudyPlannerView({
  studyPlans,
  aiConfigured,
  onSavePlan,
  onToggleTask,
}: StudyPlannerViewProps) {
  const [subject, setSubject] = useState('Artificial Intelligence');
  const [topicsInput, setTopicsInput] = useState('Machine Learning, Neural Networks, Transformers, Ethics');
  const [examDate, setExamDate] = useState('2027-01-15');
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const topics = topicsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!subject.trim() || topics.length === 0) {
      setError('Enter a subject and at least one topic.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          topics,
          examDate,
          dailyMinutes,
          difficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate study plan.');

      await onSavePlan({
        subject: subject.trim(),
        topics,
        examDate,
        dailyMinutes,
        difficulty,
        tasks: data.tasks || [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-white">Personalized AI Study Planner</h1>
            <p className="text-sm text-slate-300 mt-1">
              Build a daily learning, quiz practice, and revision schedule tailored to your exam date.
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/25 text-blue-300 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
        </div>

        <form onSubmit={handleGeneratePlan} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">
                Topics (comma-separated)
              </label>
              <input
                type="text"
                value={topicsInput}
                onChange={(e) => setTopicsInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Target Exam Date</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">
                Daily Study Time (mins)
              </label>
              <input
                type="number"
                min={15}
                max={480}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Preferred Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm bg-white/5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">{error}</div>
          )}

          <div className="flex items-center justify-between gap-3">
            {!aiConfigured ? (
              <span className="text-xs text-amber-300">Configure GEMINI_API_KEY to generate custom AI schedules.</span>
            ) : (
              <span className="text-xs text-slate-400">Tasks save automatically when signed in.</span>
            )}
            <button
              type="submit"
              disabled={loading || !aiConfigured}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Study Schedule
            </button>
          </div>
        </form>
      </div>

      {/* Saved Study Plans */}
      {studyPlans.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-white">No study plans created yet</p>
          <p className="text-xs text-slate-400 mt-1">
            Use the form above to generate a day-by-day target schedule with interactive completion tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {studyPlans.map((plan) => {
            const doneCount = plan.tasks.filter((t) => t.completed).length;
            const pct = plan.tasks.length > 0 ? Math.round((doneCount / plan.tasks.length) * 100) : 0;
            return (
              <div key={plan.id} className="glass-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-white">{plan.subject}</h2>
                    <p className="text-xs text-slate-400">
                      Exam: {plan.examDate} · {plan.dailyMinutes} min/day · {plan.difficulty}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-blue-300 tabular-nums">
                      {doneCount} / {plan.tasks.length} Tasks ({pct}%)
                    </p>
                  </div>
                </div>

                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#4778E8] transition-all" style={{ width: `${pct}%` }} />
                </div>

                <div className="space-y-2">
                  {plan.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onToggleTask(plan.id, task.id)}
                      className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                        task.completed
                          ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-100'
                          : 'bg-white/[0.04] border-white/10 text-slate-100 hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {task.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className={`text-xs sm:text-sm font-semibold truncate ${task.completed ? 'line-through opacity-75' : ''}`}>
                            Day {task.dayNumber} ({task.dateLabel}): {task.title}
                          </p>
                          <p className="text-[11px] text-slate-400 capitalize">
                            {task.type} session · {task.durationMinutes} min
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
