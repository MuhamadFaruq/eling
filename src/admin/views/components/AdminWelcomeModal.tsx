import React, { useEffect } from 'react';
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface AdminWelcomeModalProps {
  isOpen: boolean;
  adminName: string;
  onClose: () => void;
  onNavigate?: (nav: 'learners' | 'classes-scheduling' | 'tutors') => void;
}

const STARTERS = [
  {
    key: 'learners' as const,
    icon: Users,
    title: 'Tambah Learners',
    desc: 'Daftarkan siswa institusi Anda — daftar masih kosong.',
  },
  {
    key: 'classes-scheduling' as const,
    icon: CalendarDays,
    title: 'Jadwalkan Kelas',
    desc: 'Buat kelas dan jadwal. Belum ada sesi yang digenerate otomatis.',
  },
  {
    key: 'tutors' as const,
    icon: GraduationCap,
    title: 'Tambah Tutors',
    desc: 'Undang pengajar. Data tutor belum diisi sampai Anda menambahkannya.',
  },
];

export const AdminWelcomeModal: React.FC<AdminWelcomeModalProps> = ({
  isOpen,
  adminName,
  onClose,
  onNavigate,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const firstName = String(adminName || 'Admin').trim().split(/\s+/)[0] || 'Admin';

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/25 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-welcome-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="relative px-5 pt-5 pb-4 border-b border-slate-100 bg-gradient-to-br from-sky-50 via-white to-emerald-50/40">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup welcome"
            className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3 pr-8">
            <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700/80">
                First login
              </p>
              <h2 id="admin-welcome-title" className="text-base font-extrabold text-slate-900 mt-0.5">
                Selamat datang, {firstName}
              </h2>
              <p className="text-[12px] text-slate-600 mt-1 leading-relaxed">
                Portal admin institusi Anda siap dipakai. Kelola pendaftaran siswa, jadwal kelas,
                tutor, dan laporan akademik dari menu di sebelah kiri.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
            <BookOpen className="w-3.5 h-3.5" />
            Mulai dari langkah ini
          </div>
          <ul className="space-y-2">
            {STARTERS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate?.(item.key);
                      onClose();
                    }}
                    className="w-full text-left flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-sky-50/70 hover:border-sky-200 transition-colors cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-sky-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12px] font-extrabold text-slate-800">
                        {item.title}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {item.desc}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="px-5 pb-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            Mengerti, mulai kelola
          </button>
        </div>
      </div>
    </div>
  );
};

export function adminWelcomeStorageKey(userId: string | number | undefined | null) {
  return `elingway_admin_welcome_seen_${String(userId || 'anon')}`;
}

export function hasSeenAdminWelcome(userId: string | number | undefined | null) {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(adminWelcomeStorageKey(userId)) === '1';
}

export function markAdminWelcomeSeen(userId: string | number | undefined | null) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(adminWelcomeStorageKey(userId), '1');
}
