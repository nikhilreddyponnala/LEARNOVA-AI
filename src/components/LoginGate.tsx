import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  UserPlus,
} from 'lucide-react';
import { getTimeBasedGreeting } from '../utils/greeting';

interface LoginGateProps {
  authLoading: boolean;
  authError: string | null;
  onSignInCredentials: (email: string, password: string) => Promise<void>;
  onRegisterCredentials: (displayName: string, email: string, password: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
}

export function LoginGate({
  authLoading,
  authError,
  onSignInCredentials,
  onRegisterCredentials,
  onSignInGoogle,
}: LoginGateProps) {
  const { greeting, periodHint } = getTimeBasedGreeting();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedEmail = loginId.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid Login ID email address (e.g., student@example.com).');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && displayName.trim().length < 2) {
      setLocalError('Please enter your full name to create an account.');
      return;
    }

    if (mode === 'signin') {
      await onSignInCredentials(trimmedEmail, password);
    } else {
      await onRegisterCredentials(displayName.trim(), trimmedEmail, password);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-[#05070C] text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Greeting & Platform Overview */}
        <div className="glass-card rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-[#4778E8] text-white flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/25">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-xl text-white">Learnova AI</span>
            </div>

            <p className="text-sm font-semibold text-[#7AA2FF] mb-2">
              {greeting}! Welcome to Learnova AI
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Learn Smarter. Practice Better. Achieve More.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              {periodHint} Sign in with your Login ID and password to enable your personal AI study workspace.
            </p>

            <div className="mt-7 space-y-3">
              {[
                'Generate structured color-coded notes & interactive mind maps',
                'Practice 4-option MCQs with detailed right/wrong explanations',
                'Automatic English & Telugu browser text-to-speech playback',
                'Save notes, track quiz analytics & prepare for competitive exams',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 p-3 rounded-xl glass-subcard text-xs sm:text-sm text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-6 pt-4 border-t border-white/10">
            Learn. Listen. Practice. Analyze. Improve.
          </p>
        </div>

        {/* Right Login ID & Password Gate Card */}
        <div className="glass-card rounded-2xl p-7 sm:p-9 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white">
              {mode === 'signin' ? 'Sign In to Enable Website' : 'Create Your Learnova Account'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {mode === 'signin'
                ? 'Enter your Login ID and password to unlock all learning modules.'
                : 'Register with a Login ID (email) and password to start learning.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-white/5 border border-white/10 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setLocalError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[#4778E8] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setLocalError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#4778E8] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Alex Johnson"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Login ID (Email)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {displayError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{displayError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#4778E8] text-white text-sm font-semibold hover:bg-[#3A68D4] transition-colors disabled:opacity-60 shadow-lg shadow-blue-500/20"
            >
              {mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {authLoading
                ? 'Authenticating...'
                : mode === 'signin'
                ? 'Sign In & Enable Learnova AI'
                : 'Create Account & Enable Learnova AI'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px bg-white/10 flex-1" />
            <span>or</span>
            <div className="h-px bg-white/10 flex-1" />
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={onSignInGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-white/10 transition-colors disabled:opacity-60"
          >
            Continue with Google Sign-In
          </button>
        </div>
      </div>
    </div>
  );
}
