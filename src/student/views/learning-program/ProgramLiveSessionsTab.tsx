import React, { useEffect, useState } from 'react';
import { Video, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface LiveSession {
  id: string;
  title: string;
  date: string;
  timeText: string;
  meetingLink?: string;
  status: string;
}

export const ProgramLiveSessionsTab: React.FC = () => {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    studentApi
      .getCalendar()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data?.events)) return;
        const rows = res.data.events
          .filter((event: { category?: string }) => event.category === 'e-talks')
          .map((event: { id: string; title: string; date: string; timeText?: string; meetingLink?: string; status: string }) => ({
            id: event.id,
            title: event.title,
            date: event.date,
            timeText: event.timeText || '',
            meetingLink: event.meetingLink,
            status: event.status,
          }));
        setSessions(rows);
      })
      .catch(() => {
        if (active) setSessions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const upcoming = sessions.filter((session) => session.date >= todayIso);
  const past = sessions.filter((session) => session.date < todayIso);

  const openSession = (session: LiveSession) => {
    if (!session.meetingLink) {
      setNotice('This session has no meeting link yet.');
      return;
    }
    window.open(session.meetingLink, '_blank', 'noopener,noreferrer');
    setNotice(`Opening ${session.title}`);
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Video className="w-4 h-4 text-teal-700" />
          Upcoming class sessions
        </h3>
        {upcoming.length === 0 && <p className="text-xs text-slate-500">No upcoming class session on your timetable.</p>}
        {upcoming.map((session) => (
          <div key={session.id} className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-800">{session.title}</h4>
              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{session.date}</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{session.timeText}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => openSession(session)}
              className="px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold"
            >
              {session.meetingLink ? 'Join class' : 'No meeting link'}
            </button>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-800">Earlier sessions</h3>
        {past.length === 0 && <p className="text-xs text-slate-500">No earlier session in the current timetable window.</p>}
        {past.slice(0, 6).map((session) => (
          <p key={session.id} className="text-xs text-slate-600">{session.date} · {session.title}</p>
        ))}
      </div>
    </div>
  );
};
