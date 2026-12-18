export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type NavSectionId =
  | 'dashboard'
  | 'studio'
  | 'quiz'
  | 'notes'
  | 'mindmap'
  | 'competitive'
  | 'interview'
  | 'voice'
  | 'doubt'
  | 'adaptive'
  | 'revision'
  | 'planner'
  | 'arena'
  | 'flashcards'
  | 'progress'
  | 'settings';

export type SourceType = 'concept' | 'pasted' | 'pdf' | 'docx' | 'txt';

export interface StructuredNotes {
  introduction: string;
  definitions: Array<{ term: string; definition: string }>;
  importantConcepts: Array<{ title: string; detail: string }>;
  subtopics: Array<{ title: string; summary: string }>;
  keyPoints: string[];
  advantages: string[];
  disadvantages: string[];
  realWorldExamples: Array<{ title: string; scenario: string }>;
  applications: string[];
  terminology: Array<{ term: string; meaning: string }>;
  importantQuestions: string[];
  summary: string;
}

export interface MindMapNodeItem {
  id: string;
  label: string;
  category: 'root' | 'branch' | 'subtopic' | 'concept';
  description: string;
  example?: string;
  parentId?: string;
}

export interface MindMapData {
  centralTopic: string;
  nodes: MindMapNodeItem[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  conceptTag: string;
  difficulty: DifficultyLevel;
  correctExplanation: string;
  underlyingConcept: string;
  optionExplanations: [string, string, string, string];
  example: string;
  relatedConcepts: string[];
  hints: [string, string, string]; // Level 1: small clue, Level 2: conceptual clue, Level 3: example-based clue
  sourceRef?: {
    type: 'source' | 'ai_supplement';
    label: string;
  };
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  conceptTag: string;
  status?: 'new' | 'known' | 'revision';
}

export interface CompetitiveQuestion extends QuizQuestion {
  examOrTrack: string;
  subject: string;
  isAiGeneratedPractice: true;
  practiceNotice: string;
}

export interface InterviewQuestion {
  id: string;
  track: string;
  question: string;
  difficulty: DifficultyLevel;
  idealAnswer: string;
  keyTakeaways: string[];
  followUpProbe: string;
  exampleCodeOrScenario?: string;
}

export interface StudyPack {
  id: string;
  userId?: string;
  topic: string;
  difficulty: DifficultyLevel;
  language: string;
  sourceType: SourceType;
  sourceFileName?: string;
  notes: StructuredNotes;
  mindMap: MindMapData;
  quizQuestions: QuizQuestion[];
  flashcards: FlashcardItem[];
  competitiveQuestions?: CompetitiveQuestion[];
  interviewQuestions?: InterviewQuestion[];
  bookmarked: boolean;
  isSampleDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizAnswerRecord {
  questionId: string;
  question: string;
  conceptTag: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  hintsUsed: number;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  studyPackId: string;
  topic: string;
  difficulty: DifficultyLevel;
  mode: 'standard' | 'adaptive' | 'revision' | 'competitive';
  score: number;
  totalQuestions: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
  weakConcepts: string[];
  strongConcepts: string[];
  answers: QuizAnswerRecord[];
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface RevisionItem {
  id: string;
  userId: string;
  studyPackId: string;
  topic: string;
  conceptTag: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  selectedIndex?: number;
  explanation: string;
  optionExplanations: [string, string, string, string];
  example?: string;
  relatedConcepts?: string[];
  status: 'mistake' | 'bookmarked' | 'mastered';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyPlanTask {
  id: string;
  dayNumber: number;
  dateLabel: string;
  title: string;
  type: 'learn' | 'quiz' | 'revision';
  durationMinutes: number;
  completed: boolean;
}

export interface StudyPlan {
  id: string;
  userId: string;
  subject: string;
  topics: string[];
  examDate: string;
  dailyMinutes: number;
  difficulty: DifficultyLevel;
  tasks: StudyPlanTask[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLanguage: 'English' | 'Telugu' | 'Hindi' | 'Spanish' | 'French';
  autoReadVoice: boolean;
  speechRate: number;
  onboardingCompleted: boolean;
  tourCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DoubtResponse {
  simpleExplanation: string;
  detailedExplanation: string;
  realWorldExample: string;
  relatedConcepts: string[];
  followUpQuestions: string[];
  sourceAttribution: string;
}

export interface ArenaParticipant {
  socketId: string;
  name: string;
  score: number;
  answeredCurrent: boolean;
  lastCorrect: boolean | null;
}

export interface ArenaRoomState {
  code: string;
  hostSocketId: string;
  topic: string;
  status: 'lobby' | 'active' | 'finished';
  currentQuestionIndex: number;
  totalQuestions: number;
  secondsRemaining: number;
  question: QuizQuestion | null;
  revealCorrectIndex: number | null;
  participants: ArenaParticipant[];
}
