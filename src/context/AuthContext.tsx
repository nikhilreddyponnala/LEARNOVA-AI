import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { SAMPLE_AI_STUDY_PACK } from '../data/sampleAiTopic';
import type {
  QuizAttempt,
  RevisionItem,
  StudyPack,
  StudyPlan,
  UserProfile,
} from '../types/learnova';

interface AppDataContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  studyPacks: StudyPack[];
  quizAttempts: QuizAttempt[];
  revisionItems: RevisionItem[];
  studyPlans: StudyPlan[];
  activePack: StudyPack;
  setActivePack: React.Dispatch<React.SetStateAction<StudyPack>>;
  signInWithGoogle: () => Promise<void>;
  signInWithCredentials: (email: string, password: string) => Promise<void>;
  registerWithCredentials: (displayName: string, email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfilePrefs: (updates: Partial<UserProfile>) => Promise<void>;
  saveStudyPack: (pack: StudyPack) => Promise<StudyPack>;
  updateStudyPack: (packId: string, partial: Partial<StudyPack>) => Promise<void>;
  deleteStudyPack: (packId: string) => Promise<void>;
  recordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => Promise<QuizAttempt>;
  saveRevisionItem: (item: Omit<RevisionItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateRevisionStatus: (itemId: string, status: RevisionItem['status']) => Promise<void>;
  saveStudyPlan: (plan: Omit<StudyPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<StudyPlan>;
  togglePlanTask: (planId: string, taskId: string) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function makeSafeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function AuthDataProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [studyPacks, setStudyPacks] = useState<StudyPack[]>([SAMPLE_AI_STUDY_PACK]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [activePack, setActivePack] = useState<StudyPack>(SAMPLE_AI_STUDY_PACK);

  const hydrateUserData = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    if (!firebaseUser.emailVerified) {
      setProfile({
        uid,
        displayName: firebaseUser.displayName || 'Learnova Student',
        email: firebaseUser.email || 'learner@learnova.ai',
        photoURL: firebaseUser.photoURL || '',
        preferredLanguage: 'English',
        autoReadVoice: true,
        speechRate: 1.0,
        onboardingCompleted: false,
        tourCompleted: false,
      });
      return;
    }

    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        const newProfile: UserProfile = {
          uid,
          displayName: firebaseUser.displayName || 'Learnova Student',
          email: firebaseUser.email || 'learner@learnova.ai',
          photoURL: firebaseUser.photoURL || '',
          preferredLanguage: 'English',
          autoReadVoice: true,
          speechRate: 1.0,
          onboardingCompleted: false,
          tourCompleted: false,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      } else {
        setProfile(userSnap.data() as UserProfile);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    try {
      const packsQ = query(
        collection(db, 'studyPacks'),
        where('userId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(30)
      );
      const packsSnap = await getDocs(packsQ);
      const loadedPacks = packsSnap.docs.map((d) => d.data() as StudyPack);
      if (loadedPacks.length > 0) {
        setStudyPacks(loadedPacks);
        setActivePack(loadedPacks[0]);
      } else {
        setStudyPacks([SAMPLE_AI_STUDY_PACK]);
      }
    } catch (err) {
      console.warn('Study packs load note:', err);
    }

    try {
      const attemptsQ = query(
        collection(db, 'quizAttempts'),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const attemptsSnap = await getDocs(attemptsQ);
      setQuizAttempts(
        attemptsSnap.docs.map((d) => {
          const data = d.data() as QuizAttempt & { createdAt?: { toDate?: () => Date } };
          return {
            ...data,
            createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
          };
        })
      );
    } catch (err) {
      console.warn('Quiz attempts load note:', err);
    }

    try {
      const revQ = query(
        collection(db, 'revisionItems'),
        where('userId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(50)
      );
      const revSnap = await getDocs(revQ);
      setRevisionItems(revSnap.docs.map((d) => d.data() as RevisionItem));
    } catch (err) {
      console.warn('Revision items load note:', err);
    }

    try {
      const planQ = query(
        collection(db, 'studyPlans'),
        where('userId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(20)
      );
      const planSnap = await getDocs(planQ);
      setStudyPlans(planSnap.docs.map((d) => d.data() as StudyPlan));
    } catch (err) {
      console.warn('Study plans load note:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        await hydrateUserData(firebaseUser);
      } else {
        setProfile(null);
        setStudyPacks([SAMPLE_AI_STUDY_PACK]);
        setActivePack(SAMPLE_AI_STUDY_PACK);
      }
    });
    return unsub;
  }, [hydrateUserData]);

  const formatAuthError = (err: any, fallback: string): string => {
    const code = err?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password login is not enabled yet in Firebase Console. Open Firebase Console → Authentication → Sign-in method → Enable Email/Password, or use Google Sign-In below.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid Login ID or password. Please check your credentials or create an account.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this Login ID already exists. Switch to Sign In instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password is too weak. Please use at least 6 characters.';
    }
    return err instanceof Error ? err.message : fallback;
  };

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(formatAuthError(err, 'Google Sign-In failed.'));
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signInWithCredentials = useCallback(async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setAuthError(formatAuthError(err, 'Sign-in failed.'));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const registerWithCredentials = useCallback(
    async (displayName: string, email: string, password: string) => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Best-effort verification email
        }
      } catch (err: any) {
        setAuthError(formatAuthError(err, 'Account registration failed.'));
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfilePrefs = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user || !user.emailVerified) {
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
        return;
      }
      const allowed: Partial<UserProfile> = {};
      if (updates.displayName !== undefined) allowed.displayName = updates.displayName.slice(0, 120);
      if (updates.preferredLanguage !== undefined) allowed.preferredLanguage = updates.preferredLanguage;
      if (updates.autoReadVoice !== undefined) allowed.autoReadVoice = updates.autoReadVoice;
      if (updates.speechRate !== undefined) allowed.speechRate = updates.speechRate;
      if (updates.onboardingCompleted !== undefined) allowed.onboardingCompleted = updates.onboardingCompleted;
      if (updates.tourCompleted !== undefined) allowed.tourCompleted = updates.tourCompleted;

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...allowed,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, ...allowed } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const saveStudyPack = useCallback(
    async (pack: StudyPack): Promise<StudyPack> => {
      const id = makeSafeId('pack');
      const cleanPack: StudyPack = sanitizeForFirestore({
        ...pack,
        id,
        userId: user?.uid || 'guest',
        topic: pack.topic.slice(0, 200),
        isSampleDemo: false,
      });

      setStudyPacks((prev) => [cleanPack, ...prev.filter((p) => p.id !== cleanPack.id)]);
      setActivePack(cleanPack);

      if (user && user.emailVerified) {
        const firestorePayload = {
          id: cleanPack.id,
          userId: user.uid,
          topic: cleanPack.topic,
          difficulty: cleanPack.difficulty,
          language: cleanPack.language || 'English',
          sourceType: cleanPack.sourceType || 'concept',
          ...(cleanPack.sourceFileName ? { sourceFileName: cleanPack.sourceFileName.slice(0, 240) } : {}),
          notes: cleanPack.notes,
          mindMap: cleanPack.mindMap,
          quizQuestions: cleanPack.quizQuestions.slice(0, 25),
          flashcards: cleanPack.flashcards.slice(0, 30),
          ...(cleanPack.competitiveQuestions ? { competitiveQuestions: cleanPack.competitiveQuestions.slice(0, 25) } : {}),
          ...(cleanPack.interviewQuestions ? { interviewQuestions: cleanPack.interviewQuestions.slice(0, 20) } : {}),
          bookmarked: Boolean(cleanPack.bookmarked),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'studyPacks', cleanPack.id), firestorePayload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `studyPacks/${cleanPack.id}`);
        }
      }
      return cleanPack;
    },
    [user]
  );

  const updateStudyPack = useCallback(
    async (packId: string, partial: Partial<StudyPack>) => {
      setStudyPacks((prev) => prev.map((p) => (p.id === packId ? { ...p, ...partial } : p)));
      setActivePack((prev) => (prev.id === packId ? { ...prev, ...partial } : prev));

      if (user && user.emailVerified && !packId.startsWith('sample-')) {
        try {
          const cleanPartial = sanitizeForFirestore(partial);
          await updateDoc(doc(db, 'studyPacks', packId), {
            ...cleanPartial,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `studyPacks/${packId}`);
        }
      }
    },
    [user]
  );

  const deleteStudyPack = useCallback(
    async (packId: string) => {
      setStudyPacks((prev) => {
        const next = prev.filter((p) => p.id !== packId);
        return next.length > 0 ? next : [SAMPLE_AI_STUDY_PACK];
      });
      if (user && user.emailVerified && !packId.startsWith('sample-')) {
        try {
          await deleteDoc(doc(db, 'studyPacks', packId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `studyPacks/${packId}`);
        }
      }
    },
    [user]
  );

  const recordQuizAttempt = useCallback(
    async (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>): Promise<QuizAttempt> => {
      const id = makeSafeId('att');
      const fullAttempt: QuizAttempt = sanitizeForFirestore({
        ...attempt,
        id,
        userId: user?.uid || 'guest',
        studyPackId: attempt.studyPackId || 'sample-ai-fundamentals',
        topic: attempt.topic.slice(0, 200),
        createdAtIso: new Date().toISOString(),
      });

      setQuizAttempts((prev) => [fullAttempt, ...prev]);

      if (user && user.emailVerified) {
        try {
          const { createdAtIso: _omit, ...rest } = fullAttempt;
          await setDoc(doc(db, 'quizAttempts', id), {
            ...rest,
            userId: user.uid,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `quizAttempts/${id}`);
        }
      }

      return fullAttempt;
    },
    [user]
  );

  const saveRevisionItem = useCallback(
    async (item: Omit<RevisionItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const id = makeSafeId('rev');
      const fullItem: RevisionItem = sanitizeForFirestore({
        ...item,
        id,
        userId: user?.uid || 'guest',
        studyPackId: item.studyPackId || 'sample-ai-fundamentals',
        topic: item.topic.slice(0, 200),
        conceptTag: item.conceptTag.slice(0, 120),
        question: item.question.slice(0, 1000),
        explanation: item.explanation.slice(0, 3000),
      });

      setRevisionItems((prev) => {
        const exists = prev.some((r) => r.question === fullItem.question && r.status === fullItem.status);
        return exists ? prev : [fullItem, ...prev];
      });

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'revisionItems', id), {
            ...fullItem,
            userId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `revisionItems/${id}`);
        }
      }
    },
    [user]
  );

  const updateRevisionStatus = useCallback(
    async (itemId: string, status: RevisionItem['status']) => {
      setRevisionItems((prev) => prev.map((r) => (r.id === itemId ? { ...r, status } : r)));
      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'revisionItems', itemId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `revisionItems/${itemId}`);
        }
      }
    },
    [user]
  );

  const saveStudyPlan = useCallback(
    async (plan: Omit<StudyPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<StudyPlan> => {
      const id = makeSafeId('plan');
      const fullPlan: StudyPlan = sanitizeForFirestore({
        ...plan,
        id,
        userId: user?.uid || 'guest',
        subject: plan.subject.slice(0, 160),
      });
      setStudyPlans((prev) => [fullPlan, ...prev]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'studyPlans', id), {
            ...fullPlan,
            userId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `studyPlans/${id}`);
        }
      }
      return fullPlan;
    },
    [user]
  );

  const togglePlanTask = useCallback(
    async (planId: string, taskId: string) => {
      let updatedTasks: StudyPlan['tasks'] | null = null;
      setStudyPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          updatedTasks = plan.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
          return { ...plan, tasks: updatedTasks };
        })
      );
      if (user && user.emailVerified && updatedTasks) {
        try {
          await updateDoc(doc(db, 'studyPlans', planId), {
            tasks: sanitizeForFirestore(updatedTasks),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `studyPlans/${planId}`);
        }
      }
    },
    [user]
  );

  return (
    <AppDataContext.Provider
      value={{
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
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AuthDataProvider');
  return ctx;
}
