import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  FileText,
  FileUp,
  GitBranch,
  HelpCircle,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { DifficultyLevel, NavSectionId, SourceType, StudyPack } from '../types/learnova';
import { SAMPLE_AI_STUDY_PACK } from '../data/sampleAiTopic';

interface LearningStudioViewProps {
  activePack: StudyPack;
  aiConfigured: boolean;
  onSavePack: (pack: StudyPack) => Promise<StudyPack>;
  onNavigate: (section: NavSectionId) => void;
}

const RESOURCE_OPTIONS = [
  { id: 'notes', label: 'Structured Smart Notes' },
  { id: 'mindMap', label: 'Interactive Mind Map' },
  { id: 'quiz', label: 'MCQs + 4-Option Explanations' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'competitive', label: 'Competitive Exam Questions' },
  { id: 'interview', label: 'Interview Questions' },
] as const;

export function LearningStudioView({
  activePack,
  aiConfigured,
  onSavePack,
  onNavigate,
}: LearningStudioViewProps) {
  const [inputMode, setInputMode] = useState<'concept' | 'paste' | 'upload'>('concept');
  const [topic, setTopic] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [sourceFileName, setSourceFileName] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('concept');
  const [pageCount, setPageCount] = useState<number | null>(null);

  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [language, setLanguage] = useState('English');
  const [quizCount, setQuizCount] = useState<5 | 10 | 15 | 20>(5);
  const [selectedResources, setSelectedResources] = useState<string[]>([
    'notes',
    'mindMap',
    'quiz',
    'flashcards',
    'competitive',
    'interview',
  ]);

  const [extractingFile, setExtractingFile] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successTopic, setSuccessTopic] = useState<string | null>(null);

  const toggleResource = (id: string) => {
    setSelectedResources((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((r) => r !== id) : prev) : [...prev, id]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setExtractingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/extract-file', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not extract file contents.');
      }
      setPastedText(data.text);
      setSourceFileName(data.fileName);
      setSourceType(data.sourceType);
      setPageCount(data.pageCount ?? null);
      if (!topic.trim()) {
        setTopic(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setExtractingFile(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessTopic(null);

    const effectiveTopic = topic.trim() || (pastedText.trim() ? 'Uploaded Study Material' : '');
    if (!effectiveTopic) {
      setErrorMsg('Please enter a topic name, paste notes, or upload a PDF/DOCX/TXT file.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/study/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: effectiveTopic,
          content: pastedText,
          difficulty,
          language,
          resources: selectedResources,
          quizCount,
          sourceType: inputMode === 'concept' ? 'concept' : inputMode === 'paste' ? 'pasted' : sourceType,
          sourceFileName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Generation failed.');
      }

      const newPack: StudyPack = {
        id: `pack-${Date.now()}`,
        topic: data.topic || effectiveTopic,
        difficulty,
        language,
        sourceType: (data.sourceType as SourceType) || 'concept',
        sourceFileName: data.sourceFileName || undefined,
        notes: data.notes || activePack.notes,
        mindMap: data.mindMap || activePack.mindMap,
        quizQuestions: data.quizQuestions || [],
        flashcards: data.flashcards || [],
        competitiveQuestions: data.competitiveQuestions || [],
        interviewQuestions: data.interviewQuestions || [],
        bookmarked: false,
      };

      await onSavePack(newPack);
      setSuccessTopic(newPack.topic);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate learning materials.');
    } finally {
      setGenerating(false);
    }
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    await onSavePack({ ...SAMPLE_AI_STUDY_PACK, isSampleDemo: true });
    setSuccessTopic(SAMPLE_AI_STUDY_PACK.topic);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Learning Studio</h1>
            <p className="text-sm text-slate-300 mt-1">
              Enter a concept, paste study notes, or upload PDF, DOCX, and TXT files to build a complete learning package.
            </p>
          </div>
          {!aiConfigured && (
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25 shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              Load Sample AI Topic
            </button>
          )}
        </div>

        {/* Input Mode Selector */}
        <div className="flex flex-wrap gap-2 p-1 bg-white/5 border border-white/10 rounded-xl w-fit mb-6">
          {[
            { id: 'concept' as const, label: 'Enter Topic / Concept', icon: Sparkles },
            { id: 'paste' as const, label: 'Paste Study Text', icon: FileText },
            { id: 'upload' as const, label: 'Upload PDF / DOCX / TXT', icon: FileUp },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = inputMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInputMode(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'bg-[#4778E8] text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Topic Name
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Neural Networks, Photosynthesis, Operating System Deadlocks"
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
          </div>

          {inputMode === 'upload' && (
            <div className="p-5 rounded-xl border-2 border-dashed border-white/20 bg-white/[0.03]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Upload Educational Material (PDF, DOCX, TXT)
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Max 10 MB. Learnova extracts page references cleanly so quiz answers cite real pages without fabrication.
                  </p>
                  {sourceFileName && (
                    <p className="text-xs font-medium text-emerald-300 mt-2">
                      Loaded: {sourceFileName} {pageCount ? `(${pageCount} pages)` : ''}
                    </p>
                  )}
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-slate-100 hover:border-[#4778E8] hover:bg-white/10 cursor-pointer shrink-0">
                  {extractingFile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                      Extracting...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-blue-400" />
                      Choose File
                    </>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {(inputMode === 'paste' || inputMode === 'upload' || pastedText.length > 0) && (
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                {inputMode === 'upload' ? 'Extracted Material Preview (Editable)' : 'Paste Study Notes or Textbook Excerpt'}
              </label>
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your lecture notes, definitions, or chapter summary here..."
                className="w-full px-3.5 py-3 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Explanation Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                <option value="English">English</option>
                <option value="Telugu">Telugu</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Quiz Question Count
              </label>
              <select
                value={quizCount}
                onChange={(e) => setQuizCount(Number(e.target.value) as 5 | 10 | 15 | 20)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                <option value={5}>5 Questions (Standard)</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={20}>20 Questions</option>
              </select>
            </div>
          </div>

          {/* Resource Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200">
                Resources to Generate (Select Individual or All)
              </span>
              <button
                type="button"
                onClick={() => setSelectedResources(RESOURCE_OPTIONS.map((r) => r.id))}
                className="text-xs font-semibold text-blue-300 hover:underline"
              >
                Select All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {RESOURCE_OPTIONS.map((opt) => {
                const checked = selectedResources.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleResource(opt.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition-colors ${
                      checked
                        ? 'border-[#4778E8]/60 bg-blue-500/15 text-blue-200'
                        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        checked ? 'bg-[#4778E8] border-[#4778E8] text-white' : 'border-white/25 bg-white/5'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Generation could not be completed</p>
                <p>{errorMsg}</p>
                {!aiConfigured && (
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="mt-1 underline font-semibold text-rose-100"
                  >
                    Load Sample Artificial Intelligence Study Pack instead
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-400">
              All AI calls run securely through the backend API.
            </p>
            <button
              type="submit"
              disabled={generating || extractingFile}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4778E8] text-white text-sm font-semibold hover:bg-[#3A68D4] transition-colors disabled:opacity-60 shadow-lg shadow-blue-900/30"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Learning Materials...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Learning Materials
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Ready Actions Card */}
      {(successTopic || activePack) && (
        <div className="glass-card rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-300">
                {successTopic ? 'Study Pack Ready & Saved' : 'Active Study Pack'}
              </p>
              <h2 className="text-lg font-bold text-white mt-0.5">{activePack.topic}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activePack.difficulty} · {activePack.language} · {activePack.quizQuestions.length} MCQs · {activePack.flashcards.length} Flashcards
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25"
              >
                <FileText className="w-3.5 h-3.5" />
                View Smart Notes
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mindmap')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
              >
                <GitBranch className="w-3.5 h-3.5" />
                Open Mind Map
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Start Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
