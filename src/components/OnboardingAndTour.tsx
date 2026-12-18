import { ArrowRight, BookOpen, CheckCircle2, Compass, Headphones, Layers, Sparkles, X } from 'lucide-react';
import type { NavSectionId } from '../types/learnova';
import { getTimeBasedGreeting } from '../utils/greeting';

interface OnboardingModalProps {
  onGetStarted: () => void;
  onStartDemo: () => void;
}

const ONBOARDING_STEPS = [
  'Upload your educational notes (PDF, DOCX, TXT) or enter any concept.',
  'Generate AI-powered structured notes, mind maps, quizzes, and flashcards.',
  'Explore color-coded notes, interactive mind maps, and competitive prep.',
  'Practice 4-option MCQs and automatically listen to detailed explanations.',
  'Track your real learning progress, detect knowledge gaps, and revise mistakes.',
];

export function OnboardingModal({ onGetStarted, onStartDemo }: OnboardingModalProps) {
  const { greeting } = getTimeBasedGreeting();
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-card rounded-2xl max-w-2xl w-full p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#7AA2FF] tracking-wide mb-1">
              Learn. Listen. Practice. Analyze. Improve.
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {greeting}! Welcome to Learnova AI!
            </h2>
            <p className="text-slate-300 mt-1 text-base">
              Your personal AI-powered learning companion.
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/30 text-violet-200 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="space-y-3 mb-7">
          {ONBOARDING_STEPS.map((step, index) => (
            <div
              key={step}
              className="flex items-start gap-3 p-3 rounded-xl glass-subcard"
            >
              <span className="w-6 h-6 rounded-lg bg-[#4778E8] text-white text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                {index + 1}
              </span>
              <p className="text-sm text-slate-200 leading-relaxed">{step}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={onStartDemo}
            className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-slate-100 hover:bg-white/10 transition-colors"
          >
            Load Artificial Intelligence Demo
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-sm font-semibold hover:bg-[#3A68D4] transition-colors"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface TourStep {
  title: string;
  targetSection: NavSectionId;
  description: string;
  tip: string;
  icon: typeof Compass;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: '01. AI Learning Studio',
    targetSection: 'studio',
    description:
      'Enter any concept, paste lecture notes, or upload PDF, DOCX, and TXT files to generate structured study packs.',
    tip: 'Select individual resources or generate notes, mind maps, quizzes, and flashcards together.',
    icon: Sparkles,
  },
  {
    title: '02. Color-Coded Smart Notes & Mind Maps',
    targetSection: 'notes',
    description:
      'Review definitions, key points, examples, and important questions in color-coded sections—or explore concepts visually with interactive React Flow mind maps.',
    tip: 'Click any mind map node to inspect its explanation and hear it read aloud.',
    icon: Layers,
  },
  {
    title: '03. 4-Option Quiz & Instant Audio Feedback',
    targetSection: 'quiz',
    description:
      'Practice 5 to 20 MCQs one question at a time with 3 progressive hints, detailed explanations for all four options, and automatic Web Speech voice playback.',
    tip: 'Need extra clarity? Click "Ask AI About This Question" right inside the quiz card.',
    icon: Headphones,
  },
  {
    title: '04. Beyond Academics, Revision & Analytics',
    targetSection: 'progress',
    description:
      'Prepare for GATE, JEE, EAMCET, UPSC, and technical interviews, revise past mistakes, and track real topic mastery over time.',
    tip: 'You can replay this tour anytime from Settings.',
    icon: CheckCircle2,
  },
];

interface GuidedTourProps {
  stepIndex: number;
  onNavigate: (section: NavSectionId) => void;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

export function GuidedTour({ stepIndex, onNavigate, onNext, onPrev, onSkip }: GuidedTourProps) {
  const current = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const Icon = current.icon;
  const isLast = stepIndex >= TOUR_STEPS.length - 1;

  return (
    <div className="fixed bottom-5 right-5 z-40 max-w-md w-[calc(100%-2.5rem)] glass-card border-2 border-[#4778E8]/80 rounded-2xl p-5 no-print">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-500/20 text-violet-200 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 tabular-nums">
              Guided Tour · Step {stepIndex + 1} of {TOUR_STEPS.length}
            </p>
            <h3 className="text-base font-bold text-white">{current.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onSkip}
          aria-label="Skip guided tour"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-sm text-slate-300 leading-relaxed mb-3">{current.description}</p>
      <div className="p-3 rounded-xl glass-subcard text-xs text-slate-300 mb-4">
        {current.tip}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate(current.targetSection)}
          className="text-xs font-semibold text-[#7AA2FF] hover:underline whitespace-nowrap"
        >
          Open this module
        </button>
        <div className="flex items-center gap-2">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={onPrev}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={onNext}
            className="px-3.5 py-1.5 rounded-lg bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] transition-colors"
          >
            {isLast ? 'Finish Tour' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
