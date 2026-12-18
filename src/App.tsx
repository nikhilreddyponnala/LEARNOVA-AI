import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthDataProvider, useAppData } from './context/AuthContext';
import { useSpeech } from './hooks/useSpeech';
import { Sidebar, TopHeader } from './components/SidebarAndHeader';
import { GuidedTour, OnboardingModal } from './components/OnboardingAndTour';
import { DashboardView } from './components/DashboardView';
import { LearningStudioView } from './components/LearningStudioView';
import { SmartNotesView } from './components/SmartNotesView';
import { MindMapView } from './components/MindMapView';
import { QuizEngineView } from './components/QuizEngineView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { DoubtSolverView } from './components/DoubtSolverView';
import { FlashcardsView } from './components/FlashcardsView';
import { BeyondAcademicsView } from './components/BeyondAcademicsView';
import { AdaptiveLearningView, SmartRevisionView } from './components/AdaptiveAndRevisionView';
import { StudyPlannerView } from './components/StudyPlannerView';
import { LiveQuizArenaView } from './components/LiveQuizArenaView';
import { MyProgressView, SettingsView } from './components/ProgressAndSettingsView';
import { SAMPLE_AI_STUDY_PACK } from './data/sampleAiTopic';
import { LoginGate } from './components/LoginGate';
import type { NavSectionId, QuizQuestion } from './types/learnova';

const TOUR_TARGETS: NavSectionId[] = ['studio', 'notes', 'quiz', 'progress'];

