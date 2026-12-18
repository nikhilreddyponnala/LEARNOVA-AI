import { useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  Edit3,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import type { StructuredNotes, StudyPack } from '../types/learnova';

interface SmartNotesViewProps {
  pack: StudyPack;
  onUpdatePack: (packId: string, partial: Partial<StudyPack>) => Promise<void>;
  onSpeak: (text: string, label: string) => void;
}

export function SmartNotesView({ pack, onUpdatePack, onSpeak }: SmartNotesViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [editing, setEditing] = useState(false);
  const [draftNotes, setDraftNotes] = useState<StructuredNotes>(pack.notes);

  const notes = editing ? draftNotes : pack.notes;
  const q = searchTerm.trim().toLowerCase();

  const matches = (text: string) => !q || text.toLowerCase().includes(q);

  const handleSaveEdit = async () => {
    await onUpdatePack(pack.id, { notes: draftNotes });
    setEditing(false);
  };

  const handleListenAll = () => {
    const narration = [
      `Smart Notes for ${pack.topic}.`,
      notes.introduction,
      `Key points: ${notes.keyPoints.join('. ')}.`,
      `Summary: ${notes.summary}`,
    ].join(' ');
    onSpeak(narration, `Smart Notes: ${pack.topic}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Toolbar */}
      <div className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-white">{pack.topic} — Smart Notes</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {pack.difficulty} · {pack.language}
            {pack.sourceFileName ? ` · Source: ${pack.sourceFileName}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search notes..."
              className="pl-8 pr-3 py-2 rounded-xl border border-white/15 text-xs text-slate-100 placeholder:text-slate-500 bg-white/5 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            />
          </div>

          <button
            type="button"
            onClick={handleListenAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Listen Notes
          </button>

          <button
            type="button"
            onClick={() => onUpdatePack(pack.id, { bookmarked: !pack.bookmarked })}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
              pack.bookmarked
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {pack.bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
              >
                <Check className="w-3.5 h-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftNotes(pack.notes);
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraftNotes(pack.notes);
                setEditing(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Notes
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Introduction */}
      {matches(notes.introduction) && (
        <section className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-bold text-white">Topic Introduction</h2>
            <button
              type="button"
              onClick={() => onSpeak(notes.introduction, 'Topic Introduction')}
              className="text-xs font-medium text-blue-300 hover:underline no-print"
            >
              Listen
            </button>
          </div>
          {editing ? (
            <textarea
              rows={3}
              value={draftNotes.introduction}
              onChange={(e) => setDraftNotes({ ...draftNotes, introduction: e.target.value })}
              className="w-full p-3 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            />
          ) : (
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{notes.introduction}</p>
          )}
        </section>
      )}

      {/* Translucent Blue Glass: Definitions & Terminology */}
      <section className="bg-blue-500/10 backdrop-blur-xl border border-blue-400/25 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-blue-200">Definitions & Important Terminology</h2>
          <button
            type="button"
            onClick={() =>
              onSpeak(
                notes.definitions.map((d) => `${d.term}: ${d.definition}`).join('. '),
                'Definitions'
              )
            }
            className="text-xs font-semibold text-blue-300 hover:underline no-print"
          >
            Listen Section
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {notes.definitions
            .filter((d) => matches(`${d.term} ${d.definition}`))
            .map((d, idx) => (
              <div key={idx} className="glass-subcard rounded-xl p-4">
                <p className="text-sm font-bold text-white">{d.term}</p>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{d.definition}</p>
              </div>
            ))}
        </div>
        {notes.terminology?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-blue-400/20 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {notes.terminology
              .filter((t) => matches(`${t.term} ${t.meaning}`))
              .map((t, i) => (
                <div key={i} className="text-xs text-slate-300 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2">
                  <span className="font-semibold text-white">{t.term}: </span>
                  {t.meaning}
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Translucent Emerald Glass: Key Concepts, Subtopics, Advantages & Disadvantages */}
      <section className="bg-emerald-500/10 backdrop-blur-xl border border-emerald-400/25 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-emerald-200">Important Concepts & Subtopics</h2>
          <button
            type="button"
            onClick={() =>
              onSpeak(
                notes.importantConcepts.map((c) => `${c.title}. ${c.detail}`).join(' '),
                'Important Concepts'
              )
            }
            className="text-xs font-semibold text-emerald-300 hover:underline no-print"
          >
            Listen Section
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {notes.importantConcepts
            .filter((c) => matches(`${c.title} ${c.detail}`))
            .map((c, idx) => (
              <div key={idx} className="glass-subcard rounded-xl p-4">
                <p className="text-sm font-bold text-white">{c.title}</p>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">{c.detail}</p>
              </div>
            ))}
        </div>

        {notes.subtopics?.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {notes.subtopics
              .filter((s) => matches(`${s.title} ${s.summary}`))
              .map((s, idx) => (
                <div key={idx} className="bg-white/[0.04] border border-white/10 rounded-xl p-3.5">
                  <p className="text-xs font-bold text-emerald-200">{s.title}</p>
                  <p className="text-xs text-slate-300 mt-1">{s.summary}</p>
                </div>
              ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-subcard rounded-xl p-4">
            <h3 className="text-sm font-bold text-emerald-200 mb-2">Advantages</h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200 list-disc pl-4">
              {notes.advantages.filter(matches).map((adv, i) => (
                <li key={i}>{adv}</li>
              ))}
            </ul>
          </div>
          <div className="glass-subcard rounded-xl p-4">
            <h3 className="text-sm font-bold text-slate-100 mb-2">Disadvantages & Trade-offs</h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200 list-disc pl-4">
              {notes.disadvantages.filter(matches).map((dis, i) => (
                <li key={i}>{dis}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Translucent Amber Glass: Important Points & Summary */}
      <section className="bg-amber-500/10 backdrop-blur-xl border border-amber-400/25 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-amber-200">Important Points & Summary</h2>
          <button
            type="button"
            onClick={() =>
              onSpeak(`${notes.keyPoints.join('. ')}. Summary: ${notes.summary}`, 'Important Points and Summary')
            }
            className="text-xs font-semibold text-amber-300 hover:underline no-print"
          >
            Listen Section
          </button>
        </div>
        <ul className="space-y-2">
          {notes.keyPoints.filter(matches).map((pt, i) => (
            <li key={i} className="glass-subcard rounded-xl px-4 py-2.5 text-sm text-slate-100">
              {pt}
            </li>
          ))}
        </ul>
        <div className="bg-white/[0.06] rounded-xl p-4 border border-amber-400/20">
          <p className="text-xs font-bold text-amber-200 mb-1">Summary</p>
          {editing ? (
            <textarea
              rows={3}
              value={draftNotes.summary}
              onChange={(e) => setDraftNotes({ ...draftNotes, summary: e.target.value })}
              className="w-full p-2 rounded-lg border border-white/15 bg-white/5 text-sm text-slate-100"
            />
          ) : (
            <p className="text-sm text-slate-200 leading-relaxed">{notes.summary}</p>
          )}
        </div>
      </section>

      {/* Translucent Violet Glass: Examples & Applications */}
      <section className="bg-violet-500/10 backdrop-blur-xl border border-violet-400/25 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-violet-200">Real-World Examples & Applications</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {notes.realWorldExamples
            .filter((ex) => matches(`${ex.title} ${ex.scenario}`))
            .map((ex, i) => (
              <div key={i} className="glass-subcard rounded-xl p-4">
                <p className="text-sm font-bold text-white">{ex.title}</p>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{ex.scenario}</p>
              </div>
            ))}
        </div>
        {notes.applications?.length > 0 && (
          <div className="glass-subcard rounded-xl p-4">
            <p className="text-xs font-bold text-violet-200 mb-2">Applications</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-200">
              {notes.applications.filter(matches).map((app, i) => (
                <span key={i}>• {app}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Translucent Pink Glass: Important Questions */}
      <section className="bg-pink-500/10 backdrop-blur-xl border border-pink-400/25 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-pink-200 mb-3">Important Review Questions</h2>
        <ul className="space-y-2">
          {notes.importantQuestions.filter(matches).map((iq, i) => (
            <li key={i} className="glass-subcard rounded-xl px-4 py-3 text-sm font-medium text-slate-100">
              {i + 1}. {iq}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
