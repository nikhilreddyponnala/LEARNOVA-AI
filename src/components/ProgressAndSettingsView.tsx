import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Compass,
  LogIn,
  LogOut,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { QuizAttempt, StudyPack, UserProfile } from '../types/learnova';
import type { SpeechLanguageOption } from '../hooks/useSpeech';

interface MyProgressViewProps {
  quizAttempts: QuizAttempt[];
  onStartQuiz: () => void;
}

export function MyProgressView({ quizAttempts, onStartQuiz }: MyProgressViewProps) {
  const totalQuizzes = quizAttempts.length;
  const totalQuestions = quizAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const totalCorrect = quizAttempts.reduce((sum, a) => sum + a.score, 0);
  const overallCorrectPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const avgScore =
    totalQuizzes > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / totalQuizzes)
      : 0;

  const uniqueDays = new Set(
    quizAttempts.map((a) => (a.createdAtIso ? a.createdAtIso.slice(0, 10) : new Date().toISOString().slice(0, 10)))
  ).size;

  const trendData = [...quizAttempts]
    .reverse()
    .map((a, idx) => ({
      attempt: `#${idx + 1}`,
      topic: a.topic,
      accuracy: a.accuracyPercent,
    }));

  const topicAgg = new Map<string, { sum: number; count: number }>();
  for (const a of quizAttempts) {
    const prev = topicAgg.get(a.topic) || { sum: 0, count: 0 };
    topicAgg.set(a.topic, { sum: prev.sum + a.accuracyPercent, count: prev.count + 1 });
  }
  const topicChartData = Array.from(topicAgg.entries()).map(([topic, d]) => ({
    topic: topic.length > 18 ? `${topic.slice(0, 16)}…` : topic,
    accuracy: Math.round(d.sum / d.count),
  }));

  if (totalQuizzes === 0) {
    return (
      <div className="max-w-4xl mx-auto glass-card rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/25 text-blue-300 flex items-center justify-center mx-auto">
          <BarChart3 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-white">My Learning Progress</h1>
        <p className="text-sm text-slate-300 max-w-md mx-auto">
          All analytics on Learnova AI come strictly from your real quiz attempts—no simulated numbers. Complete your first quiz to unlock accuracy trends and topic mastery charts.
        </p>
        <button
          type="button"
          onClick={onStartQuiz}
          className="px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
        >
          Start 5-Question Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-white">My Learning Progress & Analytics</h1>
        <p className="text-xs text-slate-400 mt-1">
          Calculated directly from {totalQuizzes} recorded quiz attempt{totalQuizzes > 1 ? 's' : ''}.
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
          {[
            { label: 'Total Quizzes', value: String(totalQuizzes) },
            { label: 'Questions Attempted', value: String(totalQuestions) },
            { label: 'Correct Answers %', value: `${overallCorrectPct}%` },
            { label: 'Average Score', value: `${avgScore}%` },
            { label: 'Learning Streak', value: `${uniqueDays} day${uniqueDays > 1 ? 's' : ''}` },
          ].map((kpi) => (
            <div key={kpi.label} className="p-4 rounded-xl glass-subcard">
              <p className="text-xs text-slate-400">{kpi.label}</p>
              <p className="text-2xl font-bold text-white mt-1 tabular-nums">{kpi.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-white mb-4">Improvement Over Time (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="attempt" stroke="#94A3B8" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1522',
                    borderColor: 'rgba(255,255,255,0.15)',
                    color: '#F1F5F9',
                    borderRadius: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#60A5FA"
                  fill="rgba(71, 120, 232, 0.25)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-white mb-4">Topic-Wise Performance (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="topic" stroke="#94A3B8" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1522',
                    borderColor: 'rgba(255,255,255,0.15)',
                    color: '#F1F5F9',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="accuracy" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Attempt History Table */}
      <div className="glass-card rounded-2xl p-6 overflow-x-auto">
        <h2 className="text-base font-bold text-white mb-4">Quiz Attempt History</h2>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-xs">
              <th className="py-2.5 pr-4 font-semibold">Topic</th>
              <th className="py-2.5 pr-4 font-semibold">Mode</th>
              <th className="py-2.5 pr-4 font-semibold">Difficulty</th>
              <th className="py-2.5 pr-4 font-semibold text-right">Score</th>
              <th className="py-2.5 pr-4 font-semibold text-right">Accuracy</th>
              <th className="py-2.5 font-semibold text-right">Time</th>
            </tr>
          </thead>
          <tbody>
            {quizAttempts.map((att) => (
              <tr key={att.id} className="border-b border-white/5 last:border-0">
                <td className="py-3 pr-4 font-medium text-slate-100">{att.topic}</td>
                <td className="py-3 pr-4 capitalize text-slate-300">{att.mode}</td>
                <td className="py-3 pr-4 text-slate-300">{att.difficulty}</td>
                <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-200">
                  {att.score} / {att.totalQuestions}
                </td>
                <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums text-blue-300">
                  {att.accuracyPercent}%
                </td>
                <td className="py-3 text-right font-mono tabular-nums text-slate-400">
                  {att.timeSpentSeconds}s
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface SettingsViewProps {
  user: User | null;
  profile: UserProfile | null;
  studyPacks: StudyPack[];
  aiConfigured: boolean;
  speechAutoRead: boolean;
  speechRate: number;
  speechLanguage: SpeechLanguageOption;
  onToggleAutoRead: (val: boolean) => void;
  onChangeRate: (rate: number) => void;
  onChangeLanguage: (lang: SpeechLanguageOption) => void;
  onSignIn: () => void;
  onLogout: () => void;
  onDeletePack: (packId: string) => Promise<void>;
  onRestartOnboarding: () => void;
  onRestartTour: () => void;
}

export function SettingsView({
  user,
  studyPacks,
  aiConfigured,
  speechAutoRead,
  speechRate,
  speechLanguage,
  onToggleAutoRead,
  onChangeRate,
  onChangeLanguage,
  onSignIn,
  onLogout,
  onDeletePack,
  onRestartOnboarding,
  onRestartTour,
}: SettingsViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 space-y-5">
        <h1 className="text-2xl font-bold text-white">Settings & Account</h1>

        {/* Account Section */}
        <div className="p-4 rounded-xl glass-subcard flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {user ? (
            <>
              <div>
                <p className="text-sm font-bold text-white">{user.displayName || user.email}</p>
                <p className="text-xs text-slate-400">{user.email} · Synced with Firebase Firestore</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-sm font-bold text-white">Guest Session</p>
                <p className="text-xs text-slate-400">Sign in to save notes, mind maps, and quiz history across devices.</p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            </>
          )}
        </div>

        {/* Voice Preferences */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Volume2 className="w-4 h-4 text-blue-400" />
            Voice Learning Preferences
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="p-3.5 rounded-xl border border-white/15 bg-white/5 flex items-center gap-2.5 text-xs font-medium text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={speechAutoRead}
                onChange={(e) => onToggleAutoRead(e.target.checked)}
                className="accent-[#4778E8]"
              />
              Auto-read quiz explanations
            </label>

            <div className="p-3 rounded-xl border border-white/15 bg-white/5">
              <span className="block text-[11px] font-semibold text-slate-400 mb-1">Voice Language</span>
              <select
                value={speechLanguage}
                onChange={(e) => onChangeLanguage(e.target.value as SpeechLanguageOption)}
                className="w-full text-xs font-medium text-slate-100 bg-transparent focus:outline-none"
              >
                <option value="English">English</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
              </select>
            </div>

            <div className="p-3 rounded-xl border border-white/15 bg-white/5">
              <span className="block text-[11px] font-semibold text-slate-400 mb-1 tabular-nums">
                Speech Speed: {speechRate.toFixed(2)}x
              </span>
              <input
                type="range"
                min="0.7"
                max="1.75"
                step="0.05"
                value={speechRate}
                onChange={(e) => onChangeRate(Number(e.target.value))}
                className="w-full accent-[#4778E8]"
              />
            </div>
          </div>
        </div>

        {/* Onboarding & Tour Controls */}
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onRestartTour}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
          >
            <Compass className="w-3.5 h-3.5" />
            Replay Guided Dashboard Tour
          </button>
          <button
            type="button"
            onClick={onRestartOnboarding}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Show Welcome Onboarding
          </button>
        </div>
      </div>

      {/* Saved Study Packs Management */}
      <div className="glass-card rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-white">Saved Study Packs ({studyPacks.length})</h2>
        <div className="space-y-2">
          {studyPacks.map((p) => (
            <div
              key={p.id}
              className="p-3.5 rounded-xl glass-subcard flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-100 truncate">{p.topic}</p>
                <p className="text-xs text-slate-400">
                  {p.difficulty} · {p.quizQuestions.length} MCQs {p.isSampleDemo ? '· Sample Demo' : ''}
                </p>
              </div>
              {!p.isSampleDemo && (
                <button
                  type="button"
                  onClick={() => onDeletePack(p.id)}
                  aria-label={`Delete ${p.topic}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Integration & Configuration Transparency */}
      <div className="glass-card rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-white">Connected Services & Configuration</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl glass-subcard flex items-start gap-2.5">
            <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${aiConfigured ? 'text-emerald-400' : 'text-amber-400'}`} />
            <div>
              <p className="font-bold text-white">Gemini AI Backend (GEMINI_API_KEY)</p>
              <p className="text-slate-400 mt-0.5">
                {aiConfigured ? 'Configured on server via environment secrets.' : 'Missing GEMINI_API_KEY secret on server; sample AI topic remains available.'}
              </p>
            </div>
          </div>
          <div className="p-3.5 rounded-xl glass-subcard flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Firebase Firestore & Auth</p>
              <p className="text-slate-400 mt-0.5">Provisioned and enforced with owner-scoped security rules.</p>
            </div>
          </div>
          <div className="p-3.5 rounded-xl glass-subcard flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">AI Voice Over (Telugu & English TTS)</p>
              <p className="text-slate-400 mt-0.5">Generates natural Telugu and English audio with browser Web Speech fallback.</p>
            </div>
          </div>
          <div className="p-3.5 rounded-xl glass-subcard flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Socket.IO Multiplayer Arena</p>
              <p className="text-slate-400 mt-0.5">Real-time room sync and live leaderboard hosted on Express.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
