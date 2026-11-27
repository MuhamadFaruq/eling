import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Mail,
  ChevronDown,
  Check,
  Menu,
  Search,
  LogIn,
  LogOut,
  KeyRound,
  ArrowRight,
} from 'lucide-react';
import { NavItemKey, UserRole } from '../types';
import { AuthUserProfile } from './LoginModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { IS_DEMO_MODE } from '../lib/appConfig';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
  onOpenSearch?: () => void;
  currentUser?: AuthUserProfile | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  onNavigate?: (navKey: NavItemKey) => void;
}

const NAV_ITEMS_BY_ROLE: Record<
  UserRole,
  Array<{ key: NavItemKey; label: string; hint: string }>
> = {
  student: [
    { key: 'home', label: 'Beranda Mahasiswa', hint: 'Ringkasan progres & jadwal' },
    { key: 'learning-program', label: 'My Learning Program', hint: 'Kurikulum & modul aktif' },
    { key: 'learnspace', label: 'LearnSpace', hint: 'Video pembelajaran & SmartBook' },
    { key: 'assessment', label: 'Assessment & Tasks', hint: 'Tugas, kuis, & pengumpulan file' },
    { key: 'masterfeedback', label: 'MasterFeedback', hint: 'Umpan balik tutor & nilai' },
    { key: 'meet-eling', label: 'Meet Eling AI', hint: 'Latihan speaking & writing' },
    { key: 'progress', label: 'My Progress', hint: 'Analitik capaian & target' },
    { key: 'calendar', label: 'Calendar', hint: 'Jadwal kelas & E-Talks' },
    { key: 'help', label: 'Help & Support', hint: 'FAQ & tiket bantuan' },
  ],
  teacher: [
    { key: 'teacher-dashboard', label: 'Dashboard Tutor', hint: 'Ringkasan kelas & tugas pending' },
    { key: 'teacher-classes', label: 'Kelas Saya', hint: 'Daftar kelas & progres silabus' },
    { key: 'teacher-schedule', label: 'Jadwal Mengajar', hint: 'Sesi tatap muka & Zoom' },
    { key: 'teacher-grading', label: 'Penilaian & Tugas', hint: 'Review & nilai submisi mahasiswa' },
    { key: 'teacher-feedback', label: 'MasterFeedback Mahasiswa', hint: 'Kirim catatan akademik ke mahasiswa' },
    { key: 'teacher-students', label: 'Daftar Mahasiswa Aktif', hint: 'Monitoring kehadiran & nilai' },
    { key: 'teacher-materials', label: 'Materi Ajar & Modul', hint: 'Unggah & kelola PDF/audio' },
    { key: 'announcements', label: 'Pengumuman', hint: 'Informasi kampus & pengingat' },
    { key: 'help', label: 'Pusat Bantuan', hint: 'FAQ & tiket bantuan' },
  ],
  admin: [
    { key: 'home', label: 'Program Management', hint: 'Ringkasan institusi & KPI' },
    { key: 'course-content', label: 'Course & Content', hint: 'Katalog mata ajar' },
    { key: 'learners', label: 'Learners Roster', hint: 'Data mahasiswa & ekspor CSV' },
    { key: 'tutors', label: 'Tutors Management', hint: 'Daftar dosen & spesialisasi' },
    { key: 'classes-scheduling', label: 'Classes & Scheduling', hint: 'Jadwal & kapasitas kelas' },
    { key: 'assessment', label: 'Assessments', hint: 'Evaluasi & ujian program' },
    { key: 'masterfeedback', label: 'MasterFeedback', hint: 'Rekap umpan balik program' },
    { key: 'smf-monitoring', label: 'SMF Monitoring', hint: 'MOELAS, FUSPOEL, & OSEL-OSE' },
    { key: 'reports-analytics', label: 'Reports & Analytics', hint: 'Laporan performa kelas' },
    { key: 'announcements', label: 'Announcements', hint: 'Siaran pengumuman' },
    { key: 'settings', label: 'Settings', hint: 'Profil & branding institusi' },
    { key: 'help', label: 'Help & Support', hint: 'Helpdesk & status layanan' },
  ],
  superadmin: [
    { key: 'dashboard', label: 'Global Overview', hint: 'Metrik lintas institusi' },
    { key: 'institutions', label: 'Institutions', hint: 'Tenant kampus & mitra' },
    { key: 'user-management', label: 'User Management', hint: 'Akun & sinkronisasi akses' },
    { key: 'program-catalogue', label: 'Program Catalogue', hint: 'Standar kurikulum global' },
    { key: 'support-helpdesk', label: 'Support Helpdesk', hint: 'Tiket dukungan global' },
    { key: 'logs-security', label: 'Logs & Security', hint: 'Audit log & keamanan' },
    { key: 'system-settings', label: 'System Settings', hint: 'Konfigurasi sistem' },
  ],
};

