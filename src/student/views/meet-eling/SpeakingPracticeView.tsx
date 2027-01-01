import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  RotateCcw,
  Volume2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Pause,
  Square,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';

interface SpeakingPracticeViewProps {
  isRecording: boolean;
  onToggleRecording: () => void;
  isPaused: boolean;
  setIsPaused: (val: boolean) => void;
  recordingSeconds: number;
}

export const SpeakingPracticeView: React.FC<SpeakingPracticeViewProps> = ({
  isRecording,
  onToggleRecording,
  isPaused,
  setIsPaused,
  recordingSeconds,
}) => {
  const modes = ['Free Practice', 'Topic-based Practice', 'Pronunciation Practice', 'IELTS/TOEFL Style', 'My Recordings'];
  const topics = ['Talk about Your Hometown', 'Describe your campus', 'A memorable trip', 'Your study goals'];
  const [activeMode, setActiveMode] = useState(1);
  const [topicIndex, setTopicIndex] = useState(0);
  const [modeNote, setModeNote] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<
    { id: string; topic: string; url: string; duration: string; createdAt: string }[]
  >([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleRealToggleRecording = async () => {
    setMicError(null);
    if (!isRecording) {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        onToggleRecording();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setRecordings((prev) => [
            {
              id: String(Date.now()),
              topic: topics[topicIndex] || 'Speaking Practice',
              url,
              duration: formatTime(Math.max(1, recordingSeconds)),
              createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
            ...prev,
          ]);
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        onToggleRecording();
      } catch {
        setMicError('Microphone permission denied or unavailable. Running timer-only practice.');
        onToggleRecording();
      }
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      onToggleRecording();
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#F5F3FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Speaking Practice
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Improve your speaking skills with real-time conversation practice, pronunciation feedback, and fluency tips.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-daily.png"
              alt="Speaking Practice"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Mode Sub-tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2 text-xs font-bold">
        {modes.map((tab, i) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setActiveMode(i);
              setModeNote(i === 4 && recordings.length === 0 ? 'Record your voice below to see playable recordings here.' : null);
            }}
            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 ${
              i === activeMode
                ? 'bg-purple-600 text-white font-extrabold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
      {modeNote ? <p className="text-[11px] text-slate-500">{modeNote}</p> : null}

      {/* Main 2-column Grid matching slide 10 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Interactive Audio Recorder Card */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-5">
          {/* Topic Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
                  {topics[topicIndex]}
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                Level: Intermediate
              </p>
            </div>
            <button type="button" onClick={() => setTopicIndex((prev) => (prev + 1) % topics.length)} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Change Topic</span>
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/80 p-3 rounded-xl border border-slate-100">
            Talk about your hometown. You can mention where it is, what it is like, what people do there, and what you like or dislike about it. Speak for 1–2 minutes.
          </p>

          {micError && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
              {micError}
            </div>
          )}

          {/* Central Microphone Box */}
          <div className="py-8 flex flex-col items-center justify-center space-y-4">
            <button
              type="button"
              onClick={() => void handleRealToggleRecording()}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-md cursor-pointer ${
                isRecording
                  ? 'bg-rose-600 text-white ring-8 ring-rose-100 animate-pulse'
                  : 'bg-blue-600 hover:bg-blue-700 text-white hover:scale-105'
              }`}
            >
              <Mic className="w-8 h-8" />
            </button>

            {/* Audio Wave Visualizer Simulation */}
            <div className="flex items-center gap-1 h-6">
              {[20, 45, 80, 60, 95, 40, 75, 30, 85, 50, 70, 90, 35, 60, 40].map((h, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-full transition-all duration-200 ${
                    isRecording ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                  style={{ height: isRecording ? `${h}%` : '20%' }}
                />
              ))}
            </div>

            {/* Timer */}
            <div className="text-xs font-mono font-bold text-slate-600">
              {formatTime(recordingSeconds)} / 02:00
            </div>

            {/* Control buttons */}
            {isRecording && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRealToggleRecording()}
                  className="px-5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Finish &amp; Save</span>
                </button>
              </div>
            )}
          </div>

          {recordings.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <h4 className="text-xs font-black text-slate-800">
                My Saved Voice Recordings ({recordings.length})
              </h4>
              <div className="space-y-2">
                {recordings.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-slate-800">{rec.topic}</p>
                      <p className="text-[10.5px] text-slate-500">
                        Duration {rec.duration} · Recorded at {rec.createdAt}
                      </p>
                    </div>
                    <audio controls src={rec.url} className="h-8 max-w-full" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Real-time Feedback & Tip */}
        <div className="xl:col-span-4 space-y-4">
          {/* Real-time Feedback */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-slate-800">
              Real-time Feedback
            </h4>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-emerald-900">Pronunciation</p>
                  <p className="text-[11px] text-emerald-700">Good clarity! 2 suggestions</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5">
                <Volume2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-blue-900">Fluency</p>
                  <p className="text-[11px] text-blue-700">Try to reduce pauses.</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-100 flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-purple-900">Vocabulary</p>
                  <p className="text-[11px] text-purple-700">Great use of descriptive words!</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900">Grammar</p>
                  <p className="text-[11px] text-amber-700">Check subject-verb agreement in 1 sentence.</p>
                </div>
              </div>
            </div>

            <button type="button" onClick={() => navigateTo('masterfeedback')} className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer mt-1">
              <span>View Detailed Feedback</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tip from Eling Card */}
          <div className="bg-gradient-to-br from-amber-50/70 via-sky-50/40 to-blue-50/50 rounded-2xl border border-amber-100 p-4 shadow-2xs space-y-2">
            <div className="flex items-center gap-2">
              <img
                src="/image/brand/mascot-pose-01.webp"
                alt="Eling AI"
                className="w-6 h-6 rounded-md object-cover"
              />
              <h5 className="text-xs font-black text-slate-800">Tip from Eling</h5>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Try to speak naturally. It&apos;s okay to make mistakes. The more you practice, the more confident you will be!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
