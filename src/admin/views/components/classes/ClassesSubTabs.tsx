import React, { useState } from 'react';
import {
  UserCheck,
  Monitor,
  RefreshCw,
  CalendarCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import {
  ClassListItem,
  RecurringClassRule,
  RoomPlatformItem,
} from '../../../models/classesModel';

export const TutorAssignmentTabView: React.FC<{
  classes: ClassListItem[];
  canManageTeachers?: boolean;
  tutorOptions?: string[];
  onAssignTeacher?: (classId: string, tutorName: string) => void;
}> = ({ classes, canManageTeachers = false, tutorOptions = [], onAssignTeacher }) => {
  const selectableTutors = tutorOptions.filter(
    (t) => t !== 'All Tutors' && !t.toLowerCase().includes('pending') && !t.toLowerCase().includes('tba')
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            {canManageTeachers ? 'Teacher Assignment' : 'Teacher Assignment (Read-Only)'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {canManageTeachers
              ? 'Assign or reassign a Teacher/Tutor for each scheduled class directly.'
              : 'Teacher/Tutor assignment for each class is managed exclusively by Superadmin.'}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold">
          {canManageTeachers ? 'Superadmin Control' : 'Assigned by Superadmin'}
        </span>
      </div>

      {classes.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
          No scheduled classes available for teacher assignment yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {classes.map((c) => {
            const isPending =
              !c.tutorName ||
              c.tutorName.toLowerCase().includes('pending') ||
              c.tutorName.toLowerCase().includes('tba');
            return (
              <div
                key={c.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {c.className} ({c.classCode})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {c.program} &bull; {c.dateLabel} ({c.timeRange})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {canManageTeachers && onAssignTeacher ? (
                    <select
                      value={isPending ? '' : c.tutorName}
                      onChange={(e) => {
                        if (e.target.value) onAssignTeacher(c.id, e.target.value);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer focus:outline-none focus:border-purple-500 ${
                        isPending
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <option value="">Pending Teacher Assignment</option>
                      {selectableTutors.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        isPending
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isPending ? 'Pending Superadmin Assignment' : c.tutorName}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RoomPlatformTabView: React.FC<{
  rooms: RoomPlatformItem[];
  onScheduleInRoom: (roomName: string) => void;
}> = ({ rooms, onScheduleInRoom }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between gap-2">
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Room &amp; Platform Availability
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Live status computed from scheduled and ongoing classes.
        </p>
      </div>
      <button
        type="button"
        onClick={() => onScheduleInRoom('')}
        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
      >
        + Schedule Session
      </button>
    </div>

    {rooms.length === 0 ? (
      <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
        No rooms or virtual platforms configured yet. Schedule a class to register a room.
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rooms.map((rm) => (
          <div
            key={rm.id}
            className="p-4 rounded-2xl border border-slate-100 space-y-2 hover:border-slate-200 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Monitor className="w-4 h-4 text-blue-600 shrink-0" />
                <h4 className="text-xs font-extrabold text-slate-800 truncate">
                  {rm.name}
                </h4>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  rm.status === 'Available'
                    ? 'bg-emerald-50 text-emerald-700'
                    : rm.status === 'In Use'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-amber-50 text-amber-700'
                }`}
              >
                {rm.status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {rm.type} &bull;{' '}
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <Users className="w-3 h-3" /> {rm.capacity} seats
              </span>
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-[10.5px] text-slate-400 truncate">
                Next: {rm.nextSession}
              </p>
              <button
                type="button"
                onClick={() => onScheduleInRoom(rm.name)}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 shrink-0 cursor-pointer"
              >
                Schedule here
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const RecurringClassesTabView: React.FC<{
  rules: RecurringClassRule[];
  onToggleRule: (id: string) => void;
  onAddRule: () => void;
}> = ({ rules, onToggleRule, onAddRule }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Recurring Classes
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Automated weekly schedule templates across the semester.
        </p>
      </div>
      <button
        type="button"
        onClick={onAddRule}
        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
      >
        + New Recurring Rule
      </button>
    </div>

    {rules.length === 0 ? (
      <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
        No recurring class rules created yet. Click <strong>+ New Recurring Rule</strong> to add one.
      </div>
    ) : (
      <div className="space-y-2.5">
        {rules.map((r) => (
          <div
            key={r.id}
            className="p-3.5 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">{r.className}</p>
                <p className="text-[11px] text-slate-500">
                  {r.pattern} &bull; {r.timeRange} &bull; {r.tutor}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleRule(r.id)}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition-colors ${
                r.active
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              {r.active ? 'Active' : 'Paused'}
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const CalendarSyncTabView: React.FC<{ onSync: () => void }> = ({
  onSync,
}) => {
  const [googleSynced, setGoogleSynced] = useState(true);
  const [outlookSynced, setOutlookSynced] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CalendarCheck className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            External Calendar Sync
          </h3>
          <p className="text-xs text-slate-500">
            Synchronize class timetables with tutor and institutional calendars.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-slate-800">
              Google Calendar (USH Workspace)
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {googleSynced
                ? 'Connected • Syncs every 15 mins'
                : 'Disconnected'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setGoogleSynced((prev) => !prev);
              onSync();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 ${
              googleSynced
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {googleSynced && <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{googleSynced ? 'Connected' : 'Connect'}</span>
          </button>
        </div>

        <div className="p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-slate-800">
              Microsoft Outlook / Teams
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {outlookSynced
                ? 'Connected • Auto-creates meeting links'
                : 'Not connected yet'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOutlookSynced((prev) => !prev);
              onSync();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              outlookSynced
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {outlookSynced ? 'Connected' : 'Connect'}
          </button>
        </div>
      </div>
    </div>
  );
};

