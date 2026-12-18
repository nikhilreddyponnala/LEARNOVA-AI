import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RefreshCw, RotateCw, Volume2 } from 'lucide-react';
import type { FlashcardItem, StudyPack } from '../types/learnova';

interface FlashcardsViewProps {
  pack: StudyPack;
  onUpdatePack: (packId: string, partial: Partial<StudyPack>) => Promise<void>;
  onSpeak: (text: string, label: string) => void;
}

export function FlashcardsView({ pack, onUpdatePack, onSpeak }: FlashcardsViewProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cards = pack.flashcards || [];
  const current = cards[index];

  const markStatus = async (status: FlashcardItem['status']) => {
    if (!current) return;
    const updated = cards.map((c, i) => (i === index ? { ...c, status } : c));
    await onUpdatePack(pack.id, { flashcards: updated });
  };

  if (cards.length === 0) {
    return (
      <div className="max-w-3xl mx-auto glass-card rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-white">Flashcards — {pack.topic}</h1>
        <p className="text-sm text-slate-300 mt-2">
          No flashcards in this study pack yet. Generate flashcards from the AI Learning Studio.
        </p>
      </div>
    );
  }

  const knownCount = cards.filter((c) => c.status === 'known').length;
  const revCount = cards.filter((c) => c.status === 'revision').length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">{pack.topic} — Flashcards</h1>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Card {index + 1} of {cards.length} · {knownCount} Known · {revCount} For Revision
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              flipped ? current.back : current.front,
              `Flashcard ${index + 1} (${flipped ? 'Answer' : 'Term'})`
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Listen to Card
        </button>
      </div>

      {/* Interactive Flip Card */}
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className={`w-full min-h-[280px] rounded-2xl border p-8 text-left flex flex-col justify-between transition-all backdrop-blur-xl ${
          flipped
            ? 'bg-violet-500/15 border-violet-400/35 text-white shadow-xl shadow-violet-950/30'
            : 'glass-card text-white hover:border-[#4778E8]/60'
        }`}
      >
        <div className="flex items-center justify-between w-full text-xs font-semibold text-slate-400">
          <span>
            {flipped ? 'Answer / Definition' : 'Question / Term'} · {current.conceptTag}
          </span>
          <span className="inline-flex items-center gap-1 text-blue-300">
            <RotateCw className="w-3.5 h-3.5" />
            Click to flip
          </span>
        </div>

        <p className="text-lg sm:text-2xl font-bold leading-relaxed my-6 text-white">
          {flipped ? current.back : current.front}
        </p>

        <div className="text-xs text-slate-400">
          Status:{' '}
          <span className="font-semibold text-slate-100 capitalize">
            {current.status === 'known'
              ? 'Known'
              : current.status === 'revision'
              ? 'Marked for Revision'
              : 'Unreviewed'}
          </span>
        </div>
      </button>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => {
              setIndex((i) => Math.max(0, i - 1));
              setFlipped(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={index + 1 >= cards.length}
            onClick={() => {
              setIndex((i) => Math.min(cards.length - 1, i + 1));
              setFlipped(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-40"
          >
            Next
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => markStatus('revision')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-200 text-xs font-semibold hover:bg-amber-500/25"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Mark for Revision
          </button>
          <button
            type="button"
            onClick={() => markStatus('known')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Mark as Known
          </button>
        </div>
      </div>
    </div>
  );
}
