import React, { useState } from 'react';
import { X, Check, Calendar, Download, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../../lib/apiClient';

interface SyncCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncCalendarModal: React.FC<SyncCalendarModalProps> = ({ isOpen, onClose }) => {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadIcs = async () => {
    setDownloading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch('/api/student/calendar/export.ics');
      if (!res.ok) {
        throw new Error('Could not generate calendar file. Please try again.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'elingway-schedule.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to download .ics file.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-cal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 relative space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 id="sync-cal-title" className="text-base font-bold text-slate-900">
              Export &amp; Sync Calendar (.ics)
            </h3>
            <p className="text-xs text-slate-500">
              Download your live class schedules and assessment deadlines as a standard iCalendar file.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={downloading}
          onClick={() => void handleDownloadIcs()}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
        >
          {downloaded ? (
            <>
              <Check className="w-4 h-4" />
              <span>Downloaded elingway-schedule.ics</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Generating .ics file...' : 'Download Live Schedule (.ics)'}</span>
            </>
          )}
        </button>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2 text-[11px] text-slate-600">
          <p className="font-bold text-slate-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span>Compatible with Google, Apple &amp; Outlook Calendar</span>
          </p>
          <ul className="list-disc pl-4 space-y-1 leading-relaxed">
            <li><strong>Google Calendar</strong>: Settings → Import &amp; Export → Import <code>elingway-schedule.ics</code>.</li>
            <li><strong>Apple Calendar</strong>: Double-click the downloaded <code>.ics</code> file to add events.</li>
            <li><strong>Outlook</strong>: Add Calendar → Upload from file → Select <code>elingway-schedule.ics</code>.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
