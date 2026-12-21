import React, { useState } from 'react';
import { X, Check, Copy, Calendar, ExternalLink } from 'lucide-react';

interface SyncCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncCalendarModal: React.FC<SyncCalendarModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const icalUrl = 'https://calendar.elingway.id/feed/alya-santosa.ics';

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(icalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Sync with Your Calendar</h3>
            <p className="text-xs text-gray-500">Subscribe to automatically get task deadlines &amp; events.</p>
          </div>
        </div>

        {/* Sync targets */}
        <div className="space-y-2.5 my-5">
          <a
            href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(icalUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-teal-300 hover:bg-teal-50/20 transition-all group"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">🗓️</span>
              <span className="text-xs font-bold text-gray-800">Google Calendar</span>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-teal-600" />
          </a>

          <a
            href={icalUrl}
            className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-teal-300 hover:bg-teal-50/20 transition-all group"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">🍎</span>
              <span className="text-xs font-bold text-gray-800">Apple Calendar (iCal)</span>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-teal-600" />
          </a>

          <a
            href={`https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(icalUrl)}&name=Elingway`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-teal-300 hover:bg-teal-50/20 transition-all group"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">📬</span>
              <span className="text-xs font-bold text-gray-800">Outlook Calendar</span>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-teal-600" />
          </a>
        </div>

        {/* Copy Subscription URL */}
        <div className="pt-2">
          <label className="block text-[11px] font-semibold text-gray-600 mb-1.5">
            Or copy iCalendar feed link:
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={icalUrl}
              className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-600 select-all outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl bg-teal-600 text-white font-semibold text-xs hover:bg-teal-700 transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