const NOTIFICATIONS_BY_ROLE: Record<
  UserRole,
  Array<{ id: string; title: string; subtitle: string; time: string; target: NavItemKey }>
> = {
  student: [
    { id: 'n1', title: 'Tugas & Penilaian', subtitle: 'Periksa status pengumpulan tugas terbaru Anda.', time: 'Baru saja', target: 'assessment' },
    { id: 'n2', title: 'MasterFeedback Tersedia', subtitle: 'Lihat catatan evaluasi langsung dari tutor.', time: 'Hari ini', target: 'masterfeedback' },
    { id: 'n3', title: 'Jadwal Kelas Mendatang', subtitle: 'Cek jadwal sesi live di kalender pembelajaran.', time: 'Minggu ini', target: 'calendar' },
  ],
  teacher: [
    { id: 'n1', title: 'Submisi Tugas Mahasiswa', subtitle: 'Buka menu Penilaian untuk mereview tugas masuk.', time: 'Baru saja', target: 'teacher-grading' },
    { id: 'n2', title: 'Jadwal Mengajar Hari Ini', subtitle: 'Periksa tautan sesi dan topik pertemuan.', time: 'Hari ini', target: 'teacher-schedule' },
    { id: 'n3', title: 'Pengumuman Akademik', subtitle: 'Lihat pembaruan koordinasi dari admin program.', time: 'Terbaru', target: 'announcements' },
  ],
  admin: [
    { id: 'n1', title: 'Tiket Bantuan Mahasiswa', subtitle: 'Pantau dan tangani tiket di Help & Support.', time: 'Terbaru', target: 'help' },
    { id: 'n2', title: 'Pemantauan SMF', subtitle: 'Tinjau skor MOELAS & progres fase semester.', time: 'Hari ini', target: 'smf-monitoring' },
    { id: 'n3', title: 'Laporan Analitik Kelas', subtitle: 'Cek peringkat kelas & tingkat penyelesaian.', time: 'Minggu ini', target: 'reports-analytics' },
  ],
  superadmin: [
    { id: 'n1', title: 'Kesehatan Sistem & DB', subtitle: 'Semua layanan API & MySQL beroperasi normal.', time: 'Real-time', target: 'logs-security' },
    { id: 'n2', title: 'Tiket Helpdesk Institusi', subtitle: 'Tinjau antrean dukungan lintas kampus.', time: 'Terbaru', target: 'support-helpdesk' },
    { id: 'n3', title: 'Audit Akses Pengguna', subtitle: 'Sinkronisasi hak akses dengan tabel MySQL aktif.', time: 'Hari ini', target: 'user-management' },
  ],
};

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onToggleSidebar,
  isSidebarCollapsed,
  onOpenSearch,
  currentUser,
  onOpenLogin,
  onLogout,
  onNavigate,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<
    Array<{ id: string; title: string; subtitle: string; time: string; target: NavItemKey }>
  >([]);

  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotificationsRead(false);
    setSearchQuery('');
    setSearchOpen(false);
    setNotificationsOpen(false);
  }, [currentRole]);

  useEffect(() => {
    const token =
      typeof localStorage !== 'undefined' ? localStorage.getItem('elingway_auth_token') : null;
    if (!token || token.startsWith('offline_token_')) return;
    let active = true;
    fetch('/api/admin/announcements', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        const targetNav: NavItemKey =
          currentRole === 'superadmin'
            ? 'logs-security'
            : currentRole === 'student'
            ? 'home'
            : 'announcements';
        const mapped = json.data.slice(0, 2).map((a: any) => ({
          id: `ann-${a.id}`,
          title: a.title,
          subtitle: a.content,
          time: a.publishDate || 'Terbaru',
          target: targetNav,
        }));
        setLiveNotifications(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentRole]);

  useEffect(() => {
    if (!roleMenuOpen && !notificationsOpen && !searchOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (roleMenuRef.current && !roleMenuRef.current.contains(target)) {
        setRoleMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRoleMenuOpen(false);
        setNotificationsOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen, notificationsOpen, searchOpen]);

  const roleLabels: Record<
    UserRole,
    { name: string; title: string; avatar: string }
  > = {
    student: {
      name: 'Rina Wijaya',
      title: 'Learner',
      avatar: '/image/avatar-rina.png',
    },
    teacher: {
      name: 'Dr. Maya Lin, M.Hum.',
      title: 'Pendidik / Tutor TOEFL',
      avatar: '/image/avatar-tutor-1.png',
    },
    admin: {
      name: 'Dr. Budi Santoso',
      title: 'Program Coordinator',
      avatar: '/image/avatar-alya.png',
    },
    superadmin: {
      name: 'Karin Sari Saputra',
      title: 'System Administrator',
      avatar: '/image/superadmin/avatar-karin.png',
    },
  };

  const isSuperadmin = currentRole === 'superadmin';
  const displayName = currentUser?.name || roleLabels[currentRole].name;
  const displayTitle = currentUser
    ? currentUser.role === 'student'
      ? 'Learner (Mahasiswa)'
      : currentUser.role === 'teacher'
      ? 'Pendidik / Tutor TOEFL'
      : currentUser.role === 'admin'
      ? 'Program Coordinator'
      : 'System Administrator'
    : roleLabels[currentRole].title;
  const displayAvatar = currentUser?.avatarUrl || roleLabels[currentRole].avatar;

  const filteredNavItems = useMemo(() => {
    const items = NAV_ITEMS_BY_ROLE[currentRole] || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 5);
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [currentRole, searchQuery]);

  const roleNotifications = [
    ...liveNotifications,
    ...(NOTIFICATIONS_BY_ROLE[currentRole] || []),
  ].slice(0, 4);
  const unreadCount = notificationsRead ? 0 : isSuperadmin ? 5 : 3;

  const handleSelectNav = (navKey: NavItemKey) => {
    onNavigate?.(navKey);
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 py-3 bg-white border-b border-slate-100/80 select-none gap-4">
        {/* Brand Logo, Hamburger Menu & Context Module Pill */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            title={isSidebarCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
            aria-label="Toggle Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <img
              src="/image/logo-1-new.png"
              alt="ELINGWAY Logo"
              className="w-8 h-8 rounded-xl object-contain drop-shadow-2xs"
            />

            <div className="flex flex-col">
              <span className="font-black text-sm tracking-tight text-slate-900 leading-none">
                ELINGWAY
              </span>

              <span className="text-[10px] text-slate-400 font-semibold tracking-wider">
                {isSuperadmin ? 'Central Console' : 'Digital English Village'}
              </span>
            </div>
          </div>

          {/* Institution Pill */}
          {!isSuperadmin ? (
            currentRole === 'teacher' ? (
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-teal-50 border border-teal-200 rounded-full text-[11px] font-bold text-teal-800 ml-2 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                <span>Portal Pendidik • USH</span>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-emerald-50/70 border border-emerald-100/80 rounded-full text-[11px] font-semibold text-emerald-800 ml-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Universitas Sugeng Hartono</span>
              </div>
            )
          ) : (
            <div className="hidden lg:flex items-center gap-2 ml-2 pl-3 border-l border-slate-200">
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#EDE9FE] text-[#5B21B6] border border-[#DDD6FE]">
                Enterprise Mode
              </span>

              <span className="text-xs text-slate-500 font-medium truncate max-w-[200px]">
                Universitas Sugeng Hartono (USH)
              </span>

              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          )}
        </div>

        {/* Center Search Input (Student / Teacher / Admin) */}
        {!isSuperadmin ? (
          <div ref={searchRef} className="hidden md:flex items-center flex-1 max-w-md mx-2 relative">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredNavItems.length > 0) {
                    e.preventDefault();
                    handleSelectNav(filteredNavItems[0].key);
                  }
                }}
                placeholder="Cari menu, materi, kelas, atau bantuan..."
                aria-label="Cari navigasi portal"
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50/80 border border-slate-200/70 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400 transition-all"
              />
            </div>

            {searchOpen && (
              <div className="absolute left-0 right-0 top-11 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50">
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Navigasi Cepat
                </div>
                {filteredNavItems.length === 0 ? (
                  <div className="px-3.5 py-2.5 text-xs text-slate-400">
                    Tidak ada menu yang cocok dengan &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  filteredNavItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectNav(item.key)}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-800">{item.label}</p>
                        <p className="text-[10.5px] text-slate-400">{item.hint}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Right User Actions */}
        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
          {isSuperadmin && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search platform"
              title="Search platform (⌘K)"
              className="inline-flex items-center gap-2 p-1.5 md:px-3 md:py-1.5 text-slate-600 hover:text-slate-900 bg-transparent md:bg-slate-50/90 hover:bg-slate-100 md:border md:border-slate-200/70 rounded-full transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-slate-500" />

              <span className="hidden md:inline text-xs font-medium text-slate-500">
                Quick search...
              </span>

              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-white border border-slate-200/80 rounded-md">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Notifications */}
          <div ref={notificationsRef} className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              className="relative p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />

              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-11 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">Notifikasi</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setNotificationsRead(true)}
                      className="text-[10.5px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      Tandai semua dibaca
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-50">
                  {roleNotifications.map((notif) => (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        setNotificationsRead(true);
                        onNavigate?.(notif.target);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-800">{notif.title}</p>
                        <span className="text-[10px] text-slate-400 shrink-0">{notif.time}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {notif.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Messages / Feedback Shortcut */}
          <button
            type="button"
            aria-label="Messages"
            title={
              currentRole === 'superadmin'
                ? 'Buka Support Helpdesk'
                : 'Buka Feedback & Pesan'
            }
            onClick={() =>
              onNavigate?.(
                currentRole === 'superadmin'
                  ? 'support-helpdesk'
                  : currentRole === 'teacher'
                  ? 'teacher-feedback'
                  : 'masterfeedback'
              )
            }
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
          >
            <Mail className="w-4 h-4" />
          </button>

          {/* Profile with Interactive Role Switcher Menu */}
          <div ref={roleMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((prev) => !prev)}
              aria-expanded={roleMenuOpen}
              className="flex items-center gap-2.5 pl-1 cursor-pointer group select-none text-left"
            >
              <img
                src={displayAvatar}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
              />

              <div className="text-left hidden md:block">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {displayName}
                </p>

                <p className="text-[10.5px] text-slate-500 font-medium leading-none mt-0.5">
                  {displayTitle}
                </p>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-700 transition-colors" />
            </button>

            {/* Role Switcher & Auth Popover */}
            {roleMenuOpen && (
              <div className="absolute right-0 top-11 w-60 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                {/* User Card */}
                <div className="px-3.5 py-2 border-b border-slate-100 mb-1">
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {displayName}
                  </p>
                  <p className="text-[10.5px] text-slate-400 font-medium mt-0.5 truncate">
                    {currentUser?.email ||
                      (currentRole === 'student'
                        ? 'rina@student.ush.ac.id'
                        : currentRole === 'teacher'
                        ? 'maya@tutor.ush.ac.id'
                        : currentRole === 'admin'
                        ? 'karin@ush.ac.id'
                        : 'superadmin@elingway.id')}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">
                    Role: {currentRole}
                  </span>
                </div>

                {/* Login / Switch Account */}
                <button
                  type="button"
                  onClick={() => {
                    setRoleMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer text-left"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Masuk / Ganti Akun</span>
                </button>

                {/* Change Password (Authenticated Users) */}
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setRoleMenuOpen(false);
                      setIsChangePasswordOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer text-left"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Ganti Password</span>
                  </button>
                )}

                {/* Logout button */}
                <button
                  type="button"
                  onClick={() => {
                    setRoleMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Keluar (Sign Out)</span>
                </button>

                {/* Quick Role Switcher Preview (Active locally when IS_DEMO_MODE=true) */}
                {IS_DEMO_MODE && (
                  <div className="border-t border-slate-100 mt-1 pt-1.5">
                    <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Mode Preview Cepat
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onRoleChange('student');
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        currentRole === 'student'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Student (Peserta)</span>
                      {currentRole === 'student' && (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onRoleChange('teacher');
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        currentRole === 'teacher'
                          ? 'bg-teal-50 text-teal-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Teacher (Pendidik / Tutor)</span>
                      {currentRole === 'teacher' && (
                        <Check className="w-3.5 h-3.5 text-teal-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onRoleChange('admin');
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        currentRole === 'admin'
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Admin (Program Institusi)</span>
                      {currentRole === 'admin' && (
                        <Check className="w-3.5 h-3.5 text-blue-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onRoleChange('superadmin');
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        currentRole === 'superadmin'
                          ? 'bg-purple-50 text-purple-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Superadmin (Sistem)</span>
                      {currentRole === 'superadmin' && (
                        <Check className="w-3.5 h-3.5 text-purple-600" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </>
  );
};
