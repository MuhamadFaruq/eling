import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  MessageSquare,
  Users,
} from 'lucide-react';
import { NavItemKey } from '../../types';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { TeacherGroupsSection } from './components/TeacherGroupsSection';
import { TeacherSkillProgress } from './components/TeacherSkillProgress';
import { SmfEarlyWarningPanel } from '../../admin/views/components/smf/SmfEarlyWarningPanel';
import { teacherApi } from '../services/teacherApi';

interface StudentRosterItem {
  id: string;
  name: string;
  avatar: string;
  studentId: string;
  classCode: string;
  program: string;
  attendanceRate: number;
  averageScore: number;
  completedTasks: number;
  totalTasks: number;
  lastActive: string;
  status: 'Active' | 'At Risk' | 'Needs Attention';
}

interface TeacherStudentsViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

const DEFAULT_STUDENTS: StudentRosterItem[] = [
  {
    id: 'st-1',
    name: 'Rina Wijaya',
    avatar: '/image/avatar-rina.png',
    studentId: 'USH24-001',
    classCode: 'TOEFL-01',
    program: 'TOEFL ITP Preparation',
    attendanceRate: 98,
    averageScore: 88,
    completedTasks: 10,
    totalTasks: 12,
    lastActive: '2 hours ago',
    status: 'Active',
  },
  {
    id: 'st-2',
    name: 'Alya Rahmawati',
    avatar: '/image/avatar-alya.png',
    studentId: 'USH24-004',
    classCode: 'TOEFL-01',
    program: 'TOEFL ITP Preparation',
    attendanceRate: 94,
    averageScore: 92,
    completedTasks: 11,
    totalTasks: 12,
    lastActive: '4 hours ago',
    status: 'Active',
  },
  {
    id: 'st-3',
    name: 'Budi Santoso',
    avatar: '/image/avatar-student-1.png',
    studentId: 'USH24-012',
    classCode: 'AER-02',
    program: 'Academic English Readiness',
    attendanceRate: 85,
    averageScore: 78,
    completedTasks: 7,
    totalTasks: 10,
    lastActive: 'Yesterday',
    status: 'Active',
  },
  {
    id: 'st-4',
    name: 'Siti Nurhaliza',
    avatar: '/image/avatar-student-2.png',
    studentId: 'USH24-018',
    classCode: 'GE-03',
    program: 'General English (USH)',
    attendanceRate: 90,
    averageScore: 84,
    completedTasks: 8,
    totalTasks: 9,
    lastActive: '3 hours ago',
    status: 'Active',
  },
  {
    id: 'st-5',
    name: 'Dimas Pratama',
    avatar: '/image/superadmin/user-andi.png',
    studentId: 'USH24-025',
    classCode: 'TOEFL-01',
    program: 'TOEFL ITP Preparation',
    attendanceRate: 68,
    averageScore: 62,
    completedTasks: 4,
    totalTasks: 12,
    lastActive: '3 days ago',
    status: 'At Risk',
  },
];

export const TeacherStudentsView: React.FC<TeacherStudentsViewProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('All');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentRosterItem[]>(DEFAULT_STUDENTS);

  useEffect(() => {
    let active = true;
    teacherApi
      .getStudents()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setStudents(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const classOptions = useMemo(() => {
    return ['All', 'TOEFL-01', 'AER-02', 'GE-03'];
  }, []);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.studentId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchClass = selectedClass === 'All' || s.classCode === selectedClass;
      return matchSearch && matchClass;
    });
  }, [students, searchQuery, selectedClass]);

  const handleSendFeedback = (name: string) => {
    setToastMessage(`Opening MasterFeedback form for ${name}`);
    setTimeout(() => {
      setToastMessage(null);
      if (onNavigate) onNavigate('teacher-feedback');
    }, 1000);
  };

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
        icon={<Users className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="Student Roster"
        description="Complete directory of students in your assigned classes. Monitor attendance rates, average assignment scores, and learning engagement."
        image="/image/superadmin/hero-users.png"
        imageAlt="Student Roster Directory"
        imageStyle="contain"
      />

      {/* Student Group Management */}
      <TeacherGroupsSection />

      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Active Students</h2>
          <p className="text-xs text-slate-500">
            Showing <strong>{filtered.length} students</strong> enrolled under your supervision.
          </p>
        </div>

        {/* Filter & Search */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name or Student ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 w-52 sm:w-64"
            />
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls === 'All' ? 'All Classes' : `Class ${cls}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Class &amp; Program</th>
                <th className="py-3.5 px-4 text-center">Attendance</th>
                <th className="py-3.5 px-4 text-center">Avg Score</th>
                <th className="py-3.5 px-4 text-center">Tasks Completed</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={s.avatar}
                        alt={s.name}
                        className="w-9 h-9 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.onerror = null;
                          target.src = '/image/avatar-rina.png';
                        }}
                      />
                      <div>
                        <span className="font-bold text-slate-800 block text-xs">{s.name}</span>
                        <span className="text-[11px] text-slate-400">{s.studentId}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {s.classCode}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">{s.program}</span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span className="font-bold text-slate-700">{s.attendanceRate}%</span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`font-bold px-2 py-0.5 rounded-md ${
                        s.averageScore >= 85
                          ? 'bg-emerald-50 text-emerald-700'
                          : s.averageScore >= 70
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {s.averageScore}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span className="text-slate-600 font-medium">
                      {s.completedTasks} / {s.totalTasks}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        s.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {s.status === 'Active' ? 'Active' : 'Needs Support'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleSendFeedback(s.name)}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Give Feedback</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SMF Early Warning (DO Risk ≤ 2.0) & Live Class Proof Verification for Tutors */}
      <SmfEarlyWarningPanel
        onNotify={(msg) => {
          setToastMessage(msg);
          window.setTimeout(() => setToastMessage(null), 3200);
        }}
      />

      <TeacherSkillProgress />
    </div>
  );
};
