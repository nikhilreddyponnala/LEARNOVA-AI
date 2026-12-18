import React from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircleQuestion,
  Radio,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { NavSectionId, StudyPack } from '../types/learnova';
import type { User } from 'firebase/auth';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  group: 'Core' | 'Practice & Voice' | 'Beyond & Tools';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Core', icon: LayoutDashboard },
  { id: 'studio', label: 'AI Learning Studio', group: 'Core', icon: Sparkles },
  { id: 'quiz', label: 'Quiz Generator', group: 'Core', icon: HelpCircle },
  { id: 'notes', label: 'Smart Notes', group: 'Core', icon: FileText },
  { id: 'mindmap', label: 'AI Mind Maps', group: 'Core', icon: GitBranch },
  { id: 'competitive', label: 'Competitive Prep', group: 'Beyond & Tools', icon: Award },
  { id: 'interview', label: 'Interview Prep', group: 'Beyond & Tools', icon: Briefcase },
  { id: 'voice', label: 'Voice Assistant', group: 'Practice & Voice', icon: Volume2 },
  { id: 'doubt', label: 'AI Doubt Solver', group: 'Practice & Voice', icon: MessageCircleQuestion },
  { id: 'adaptive', label: 'Adaptive Learning', group: 'Practice & Voice', icon: Cpu },
  { id: 'revision', label: 'Smart Revision', group: 'Practice & Voice', icon: RefreshCw },
  { id: 'planner', label: 'Study Planner', group: 'Beyond & Tools', icon: CalendarDays },
  { id: 'arena', label: 'Live Quiz Arena', group: 'Beyond & Tools', icon: Radio },
  { id: 'flashcards', label: 'Flashcards', group: 'Practice & Voice', icon: BookMarked },
  { id: 'progress', label: 'My Progress', group: 'Core', icon: BarChart3 },
  { id: 'settings', label: 'Settings', group: 'Beyond & Tools', icon: Settings },
];

interface SidebarProps {
  activeSection: NavSectionId;
  onSelect: (id: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  tourTarget?: NavSectionId | null;
}

export function Sidebar({
  activeSection,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  tourTarget,
}: SidebarProps) {
  const renderNavList = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        const isTourHighlight = tourTarget === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelect(item.id);
              if (isMobile) onCloseMobile();
            }}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#4778E8] text-white shadow-md shadow-blue-500/20'
                : isTourHighlight
                ? 'bg-violet-500/20 text-violet-200 ring-2 ring-[#4778E8]'
                : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Collapsible Frosted Glass Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-[#090D16]/85 backdrop-blur-xl border-r border-white/10 shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => onSelect('dashboard')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-8 h-8 rounded-xl bg-[#4778E8] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-lg text-white whitespace-nowrap">
                Learnova AI
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect('dashboard')}
              aria-label="Learnova AI Home"
              className="w-9 h-9 mx-auto rounded-xl bg-[#4778E8] text-white flex items-center justify-center"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="mx-auto mt-2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {renderNavList(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <aside className="relative w-72 max-w-[85vw] bg-[#090D16]/95 backdrop-blur-xl h-full flex flex-col border-r border-white/10 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#4778E8] text-white flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-lg text-white">Learnova AI</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close menu"
                className="p-2 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  );
}

interface TopHeaderProps {
  activeSection: NavSectionId;
  activePack: StudyPack;
  studyPacks: StudyPack[];
  onSelectPack: (pack: StudyPack) => void;
  onOpenMobileMenu: () => void;
  onNavigate: (id: NavSectionId) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onLogout: () => void;
  isSpeaking: boolean;
  onStopSpeech: () => void;
}

export function TopHeader({
  activeSection,
  activePack,
  studyPacks,
  onSelectPack,
  onOpenMobileMenu,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onLogout,
  isSpeaking,
  onStopSpeech,
}: TopHeaderProps) {
  const currentNav = NAV_ITEMS.find((i) => i.id === activeSection);

  return (
    <header className="h-16 bg-[#090D16]/75 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-white/10"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="hidden sm:inline">Learnova AI</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="truncate font-medium text-slate-100">
              {currentNav?.label || 'Dashboard'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {isSpeaking && (
          <button
            type="button"
            onClick={onStopSpeech}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/20 border border-violet-400/30 text-violet-200 text-xs font-semibold hover:bg-violet-500/30 transition-colors whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Stop Voice
          </button>
        )}

        {studyPacks.length > 0 && (
          <div className="hidden md:flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Active study topic"
              value={activePack.id}
              onChange={(e) => {
                const found = studyPacks.find((p) => p.id === e.target.value);
                if (found) onSelectPack(found);
              }}
              className="max-w-[200px] text-xs font-medium text-slate-100 bg-white/5 border border-white/15 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              {studyPacks.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.topic} ({pack.difficulty})
                </option>
              ))}
            </select>
          </div>
        )}

        {user ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-violet-500/25 text-violet-200 text-xs font-bold flex items-center justify-center">
                  {(user.displayName || user.email || 'L')[0].toUpperCase()}
                </div>
              )}
              <span className="text-xs font-medium text-slate-100 max-w-[120px] truncate">
                {user.displayName || user.email || 'Profile'}
              </span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <LogIn className="w-3.5 h-3.5" />
            {authLoading ? 'Signing in...' : 'Sign In with Google'}
          </button>
        )}
      </div>
    </header>
  );
}
