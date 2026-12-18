import { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  AI_VOICE_PERSONAS,
  type AiVoicePersona,
  type SpeechLanguageOption,
} from '../hooks/useSpeech';
import type { StudyPack } from '../types/learnova';

interface VoiceAssistantViewProps {
  pack: StudyPack;
  aiConfigured: boolean;
  speech: {
    supported: boolean;
    voices: SpeechSynthesisVoice[];
    matchingVoices: SpeechSynthesisVoice[];
    selectedVoiceURI: string;
    setSelectedVoiceURI: (uri: string) => void;
    language: SpeechLanguageOption;
    setLanguage: (lang: SpeechLanguageOption) => void;
    aiVoiceEnabled: boolean;
    setAiVoiceEnabled: (val: boolean) => void;
    aiVoicePersona: AiVoicePersona;
    setAiVoicePersona: (voice: AiVoicePersona) => void;
    rate: number;
    setRate: (rate: number) => void;
    autoRead: boolean;
    setAutoRead: (val: boolean) => void;
    isGeneratingAudio: boolean;
    isSpeaking: boolean;
    isPaused: boolean;
    currentLabel: string;
    currentText: string;
    voiceError: string | null;
    unavailableNotice: string | null;
    speak: (text: string, label?: string, forceLanguage?: SpeechLanguageOption) => void;
    pause: () => void;
    resume: () => void;
    stop: () => void;
    replay: () => void;
  };
}

const SAMPLE_TELUGU_LESSON =
  'నమస్కారం! లెర్నోవా ఏఐ తెలుగు వాయిస్ అసిస్టెంట్‌కు స్వాగతం. ఈ అంశాన్ని మీరు సులభంగా అర్థం చేసుకునేందుకు స్పష్టమైన తెలుగులో వివరిస్తున్నాము.';

