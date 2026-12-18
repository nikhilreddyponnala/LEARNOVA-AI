import { useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Loader2,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  CompetitiveQuestion,
  DifficultyLevel,
  InterviewQuestion,
  StudyPack,
} from '../types/learnova';

interface BeyondAcademicsViewProps {
  initialTab: 'competitive' | 'interview';
  pack: StudyPack;
  aiConfigured: boolean;
  onSpeak: (text: string, label: string) => void;
}

const COMPETITIVE_EXAMS = ['GATE', 'JEE', 'EAMCET', 'UPSC', 'Other Competitive Exam'];
const PLACEMENT_TRACKS = [
  'Aptitude',
  'Logical Reasoning',
  'Verbal Ability',
  'Technical MCQs',
  'Coding Concepts',
];
const INTERVIEW_TRACKS = [
  'Python',
  'Java',
  'C and C++',
  'Data Structures',
  'Algorithms',
  'DBMS',
  'Operating Systems',
  'Computer Networks',
  'Artificial Intelligence',
  'Machine Learning',
];

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function BeyondAcademicsView({
  initialTab,
  pack,
  aiConfigured,
  onSpeak,
}: BeyondAcademicsViewProps) {
  const [category, setCategory] = useState<'competitive' | 'placement' | 'interview'>(
    initialTab === 'interview' ? 'interview' : 'competitive'
  );
  const [examOrTrack, setExamOrTrack] = useState(
    initialTab === 'interview' ? 'Artificial Intelligence' : 'GATE'
  );
  const [subject, setSubject] = useState('Computer Science & AI');
  const [topic, setTopic] = useState(pack.topic || 'Artificial Intelligence');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [compQuestions, setCompQuestions] = useState<CompetitiveQuestion[]>(
    pack.competitiveQuestions || []
  );
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [interviewItems, setInterviewItems] = useState<InterviewQuestion[]>(
    pack.interviewQuestions || []
  );
  const [revealedInterviews, setRevealedInterviews] = useState<Set<string>>(new Set());

  const trackOptions =
    category === 'competitive'
      ? COMPETITIVE_EXAMS
      : category === 'placement'
      ? PLACEMENT_TRACKS
      : INTERVIEW_TRACKS;

  const handleCategorySwitch = (nextCat: 'competitive' | 'placement' | 'interview') => {
    setCategory(nextCat);
    if (nextCat === 'competitive') setExamOrTrack(COMPETITIVE_EXAMS[0]);
    if (nextCat === 'placement') setExamOrTrack(PLACEMENT_TRACKS[0]);
    if (nextCat === 'interview') setExamOrTrack(INTERVIEW_TRACKS[0]);
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/competitive/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          examOrTrack,
          subject,
          topic,
          difficulty,
          count: 5,
          language: pack.language || 'English',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate practice material.');

      if (category === 'interview') {
        setInterviewItems(data.interviewQuestions || []);
        setRevealedInterviews(new Set());
      } else {
        setCompQuestions(data.questions || []);
        setSelectedMap({});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-300">Beyond Academics</p>
            <h1 className="text-2xl font-bold text-white">
              Competitive Exams, Technical Interviews & Placements
            </h1>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-white/5 border border-white/10 rounded-xl">
            {[
              { id: 'competitive' as const, label: 'Competitive Exams', icon: Award },
              { id: 'interview' as const, label: 'Technical Interviews', icon: Briefcase },
              { id: 'placement' as const, label: 'Placement Prep', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleCategorySwitch(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active ? 'bg-[#4778E8] text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Practice Disclaimer */}
        <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-100 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            <span className="font-bold text-amber-200">Source Transparency: </span>
            Practice questions generated here are <span className="font-semibold">AI-generated practice questions</span> modeled on exam concepts—never labeled or represented as official previous-year exam papers.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">
              {category === 'competitive' ? 'Examination' : category === 'placement' ? 'Placement Area' : 'Technical Track'}
            </label>
            <select
              value={examOrTrack}
              onChange={(e) => setExamOrTrack(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-white/5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              {trackOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-white/5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Topic Focus</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-white/5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-white/5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {!aiConfigured ? (
            <span className="text-xs text-amber-300">
              Showing sample practice items. Configure GEMINI_API_KEY in Secrets to generate new sets.
            </span>
          ) : (
            <span className="text-xs text-slate-400">Generates 5 targeted practice items with detailed explanations.</span>
          )}
          <button
            type="button"
            disabled={loading || !aiConfigured}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Practice Set
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">{error}</div>
        )}
      </div>

      {/* Results List */}
      {category === 'interview' ? (
        <div className="space-y-4">
          {interviewItems.map((item, idx) => {
            const open = revealedInterviews.has(item.id);
            return (
              <div key={item.id} className="glass-card rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-blue-300">
                      Q{idx + 1} · {item.track} · {item.difficulty}
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-white mt-1">{item.question}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(
                        `Interview Question: ${item.question}. Ideal Answer: ${item.idealAnswer}`,
                        `Interview Q${idx + 1}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25 shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen Answer
                  </button>
                </div>

                {!open ? (
                  <button
                    type="button"
                    onClick={() => setRevealedInterviews((prev) => new Set(prev).add(item.id))}
                    className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
                  >
                    Reveal Ideal Interview Answer
                  </button>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-100 text-sm leading-relaxed">
                      <p className="text-xs font-bold text-emerald-200 mb-1">Ideal Answer</p>
                      {item.idealAnswer}
                    </div>
                    {item.exampleCodeOrScenario && (
                      <pre className="p-4 rounded-xl bg-black/60 border border-white/10 text-slate-100 text-xs overflow-x-auto font-mono">
                        {item.exampleCodeOrScenario}
                      </pre>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-blue-500/15 border border-blue-400/25 text-blue-100">
                        <p className="font-bold text-blue-200 mb-1">Key Takeaways</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {item.keyTakeaways.map((kt, i) => (
                            <li key={i}>{kt}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-3.5 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-100">
                        <p className="font-bold text-violet-200 mb-1">Likely Follow-Up Probe</p>
                        <p>{item.followUpProbe}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {interviewItems.length === 0 && (
            <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-300">
              Select a technical track above and click Generate Practice Set.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {compQuestions.map((q, qIdx) => {
            const chosen = selectedMap[q.id];
            const answered = chosen !== undefined;
            return (
              <div key={q.id} className="glass-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-blue-300">
                    {q.examOrTrack} · {q.subject} · AI-Generated Practice
                  </span>
                  <span>{q.difficulty}</span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {qIdx + 1}. {q.question}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oIdx) => {
                    const isSel = chosen === oIdx;
                    const isRight = oIdx === q.correctIndex;
                    let cls = 'border-white/10 bg-white/[0.04] hover:border-[#4778E8]/60 text-slate-100';
                    if (answered && isRight) cls = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
                    else if (answered && isSel && !isRight) cls = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setSelectedMap((prev) => ({ ...prev, [q.id]: oIdx }));
                          onSpeak(
                            oIdx === q.correctIndex
                              ? `Correct! ${q.correctExplanation}`
                              : `Incorrect. ${q.optionExplanations[oIdx]} The correct answer is ${q.options[q.correctIndex]}. ${q.correctExplanation}`,
                            `${q.examOrTrack} Q${qIdx + 1}`
                          );
                        }}
                        className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>
                          <span className="font-bold mr-2">{LETTERS[oIdx]}.</span>
                          {opt}
                        </span>
                        {answered && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {answered && isSel && !isRight && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="p-4 rounded-xl glass-subcard space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">Detailed Explanation</span>
                      <button
                        type="button"
                        onClick={() => onSpeak(q.correctExplanation, `${q.examOrTrack} Explanation`)}
                        className="inline-flex items-center gap-1 text-blue-300 font-semibold hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Listen Explanation
                      </button>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{q.correctExplanation}</p>
                    <p className="text-[11px] text-slate-400 italic">{q.practiceNotice}</p>
                  </div>
                )}
              </div>
            );
          })}
          {compQuestions.length === 0 && (
            <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-300">
              Select an examination or placement track above and generate practice questions.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
