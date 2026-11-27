import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  GraduationCap,
  Building2,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { adminApi } from '../admin/services/adminApi';
import { UserRole } from '../types';
import { IS_DEMO_MODE } from '../lib/appConfig';

export interface AuthUserProfile {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  institutionId?: number;
}

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUserProfile) => void;
  allowClose?: boolean;
}

const DEMO_ACCOUNTS = [
  {
    role: 'student' as UserRole,
    label: 'Student / Peserta',
    email: 'rina@student.ush.ac.id',
    password: 'student123',
    name: 'Rina Wijaya',
    title: 'Learner',
    avatar: '/image/avatar-rina.png',
    icon: GraduationCap,
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    role: 'teacher' as UserRole,
    label: 'Teacher / Tutor',
    email: 'maya@tutor.ush.ac.id',
    password: 'tutor123',
    name: 'Dr. Maya Lin, M.Hum.',
    title: 'Certified TOEFL Tutor',
    avatar: '/image/avatar-tutor-1.png',
    icon: BookOpen,
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    role: 'admin' as UserRole,
    label: 'Admin Institusi',
    email: 'karin@ush.ac.id',
    password: 'password123',
    name: 'Karin Sari Saputra',
    title: 'Program Coordinator',
    avatar: '/image/avatar-alya.png',
    icon: Building2,
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    role: 'superadmin' as UserRole,
    label: 'Superadmin Sistem',
    email: 'superadmin@elingway.id',
    password: 'admin123',
    name: 'Super Administrator',
    title: 'System Administrator',
    avatar: '/image/superadmin/avatar-karin.png',
    icon: ShieldCheck,
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
  },
];

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  allowClose = true,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');

  if (!isOpen) return null;

  const handleRequestResetToken = async () => {
    if (!email.trim()) {
      setErrorMessage('Masukkan alamat email Anda terlebih dahulu.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessNotice(null);
    try {
      const res = await adminApi.forgotPassword(email.trim());
      if (res?.data?.resetToken) {
        setResetTokenInput(res.data.resetToken);
        setSuccessNotice(`Kode reset dibuat: ${res.data.resetToken} (berlaku 15 menit).`);
      } else {
        setSuccessNotice('Jika email terdaftar, kode reset sandi telah dikirim.');
      }
      setIsResetMode(true);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal meminta reset kata sandi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTokenInput.trim() || newResetPassword.length < 8) {
      setErrorMessage('Masukkan kode token dan kata sandi baru (minimal 8 karakter).');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await adminApi.resetPassword(resetTokenInput.trim(), newResetPassword);
      setPassword(newResetPassword);
      setIsResetMode(false);
      setResetTokenInput('');
      setNewResetPassword('');
      setSuccessNotice('Kata sandi berhasil direset! Silakan masuk dengan sandi baru.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Token reset tidak valid atau sudah kedaluwarsa.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDemo = (account: typeof DEMO_ACCOUNTS[0]) => {
    setEmail(account.email);
    setPassword(account.password);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Harap isi email dan kata sandi.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessNotice(null);

    try {
      // 1. Attempt login via Backend API
      const response = await adminApi.login(email.trim(), password);

      if (response && response.success && response.data?.user) {
        const u = response.data.user;
        const mappedRole: UserRole =
          u.role === 'superadmin'
            ? 'superadmin'
            : u.role === 'admin' || u.role === 'program_manager'
            ? 'admin'
            : u.role === 'tutor' || u.role === 'teacher'
            ? 'teacher'
            : 'student';

        const userProfile: AuthUserProfile = {
          id: u.id,
          name: u.name,
          email: u.email,
          role: mappedRole,
          avatarUrl: u.avatarUrl || (mappedRole === 'student' ? '/image/avatar-rina.png' : '/image/avatar-alya.png'),
        };

        if (rememberMe) {
          localStorage.setItem('elingway_auth_user', JSON.stringify(userProfile));
        }

        setSuccessNotice(`Selamat datang kembali, ${userProfile.name}!`);
        setTimeout(() => {
          setIsLoading(false);
          onLoginSuccess(userProfile);
          onClose();
        }, 600);
        return;
      }

      // If backend returned error message
      if (response && !response.success) {
        throw new Error(response.message || 'Email atau kata sandi tidak valid.');
      }
    } catch (err: any) {
      // 2. Offline demo fallback ONLY in local/demo mode (never in production)
      if (IS_DEMO_MODE) {
        const matchedDemo = DEMO_ACCOUNTS.find(
          (acc) => acc.email.toLowerCase() === email.trim().toLowerCase() && acc.password === password
        );

        if (matchedDemo) {
          const userProfile: AuthUserProfile = {
            id: matchedDemo.role,
            name: matchedDemo.name,
            email: matchedDemo.email,
            role: matchedDemo.role,
            avatarUrl: matchedDemo.avatar,
          };

          if (rememberMe) {
            localStorage.setItem('elingway_auth_user', JSON.stringify(userProfile));
            localStorage.setItem('elingway_auth_token', `offline_token_${Date.now()}`);
          }

          setSuccessNotice(`Mode Offline: Masuk sebagai ${userProfile.name}`);
          setTimeout(() => {
            setIsLoading(false);
            onLoginSuccess(userProfile);
            onClose();
          }, 500);
          return;
        }
      }

      setErrorMessage(
        err.message || 'Email atau kata sandi salah. Silakan periksa kembali.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Top Header Card */}
        <div className="relative bg-gradient-to-br from-[#0F5132] via-[#1E7E44] to-[#146C43] px-6 pt-7 pb-6 text-white text-center">
          {allowClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="w-12 h-12 mx-auto bg-white rounded-2xl p-2 shadow-md flex items-center justify-center mb-3">
            <img
              src="/image/logo-1-new.png"
              alt="Elingways Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="text-lg font-extrabold tracking-tight">
            Masuk ke Portal Elingways
          </h2>
          <p className="text-xs text-emerald-100/90 font-medium mt-0.5">
            AI-powered Digital English Village
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Quick Demo Selector (Active locally when IS_DEMO_MODE=true) */}
          {IS_DEMO_MODE && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Pilih Akun Demo (1-Klik Isi)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const isSelected = email === acc.email;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className={`flex flex-col items-center text-center p-2 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-500 shadow-2xs'
                        : 'border-slate-200/80 hover:border-slate-300 bg-slate-50/60 hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-700 mb-1" />
                    <span className="text-[11px] font-bold text-slate-800 leading-tight">
                      {acc.label.split('/')[0].trim()}
                    </span>
                    <span className="text-[9.5px] text-slate-400 font-medium truncate max-w-full">
                      {acc.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* Alert Messages */}
          {errorMessage && (
            <div className="flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successNotice && (
            <div className="flex items-center gap-2 p-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh@ush.ac.id"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white text-slate-800 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi
                </label>
                <button
                  type="button"
                  onClick={handleRequestResetToken}
                  className="text-[11px] text-emerald-600 font-medium hover:underline cursor-pointer"
                >
                  Lupa sandi?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!isResetMode}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white text-slate-800 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isResetMode && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-900">
                    Reset Kata Sandi dengan Token
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsResetMode(false)}
                    className="text-[10.5px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
                <input
                  type="text"
                  value={resetTokenInput}
                  onChange={(e) => setResetTokenInput(e.target.value)}
                  placeholder="Kode Token Reset (8 karakter)"
                  className="w-full px-3 py-2 text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                <input
                  type="password"
                  value={newResetPassword}
                  onChange={(e) => setNewResetPassword(e.target.value)}
                  placeholder="Kata sandi baru (minimal 8 karakter)"
                  className="w-full px-3 py-2 text-xs bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                <button
                  type="button"
                  onClick={handleConfirmResetPassword}
                  disabled={isLoading}
                  className="w-full py-2 px-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                >
                  Simpan Kata Sandi Baru
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Ingat saya di perangkat ini
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#1E7E44] to-[#146C43] hover:from-[#186436] hover:to-[#0F5132] active:scale-[0.99] shadow-md shadow-emerald-700/20 transition-all cursor-pointer disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi akun...</span>
                </>
              ) : (
                <span>Masuk Sekarang</span>
              )}
            </button>
          </form>

          {/* Footer Info */}
          <div className="pt-2 text-center text-[10.5px] text-slate-400">
            Terlindungi dengan enkripsi SSL 256-bit dan Audit Trail aktif.
          </div>
        </div>
      </div>
    </div>
  );
};