export function VoiceAssistantView({ pack, aiConfigured, speech }: VoiceAssistantViewProps) {
  const [customScript, setCustomScript] = useState(
    pack.notes.introduction || 'Welcome to Learnova AI Voice Learning Assistant.'
  );

  const waveHeights = [0.45, 0.85, 0.6, 1.0, 0.75, 0.5, 0.9, 0.65, 0.8, 0.4];

  const handleQuickTeluguNotes = () => {
    speech.speak(
      `${pack.topic}. ${pack.notes.introduction} Key points: ${pack.notes.keyPoints.join('. ')}. Summary: ${pack.notes.summary}`,
      `తెలుగు వాయిస్ ఓవర్: ${pack.topic}`,
      'Telugu'
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Main Audio Player Card */}
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Voice Learning Assistant</h1>
            <p className="text-sm text-slate-300 mt-1">
              Listen in English or natural Telugu Voice Over (తెలుగు వాయిస్ ఓవర్) with automatic script adaptation and crystal-clear AI audio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex p-1 bg-white/5 border border-white/10 rounded-xl">
              <button
                type="button"
                onClick={() => speech.setLanguage('English')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  speech.language === 'English'
                    ? 'bg-[#4778E8] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => speech.setLanguage('Telugu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  speech.language === 'Telugu'
                    ? 'bg-[#5B47D6] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                తెలుగు (Telugu)
              </button>
            </div>

            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-500/15 border border-blue-400/25 text-blue-200 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={speech.autoRead}
                onChange={(e) => speech.setAutoRead(e.target.checked)}
                className="accent-[#4778E8]"
              />
              Auto-Read Quiz: {speech.autoRead ? 'ON' : 'OFF'}
            </label>
          </div>
        </div>

        {/* Sound Wave Player */}
        <div className="p-6 rounded-2xl glass-subcard space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-400/25 text-violet-300 flex items-center justify-center shrink-0">
                {speech.isGeneratingAudio ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Volume2 className="w-6 h-6" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-blue-300">
                  {speech.isGeneratingAudio
                    ? speech.language === 'Telugu'
                      ? 'Preparing Telugu Voice Over (తెలుగు వాయిస్ సిద్ధమవుతోంది)...'
                      : 'Preparing AI Voice Over...'
                    : speech.isSpeaking
                    ? speech.isPaused
                      ? 'Paused'
                      : `Speaking Now · ${speech.language}`
                    : `Ready · ${speech.language}`}
                </p>
                <p className="text-base font-bold text-white truncate">{speech.currentLabel}</p>
                <p className="text-xs text-slate-400 truncate max-w-md">
                  {speech.currentText || 'Select any study note, mind map, or quiz section below to listen.'}
                </p>
              </div>
            </div>

            {/* Sound Wave Visualizer */}
            <div className="flex items-center gap-1.5 h-10 px-4" aria-hidden="true">
              {waveHeights.map((h, i) => (
                <div
                  key={i}
                  className={`w-1.5 rounded-full bg-[#4778E8] transition-transform ${
                    speech.isSpeaking && !speech.isPaused ? 'animate-wave-bar' : ''
                  }`}
                  style={{
                    height: `${Math.round(h * 36)}px`,
                    animationDelay: `${i * 0.08}s`,
                    opacity: speech.isSpeaking && !speech.isPaused ? 1 : 0.35,
                  }}
                />
              ))}
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!speech.isSpeaking ? (
                <button
                  type="button"
                  disabled={speech.isGeneratingAudio}
                  onClick={() =>
                    speech.currentText
                      ? speech.replay()
                      : speech.speak(pack.notes.introduction, `Introduction: ${pack.topic}`)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-60"
                >
                  {speech.isGeneratingAudio ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  {speech.isGeneratingAudio ? 'Generating...' : 'Play'}
                </button>
              ) : speech.isPaused ? (
                <button
                  type="button"
                  onClick={speech.resume}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                >
                  <Play className="w-4 h-4" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={speech.pause}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </button>
              )}

              <button
                type="button"
                onClick={speech.stop}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
              >
                <Square className="w-3.5 h-3.5" />
                Stop
              </button>

              <button
                type="button"
                disabled={speech.isGeneratingAudio}
                onClick={speech.replay}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay
              </button>
            </div>
          </div>

          {/* Spoken Script / Telugu Narration Box */}
          {speech.currentText && (
            <div className="pt-3 border-t border-white/10">
              <p className="text-[11px] font-semibold text-slate-400 mb-1">
                {speech.language === 'Telugu' ? 'Spoken Telugu Narration Script' : 'Current Voice Script'}
              </p>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-h-28 overflow-y-auto">
                {speech.currentText}
              </p>
            </div>
          )}
        </div>

        {/* Language, Voice Engine & Speed Settings */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">Language Support</label>
            <select
              value={speech.language}
              onChange={(e) => speech.setLanguage(e.target.value as SpeechLanguageOption)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
            >
              <option value="English">English</option>
              <option value="Telugu">Telugu (తెలుగు)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">Voice Engine</label>
            <select
              value={speech.aiVoiceEnabled && aiConfigured ? 'ai' : 'browser'}
              onChange={(e) => speech.setAiVoiceEnabled(e.target.value === 'ai')}
              disabled={!aiConfigured}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8] disabled:opacity-60"
            >
              <option value="ai">AI Neural Voice Over (Telugu & EN)</option>
              <option value="browser">Browser Web Speech API</option>
            </select>
          </div>

          {speech.aiVoiceEnabled && aiConfigured ? (
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">AI Voice Tone</label>
              <select
                value={speech.aiVoicePersona}
                onChange={(e) => speech.setAiVoicePersona(e.target.value as AiVoicePersona)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                {AI_VOICE_PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Device Voice</label>
              <select
                value={speech.selectedVoiceURI}
                onChange={(e) => speech.setSelectedVoiceURI(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
              >
                {(speech.matchingVoices.length > 0 ? speech.matchingVoices : speech.voices).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
                {speech.voices.length === 0 && <option value="">Default System Voice</option>}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5 tabular-nums">
              Speech Speed: {speech.rate.toFixed(2)}x
            </label>
            <input
              type="range"
              min="0.7"
              max="1.75"
              step="0.05"
              value={speech.rate}
              onChange={(e) => speech.setRate(Number(e.target.value))}
              className="w-full accent-[#4778E8] mt-2"
            />
          </div>
        </div>

        {/* Dedicated Telugu Voice Over Highlight Banner */}
        <div className="p-4 rounded-xl bg-violet-500/15 border border-violet-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-violet-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-violet-100">
                Telugu Voice Over (తెలుగు వాయిస్ ఓవర్) Ready
              </p>
              <p className="text-xs text-violet-200/80 mt-0.5">
                Automatically converts English study notes, mind maps, or quiz explanations into natural spoken Telugu audio.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={handleQuickTeluguNotes}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B47D6] text-white text-xs font-semibold hover:bg-[#4C39C5] disabled:opacity-60"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Play {pack.topic} in Telugu
            </button>
            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={() => speech.speak(SAMPLE_TELUGU_LESSON, 'తెలుగు నమూనా వాయిస్ (Telugu Sample)', 'Telugu')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-300/30 bg-white/5 text-violet-100 text-xs font-semibold hover:bg-white/10 disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              Test Telugu Voice
            </button>
          </div>
        </div>

        {(speech.voiceError || speech.unavailableNotice) && (
          <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{speech.voiceError || speech.unavailableNotice}</span>
          </div>
        )}
      </div>

      {/* Quick Listen Cards for Active Topic */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white">
            Listen to Active Study Material ({speech.language})
          </h2>
          <div className="space-y-2">
            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={() =>
                speech.speak(
                  `${pack.topic}. ${pack.notes.introduction} Key points: ${pack.notes.keyPoints.join('. ')}. Summary: ${pack.notes.summary}`,
                  `Smart Notes (${speech.language}): ${pack.topic}`
                )
              }
              className="w-full text-left p-3.5 rounded-xl bg-blue-500/15 border border-blue-400/25 hover:bg-blue-500/25 transition-colors flex items-center justify-between disabled:opacity-60"
            >
              <span className="text-xs font-semibold text-blue-200">
                Read Structured Notes Aloud ({speech.language === 'Telugu' ? 'తెలుగులో వినండి' : 'English'})
              </span>
              <Play className="w-4 h-4 text-blue-300" />
            </button>

            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={() =>
                speech.speak(
                  `Mind map for ${pack.mindMap.centralTopic}. ${pack.mindMap.nodes
                    .map((n) => `${n.label}: ${n.description}`)
                    .join('. ')}`,
                  `Mind Map (${speech.language}): ${pack.topic}`
                )
              }
              className="w-full text-left p-3.5 rounded-xl bg-violet-500/15 border border-violet-400/25 hover:bg-violet-500/25 transition-colors flex items-center justify-between disabled:opacity-60"
            >
              <span className="text-xs font-semibold text-violet-200">
                Read Mind Map Descriptions Aloud ({speech.language === 'Telugu' ? 'తెలుగులో వినండి' : 'English'})
              </span>
              <Play className="w-4 h-4 text-violet-300" />
            </button>

            {pack.quizQuestions[0] && (
              <button
                type="button"
                disabled={speech.isGeneratingAudio}
                onClick={() => {
                  const q = pack.quizQuestions[0];
                  speech.speak(
                    `Sample Quiz Question: ${q.question}. Option A: ${q.options[0]}. Option B: ${q.options[1]}. Option C: ${q.options[2]}. Option D: ${q.options[3]}. Correct Explanation: ${q.correctExplanation}`,
                    `Quiz Walkthrough (${speech.language}): ${pack.topic}`
                  );
                }}
                className="w-full text-left p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/25 hover:bg-emerald-500/25 transition-colors flex items-center justify-between disabled:opacity-60"
              >
                <span className="text-xs font-semibold text-emerald-200">
                  Read Quiz Question, Options & Explanation ({speech.language === 'Telugu' ? 'తెలుగులో వినండి' : 'English'})
                </span>
                <Play className="w-4 h-4 text-emerald-300" />
              </button>
            )}
          </div>
        </div>

        {/* Custom Script Reader */}
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white">Read Custom Text Aloud</h2>
          <textarea
            rows={4}
            value={customScript}
            onChange={(e) => setCustomScript(e.target.value)}
            placeholder="Paste English or Telugu (తెలుగు) paragraph to hear it spoken..."
            className="w-full p-3 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={() => speech.speak(customScript, `Custom Study Text (${speech.language})`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-60"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Speak in {speech.language}
            </button>

            <button
              type="button"
              disabled={speech.isGeneratingAudio}
              onClick={() => speech.speak(customScript, 'తెలుగు వాయిస్ ఓవర్', 'Telugu')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-500/20 border border-violet-400/30 text-violet-100 text-xs font-semibold hover:bg-violet-500/30 disabled:opacity-60"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Speak in Telugu (తెలుగు)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
