import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  Flame,
  GitBranch,
  HelpCircle,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import type { NavSectionId, QuizAttempt, RevisionItem, StudyPack } from '../types/learnova';
import { getTimeBasedGreeting } from '../utils/greeting';

interface DashboardViewProps {
  userName?: string | null;
  activePack: StudyPack;
  studyPacks: StudyPack[];
  quizAttempts: QuizAttempt[];
  revisionItems: RevisionItem[];
  aiConfigured: boolean;
  onNavigate: (section: NavSectionId) => void;
  onSelectPack: (pack: StudyPack) => void;
  onStartSampleWalkthrough: () => void;
}

function computeStreakDays(attempts: QuizAttempt[]): number {
  if (attempts.length === 0) return 0;
  const uniqueDates = new Set(
    attempts.map((a) => (a.createdAtIso ? a.createdAtIso.slice(0, 10) : new Date().toISOString().slice(0, 10)))
  );
  return uniqueDates.size;
}

export function DashboardView({
  userName,
  activePack,
  studyPacks,
  quizAttempts,
  revisionItems,
  aiConfigured,
  onNavigate,
  onSelectPack,
  onStartSampleWalkthrough,
}: DashboardViewProps) {
  const totalQuizzes = quizAttempts.length;
  const avgScore =
    totalQuizzes > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / totalQuizzes)
      : 0;
  const streak = computeStreakDays(quizAttempts);

  const topicStats = new Map<string, { total: number; count: number }>();
  for (const att of quizAttempts) {
    const prev = topicStats.get(att.topic) || { total: 0, count: 0 };
    topicStats.set(att.topic, { total: prev.total + att.accuracyPercent, count: prev.count + 1 });
  }
  const rankedTopics = Array.from(topicStats.entries()).map(([topic, data]) => ({
    topic,
    avg: Math.round(data.total / data.count),
    attempts: data.count,
  }));

  const strongTopics = rankedTopics.filter((t) => t.avg >= 75).sort((a, b) => b.avg - a.avg);
  const weakTopics = rankedTopics.filter((t) => t.avg < 75).sort((a, b) => a.avg - b.avg);
  const pendingMistakes = revisionItems.filter((r) => r.status === 'mistake').length;

  const { greeting } = getTimeBasedGreeting();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero / Welcome Banner */}
      <section className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-blue-300 mb-2">
              Learn Smarter. Practice Better. Achieve More.
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              {userName ? `${greeting}, ${userName.split(' ')[0]}!` : `${greeting}! Welcome to Learnova AI`}
            </h1>
            <p className="text-slate-300 mt-2 text-sm sm:text-base leading-relaxed">
              Transform any concept, pasted notes, or PDF/DOCX material into color-coded study guides, interactive mind maps, 4-option quizzes with detailed explanations, and automatic voice playback.
            </p>
            {!aiConfigured && (
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-200 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Server GEMINI_API_KEY is not configured yet—you can explore the complete Artificial Intelligence sample walkthrough right now.
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#4778E8] text-white text-sm font-semibold hover:bg-[#3A68D4] transition-colors whitespace-nowrap shadow-lg shadow-blue-900/30"
            >
              <Sparkles className="w-4 h-4" />
              Open AI Learning Studio
            </button>
            <button
              type="button"
              onClick={onStartSampleWalkthrough}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-sm font-semibold hover:bg-violet-500/25 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Try AI Sample Flow
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Total Quizzes Attempted</span>
            <HelpCircle className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">{totalQuizzes}</p>
          <p className="text-xs text-slate-400 mt-1">
            {totalQuizzes === 0 ? 'Complete a quiz to record your first score' : 'Recorded from your real sessions'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Average Quiz Score</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">
            {totalQuizzes > 0 ? `${avgScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {totalQuizzes > 0 ? 'Across all completed assessments' : 'No attempts recorded yet'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Active Study Days</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">
            {streak} {streak === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-slate-400 mt-1">Unique days with quiz practice</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Study Packs & Mistakes</span>
            <RefreshCw className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-3xl font-bold text-white tabular-nums">
            {studyPacks.length} <span className="text-base font-medium text-slate-400">· {pendingMistakes} to revise</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">Saved concepts & revision queue</p>
        </div>
      </section>

      {/* Quick Access Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: 'quiz' as NavSectionId, label: 'Start 5-Question Quiz', sub: activePack.topic, icon: HelpCircle, bg: 'bg-blue-500/20 text-blue-300 border border-blue-400/25' },
          { id: 'notes' as NavSectionId, label: 'Color-Coded Notes', sub: 'Read, edit & export PDF', icon: FileText, bg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/25' },
          { id: 'mindmap' as NavSectionId, label: 'Interactive Mind Map', sub: 'Inspect visual branches', icon: GitBranch, bg: 'bg-violet-500/20 text-violet-300 border border-violet-400/25' },
          { id: 'voice' as NavSectionId, label: 'Voice Assistant', sub: 'English & Telugu TTS', icon: Volume2, bg: 'bg-amber-500/20 text-amber-300 border border-amber-400/25' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="text-left glass-card rounded-2xl p-4 hover:border-[#4778E8]/60 hover:bg-white/[0.06] transition-all group"
            >
              <div className={`w-9 h-9 rounded-xl ${item.bg} flex items-center justify-center mb-3`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-sm font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
                {item.label}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{item.sub}</p>
            </button>
          );
        })}
      </section>

      {/* Two Column: Recently Studied & Performance Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recently Studied Topics */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">Recently Studied Topics</h2>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="text-xs font-semibold text-blue-300 hover:underline"
            >
              + New Topic
            </button>
          </div>
          <div className="space-y-3">
            {studyPacks.slice(0, 5).map((pack) => (
              <div
                key={pack.id}
                className={`p-4 rounded-xl border transition-colors flex items-center justify-between gap-4 ${
                  activePack.id === pack.id
                    ? 'border-[#4778E8]/60 bg-blue-500/15'
                    : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.07]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-100 truncate">{pack.topic}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {pack.difficulty} · {pack.quizQuestions?.length || 0} MCQs · {pack.flashcards?.length || 0} flashcards
                    {pack.isSampleDemo ? ' · Sample Walkthrough' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPack(pack);
                      onNavigate('notes');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPack(pack);
                      onNavigate('quiz');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                  >
                    Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strong & Weak Topics + Recommended Activities */}
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white mb-3">Knowledge Insights & Recommendations</h2>
            {totalQuizzes === 0 ? (
              <div className="p-4 rounded-xl glass-subcard">
                <p className="text-sm font-medium text-slate-100">No quiz analytics yet</p>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Complete your first 5-question quiz on <span className="font-semibold text-white">{activePack.topic}</span> so Learnova AI can detect your strong concepts and areas needing revision.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('quiz')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:underline"
                >
                  Take 5-Question Quiz now
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-100">
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-2 text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Strong Topics</span>
                  </div>
                  {strongTopics.length > 0 ? (
                    <ul className="space-y-1.5 text-xs">
                      {strongTopics.slice(0, 3).map((t) => (
                        <li key={t.topic} className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{t.topic}</span>
                          <span className="font-mono tabular-nums font-semibold">{t.avg}%</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-200/80">Score 75%+ on any quiz to build strong mastery.</p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-100">
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-2 text-amber-200">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    <span>Needs Improvement</span>
                  </div>
                  {weakTopics.length > 0 ? (
                    <ul className="space-y-1.5 text-xs">
                      {weakTopics.slice(0, 3).map((t) => (
                        <li key={t.topic} className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{t.topic}</span>
                          <span className="font-mono tabular-nums font-semibold">{t.avg}%</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-amber-200/80">Great work—no topics currently below 75%.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-bold text-white mb-3">Recommended Next Steps</h3>
            <div className="space-y-2">
              {pendingMistakes > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('revision')}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25 transition-colors"
                >
                  <span>Revise {pendingMistakes} missed question{pendingMistakes > 1 ? 's' : ''} in Smart Revision</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('competitive')}
                className="w-full flex items-center justify-between p-3 rounded-xl glass-subcard text-xs font-medium text-slate-200 hover:border-[#4778E8]/50 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-400" />
                  Explore Beyond Academics (GATE, JEE, UPSC & Placements)
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
