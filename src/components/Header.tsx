import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Mail,
  ChevronDown,
  Check,
  Menu,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
  onOpenSearch?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onToggleSidebar,
  isSidebarCollapsed,
  onOpenSearch,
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

  return (
    <header className="shrink-0 h-14 z-40 flex items-center justify-between px-4 sm:px-6 bg-white border-b border-slate-100/80 select-none gap-4">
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
            alt="Elingway Logo"
            className="w-8 h-8 object-contain"
          />

          <div>
            <div className="flex items-center">
              <span className="text-lg font-black tracking-tight bg-gradient-to-r from-amber-500 via-amber-600 to-emerald-600 bg-clip-text text-transparent">
                ELINGWAY
              </span>
            </div>

            <p className="text-[7px] font-bold tracking-wider text-slate-400 uppercase -mt-1">
              LEARNING ANY LANGUAGE DIFFERENTLY
            </p>
          </div>
        </div>

        {/* Superadmin Context Module Dropdown */}
        {isSuperadmin && (
          <button
            ref={contextPillRef}
            type="button"
            onClick={() => setRoleMenuOpen((prev) => !prev)}
            className="hidden sm:inline-flex items-center gap-2.5 ml-3 pl-1.5 pr-3 py-1 rounded-full bg-slate-50/90 hover:bg-slate-100 border border-slate-200/70 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6D4AE8] to-[#4B2BC8] text-white flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-4 h-4" aria-hidden />
            </span>

            <span className="text-xs font-bold text-[#1E1B4B]">
              System Administration
            </span>

            <ChevronDown className="w-3.5 h-3.5 text-slate-500" aria-hidden />
          </button>
        )}

        {/* Institution Dropdown Selector for Admin */}
        {currentRole === 'admin' && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 ml-2 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/80 transition-colors cursor-pointer select-none">
            <img
              src="/image/ush-logo.png"
              alt="USH Logo"
              className="w-5 h-5 object-contain rounded-full shadow-2xs"
            />

            <span className="text-xs font-bold text-slate-700">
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
              src={roleLabels[currentRole].avatar}
              alt={roleLabels[currentRole].name}
              className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
            />

            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                {roleLabels[currentRole].name}
              </p>

              <p className="text-[10.5px] text-slate-500 font-medium leading-none mt-0.5">
                {roleLabels[currentRole].title}
              </p>
            </div>

            <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-700 transition-colors" />
          </button>

          {/* Role Switcher Popover */}
          {roleMenuOpen && (
            <div className="absolute right-0 top-11 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Ganti Dashboard
              </div>

              <button
                type="button"
                onClick={() => {
                  onRoleChange('student');
                  setRoleMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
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
                  onRoleChange('admin');
                  setRoleMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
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
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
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
      </div>
    </header>
  );
};