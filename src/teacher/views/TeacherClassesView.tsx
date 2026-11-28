import React from 'react';
import {
  Users,
  Video,
  Calendar,
  Clock,
  Search,
  Award,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  CalendarCheck,
  MessageSquare,
} from 'lucide-react';
import { NavItemKey } from '../../types';
import { useTeacherClasses } from '../controllers/useTeacherClasses';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';

interface TeacherClassesViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

export const TeacherClassesView: React.FC<TeacherClassesViewProps> = ({ onNavigate }) => {
  const {
    classes,
    totalClassesCount,
    programs,
    programFilter,
    setProgramFilter,
    searchQuery,
    setSearchQuery,
    selectedClass,
    setSelectedClass,
    toastMessage,
    handleUpdateProgress,
  } = useTeacherClasses();

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner with Illustration */}
      <TeacherHeroBanner
        icon={<BookOpen className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="My Assigned Classes"
        description={`Total of ${totalClassesCount} active classes with your learners this semester. Track syllabus progress, attendance, and live teaching sessions.`}
        image="/image/video-classes.png"
        imageAlt="Assigned Classes"
        imageStyle="contain"
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Class Roster &amp; Syllabus</h2>
          <p className="text-xs text-slate-500">Select a class to inspect syllabus details or update session progress</p>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search class code or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 w-52 sm:w-64"
            />
          </div>

          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            {programs.map((prog) => (
              <option key={prog} value={prog}>
                {prog === 'All' ? 'All Programs' : prog}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Class Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {classes.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs hover:border-slate-200 hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                  {c.classCode}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {c.mode}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-800">{c.className}</h3>
                <p className="text-xs text-emerald-600 font-medium">{c.program}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{c.scheduleDay}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{c.scheduleTime}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>{c.enrolledCount} / {c.capacity} Students</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Average: {c.averageScore}</span>
                </div>
              </div>

              {/* Syllabus Progress */}
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 font-medium">Syllabus Progress</span>
                  <span className="font-bold text-slate-800">{c.syllabusProgress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${c.syllabusProgress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setSelectedClass(c)}
                  className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>Manage</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {onNavigate && (
                  <>
                    <button
                      onClick={() => onNavigate('teacher-attendance')}
                      title="Session Attendance"
                      className="px-2.5 py-2 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Attendance</span>
                    </button>
                    <button
                      onClick={() => onNavigate('teacher-discussions')}
                      title="Course Discussions"
                      className="px-2.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Discussions</span>
                    </button>
                  </>
                )}
              </div>

              {c.meetingLink ? (
                <button
                  onClick={() => window.open(c.meetingLink, '_blank', 'noopener,noreferrer')}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Join Meeting</span>
                </button>
              ) : (
                <span className="px-3.5 py-2 text-xs font-medium text-slate-400 bg-slate-50 rounded-xl flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5" />
                  <span>No Link Set</span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Class Details Modal */}
      {selectedClass && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 animate-scale-in">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                  {selectedClass.classCode}
                </span>
                <h3 className="text-lg font-bold text-slate-800 mt-1">{selectedClass.className}</h3>
              </div>
              <button
                onClick={() => setSelectedClass(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This class focuses on intensive training with {selectedClass.enrolledCount} enrolled students.
              The syllabus consists of {selectedClass.activeModules} interactive modules.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-700">Adjust Module Progress:</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={selectedClass.syllabusProgress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSelectedClass({ ...selectedClass, syllabusProgress: val });
                  }}
                  className="w-full accent-emerald-600"
                />
                <span className="text-xs font-bold text-emerald-700 w-12 text-right">
                  {selectedClass.syllabusProgress}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedClass(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleUpdateProgress(selectedClass.id, selectedClass.syllabusProgress);
                  setSelectedClass(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
