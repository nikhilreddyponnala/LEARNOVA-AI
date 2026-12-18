import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  DifficultyLevel,
  QuizAnswerRecord,
  QuizAttempt,
  QuizQuestion,
  RevisionItem,
  StudyPack,
} from '../types/learnova';

interface QuizEngineViewProps {
  pack: StudyPack;
  aiConfigured: boolean;
  initialQuestions?: QuizQuestion[];
  initialMode?: 'standard' | 'adaptive' | 'revision';
  adaptiveNote?: string | null;
  autoRead: boolean;
  onToggleAutoRead: (val: boolean) => void;
  onSpeak: (text: string, label: string) => void;
  onStopSpeech: () => void;
  onRecordAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => Promise<QuizAttempt>;
  onSaveRevisionItem: (item: Omit<RevisionItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onAskDoubtAboutQuestion: (payload: {
    question: QuizQuestion;
    selectedIndex: number;
  }) => void;
  onOpenProgress: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizEngineView({
  pack,
  aiConfigured,
  initialQuestions,
  initialMode = 'standard',
  adaptiveNote = null,
  autoRead,
  onToggleAutoRead,
  onSpeak,
  onStopSpeech,
  onRecordAttempt,
  onSaveRevisionItem,
  onAskDoubtAboutQuestion,
  onOpenProgress,
}: QuizEngineViewProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initialQuestions && initialQuestions.length > 0 ? initialQuestions : pack.quizQuestions
  );
  const [mode, setMode] = useState<'standard' | 'adaptive' | 'revision'>(initialMode);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(pack.difficulty);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15 | 20>(5);
  const [topicOverride, setTopicOverride] = useState(pack.topic);
  const [modeBanner, setModeBanner] = useState<string | null>(adaptiveNote);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittedMap, setSubmittedMap] = useState<Record<number, boolean>>({});
  const [hintLevelMap, setHintLevelMap] = useState<Record<number, number>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const savedAttemptRef = useRef(false);

  useEffect(() => {
    const nextQs =
      initialQuestions && initialQuestions.length > 0 ? initialQuestions : pack.quizQuestions;
    setQuestions(nextQs);
    setMode(initialMode);
    setDifficulty(pack.difficulty);
    setTopicOverride(pack.topic);
    setModeBanner(adaptiveNote);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setSubmittedMap({});
    setHintLevelMap({});
    setElapsedSeconds(0);
    setQuizFinished(false);
    setReviewMode(false);
    savedAttemptRef.current = false;
  }, [pack.id, initialQuestions, initialMode, adaptiveNote, pack.difficulty, pack.topic, pack.quizQuestions]);

