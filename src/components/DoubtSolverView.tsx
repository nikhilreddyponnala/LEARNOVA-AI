import React, { useEffect, useState } from 'react';
import { Loader2, MessageCircleQuestion, Send, Volume2 } from 'lucide-react';
import type { DoubtResponse, QuizQuestion, StudyPack } from '../types/learnova';

interface DoubtSolverViewProps {
  pack: StudyPack;
  aiConfigured: boolean;
  prefilledQuestion?: { question: QuizQuestion; selectedIndex: number } | null;
  onSpeak: (text: string, label: string) => void;
}

export function DoubtSolverView({
  pack,
  aiConfigured,
  prefilledQuestion,
  onSpeak,
}: DoubtSolverViewProps) {
  const [doubtInput, setDoubtInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<DoubtResponse | null>(null);

  useEffect(() => {
    if (prefilledQuestion) {
      const q = prefilledQuestion.question;
      const selText =
        prefilledQuestion.selectedIndex >= 0
          ? q.options[prefilledQuestion.selectedIndex]
          : 'Not answered yet';
      setDoubtInput(
        `Why is "${q.options[q.correctIndex]}" the right answer instead of "${selText}" for: "${q.question}"?`
      );
    }
  }, [prefilledQuestion]);

  const askDoubt = async (customText?: string) => {
    const queryText = (customText ?? doubtInput).trim();
    if (!queryText) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/doubt/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doubt: queryText,
          topic: pack.topic,
          questionText: prefilledQuestion?.question.question || '',
          selectedOption:
            prefilledQuestion && prefilledQuestion.selectedIndex >= 0
              ? prefilledQuestion.question.options[prefilledQuestion.selectedIndex]
              : '',
          correctOption: prefilledQuestion
            ? prefilledQuestion.question.options[prefilledQuestion.question.correctIndex]
            : '',
          contextNotes: `${pack.notes.introduction}\n${pack.notes.summary}`,
          language: pack.language || 'English',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Doubt solver failed.');
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to solve doubt.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askDoubt();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Doubt Solver</h1>
            <p className="text-sm text-slate-300 mt-1">
              Ask any question about <span className="font-semibold text-white">{pack.topic}</span>, a quiz mistake, or uploaded notes.
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/25 text-violet-300 flex items-center justify-center shrink-0">
            <MessageCircleQuestion className="w-5 h-5" />
          </div>
        </div>

        {prefilledQuestion && (
          <div className="p-3.5 rounded-xl bg-blue-500/15 border border-blue-400/25 text-xs text-blue-100">
            <span className="font-bold text-blue-200">Linked Quiz Question: </span>
            {prefilledQuestion.question.question}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            rows={3}
            value={doubtInput}
            onChange={(e) => setDoubtInput(e.target.value)}
            placeholder="Ask a conceptual question, e.g., Why does overfitting happen and how does dropout help?"
            className="w-full p-3.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!aiConfigured ? (
              <span className="text-xs text-amber-300">
                Configure GEMINI_API_KEY in Secrets to enable live AI doubt solving.
              </span>
            ) : (
              <span className="text-xs text-slate-400">
                Returns simple explanation, detailed breakdown, example, and follow-ups.
              </span>
            )}
            <button
              type="submit"
              disabled={loading || !doubtInput.trim() || !aiConfigured}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Solve My Doubt
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">
            {error}
          </div>
        )}
      </div>

      {response && (
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">AI Tutor Explanation</h2>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  `${response.simpleExplanation} Detailed explanation: ${response.detailedExplanation} Real world example: ${response.realWorldExample}`,
                  'AI Doubt Solver Response'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Listen to Response
            </button>
          </div>

          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-100 space-y-1">
            <p className="text-xs font-bold text-emerald-200">Simple Explanation</p>
            <p className="text-sm leading-relaxed">{response.simpleExplanation}</p>
          </div>

          <div className="p-4 rounded-xl bg-blue-500/15 border border-blue-400/25 text-blue-100 space-y-1">
            <p className="text-xs font-bold text-blue-200">Detailed Explanation</p>
            <p className="text-sm leading-relaxed">{response.detailedExplanation}</p>
          </div>

          <div className="p-4 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-100 space-y-1">
            <p className="text-xs font-bold text-violet-200">Real-World Example</p>
            <p className="text-sm leading-relaxed">{response.realWorldExample}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <p className="text-xs font-bold text-white mb-2">Related Concepts</p>
              <p className="text-xs text-slate-300">{response.relatedConcepts.join(' · ')}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-white mb-2">Follow-Up Questions</p>
              <div className="space-y-1.5">
                {response.followUpQuestions.map((fq, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setDoubtInput(fq);
                      void askDoubt(fq);
                    }}
                    className="block text-left text-xs text-blue-300 hover:underline"
                  >
                    → {fq}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 pt-2 border-t border-white/10">
            Attribution: {response.sourceAttribution}
          </p>
        </div>
      )}
    </div>
  );
}
