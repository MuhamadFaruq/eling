import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Mail,
  ChevronDown,
  Check,
  Menu,
  Search,
  LogIn,
  LogOut,
} from 'lucide-react';
import { UserRole } from '../types';
import { AuthUserProfile } from './LoginModal';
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
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onToggleSidebar,
  isSidebarCollapsed,
  onOpenSearch,
  currentUser,
  onOpenLogin,
  onLogout,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const contextPillRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!roleMenuOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;

      if (
        roleMenuRef.current &&
        !roleMenuRef.current.contains(target) &&
        (!contextPillRef.current ||
          !contextPillRef.current.contains(target))
      ) {
        setRoleMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRoleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen]);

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

  // Active user info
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

  return (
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
              {isSuperadmin
                ? 'Central Console'
                : 'Digital English Village'}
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

      {/* Center Search Input (Student / Admin) */}
      {!isSuperadmin ? (
        <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

            <input
              type="text"
              placeholder="Search for materials, classes, or anything..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50/80 border border-slate-200/70 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400 transition-all"
            />
          </div>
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
        <button
          type="button"
          aria-label="Notifications"
          className="relative p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />

          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
            {isSuperadmin ? 5 : 3}
          </span>
        </button>

        {/* Messages */}
        <button
          type="button"
          aria-label="Messages"
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
        >
          <Mail className="w-4 h-4" />
        </button>

        {/* Profile with Interactive Role Switcher Menu */}
        <div ref={roleMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setRoleMenuOpen((prev) => !prev)}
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
  );
};
