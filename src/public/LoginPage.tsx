import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  Landmark,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { adminApi } from '../admin/services/adminApi';
import { AuthUserProfile } from '../components/LoginModal';
import { IS_DEMO_MODE } from '../lib/appConfig';
import { UserRole } from '../types';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUserProfile) => void;
  onBackToPublic: () => void;
}

const DEMO_ACCOUNTS = [
  {
    role: 'student' as UserRole,
    label: 'Student',
    email: 'rina@student.ush.ac.id',
    password: 'student123',
    icon: GraduationCap,
    pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
  },
  {
    role: 'teacher' as UserRole,
    label: 'Teacher',
    email: 'maya@tutor.ush.ac.id',
    password: 'tutor123',
    icon: BookOpen,
    pillClass: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
  },
  {
    role: 'admin' as UserRole,
    label: 'Admin',
    email: 'karin@ush.ac.id',
    password: 'password123',
    icon: Building2,
    pillClass: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
  },
  {
    role: 'superadmin' as UserRole,
    label: 'Superadmin',
    email: 'superadmin@elingway.id',
    password: 'admin123',
    icon: ShieldCheck,
    pillClass: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
  },
];

const SSO_INSTITUTIONS = [
  { name: 'Universitas Sugeng Hartono (USH)', domain: 'ush.ac.id', logo: '/image/superadmin/inst-ush.png' },
  { name: 'SMAK Pelita Nusantara Kasih', domain: 'pnk.sch.id', logo: '/image/superadmin/inst-smak-pnk.png' },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onBackToPublic,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [lang, setLang] = useState<'en' | 'id'>('en');
  const [showSsoList, setShowSsoList] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.login(loginEmail.trim(), loginPassword);
      if (res?.success && res.data?.user) {
        const rawRole = String(res.data.user.role || 'student').toLowerCase();
        const mappedRole: UserRole =
          rawRole === 'superadmin'
            ? 'superadmin'
            : rawRole === 'admin' || rawRole === 'program_manager'
              ? 'admin'
              : rawRole === 'tutor' || rawRole === 'teacher'
                ? 'teacher'
                : 'student';

        const profile: AuthUserProfile = {
          id: res.data.user.id,
          name: res.data.user.name,
          email: res.data.user.email,
          role: mappedRole,
        };
        localStorage.setItem('elingway_auth_user', JSON.stringify(profile));
        onLoginSuccess(profile);
      } else {
        setError(res?.message || 'Invalid email or password.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to the server. Make sure the backend (port 5001) is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    performLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Showcase Column */}
      <div className="lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-[#EFF6FF] p-6 sm:p-10 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200/70">
        <img
          src="/image/toefl-campus.webp"
          alt="Elingway Campus"
          className="absolute inset-0 w-full h-full object-cover object-bottom opacity-45 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/75 to-white/35 pointer-events-none" />
        <div className="relative space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToPublic}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-700 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Kembali ke Beranda' : 'Back to Homepage'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <img
              src="/image/logo-1-new.png"
              alt="Elingway"
              className="h-11 w-auto object-contain"
            />
          </div>

          <div className="space-y-3 max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full bg-blue-100/80 text-blue-700 text-xs font-bold">
              AI-powered Digital English Village
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-[#111C4E] tracking-tight leading-[1.15]">
              Connected Learning for Real-World Impact
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Supporting learners, educators, and organizations through structured English learning, assessment, and learning analytics.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl pt-2">
            {[
              {
                title: 'Engaging Learning Experience',
                desc: 'Multimodal, interactive, and contextual learning',
                icon: <BookOpen className="w-4 h-4 text-emerald-600" />,
                bg: 'bg-emerald-50',
              },
              {
                title: 'Standardized Monitoring Framework',
                desc: 'Evidence-informed learning and assessment (SMF)',
                icon: <BarChart3 className="w-4 h-4 text-blue-600" />,
                bg: 'bg-blue-50',
              },
              {
                title: 'For Institutions & Organizations',
                desc: 'Schools, universities, and corporate partners',
                icon: <Users className="w-4 h-4 text-purple-600" />,
                bg: 'bg-purple-50',
              },
              {
                title: 'A Global Learning Community',
                desc: 'From Indonesia to the world',
                icon: <Globe className="w-4 h-4 text-amber-600" />,
                bg: 'bg-amber-50',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white/85 backdrop-blur-xs rounded-2xl border border-slate-200/70 p-4 flex items-start gap-3 shadow-2xs"
              >
                <div className={`w-9 h-9 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#111C4E]">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative pt-8 flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold italic text-slate-500">Learning Beyond Boundaries</span>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 border border-slate-200 text-slate-600 font-semibold shadow-sm">
            <img src="/image/meet-eling-robot.png" alt="Eling AI" className="w-6 h-6 object-contain" />
            <span>Eling AI is here to support your journey!</span>
          </div>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-6 xl:col-span-5 bg-white p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'id' : 'en'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{lang === 'en' ? 'English' : 'Bahasa Indonesia'}</span>
          </button>
        </div>

        <div className="w-full max-w-md mx-auto space-y-5 my-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#111C4E]">
              {lang === 'id' ? 'Selamat Datang Kembali!' : 'Welcome Back!'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {lang === 'id'
                ? 'Masuk untuk melanjutkan perjalanan belajar Anda bersama Elingway.'
                : 'Sign in to continue your learning journey with Elingway.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email / Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={255}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email or username"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={128}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setError('Please contact your Institution Administrator to reset your password.')}
                className="font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-amber-400 disabled:opacity-60 text-slate-900 text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{loading ? 'Signing in...' : 'Log In'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[10.5px] font-bold text-slate-400 uppercase">OR</span>
            <div className="border-t border-slate-200 w-full" />
          </div>

          {/* Institutional SSO */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowSsoList((v) => !v)}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Landmark className="w-4 h-4 text-blue-600" />
                <span>Sign in with Institution Account (SSO)</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            {showSsoList && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="text-[10.5px] font-bold text-slate-500 px-1">
                  Select SSO Institution:
                </p>
                {SSO_INSTITUTIONS.map((inst) => (
                  <button
                    key={inst.domain}
                    type="button"
                    onClick={() =>
                      setError(
                        lang === 'id'
                          ? `SSO untuk ${inst.name} (@${inst.domain}) belum diaktifkan. Silakan login menggunakan email dan password Anda.`
                          : `SSO for ${inst.name} (@${inst.domain}) is not enabled yet. Please sign in with your email and password.`
                      )
                    }
                    className="w-full text-left px-3 py-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200/80 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <img src={inst.logo} alt={inst.name} className="w-5 h-5 rounded-full object-contain" />
                      <span>{inst.name}</span>
                    </span>
                    <span className="text-[10px] text-blue-600">@{inst.domain}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Demo Quick-Access Pills (only in local demo mode) */}
          {IS_DEMO_MODE && (
            <div className="pt-2 space-y-2">
              <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Demo Access (Local Dev)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={loading}
                      onClick={() => performLogin(acc.email, acc.password)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${acc.pillClass}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{acc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-5 text-[11px] text-slate-400 font-semibold">
          <span>Help &amp; Support</span>
          <span>•</span>
          <span>Privacy Policy</span>
          <span>•</span>
          <span>Terms of Service</span>
        </div>
      </div>
    </div>
  );
};