function LearnovaShell() {
  const {
    user,
    profile,
    authReady,
    authLoading,
    authError,
    studyPacks,
    quizAttempts,
    revisionItems,
    studyPlans,
    activePack,
    setActivePack,
    signInWithGoogle,
    signInWithCredentials,
    registerWithCredentials,
    resendVerificationEmail,
    logout,
    updateProfilePrefs,
    saveStudyPack,
    updateStudyPack,
    deleteStudyPack,
    recordQuizAttempt,
    saveRevisionItem,
    updateRevisionStatus,
    saveStudyPlan,
    togglePlanTask,
  } = useAppData();

  const [aiConfigured, setAiConfigured] = useState(true);
  const speech = useSpeech(profile?.autoReadVoice ?? true, profile?.speechRate ?? 1.0, aiConfigured);

  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [verificationSent, setVerificationSent] = useState(false);

  // Quiz state overrides for Adaptive / Revision launches
  const [overrideQuizQuestions, setOverrideQuizQuestions] = useState<QuizQuestion[] | undefined>(
    undefined
  );
  const [overrideQuizMode, setOverrideQuizMode] = useState<'standard' | 'adaptive' | 'revision'>(
    'standard'
  );
  const [overrideAdaptiveNote, setOverrideAdaptiveNote] = useState<string | null>(null);

  // Doubt solver prefill from quiz question
  const [doubtPrefill, setDoubtPrefill] = useState<{
    question: QuizQuestion;
    selectedIndex: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.aiConfigured === 'boolean') setAiConfigured(d.aiConfigured);
      })
      .catch(() => {
        // Keep optimistic default
      });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const localDone = localStorage.getItem('learnova_onboarding_done') === '1';
    const profileDone = profile?.onboardingCompleted === true;
    if (!localDone && !profileDone) {
      setShowOnboarding(true);
    }
  }, [authReady, profile?.onboardingCompleted]);

  const completeOnboarding = (startTour: boolean) => {
    localStorage.setItem('learnova_onboarding_done', '1');
    setShowOnboarding(false);
    if (profile) {
      void updateProfilePrefs({ onboardingCompleted: true });
    }
    if (startTour) {
      setTourStep(0);
      setTourActive(true);
    }
  };

  const finishTour = () => {
    setTourActive(false);
    if (profile) {
      void updateProfilePrefs({ tourCompleted: true });
    }
  };

  const handleNavigate = (section: NavSectionId) => {
    if (section === 'quiz') {
      setOverrideQuizQuestions(undefined);
      setOverrideQuizMode('standard');
      setOverrideAdaptiveNote(null);
    }
    setActiveSection(section);
  };

  const handleToggleAutoRead = (val: boolean) => {
    speech.setAutoRead(val);
    if (profile) void updateProfilePrefs({ autoReadVoice: val });
  };

  const handleRateChange = (rate: number) => {
    speech.setRate(rate);
    if (profile) void updateProfilePrefs({ speechRate: rate });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#05070C] flex items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-5 text-sm font-medium text-slate-200">
          Loading Learnova AI...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginGate
        authLoading={authLoading}
        authError={authError}
        onSignInCredentials={signInWithCredentials}
        onRegisterCredentials={registerWithCredentials}
        onSignInGoogle={signInWithGoogle}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#05070C] text-slate-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        tourTarget={tourActive ? TOUR_TARGETS[tourStep] : null}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activeSection={activeSection}
          activePack={activePack}
          studyPacks={studyPacks}
          onSelectPack={(pack) => {
            setActivePack(pack);
            setOverrideQuizQuestions(undefined);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={handleNavigate}
          user={user}
          authLoading={authLoading}
          onSignIn={signInWithGoogle}
          onLogout={logout}
          isSpeaking={speech.isSpeaking || speech.isGeneratingAudio}
          onStopSpeech={speech.stop}
        />

        {user && !user.emailVerified && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2 backdrop-blur-md">
            <span>
              Your email ({user.email}) is not verified yet—cloud database syncing is paused until you verify your email or sign in with Google.
            </span>
            <button
              type="button"
              onClick={async () => {
                const ok = await resendVerificationEmail();
                if (ok) setVerificationSent(true);
              }}
              className="px-3 py-1 rounded-lg bg-white/10 border border-amber-300/40 text-amber-100 font-semibold hover:bg-white/20"
            >
              {verificationSent ? 'Verification Email Sent' : 'Resend Verification Email'}
            </button>
          </div>
        )}

        {authError && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs backdrop-blur-md">
            Authentication notice: {authError}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              userName={user?.displayName}
              activePack={activePack}
              studyPacks={studyPacks}
              quizAttempts={quizAttempts}
              revisionItems={revisionItems}
              aiConfigured={aiConfigured}
              onNavigate={handleNavigate}
              onSelectPack={setActivePack}
              onStartSampleWalkthrough={() => {
                setActivePack(SAMPLE_AI_STUDY_PACK);
                setActiveSection('notes');
              }}
            />
          )}

          {activeSection === 'studio' && (
            <LearningStudioView
              activePack={activePack}
              aiConfigured={aiConfigured}
              onSavePack={saveStudyPack}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'notes' && (
            <SmartNotesView
              pack={activePack}
              onUpdatePack={updateStudyPack}
              onSpeak={speech.speak}
            />
          )}

          {activeSection === 'mindmap' && (
            <MindMapView pack={activePack} onSpeak={speech.speak} />
          )}

          {activeSection === 'quiz' && (
            <QuizEngineView
              pack={activePack}
              aiConfigured={aiConfigured}
              initialQuestions={overrideQuizQuestions}
              initialMode={overrideQuizMode}
              adaptiveNote={overrideAdaptiveNote}
              autoRead={speech.autoRead}
              onToggleAutoRead={handleToggleAutoRead}
              onSpeak={speech.speak}
              onStopSpeech={speech.stop}
              onRecordAttempt={recordQuizAttempt}
              onSaveRevisionItem={saveRevisionItem}
              onAskDoubtAboutQuestion={(payload) => {
                setDoubtPrefill(payload);
                setActiveSection('doubt');
              }}
              onOpenProgress={() => setActiveSection('progress')}
            />
          )}

          {activeSection === 'voice' && (
            <VoiceAssistantView pack={activePack} aiConfigured={aiConfigured} speech={speech} />
          )}

          {activeSection === 'doubt' && (
            <DoubtSolverView
              pack={activePack}
              aiConfigured={aiConfigured}
              prefilledQuestion={doubtPrefill}
              onSpeak={speech.speak}
            />
          )}

          {activeSection === 'flashcards' && (
            <FlashcardsView
              pack={activePack}
              onUpdatePack={updateStudyPack}
              onSpeak={speech.speak}
            />
          )}

          {(activeSection === 'competitive' || activeSection === 'interview') && (
            <BeyondAcademicsView
              initialTab={activeSection === 'interview' ? 'interview' : 'competitive'}
              pack={activePack}
              aiConfigured={aiConfigured}
              onSpeak={speech.speak}
            />
          )}

          {activeSection === 'adaptive' && (
            <AdaptiveLearningView
              pack={activePack}
              quizAttempts={quizAttempts}
              aiConfigured={aiConfigured}
              onLaunchAdaptiveQuiz={(qs, note) => {
                setOverrideQuizQuestions(qs);
                setOverrideQuizMode('adaptive');
                setOverrideAdaptiveNote(note);
                setActiveSection('quiz');
              }}
            />
          )}

          {activeSection === 'revision' && (
            <SmartRevisionView
              revisionItems={revisionItems}
              onUpdateStatus={updateRevisionStatus}
              onReviseMistakesQuiz={(qs, note) => {
                setOverrideQuizQuestions(qs);
                setOverrideQuizMode('revision');
                setOverrideAdaptiveNote(note);
                setActiveSection('quiz');
              }}
              onSpeak={speech.speak}
            />
          )}

          {activeSection === 'planner' && (
            <StudyPlannerView
              studyPlans={studyPlans}
              aiConfigured={aiConfigured}
              onSavePlan={saveStudyPlan}
              onToggleTask={togglePlanTask}
            />
          )}

          {activeSection === 'arena' && (
            <LiveQuizArenaView pack={activePack} defaultPlayerName={user?.displayName} />
          )}

          {activeSection === 'progress' && (
            <MyProgressView
              quizAttempts={quizAttempts}
              onStartQuiz={() => handleNavigate('quiz')}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              user={user}
              profile={profile}
              studyPacks={studyPacks}
              aiConfigured={aiConfigured}
              speechAutoRead={speech.autoRead}
              speechRate={speech.rate}
              speechLanguage={speech.language}
              onToggleAutoRead={handleToggleAutoRead}
              onChangeRate={handleRateChange}
              onChangeLanguage={speech.setLanguage}
              onSignIn={signInWithGoogle}
              onLogout={logout}
              onDeletePack={deleteStudyPack}
              onRestartOnboarding={() => setShowOnboarding(true)}
              onRestartTour={() => {
                setTourStep(0);
                setTourActive(true);
              }}
            />
          )}
        </main>
      </div>

      {showOnboarding && (
        <OnboardingModal
          onGetStarted={() => completeOnboarding(true)}
          onStartDemo={() => {
            setActivePack(SAMPLE_AI_STUDY_PACK);
            completeOnboarding(false);
            setActiveSection('notes');
          }}
        />
      )}

      {tourActive && (
        <GuidedTour
          stepIndex={tourStep}
          onNavigate={handleNavigate}
          onNext={() => {
            if (tourStep >= 3) finishTour();
            else setTourStep((s) => s + 1);
          }}
          onPrev={() => setTourStep((s) => Math.max(0, s - 1))}
          onSkip={finishTour}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthDataProvider>
        <LearnovaShell />
      </AuthDataProvider>
    </ErrorBoundary>
  );
}
