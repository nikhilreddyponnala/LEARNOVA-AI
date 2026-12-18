import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type SpeechLanguageOption = 'English' | 'Telugu';
export type AiVoicePersona = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export const AI_VOICE_PERSONAS: Array<{ id: AiVoicePersona; label: string }> = [
  { id: 'Kore', label: 'Kore (Clear Tutor)' },
  { id: 'Puck', label: 'Puck (Friendly & Bright)' },
  { id: 'Charon', label: 'Charon (Deep & Calm)' },
  { id: 'Fenrir', label: 'Fenrir (Energetic)' },
  { id: 'Zephyr', label: 'Zephyr (Warm & Smooth)' },
];

export interface SpeechState {
  supported: boolean;
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  language: SpeechLanguageOption;
  aiVoiceEnabled: boolean;
  aiVoicePersona: AiVoicePersona;
  rate: number;
  autoRead: boolean;
  isGeneratingAudio: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  currentLabel: string;
  currentText: string;
  voiceError: string | null;
  unavailableNotice: string | null;
}

interface CachedAudio {
  url: string;
  spokenText: string;
}

export function useSpeech(initialAutoRead = true, initialRate = 1.0, aiConfigured = true) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [language, setLanguage] = useState<SpeechLanguageOption>('English');
  const [aiVoiceEnabled, setAiVoiceEnabled] = useState<boolean>(true);
  const [aiVoicePersona, setAiVoicePersona] = useState<AiVoicePersona>('Kore');
  const [rate, setRate] = useState<number>(initialRate);
  const [autoRead, setAutoRead] = useState<boolean>(initialAutoRead);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentLabel, setCurrentLabel] = useState<string>('Ready to listen');
  const [currentText, setCurrentText] = useState<string>('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const lastSpokenRef = useRef<{
    text: string;
    label: string;
    lang?: SpeechLanguageOption;
  }>({ text: '', label: 'Ready to listen' });

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0 && !selectedVoiceURI) {
        const preferred =
          available.find((v) => v.lang.toLowerCase().startsWith('en') && v.localService) ||
          available.find((v) => v.lang.toLowerCase().startsWith('en')) ||
          available[0];
        if (preferred) setSelectedVoiceURI(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported, selectedVoiceURI]);

  // Cleanup cached object URLs & active audio on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      abortRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      for (const item of cache.values()) {
        URL.revokeObjectURL(item.url);
      }
      cache.clear();
    };
  }, []);

  // Keep HTMLAudio playbackRate synced if user adjusts speed slider while audio is playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = Math.min(2, Math.max(0.5, rate));
    }
  }, [rate]);

  const matchingVoices = useMemo(() => {
    const prefix = language === 'Telugu' ? 'te' : 'en';
    return voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  }, [voices, language]);

  const usingAiNeuralVoice = aiVoiceEnabled && aiConfigured;

  const unavailableNotice = useMemo(() => {
    if (usingAiNeuralVoice) {
      return null;
    }
    if (!supported) {
      return 'Browser Web Speech API is not supported in this browser.';
    }
    if (voices.length > 0 && matchingVoices.length === 0) {
      return `${language} device voice is unavailable in your browser. Turn on AI Neural Voice Over above for natural ${language} audio.`;
    }
    return null;
  }, [usingAiNeuralVoice, supported, voices.length, matchingVoices.length, language]);

  useEffect(() => {
    if (matchingVoices.length > 0) {
      const stillMatches = matchingVoices.some((v) => v.voiceURI === selectedVoiceURI);
      if (!stillMatches) {
        setSelectedVoiceURI(matchingVoices[0].voiceURI);
      }
    }
  }, [matchingVoices, selectedVoiceURI]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGeneratingAudio(false);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, [supported]);

  const speakWithBrowser = useCallback(
    (clean: string, targetLang: SpeechLanguageOption) => {
      if (!supported) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(clean);
      const prefix = targetLang === 'Telugu' ? 'te' : 'en';
      const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
      const chosen =
        langVoices.find((v) => v.voiceURI === selectedVoiceURI) ||
        langVoices[0] ||
        voices.find((v) => v.voiceURI === selectedVoiceURI) ||
        voices[0];

      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = targetLang === 'Telugu' ? 'te-IN' : 'en-US';
      }
      utterance.rate = Math.min(2, Math.max(0.5, rate));

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, voices, selectedVoiceURI, rate]
  );

  const playCachedAudio = useCallback(
    (cached: CachedAudio) => {
      setCurrentText(cached.spokenText);
      const audio = new Audio(cached.url);
      audio.playbackRate = Math.min(2, Math.max(0.5, rate));
      audioRef.current = audio;

      audio.onplay = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };
      audio.onended = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        audioRef.current = null;
        setVoiceError('Audio playback failed in this browser.');
      };

      void audio.play().catch(() => {
        setIsSpeaking(false);
        setIsPaused(false);
        setVoiceError('Click Play again to allow audio playback in your browser.');
      });
    },
    [rate]
  );

  const speak = useCallback(
    async (text: string, label = 'Explanation', forceLanguage?: SpeechLanguageOption) => {
      const clean = text.trim();
      if (!clean) return;

      const targetLang = forceLanguage ?? language;
      if (forceLanguage && forceLanguage !== language) {
        setLanguage(forceLanguage);
      }

      stop();
      setVoiceError(null);
      lastSpokenRef.current = { text: clean, label, lang: targetLang };
      setCurrentText(clean);
      setCurrentLabel(label);

      // Prefer Gemini AI Neural Voice Over whenever enabled & configured (and always try for Telugu)
      const shouldUseAiTts = aiConfigured && (aiVoiceEnabled || targetLang === 'Telugu');

      if (shouldUseAiTts) {
        const cacheKey = `${targetLang}|${aiVoicePersona}|${clean}`;
        const existing = audioCacheRef.current.get(cacheKey);
        if (existing) {
          playCachedAudio(existing);
          return;
        }

        const controller = new AbortController();
        abortRef.current = controller;
        setIsGeneratingAudio(true);

        try {
          const res = await fetch('/api/voice/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              text: clean,
              language: targetLang,
              voice: aiVoicePersona,
              translateIfNeeded: targetLang === 'Telugu',
            }),
          });

          const data = await res.json();
          if (!res.ok || !data.audioBase64) {
            throw new Error(data.error || 'Could not generate AI voice over.');
          }

          if (controller.signal.aborted) return;

          const binary = atob(data.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          const url = URL.createObjectURL(blob);
          const cachedItem: CachedAudio = {
            url,
            spokenText: data.spokenText || clean,
          };
          audioCacheRef.current.set(cacheKey, cachedItem);
          setIsGeneratingAudio(false);
          playCachedAudio(cachedItem);
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          setIsGeneratingAudio(false);
          setVoiceError(
            err instanceof Error
              ? `${err.message} Falling back to browser voice.`
              : 'AI voice over failed. Falling back to browser voice.'
          );
          speakWithBrowser(clean, targetLang);
          return;
        }
      }

      speakWithBrowser(clean, targetLang);
    },
    [
      language,
      stop,
      aiConfigured,
      aiVoiceEnabled,
      aiVoicePersona,
      playCachedAudio,
      speakWithBrowser,
    ]
  );

  const pause = useCallback(() => {
    if (audioRef.current && isSpeaking) {
      audioRef.current.pause();
      setIsPaused(true);
      return;
    }
    if (!supported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [supported, isSpeaking]);

  const resume = useCallback(() => {
    if (audioRef.current && isPaused) {
      void audioRef.current.play();
      setIsPaused(false);
      return;
    }
    if (!supported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [supported, isPaused]);

  const replay = useCallback(() => {
    if (lastSpokenRef.current.text) {
      void speak(
        lastSpokenRef.current.text,
        lastSpokenRef.current.label,
        lastSpokenRef.current.lang
      );
    }
  }, [speak]);

  return {
    supported,
    voices,
    matchingVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    language,
    setLanguage,
    aiVoiceEnabled,
    setAiVoiceEnabled,
    aiVoicePersona,
    setAiVoicePersona,
    rate,
    setRate,
    autoRead,
    setAutoRead,
    isGeneratingAudio,
    isSpeaking,
    isPaused,
    currentLabel,
    currentText,
    voiceError,
    unavailableNotice,
    speak,
    pause,
    resume,
    stop,
    replay,
  };
}
