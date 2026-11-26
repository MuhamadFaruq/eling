import React, { useState } from 'react';
import { Bell, Mail, ChevronDown, Check, Menu, Search } from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onToggleSidebar,
  isSidebarCollapsed,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const roleLabels: Record<UserRole, { name: string; title: string; avatar: string }> = {
    student: { name: 'Rina Wijaya', title: 'Learner', avatar: '/image/avatar-rina.png' },
    admin: { name: 'Karin Sari Saputra', title: 'Program Manager', avatar: '/image/avatar-rina.png' },
    superadmin: { name: 'Admin Elingway', title: 'System Administrator', avatar: '/image/avatar-alya.png' },
  };

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 py-3 bg-white border-b border-slate-100/70 select-none gap-4">
      {/* Brand Logo & Village Tagline & Hamburger Menu */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <button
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

        {/* Institution Dropdown Selector (Active for Admin as shown in design) */}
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

      {/* Center Search Input */}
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

      {/* Right User Actions */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Notifications */}
        <button
          aria-label="Notifications"
          className="relative p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
            3
          </span>
        </button>

        {/* Messages */}
        <button
          aria-label="Messages"
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
        >
          <Mail className="w-4 h-4" />
        </button>

        {/* Profile with Interactive Role Switcher Menu */}
        <div className="relative">
          <div
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-2 pl-1 cursor-pointer group select-none"
          >
            <img
              src={roleLabels[currentRole].avatar}
              alt="User Avatar"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-amber-300"
            />
            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                {roleLabels[currentRole].name}
              </p>
              <p className="text-[10px] text-slate-400 font-medium leading-none mt-0.5">
                {roleLabels[currentRole].title}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
          </div>

          {/* Role Switcher Popover */}
          {roleMenuOpen && (
            <div className="absolute right-0 top-11 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Ganti Dashboard
              </div>
              <button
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
                {currentRole === 'student' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
              <button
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
                {currentRole === 'admin' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
              <button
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
                {currentRole === 'superadmin' && <Check className="w-3.5 h-3.5 text-purple-600" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
