import React from 'react';
import {
  CheckCircle2,
  Award,
  Clock,
  BookOpen,
  Calendar,
  Users,
  Target,
  Sparkles,
} from 'lucide-react';

export const ProgramOverviewTab: React.FC = () => {
  const highlights = [
    { icon: <Clock className="w-5 h-5 text-emerald-600" />, title: '8 Minggu Intensif', desc: 'Kurikulum terstruktur dengan 32 sesi belajar mandiri dan terbimbing.' },
    { icon: <Calendar className="w-5 h-5 text-teal-600" />, title: '16 Sesi Live Interactive', desc: 'Tatap muka daring via Zoom dengan tutor tersertifikasi TOEFL.' },
    { icon: <BookOpen className="w-5 h-5 text-indigo-600" />, title: '40+ Modul & Quiz', desc: 'Mencakup Section 1 Listening, Section 2 Structure, dan Section 3 Reading.' },
    { icon: <Award className="w-5 h-5 text-amber-600" />, title: 'Sertifikat Kelulusan', desc: 'Diterbitkan resmi oleh Elingways & Universitas Semarang.' },
  ];

  const outcomes = [
    'Menguasai strategi menjawab 50 soal Listening Comprehension dalam 35 menit.',
    'Memahami 60 pola grammar yang paling sering diuji pada Structure & Written Expression.',
    'Meningkatkan kecepatan membaca teks akademis hingga 250 kata per menit.',
    'Mencapai target skor TOEFL ITP minimal 500-550+ untuk beasiswa dan kelulusan.',
  ];

  const instructors = [
    {
      name: 'Dr. Maya Lin, M.Hum.',
      role: 'Lead TOEFL Specialist & Senior Linguist',
      avatar: '/image/avatar-tutor-1.png',
      experience: '12+ tahun pengalaman TOEFL ITP & IELTS Coach',
    },
    {
      name: 'John Doe, M.Ed.',
      role: 'Academic English & Phonology Tutor',
      avatar: '/image/avatar-tutor-2.png',
      experience: 'Mantan Penguji Bahasa & Pengajar Universitas',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Description & Objective */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Tentang Program Ini</h3>
            <p className="text-xs text-slate-400">Complete description, learning objectives, and evaluation methods</p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          Program <strong>TOEFL ITP Preparation</strong> di Elingways dirancang khusus dengan pendekatan 
          <em> Systemic Functional Linguistics</em> (SFL) dan <em>Smart Monitoring Feedback</em> (SMF). 
          Program ini tidak hanya berfokus pada latihan soal semata, melainkan membekali mahasiswa dengan fondasi 
          pola bahasa akademis, analisis konteks wacana, serta strategi eliminasi opsi jawaban pengecoh secara presisi.
        </p>

        {/* Highlight Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {highlights.map((h, i) => (
            <div key={i} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="p-2 rounded-lg bg-white shadow-2xs shrink-0">
                {h.icon}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">{h.title}</h4>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{h.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Learning Outcomes */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Capaian Pembelajaran (Learning Outcomes)</h3>
        </div>

        <div className="space-y-2.5">
          {outcomes.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-xs text-slate-700 leading-relaxed">{item}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Instructors */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <Users className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Tutor & Instruktur Utama</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {instructors.map((ins, idx) => (
            <div key={idx} className="flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
              <img
                src={ins.avatar}
                alt={ins.name}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/image/avatar-tutor-1.png';
                }}
              />
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-800 truncate">{ins.name}</h4>
                <p className="text-[11px] text-emerald-600 font-medium truncate">{ins.role}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{ins.experience}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
