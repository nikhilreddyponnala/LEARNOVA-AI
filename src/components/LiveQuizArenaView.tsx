import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { Check, Copy, Crown, Play, Radio, Trophy, Users } from 'lucide-react';
import type { ArenaRoomState, StudyPack } from '../types/learnova';

interface LiveQuizArenaViewProps {
  pack: StudyPack;
  defaultPlayerName?: string | null;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function LiveQuizArenaView({ pack, defaultPlayerName }: LiveQuizArenaViewProps) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerName, setPlayerName] = useState(defaultPlayerName || 'Learner');
  const [joinCode, setJoinCode] = useState('');
  const [roomState, setRoomState] = useState<ArenaRoomState | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [myChoice, setMyChoice] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const socket = io({ transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('arena:state', (state: ArenaRoomState) => {
      setRoomState(state);
      setSecondsLeft(state.secondsRemaining);
      if (state.revealCorrectIndex === null && state.participants.every((p) => !p.answeredCurrent)) {
        setMyChoice(null);
      }
    });
    socket.on('arena:tick', (payload: { secondsRemaining: number }) => {
      setSecondsLeft(payload.secondsRemaining);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const isHost = Boolean(roomState && socketRef.current?.id === roomState.hostSocketId);

  const handleCreateRoom = () => {
    setError(null);
    if (!socketRef.current) return;
    socketRef.current.emit(
      'arena:create',
      {
        playerName: playerName.trim() || 'Host',
        topic: pack.topic,
        questions: pack.quizQuestions.slice(0, 5),
      },
      (res: { ok: boolean; error?: string; state?: ArenaRoomState }) => {
        if (!res.ok) setError(res.error || 'Failed to create room.');
        else if (res.state) setRoomState(res.state);
      }
    );
  };

  const handleJoinRoom = () => {
    setError(null);
    if (!socketRef.current || !joinCode.trim()) return;
    socketRef.current.emit(
      'arena:join',
      { code: joinCode.trim().toUpperCase(), playerName: playerName.trim() || 'Learner' },
      (res: { ok: boolean; error?: string; state?: ArenaRoomState }) => {
        if (!res.ok) setError(res.error || 'Could not join room.');
        else if (res.state) setRoomState(res.state);
      }
    );
  };

  const handleCopyCode = () => {
    if (!roomState) return;
    void navigator.clipboard.writeText(roomState.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-semibold text-blue-300">Real-Time Socket.IO Multiplayer</p>
            <h1 className="text-2xl font-bold text-white">Live Quiz Arena</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Host a live quiz from &ldquo;{pack.topic}&rdquo; or join a friend&apos;s room using a 6-character code.
            </p>
          </div>
          <div className="text-xs font-medium px-3 py-1.5 rounded-xl glass-subcard text-slate-200">
            Server Link: {connected ? 'Connected' : 'Connecting...'}
          </div>
        </div>

        {!roomState ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div className="p-5 rounded-2xl bg-blue-500/15 border border-blue-400/25 space-y-4">
              <div className="flex items-center gap-2 text-blue-200 font-bold text-base">
                <Radio className="w-4 h-4" />
                Create Quiz Room
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">Your Display Name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4778E8]"
                />
              </div>
              <p className="text-xs text-slate-300">
                Uses {Math.min(5, pack.quizQuestions.length)} questions from <span className="font-semibold text-white">{pack.topic}</span>.
              </p>
              <button
                type="button"
                disabled={!connected || pack.quizQuestions.length === 0}
                onClick={handleCreateRoom}
                className="w-full py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4] disabled:opacity-50"
              >
                Create Room & Get Code
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-violet-500/15 border border-violet-400/25 space-y-4">
              <div className="flex items-center gap-2 text-violet-200 font-bold text-base">
                <Users className="w-4 h-4" />
                Join Existing Room
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">Your Display Name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 mb-3 focus:outline-none focus:ring-2 focus:ring-[#5B47D6]"
                />
                <label className="block text-xs font-semibold text-slate-200 mb-1">Room Code</label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g., K7M9P2"
                  className="w-full px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-sm text-slate-100 placeholder:text-slate-500 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#5B47D6]"
                />
              </div>
              <button
                type="button"
                disabled={!connected || !joinCode.trim()}
                onClick={handleJoinRoom}
                className="w-full py-2.5 rounded-xl bg-[#5B47D6] text-white text-xs font-semibold hover:bg-[#4C39C5] disabled:opacity-50"
              >
                Join Room
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* Room Header */}
            <div className="p-4 rounded-xl glass-subcard flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Room Topic: {roomState.topic}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-mono font-bold text-white tracking-wider">
                    {roomState.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Invite Code'}
                  </button>
                </div>
              </div>

              {roomState.status === 'lobby' && isHost && (
                <button
                  type="button"
                  onClick={() => socketRef.current?.emit('arena:start', { code: roomState.code })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                >
                  <Play className="w-4 h-4" />
                  Start Live Quiz
                </button>
              )}

              {roomState.status === 'active' && (
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-200 font-mono text-xs font-bold tabular-nums">
                    {secondsLeft}s remaining
                  </span>
                  {isHost && roomState.revealCorrectIndex !== null && (
                    <button
                      type="button"
                      onClick={() => socketRef.current?.emit('arena:nextQuestion', { code: roomState.code })}
                      className="px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                    >
                      {roomState.currentQuestionIndex + 1 >= roomState.totalQuestions
                        ? 'Show Final Results'
                        : 'Next Question'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Active Question or Finished Podium + Live Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 glass-subcard rounded-2xl p-6">
                {roomState.status === 'lobby' && (
                  <div className="text-center py-10 space-y-2">
                    <p className="text-base font-bold text-white">Waiting in Lobby</p>
                    <p className="text-xs text-slate-400">
                      Share room code <span className="font-mono font-bold text-blue-300">{roomState.code}</span> in another tab or with friends.{' '}
                      {isHost ? 'Click "Start Live Quiz" when ready.' : 'Waiting for host to start...'}
                    </p>
                  </div>
                )}

                {roomState.status === 'active' && roomState.question && (
                  <div className="space-y-4">
                    <p className="text-xs font-semibold text-blue-300 tabular-nums">
                      Question {roomState.currentQuestionIndex + 1} of {roomState.totalQuestions}
                    </p>
                    <h2 className="text-lg font-bold text-white">{roomState.question.question}</h2>
                    <div className="space-y-2.5">
                      {roomState.question.options.map((opt, idx) => {
                        const revealed = roomState.revealCorrectIndex !== null;
                        const isRight = revealed && idx === roomState.revealCorrectIndex;
                        const isMine = myChoice === idx;
                        let cls = 'border-white/10 bg-white/[0.04] hover:border-[#4778E8]/60 text-slate-100';
                        if (revealed && isRight) cls = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
                        else if (revealed && isMine && !isRight) cls = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
                        else if (isMine) cls = 'border-[#4778E8] bg-blue-500/20 text-white';
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={myChoice !== null || revealed}
                            onClick={() => {
                              setMyChoice(idx);
                              socketRef.current?.emit('arena:submitAnswer', {
                                code: roomState.code,
                                selectedIndex: idx,
                              });
                            }}
                            className={`w-full text-left p-3.5 rounded-xl border text-sm font-medium ${cls}`}
                          >
                            <span className="font-bold mr-2">{LETTERS[idx]}.</span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {roomState.status === 'finished' && (
                  <div className="text-center py-8 space-y-3">
                    <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                    <h2 className="text-2xl font-bold text-white">Final Arena Results</h2>
                    {roomState.participants[0] && (
                      <p className="text-sm text-slate-300">
                        Winner: <span className="font-bold text-blue-300">{roomState.participants[0].name}</span> ({roomState.participants[0].score} pts)
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setRoomState(null)}
                      className="px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                    >
                      Back to Arena Lobby
                    </button>
                  </div>
                )}
              </div>

              {/* Live Leaderboard */}
              <div className="glass-subcard rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Live Leaderboard</h3>
                <div className="space-y-2">
                  {roomState.participants.map((p, idx) => (
                    <div
                      key={p.socketId}
                      className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-slate-400 tabular-nums">#{idx + 1}</span>
                        {p.socketId === roomState.hostSocketId && (
                          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        <span className="font-semibold text-slate-100 truncate">{p.name}</span>
                      </div>
                      <span className="font-mono font-bold text-blue-300 tabular-nums">{p.score} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs">{error}</div>
        )}
      </div>
    </div>
  );
}
