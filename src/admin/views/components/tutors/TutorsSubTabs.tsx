import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Star,
  BarChart3,
  MessageSquare,
  BookOpen,
} from 'lucide-react';
import {
  TeachingScheduleSlot,
  TutorDevelopmentCourse,
  TutorFeedbackRecord,
  TutorItem,
} from '../../../models/tutorsModel';

export const TeachingScheduleTabView: React.FC<{
  schedule: TeachingScheduleSlot[];
}> = ({ schedule }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div>
      <h3 className="text-sm font-extrabold text-slate-800">
        Teaching Schedule
      </h3>
      <p className="text-xs text-slate-500 mt-0.5">
        Weekly class allocations across active tutors.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {schedule.map((slot) => (
        <div
          key={slot.id}
          className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
              {slot.classCode}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">
              {slot.program}
            </span>
          </div>
          <h4 className="text-xs font-extrabold text-slate-800">
            {slot.tutorName}
          </h4>
          <div className="space-y-1 text-[11px] text-slate-500 font-medium">
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {slot.day}
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {slot.time}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {slot.room}
            </p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const TutorPerformanceTabView: React.FC<{ tutors: TutorItem[] }> = ({
  tutors,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <BarChart3 className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Tutor Teaching Performance
        </h3>
        <p className="text-xs text-slate-500">
          Monthly session load and learner satisfaction ratings.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {tutors.map((t) => (
        <div
          key={t.id}
          className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-xs font-bold text-slate-800">{t.name}</p>
            <p className="text-[11px] text-slate-500">
              {t.classesThisMonth} classes this month &bull; {t.feedbackCount}{' '}
              reviews
            </p>
          </div>
          <div className="flex items-center gap-3 sm:w-56">
            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="h-2 rounded-full bg-emerald-500"
                style={{ width: `${(t.rating / 5) * 100}%` }}
              />
            </div>
            <span className="flex items-center gap-1 text-xs font-extrabold text-slate-800">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {t.rating.toFixed(1)}
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const FeedbackEvaluationTabView: React.FC<{
  feedbacks: TutorFeedbackRecord[];
}> = ({ feedbacks }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
        <MessageSquare className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Feedback &amp; Evaluation
        </h3>
        <p className="text-xs text-slate-500">
          Recent post-session student evaluations for tutors.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {feedbacks.map((fb) => (
        <div
          key={fb.id}
          className="p-4 rounded-xl border border-slate-100 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              {fb.tutorName}
            </span>
            <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {fb.rating.toFixed(1)}
            </span>
          </div>
          <p className="text-xs text-slate-600 italic">&ldquo;{fb.comment}&rdquo;</p>
          <p className="text-[10.5px] text-slate-400 font-medium">
            {fb.program} &bull; {fb.date}
          </p>
        </div>
      ))}
    </div>
  </div>
);

export const TutorDevelopmentTabView: React.FC<{
  courses: TutorDevelopmentCourse[];
}> = ({ courses }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <BookOpen className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Tutor Development Programs
        </h3>
        <p className="text-xs text-slate-500">
          Ongoing faculty training &amp; pedagogical certification modules.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {courses.map((c) => (
        <div
          key={c.id}
          className="p-4 rounded-2xl border border-slate-100 space-y-3"
        >
          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
            {c.category}
          </span>
          <h4 className="text-xs font-extrabold text-slate-800 leading-snug">
            {c.title}
          </h4>
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-slate-500">
              <span>{c.participantsCount} tutors enrolled</span>
              <span className="font-bold text-slate-700">
                {c.completionRate}%
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-1.5 rounded-full bg-[#10B981]"
                style={{ width: `${c.completionRate}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

