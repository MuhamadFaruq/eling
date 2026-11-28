import React, { useState } from 'react';
import {
  Video,
  Calendar,
  Clock,
  PlayCircle,
  Download,
  CheckCircle2,
} from 'lucide-react';

export const ProgramLiveSessionsTab: React.FC = () => {
  const [joinedToast, setJoinedToast] = useState<string | null>(null);

  const upcomingSessions = [
    {
      id: 'live-1',
      title: 'Live Workshop: Advanced Inversion & Subjunctive Mood',
      date: 'Wednesday, 19 March 2025',
      time: '19:30 - 21:00 WIB',
      tutor: 'Dr. Maya Lin, M.Hum.',
      avatar: '/image/avatar-tutor-1.png',
      zoomLink: 'https://zoom.us/j/elingways-live-01',
      isLiveNow: false,
    },
    {
      id: 'live-2',
      title: 'Listening Drill & Accent Neutralization Clinic',
      date: 'Saturday, 22 March 2025',
      time: '10:00 - 11:30 WIB',
      tutor: 'John Doe, M.Ed.',
      avatar: '/image/avatar-tutor-2.png',
      zoomLink: 'https://zoom.us/j/elingways-live-02',
      isLiveNow: false,
    },
  ];

  const pastRecordings = [
    {
      id: 'rec-1',
      title: 'Session 1: Orientation & Diagnostic Review',
      date: '5 March 2025',
      duration: '88 Min',
      tutor: 'Dr. Maya Lin',
      recordingUrl: '#',
      slideDeckUrl: '#',
    },
    {
      id: 'rec-2',
      title: 'Session 2: Idioms & Colloquialisms in Listening Part A',
      date: '12 March 2025',
      duration: '94 Min',
      tutor: 'John Doe, M.Ed.',
      recordingUrl: '#',
      slideDeckUrl: '#',
    },
  ];

  const handleJoin = (title: string, zoomLink?: string) => {
    if (zoomLink && zoomLink !== '#') {
      window.open(zoomLink, '_blank', 'noopener,noreferrer');
    }
    setJoinedToast(`Opening live Zoom room for: ${title}`);
    setTimeout(() => setJoinedToast(null), 3000);
  };

  return (
    <div className="space-y-6">
      {joinedToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{joinedToast}</span>
        </div>
      )}

      {/* Upcoming Sessions */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Video className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Upcoming Live Sessions (Zoom)</h3>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {upcomingSessions.map((s) => (
            <div
              key={s.id}
              className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-200 transition-all"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={s.avatar}
                  alt={s.tutor}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/image/avatar-tutor-1.png';
                  }}
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{s.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">Tutor: {s.tutor}</p>
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      {s.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      {s.time}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleJoin(s.title, s.zoomLink)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Join Zoom Session</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recorded Replays */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <PlayCircle className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Previous Session Recordings (Replay Archive)</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pastRecordings.map((rec) => (
            <div
              key={rec.id}
              className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3 hover:border-slate-200 transition-all"
            >
              <div>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                  {rec.date} • {rec.duration}
                </span>
                <h4 className="text-xs font-bold text-slate-800 mt-2">{rec.title}</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Pemateri: {rec.tutor}</p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleJoin(`Replay: ${rec.title}`)}
                  className="flex-1 py-1.5 px-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-[11px] rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Tonton Replay</span>
                </button>
                <button
                  onClick={() => handleJoin(`Slides: ${rec.title}`)}
                  className="py-1.5 px-3 bg-slate-50 text-slate-600 hover:bg-slate-100 font-semibold text-[11px] rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Slides</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
