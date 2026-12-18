import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Loader2,
  RefreshCw,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import type {
  DifficultyLevel,
  QuizAttempt,
  QuizQuestion,
  RevisionItem,
  StudyPack,
} from '../types/learnova';

interface AdaptiveLearningViewProps {
  pack: StudyPack;
  quizAttempts: QuizAttempt[];
  aiConfigured: boolean;
  onLaunchAdaptiveQuiz: (questions: QuizQuestion[], adaptiveNote: string) => void;
}

export function AdaptiveLearningView({
  pack,
  quizAttempts,
  aiConfigured,
  onLaunchAdaptiveQuiz,
}: AdaptiveLearningViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topicMap = new Map<string, { sum: number; count: number }>();
  const conceptMissCount = new Map<string, number>();

  for (const att of quizAttempts) {
    const prev = topicMap.get(att.topic) || { sum: 0, count: 0 };
    topicMap.set(att.topic, { sum: prev.sum + att.accuracyPercent, count: prev.count + 1 });
    for (const wc of att.weakConcepts || []) {
      conceptMissCount.set(wc, (conceptMissCount.get(wc) || 0) + 1);
    }
  }

  const topicAverages = Array.from(topicMap.entries()).map(([topic, data]) => ({
    topic,
    avg: Math.round(data.sum / data.count),
    attempts: data.count,
  }));
  const strongTopics = topicAverages.filter((t) => t.avg >= 75).sort((a, b) => b.avg - a.avg);
  const weakTopics = topicAverages.filter((t) => t.avg < 75).sort((a, b) => a.avg - b.avg);
  const topWeakConcepts = Array.from(conceptMissCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const latestAttempt = quizAttempts[0];
  let recommendedDifficulty: DifficultyLevel = pack.difficulty;
  let adjustmentReason =
    'Complete a quiz to calibrate your personalized difficulty progression.';

  if (latestAttempt) {
    if (latestAttempt.accuracyPercent >= 80) {
      const order: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
      const idx = order.indexOf(latestAttempt.difficulty);
      recommendedDifficulty = order[Math.min(order.length - 1, idx + 1)];
      adjustmentReason = `You scored ${latestAttempt.accuracyPercent}% on ${latestAttempt.topic} (${latestAttempt.difficulty}). Stepping up to ${recommendedDifficulty} difficulty to challenge deeper reasoning.`;
    } else if (latestAttempt.accuracyPercent < 55) {
      const order: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
      const idx = order.indexOf(latestAttempt.difficulty);
      recommendedDifficulty = order[Math.max(0, idx - 1)];
      adjustmentReason = `You scored ${latestAttempt.accuracyPercent}% on ${latestAttempt.topic} (${latestAttempt.difficulty}). Adjusting to ${recommendedDifficulty} conceptual questions to solidify fundamentals.`;
    } else {
      recommendedDifficulty = latestAttempt.difficulty;
      adjustmentReason = `You scored ${latestAttempt.accuracyPercent}% on ${latestAttempt.topic}. Providing mixed ${recommendedDifficulty} questions focused on missed concepts.`;
    }
  }

  const handlePracticeWeakTopics = async () => {
    setError(null);
    setLoading(true);
    try {
      const targetTopic = weakTopics[0]?.topic || pack.topic;
      const weakList = topWeakConcepts.map(([c]) => c);
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: targetTopic,
          content: pack.notes.summary,
          difficulty: recommendedDifficulty,
          count: 5,
          language: pack.language || 'English',
          mode: 'adaptive',
          weakConcepts: weakList,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate adaptive quiz.');
      onLaunchAdaptiveQuiz(data.questions, `${adjustmentReason} ${data.adaptiveSummary}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adaptive generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-300">AI Learning Gap Detector & Adaptive Engine</p>
            <h1 className="text-2xl font-bold text-white">Personalized Adaptive Learning</h1>
          </div>
          <button
            type="button"
            disabled={loading || !aiConfigured}
            onClick={handlePracticeWeakTopics}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
            Practice Weak Topics (5 MCQs)
          </button>
        </div>

        {/* Personalized Difficulty Adjustment Banner */}
        <div className="p-4 rounded-xl bg-blue-500/15 border border-blue-400/25 text-xs sm:text-sm text-blue-100">
          <p className="font-bold text-blue-200 mb-1">
            Recommended Next Level: {recommendedDifficulty}
          </p>
          <p>{adjustmentReason}</p>
        </div>

        {strongTopics.length > 0 && weakTopics.length > 0 && (
          <div className="p-4 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-100 text-xs sm:text-sm font-medium">
            Insight: You performed well in <span className="font-bold text-white">{strongTopics[0].topic}</span> ({strongTopics[0].avg}%) but need more practice in <span className="font-bold text-white">{weakTopics[0].topic}</span> ({weakTopics[0].avg}%).
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">{error}</div>
        )}
      </div>

      {/* Gap Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold mb-3">
            <CheckCircle2 className="w-4 h-4" />
            Strong Topics
          </div>
          {strongTopics.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {strongTopics.map((t) => (
                <li key={t.topic} className="flex justify-between p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-100">
                  <span className="font-medium truncate">{t.topic}</span>
                  <span className="font-mono font-bold tabular-nums">{t.avg}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No strong topics recorded yet (requires 75%+ score).</p>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-bold mb-3">
            <AlertCircle className="w-4 h-4" />
            Weak Topics
          </div>
          {weakTopics.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {weakTopics.map((t) => (
                <li key={t.topic} className="flex justify-between p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-100">
                  <span className="font-medium truncate">{t.topic}</span>
                  <span className="font-mono font-bold tabular-nums">{t.avg}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No weak topics detected from your recorded attempts.</p>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-violet-300 text-sm font-bold mb-3">
            <TrendingUp className="w-4 h-4" />
            Frequently Missed Concepts
          </div>
          {topWeakConcepts.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {topWeakConcepts.map(([concept, misses]) => (
                <li key={concept} className="flex justify-between p-2.5 rounded-xl glass-subcard">
                  <span className="font-medium text-slate-100 truncate">{concept}</span>
                  <span className="font-mono text-rose-300 font-semibold tabular-nums">{misses} miss{misses > 1 ? 'es' : ''}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">Missed concepts appear here automatically after quiz attempts.</p>
          )}
        </div>
      </div>
    </div>
  );
}

interface SmartRevisionViewProps {
  revisionItems: RevisionItem[];
  onUpdateStatus: (itemId: string, status: RevisionItem['status']) => Promise<void>;
  onReviseMistakesQuiz: (questions: QuizQuestion[], note: string) => void;
  onSpeak: (text: string, label: string) => void;
}

export function SmartRevisionView({
  revisionItems,
  onUpdateStatus,
  onReviseMistakesQuiz,
  onSpeak,
}: SmartRevisionViewProps) {
  const [filter, setFilter] = useState<'all' | 'mistake' | 'bookmarked' | 'mastered'>('all');

  const filtered = revisionItems.filter((item) => (filter === 'all' ? true : item.status === filter));
  const activeRevisionPool = revisionItems.filter((r) => r.status !== 'mastered');

  const handleStartMistakeQuiz = () => {
    const source = activeRevisionPool.length > 0 ? activeRevisionPool : revisionItems;
    const questions: QuizQuestion[] = source.slice(0, 10).map((r) => ({
      id: r.id,
      question: r.question,
      options: r.options,
      correctIndex: r.correctIndex,
      conceptTag: r.conceptTag,
      difficulty: 'Intermediate',
      correctExplanation: r.explanation,
      underlyingConcept: r.conceptTag,
      optionExplanations: r.optionExplanations,
      example: r.example || 'Review the core definition carefully.',
      relatedConcepts: r.relatedConcepts || [r.conceptTag],
      hints: [
        `Focus on ${r.conceptTag}.`,
        'Eliminate options that contradict the core principle.',
        r.example || 'Compare each option against the definition.',
      ],
    }));
    onReviseMistakesQuiz(questions, `Smart Revision Quiz (${questions.length} saved items)`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Smart Revision Mode</h1>
          <p className="text-sm text-slate-300 mt-1">
            Review incorrectly answered questions, bookmarked items, and difficult concepts.
          </p>
        </div>

        <button
          type="button"
          disabled={revisionItems.length === 0}
          onClick={handleStartMistakeQuiz}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-40"
        >
          <RefreshCw className="w-4 h-4" />
          Revise My Mistakes ({activeRevisionPool.length})
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-white/5 border border-white/10 rounded-xl w-fit">
        {[
          { id: 'all' as const, label: `All (${revisionItems.length})` },
          { id: 'mistake' as const, label: `Mistakes (${revisionItems.filter((r) => r.status === 'mistake').length})` },
          { id: 'bookmarked' as const, label: `Bookmarked (${revisionItems.filter((r) => r.status === 'bookmarked').length})` },
          { id: 'mastered' as const, label: `Mastered (${revisionItems.filter((r) => r.status === 'mastered').length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === t.id ? 'bg-[#4778E8] text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-white">No revision items in this view</p>
          <p className="text-xs text-slate-400 mt-1">
            Any missed quiz questions or bookmarked questions will automatically appear here for spaced revision.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div key={item.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-blue-300">
                  {item.topic} · {item.conceptTag} · {item.status.toUpperCase()}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSpeak(`${item.question}. Correct answer: ${item.options[item.correctIndex]}. ${item.explanation}`, item.conceptTag)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-400/25 text-violet-200 font-semibold hover:bg-violet-500/25"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen
                  </button>
                  {item.status !== 'mastered' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(item.id, 'mastered')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 font-semibold hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Mastered
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm sm:text-base font-bold text-white">{item.question}</p>
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-100 text-xs sm:text-sm">
                <span className="font-bold text-emerald-200">Correct Answer: </span>
                {item.options[item.correctIndex]} — {item.explanation}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