  useEffect(() => {
    if (quizFinished || questions.length === 0) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [quizFinished, questions.length]);

  const currentQ = questions[currentIndex];
  const selectedOpt = selectedAnswers[currentIndex];
  const isSubmitted = Boolean(submittedMap[currentIndex]);
  const currentHintLevel = hintLevelMap[currentIndex] || 0;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const buildExplanationSpeech = (q: QuizQuestion, chosenIdx: number) => {
    const isCorrect = chosenIdx === q.correctIndex;
    if (isCorrect) {
      return `Correct Answer! ${q.correctExplanation} Underlying concept: ${q.underlyingConcept}. Practical example: ${q.example}.`;
    }
    const chosenText = q.options[chosenIdx] || '';
    const rightText = q.options[q.correctIndex] || '';
    return `Let's understand your mistake. You selected "${chosenText}". ${
      q.optionExplanations[chosenIdx] || ''
    } The correct answer is "${rightText}". ${q.correctExplanation} Simple example: ${q.example}.`;
  };

  const handleSubmitCurrent = async () => {
    if (selectedOpt === undefined || !currentQ || isSubmitted) return;
    setSubmittedMap((prev) => ({ ...prev, [currentIndex]: true }));

    const isCorrect = selectedOpt === currentQ.correctIndex;
    if (!isCorrect) {
      await onSaveRevisionItem({
        studyPackId: pack.id,
        topic: topicOverride || pack.topic,
        conceptTag: currentQ.conceptTag,
        question: currentQ.question,
        options: currentQ.options,
        correctIndex: currentQ.correctIndex,
        selectedIndex: selectedOpt,
        explanation: currentQ.correctExplanation,
        optionExplanations: currentQ.optionExplanations,
        example: currentQ.example,
        relatedConcepts: currentQ.relatedConcepts,
        status: 'mistake',
      });
    }

    if (autoRead) {
      onSpeak(buildExplanationSpeech(currentQ, selectedOpt), `Q${currentIndex + 1} Feedback`);
    }
  };

  const handleFinishQuiz = async () => {
    onStopSpeech();
    setQuizFinished(true);
    if (savedAttemptRef.current) return;
    savedAttemptRef.current = true;

    const answers: QuizAnswerRecord[] = questions.map((q, idx) => {
      const sel = selectedAnswers[idx] ?? -1;
      return {
        questionId: q.id,
        question: q.question,
        conceptTag: q.conceptTag,
        selectedIndex: sel,
        correctIndex: q.correctIndex,
        isCorrect: sel === q.correctIndex,
        hintsUsed: hintLevelMap[idx] || 0,
      };
    });

    const score = answers.filter((a) => a.isCorrect).length;
    const totalQuestions = questions.length;
    const accuracyPercent = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const weakConcepts = Array.from(new Set(answers.filter((a) => !a.isCorrect).map((a) => a.conceptTag)));
    const strongConcepts = Array.from(new Set(answers.filter((a) => a.isCorrect).map((a) => a.conceptTag)));

    await onRecordAttempt({
      studyPackId: pack.id,
      topic: topicOverride || pack.topic,
      difficulty,
      mode,
      score,
      totalQuestions,
      accuracyPercent,
      timeSpentSeconds: elapsedSeconds,
      weakConcepts,
      strongConcepts,
      answers,
    });
  };

  const handleBookmarkQuestion = async () => {
    if (!currentQ) return;
    setBookmarkedIds((prev) => new Set(prev).add(currentQ.id));
    await onSaveRevisionItem({
      studyPackId: pack.id,
      topic: topicOverride || pack.topic,
      conceptTag: currentQ.conceptTag,
      question: currentQ.question,
      options: currentQ.options,
      correctIndex: currentQ.correctIndex,
      selectedIndex: selectedOpt ?? -1,
      explanation: currentQ.correctExplanation,
      optionExplanations: currentQ.optionExplanations,
      example: currentQ.example,
      relatedConcepts: currentQ.relatedConcepts,
      status: 'bookmarked',
    });
  };

  const handleGenerateCustomQuiz = async (adaptiveNext = false) => {
    setGenError(null);
    setGenerating(true);
    try {
      const weak = adaptiveNext
        ? Array.from(
            new Set(
              questions
                .filter((q, idx) => selectedAnswers[idx] !== q.correctIndex)
                .map((q) => q.conceptTag)
            )
          )
        : [];

      const nextDiff: DifficultyLevel = adaptiveNext
        ? (() => {
            const score = questions.filter((q, idx) => selectedAnswers[idx] === q.correctIndex).length;
            const pct = questions.length > 0 ? (score / questions.length) * 100 : 50;
            if (pct >= 80 && difficulty === 'Beginner') return 'Intermediate';
            if (pct >= 80 && difficulty === 'Intermediate') return 'Advanced';
            if (pct >= 80 && difficulty === 'Advanced') return 'Expert';
            if (pct < 50 && difficulty === 'Expert') return 'Advanced';
            if (pct < 50 && difficulty === 'Advanced') return 'Intermediate';
            if (pct < 50 && difficulty === 'Intermediate') return 'Beginner';
            return difficulty;
          })()
        : difficulty;

      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicOverride || pack.topic,
          content: pack.notes.summary,
          difficulty: nextDiff,
          count: adaptiveNext ? 5 : questionCount,
          language: pack.language || 'English',
          mode: adaptiveNext ? 'adaptive' : 'standard',
          weakConcepts: weak,
          sourceFileName: pack.sourceFileName || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate quiz.');

      setQuestions(data.questions);
      setDifficulty(nextDiff);
      setMode(adaptiveNext ? 'adaptive' : 'standard');
      setModeBanner(data.adaptiveSummary);
      setCurrentIndex(0);
      setSelectedAnswers({});
      setSubmittedMap({});
      setHintLevelMap({});
      setElapsedSeconds(0);
      setQuizFinished(false);
      setReviewMode(false);
      savedAttemptRef.current = false;
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const scoreCount = questions.filter((q, idx) => selectedAnswers[idx] === q.correctIndex).length;
  const accuracyPct = questions.length > 0 ? Math.round((scoreCount / questions.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Quiz Configuration & Status Bar */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              {topicOverride || pack.topic} — Quiz
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {mode === 'adaptive' ? 'Adaptive Mode' : mode === 'revision' ? 'Smart Revision Mode' : 'Standard Quiz'} · {difficulty} · {questions.length} Questions (4 options each)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRead}
                onChange={(e) => onToggleAutoRead(e.target.checked)}
                className="accent-[#4778E8]"
              />
              Auto-read Explanations
            </label>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-400/25 text-blue-200 text-xs font-mono font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {formatTime(elapsedSeconds)}
            </div>
          </div>
        </div>

        {/* Custom Quiz Generator Controls */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Topic</label>
            <input
              type="text"
              value={topicOverride}
              onChange={(e) => setTopicOverride(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-100 bg-white/5 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Count</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value) as 5 | 10 | 15 | 20)}
              className="px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-100 bg-white/5 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={20}>20 Questions</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-100 bg-white/5 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </select>
          </div>
          <button
            type="button"
            disabled={generating || !aiConfigured}
            onClick={() => handleGenerateCustomQuiz(false)}
            title={!aiConfigured ? 'Configure GEMINI_API_KEY to generate new quizzes' : undefined}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generate New Quiz
          </button>
        </div>

        {modeBanner && (
          <div className="mt-3 p-3 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-medium">
            {modeBanner}
          </div>
        )}

        {genError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">
            {genError}
          </div>
        )}
      </div>

      {/* Final Score Summary View */}
      {quizFinished && !reviewMode ? (
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <p className="text-xs font-semibold text-blue-300">Quiz Completed</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Final Score: <span className="tabular-nums">{scoreCount} / {questions.length}</span> ({accuracyPct}%)
              </h2>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">
                Time elapsed: {formatTime(elapsedSeconds)} · Difficulty: {difficulty}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewMode(true);
                  setCurrentIndex(0);
                }}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
              >
                Review All Answers
              </button>
              <button
                type="button"
                onClick={onOpenProgress}
                className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25"
              >
                View My Progress
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl glass-subcard">
              <p className="text-xs font-bold text-white mb-2">Question-by-Question Breakdown</p>
              <div className="space-y-2">
                {questions.map((q, idx) => {
                  const ok = selectedAnswers[idx] === q.correctIndex;
                  return (
                    <div key={q.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-slate-300">
                        Q{idx + 1}. {q.conceptTag}
                      </span>
                      <span className={`font-semibold shrink-0 ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {ok ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-100 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-violet-200 mb-1">Adaptive Next Step</p>
                <p className="text-xs leading-relaxed">
                  {accuracyPct >= 80
                    ? 'Strong mastery! Learnova recommends stepping up difficulty for deeper retention.'
                    : 'Learnova identified missed concepts and saved them to Smart Revision. Generate a targeted 5-question adaptive quiz next.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {aiConfigured && (
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handleGenerateCustomQuiz(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
                  >
                    {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Generate 5 Adaptive Follow-Up MCQs
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setSubmittedMap({});
                    setHintLevelMap({});
                    setCurrentIndex(0);
                    setElapsedSeconds(0);
                    setQuizFinished(false);
                    savedAttemptRef.current = false;
                  }}
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/10 text-slate-100 text-xs font-semibold hover:bg-white/15"
                >
                  Retake Same Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : currentQ ? (
        /* Active Single-Question Card */
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Progress Header */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-100 tabular-nums">
                Question {currentIndex + 1} of {questions.length} · {currentQ.conceptTag}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSpeak(
                      `Question ${currentIndex + 1}: ${currentQ.question}. Option A: ${currentQ.options[0]}. Option B: ${currentQ.options[1]}. Option C: ${currentQ.options[2]}. Option D: ${currentQ.options[3]}.`,
                      `Question ${currentIndex + 1}`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-400/25 text-violet-200 font-semibold hover:bg-violet-500/25"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Read Question & Options
                </button>
                <button
                  type="button"
                  onClick={handleBookmarkQuestion}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium ${
                    bookmarkedIds.has(currentQ.id)
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {bookmarkedIds.has(currentQ.id) ? 'Bookmarked' : 'Bookmark'}
                </button>
              </div>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#4778E8] transition-all duration-200"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Text */}
          <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
            {currentQ.question}
          </h2>

          {/* Hint Before Answer (Progressive 3 Levels) */}
          {!isSubmitted && !reviewMode && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={currentHintLevel >= 3}
                  onClick={() =>
                    setHintLevelMap((prev) => ({
                      ...prev,
                      [currentIndex]: Math.min(3, (prev[currentIndex] || 0) + 1),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-200 text-xs font-semibold hover:bg-amber-500/25 disabled:opacity-50"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {currentHintLevel === 0
                    ? 'Show Hint 1 (Small Clue)'
                    : currentHintLevel === 1
                    ? 'Show Hint 2 (Conceptual Clue)'
                    : currentHintLevel === 2
                    ? 'Show Hint 3 (Example Clue)'
                    : 'All 3 Hints Revealed'}
                </button>
                <span className="text-xs text-slate-400 tabular-nums">
                  Hints used: {currentHintLevel} / 3
                </span>
              </div>

              {currentHintLevel > 0 && (
                <div className="space-y-1.5">
                  {currentQ.hints.slice(0, currentHintLevel).map((hint, hIdx) => (
                    <div
                      key={hIdx}
                      className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/25 text-xs text-amber-100"
                    >
                      <span className="font-bold text-amber-200">
                        Hint {hIdx + 1} ({hIdx === 0 ? 'Small Clue' : hIdx === 1 ? 'Conceptual Clue' : 'Example Clue'}):{' '}
                      </span>
                      {hint}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4 Selectable Options */}
          <div className="space-y-3">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOpt === idx;
              const showResult = isSubmitted || reviewMode;
              const isCorrectOpt = idx === currentQ.correctIndex;

              let cardClass =
                'border-white/10 bg-white/[0.04] hover:border-[#4778E8]/60 hover:bg-blue-500/10 text-slate-100';
              if (!showResult && isSelected) {
                cardClass = 'border-[#4778E8] bg-blue-500/20 text-white ring-2 ring-[#4778E8]/30';
              } else if (showResult && isCorrectOpt) {
                cardClass = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
              } else if (showResult && isSelected && !isCorrectOpt) {
                cardClass = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={showResult}
                  onClick={() => setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: idx }))}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${cardClass}`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                      showResult && isCorrectOpt
                        ? 'bg-emerald-600 text-white'
                        : showResult && isSelected && !isCorrectOpt
                        ? 'bg-rose-600 text-white'
                        : isSelected
                        ? 'bg-[#4778E8] text-white'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm font-medium leading-relaxed flex-1 pt-0.5">{opt}</span>
                  {showResult && isCorrectOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  {showResult && isSelected && !isCorrectOpt && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Submit Action before reveal */}
          {!isSubmitted && !reviewMode && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous Question
              </button>

              <button
                type="button"
                disabled={selectedOpt === undefined}
                onClick={handleSubmitCurrent}
                className="px-6 py-2.5 rounded-xl bg-[#4778E8] text-white text-sm font-semibold hover:bg-[#3A68D4] transition-colors disabled:opacity-40"
              >
                Submit Answer
              </button>
            </div>
          )}

          {/* Detailed Post-Submission Explanation Panel */}
          {(isSubmitted || reviewMode) && (
            <div className="space-y-4 pt-4 border-t border-white/10">
              {selectedOpt === currentQ.correctIndex ? (
                <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-200">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-base font-bold">Correct Answer!</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSpeak(
                          buildExplanationSpeech(currentQ, selectedOpt ?? currentQ.correctIndex),
                          `Q${currentIndex + 1} Explanation`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-emerald-100 border border-emerald-400/30 text-xs font-semibold hover:bg-white/15"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen Explanation
                    </button>
                  </div>
                  <p className="text-sm text-emerald-100 leading-relaxed">{currentQ.correctExplanation}</p>
                  <div className="glass-subcard rounded-xl p-3.5 text-xs text-slate-200 space-y-1.5">
                    <p>
                      <span className="font-bold text-white">Underlying Concept: </span>
                      {currentQ.underlyingConcept}
                    </p>
                    <p>
                      <span className="font-bold text-white">Practical Example: </span>
                      {currentQ.example}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-rose-500/15 border border-rose-400/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-rose-200">
                      <AlertCircle className="w-5 h-5 text-rose-400" />
                      <h3 className="text-base font-bold">Let&apos;s Understand Your Mistake</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSpeak(
                          buildExplanationSpeech(currentQ, selectedOpt ?? 0),
                          `Q${currentIndex + 1} Correction`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-rose-100 border border-rose-400/30 text-xs font-semibold hover:bg-white/15"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen Explanation
                    </button>
                  </div>

                  {selectedOpt !== undefined && selectedOpt >= 0 && (
                    <p className="text-xs sm:text-sm text-rose-100 leading-relaxed">
                      <span className="font-bold text-rose-200">Why Option {OPTION_LETTERS[selectedOpt]} is incorrect: </span>
                      {currentQ.optionExplanations[selectedOpt]}
                    </p>
                  )}

                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-xs sm:text-sm text-emerald-100 space-y-1.5">
                    <p className="font-bold text-emerald-200">
                      Correct Answer: Option {OPTION_LETTERS[currentQ.correctIndex]} — {currentQ.options[currentQ.correctIndex]}
                    </p>
                    <p>{currentQ.correctExplanation}</p>
                  </div>

                  <div className="glass-subcard rounded-xl p-3.5 text-xs text-slate-200 space-y-1.5">
                    <p>
                      <span className="font-bold text-white">Simple Conceptual Breakdown: </span>
                      {currentQ.underlyingConcept}
                    </p>
                    <p>
                      <span className="font-bold text-white">Example: </span>
                      {currentQ.example}
                    </p>
                  </div>
                </div>
              )}

              {/* Breakdown of All Four Options */}
              <div className="p-4 rounded-xl glass-subcard space-y-2">
                <p className="text-xs font-bold text-white">
                  Detailed Breakdown of All Four Options
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQ.options.map((optText, oIdx) => {
                    const isRight = oIdx === currentQ.correctIndex;
                    return (
                      <div
                        key={oIdx}
                        className={`p-3 rounded-xl border text-xs ${
                          isRight
                            ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-100'
                            : 'bg-white/[0.04] border-white/10 text-slate-300'
                        }`}
                      >
                        <p className="font-bold text-white mb-1">
                          Option {OPTION_LETTERS[oIdx]} ({isRight ? 'Correct' : 'Incorrect'}): {optText}
                        </p>
                        <p className="leading-relaxed">{currentQ.optionExplanations[oIdx]}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-400">
                  <span>
                    Related Concepts: {currentQ.relatedConcepts?.join(' · ') || currentQ.conceptTag}
                  </span>
                  {currentQ.sourceRef && (
                    <span>
                      {currentQ.sourceRef.type === 'source' ? 'Source' : 'Note'}: {currentQ.sourceRef.label}
                    </span>
                  )}
                </div>
              </div>

              {/* Navigation & Ask AI About This Question */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => {
                      onStopSpeech();
                      setCurrentIndex((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onAskDoubtAboutQuestion({
                        question: currentQ,
                        selectedIndex: selectedOpt ?? -1,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
                  >
                    <MessageCircleQuestion className="w-3.5 h-3.5" />
                    Ask AI About This Question
                  </button>
                </div>

                {currentIndex + 1 < questions.length ? (
                  <button
                    type="button"
                    onClick={() => {
                      onStopSpeech();
                      setCurrentIndex((i) => i + 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                  >
                    Next Question
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : reviewMode ? (
                  <button
                    type="button"
                    onClick={() => setReviewMode(false)}
                    className="px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                  >
                    Back to Score Summary
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishQuiz}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Finish & Save Quiz Score
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-300">No questions available for this topic yet. Generate a quiz above.</p>
        </div>
      )}
    </div>
  );
}
