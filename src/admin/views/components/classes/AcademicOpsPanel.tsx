import React, { useEffect, useState } from 'react';
import { CalendarRange, Trash2, Video } from 'lucide-react';
import { adminApi } from '../../../services/adminApi';

interface AcademicEvent {
  id: string;
  title: string;
  eventType: 'term_start' | 'term_end' | 'holiday' | 'academic';
  startDate: string;
  endDate: string;
  notes: string;
}

interface ZoomMeeting {
  id: string;
  title: string;
  classCode: string;
  hostName: string;
  meetingUrl: string;
  startAt: string;
  durationMinutes: number;
  notes: string;
}

const EVENT_LABELS: Record<AcademicEvent['eventType'], string> = {
  term_start: 'Term start',
  term_end: 'Term end',
  holiday: 'Holiday',
  academic: 'Academic',
};

export const AcademicOpsPanel: React.FC<{
  onNotify: (message: string) => void;
}> = ({ onNotify }) => {
  const [events, setEvents] = useState<AcademicEvent[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<AcademicEvent['eventType']>('term_start');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [zoomTitle, setZoomTitle] = useState('');
  const [classCode, setClassCode] = useState('');
  const [hostName, setHostName] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [startAt, setStartAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [savingEvent, setSavingEvent] = useState(false);
  const [savingZoom, setSavingZoom] = useState(false);

  const load = () => {
    adminApi
      .getAcademicCalendar()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setEvents(res.data);
      })
      .catch(() => onNotify('Could not load the academic calendar.'));
    adminApi
      .getZoomSchedules()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setMeetings(res.data);
      })
      .catch(() => onNotify('Could not load Zoom schedules.'));
  };

  useEffect(() => {
    load();
  }, []);

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;
    setSavingEvent(true);
    try {
      const res = await adminApi.createAcademicEvent({
        title: title.trim(),
        eventType,
        startDate,
        endDate,
        notes: notes.trim(),
      });
      if (res?.success) {
        setTitle('');
        setNotes('');
        onNotify('Academic calendar event saved.');
        load();
      }
    } catch {
      onNotify('Could not save the calendar event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const saveZoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoomTitle.trim() || !hostName.trim() || !meetingUrl.trim() || !startAt) return;
    setSavingZoom(true);
    try {
      const res = await adminApi.createZoomSchedule({
        title: zoomTitle.trim(),
        classCode: classCode.trim(),
        hostName: hostName.trim(),
        meetingUrl: meetingUrl.trim(),
        startAt,
        durationMinutes,
      });
      if (res?.success) {
        setZoomTitle('');
        setClassCode('');
        setMeetingUrl('');
        onNotify('Zoom schedule saved.');
        load();
      }
    } catch {
      onNotify('Could not save the Zoom schedule.');
    } finally {
      setSavingZoom(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CalendarRange className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">Academic Calendar</h3>
            <p className="text-xs text-slate-500">Term dates and holidays stored for this institution.</p>
          </div>
        </div>

        <form onSubmit={saveEvent} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title"
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as AcademicEvent['eventType'])}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="term_start">Term start</option>
            <option value="term_end">Term end</option>
            <option value="holiday">Holiday</option>
            <option value="academic">Academic</option>
          </select>
          <input
            required
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <button
            type="submit"
            disabled={savingEvent}
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {savingEvent ? 'Saving...' : 'Save calendar event'}
          </button>
        </form>

        <div className="space-y-2">
          {events.length === 0 && (
            <p className="text-xs text-slate-400">No term dates or holidays yet.</p>
          )}
          {events.map((event) => (
            <div key={event.id} className="flex items-start justify-between gap-2 p-3 rounded-xl border border-slate-100">
              <div>
                <p className="text-xs font-bold text-slate-800">{event.title}</p>
                <p className="text-[11px] text-slate-500">
                  {EVENT_LABELS[event.eventType] || event.eventType} · {event.startDate}
                  {event.endDate ? ` – ${event.endDate}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  adminApi
                    .deleteAcademicEvent(event.id)
                    .then(() => {
                      setEvents((prev) => prev.filter((item) => item.id !== event.id));
                      onNotify('Calendar event removed.');
                    })
                    .catch(() => onNotify('Could not remove the calendar event.'))
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                aria-label={`Remove ${event.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">Zoom Schedules</h3>
            <p className="text-xs text-slate-500">Meetings saved separately from the class timetable.</p>
          </div>
        </div>

        <form onSubmit={saveZoom} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            required
            value={zoomTitle}
            onChange={(e) => setZoomTitle(e.target.value)}
            placeholder="Meeting title"
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            value={classCode}
            onChange={(e) => setClassCode(e.target.value)}
            placeholder="Class code"
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            required
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder="Host name"
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            required
            type="url"
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
            placeholder="https://zoom.us/j/..."
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            required
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="number"
            min={15}
            max={300}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <button
            type="submit"
            disabled={savingZoom}
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {savingZoom ? 'Saving...' : 'Save Zoom schedule'}
          </button>
        </form>

        <div className="space-y-2">
          {meetings.length === 0 && (
            <p className="text-xs text-slate-400">No Zoom meetings scheduled yet.</p>
          )}
          {meetings.map((meeting) => (
            <div key={meeting.id} className="flex items-start justify-between gap-2 p-3 rounded-xl border border-slate-100">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">{meeting.title}</p>
                <p className="text-[11px] text-slate-500">
                  {meeting.hostName}
                  {meeting.classCode ? ` · ${meeting.classCode}` : ''} · {meeting.durationMinutes} min
                </p>
                <a
                  href={meeting.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-semibold text-blue-700 break-all"
                >
                  {meeting.meetingUrl}
                </a>
              </div>
              <button
                type="button"
                onClick={() =>
                  adminApi
                    .deleteZoomSchedule(meeting.id)
                    .then(() => {
                      setMeetings((prev) => prev.filter((item) => item.id !== meeting.id));
                      onNotify('Zoom schedule removed.');
                    })
                    .catch(() => onNotify('Could not remove the Zoom schedule.'))
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                aria-label={`Remove ${meeting.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
