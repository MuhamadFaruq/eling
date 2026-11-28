import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Landmark,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface PublicLandingPageProps {
  onOpenLogin: () => void;
  onEnterDemoDashboard?: () => void;
}

const PUBLIC_AI_ANSWERS: Record<string, string> = {
  education:
    'Elingway mendukung sekolah & universitas (seperti USH & SMAK PNK) dengan LearnSpace multimodal, bank soal 5 tipe / 6 skill, MasterFeedback AI+Tutor, dan monitoring SMF (MOELAS, FUSPOEL, OSEL-OSE).',
  corporate:
    'Untuk perusahaan, program GLORY & EXCLUSIVE menyediakan pelatihan Business English, Presentation Skills, dan analitik kompetensi karyawan yang terukur per kuartal.',
  analytics:
    'Standardized Monitoring Framework (SMF) Elingway mengintegrasikan MOELAS, FUSPOEL, dan OSEL-OSE untuk mendeteksi siswa berisiko sejak dini dan menyajikan laporan eksekutif otomatis.',
};

const PROGRAMS = [
  {
    code: 'SHINE',
    badge: 'General English',
    badgeClass: 'bg-amber-50 text-amber-700',
    image: '/image/prog-shine.png',
    level: 'Beginner to Advanced',
    desc: 'Build a strong foundation in English for everyday and academic communication.',
  },
  {
    code: 'GLORY',
    badge: 'Business English',
    badgeClass: 'bg-sky-50 text-sky-700',
    image: '/image/prog-glory.png',
    level: 'Business & Professional',
    desc: 'Develop English skills for the workplace and global professional environments.',
  },
  {
    code: 'TRIUMPH',
    badge: 'Test Preparation',
    badgeClass: 'bg-rose-50 text-rose-700',
    image: '/image/prog-triumph.png',
    level: 'TOEFL, IELTS, TOEIC',
    desc: 'Prepare for standardized tests with structured practice, timed sections, and evaluation.',
  },
  {
    code: 'EXCLUSIVE',
    badge: 'Academic & Specific',
    badgeClass: 'bg-amber-50 text-amber-700',
    image: '/image/prog-academic.png',
    level: 'Custom Programs',
    desc: 'Tailored English programs for specific institutional or organizational needs.',
  },
];

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  onOpenLogin,
  onEnterDemoDashboard,
}) => {
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState(
    'Hi! I\'m Eling. Let me help you explore how Elingway can support your organization\'s language learning, assessment, and development needs.',
  );
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);
  const [partnerOrg, setPartnerOrg] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerType, setPartnerType] = useState('University / Higher Education');

  const handleAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiInput.trim().toLowerCase();
    if (!q) return;
    if (q.includes('toefl') || q.includes('test') || q.includes('triumph')) {
      setAiResponse(
        'Program TRIUMPH kami dirancang khusus untuk persiapan TOEFL ITP/iBT, IELTS, & TOEIC dengan simulasi berbatas waktu, 6 skill wajib, dan analitik MOELAS.',
      );
    } else if (q.includes('smf') || q.includes('analytics') || q.includes('monitor')) {
      setAiResponse(PUBLIC_AI_ANSWERS.analytics);
    } else if (q.includes('corp') || q.includes('bisnis') || q.includes('glory')) {
      setAiResponse(PUBLIC_AI_ANSWERS.corporate);
    } else {
      setAiResponse(PUBLIC_AI_ANSWERS.education);
    }
    setAiInput('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/image/logo-1-new.png"
              alt="Elingway"
              className="h-9 w-auto object-contain"
            />
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="#solutions" className="hover:text-blue-700 transition-colors">Solutions</a>
            <a href="#programs" className="hover:text-blue-700 transition-colors">Programs</a>
            <a href="#smf" className="hover:text-blue-700 transition-colors">SMF Approach</a>
            <a href="#partners" className="hover:text-blue-700 transition-colors">Our Partners</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {onEnterDemoDashboard && (
              <button
                type="button"
                onClick={onEnterDemoDashboard}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <span>Demo Portal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setPartnerSubmitted(false);
                setIsPartnerModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold shadow-xs cursor-pointer transition-colors"
            >
              <span>Partner with Elingway</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-[#EFF6FF]">
        <img
          src="/image/hero_full.webp"
          alt="Elingway Digital English Village"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#F8FAFC] via-[#F8FAFC]/85 via-45% to-[#F8FAFC]/15 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-200/80 text-blue-700 text-xs font-bold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>From Indonesia to a Global Learning Community</span>
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#111C4E] tracking-tight leading-[1.12]">
              AI-Powered Digital <br className="hidden sm:inline" />
              English Village
            </h1>

            <p className="text-sm sm:text-base font-bold text-slate-800 max-w-lg leading-relaxed">
              Transforming Language Learning Through Technology, Assessment, and Learning Analytics.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-lg">
              Menghadirkan pembelajaran bahasa Inggris yang lebih terstruktur, terukur, dan adaptif melalui teknologi AI dan Standardized Monitoring Framework (SMF).
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#solutions"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
              >
                <span>Explore Our Solutions</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setPartnerSubmitted(false);
                  setIsPartnerModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/95 hover:bg-white border border-emerald-300 text-emerald-700 text-xs sm:text-sm font-bold shadow-2xs cursor-pointer transition-colors"
              >
                <span>Partner with Elingway</span>
              </button>
            </div>
          </div>

          {/* Center spacer so hero students image stays clearly visible on desktop */}
          <div className="hidden lg:block lg:col-span-2" />

          {/* Right Public Meet Eling AI Widget */}
          <div className="lg:col-span-4">
            <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src="/image/meet-eling-robot.png"
                  alt="Meet Eling AI"
                  className="w-13 h-13 rounded-2xl object-contain bg-sky-50 border border-sky-100 p-1 shrink-0"
                />
                <div>
                  <h2 className="text-sm font-extrabold text-[#111C4E]">Meet Eling</h2>
                  <p className="text-[11px] font-semibold text-slate-500">Your AI Co-Facilitator</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                {aiResponse}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'education', label: 'Education Solutions', sub: 'Schools & universities', icon: <GraduationCap className="w-4 h-4 text-blue-600" /> },
                  { key: 'corporate', label: 'Corporate Solutions', sub: 'Workplace English', icon: <Briefcase className="w-4 h-4 text-amber-600" /> },
                  { key: 'analytics', label: 'Assessment & Analytics', sub: 'SMF & reporting', icon: <BarChart3 className="w-4 h-4 text-emerald-600" /> },
                ].map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setAiResponse(PUBLIC_AI_ANSWERS[card.key]!)}
                    className="p-2.5 rounded-xl bg-slate-50/80 hover:bg-blue-50/70 border border-slate-200/70 hover:border-blue-300 text-left transition-all cursor-pointer space-y-1"
                  >
                    {card.icon}
                    <p className="text-[10.5px] font-extrabold text-slate-800 leading-tight">{card.label}</p>
                    <p className="text-[9.5px] text-slate-500 leading-tight">{card.sub}</p>
                  </button>
                ))}
              </div>

              <form onSubmit={handleAskAi} className="flex items-center gap-2">
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="How can Elingway support your organization?"
                  className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors"
                  aria-label="Ask Eling AI"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Solution Cards */}
      <section id="solutions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Education & Institutional Solutions',
              desc: 'English learning, assessment, and monitoring for schools, universities, and educational organizations.',
              image: '/image/video-campus-life.webp',
              icon: <Landmark className="w-4 h-4 text-blue-600" />,
              bg: 'bg-blue-50',
            },
            {
              title: 'Corporate Learning Solutions',
              desc: 'Customized English training and assessment for a more competent global workforce.',
              image: '/image/superadmin/prog-academic-lecturers.png',
              icon: <Users className="w-4 h-4 text-emerald-600" />,
              bg: 'bg-emerald-50',
            },
            {
              title: 'Assessment & Learning Analytics',
              desc: 'Data-driven insights via MOELAS, FUSPOEL, and OSEL-OSE to monitor progress and measure outcomes.',
              image: '/image/hero_laptop.webp',
              icon: <BarChart3 className="w-4 h-4 text-indigo-600" />,
              bg: 'bg-indigo-50',
            },
          ].map((sol) => (
            <div
              key={sol.title}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
            >
              <div className="h-36 w-full overflow-hidden bg-slate-100 relative">
                <img
                  src={sol.image}
                  alt={sol.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
                <div className={`w-9 h-9 rounded-xl ${sol.bg} flex items-center justify-center absolute bottom-2.5 left-3 shadow-sm border border-white`}>
                  {sol.icon}
                </div>
              </div>
              <div className="p-4 flex-1">
                <h3 className="text-sm font-extrabold text-[#111C4E]">{sol.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{sol.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trusted Partners Bar */}
      <section id="partners" className="bg-white border-y border-slate-100 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs font-bold text-slate-600">
            <span className="text-[11px] font-semibold text-slate-400">Trusted by:</span>
            <span className="inline-flex items-center gap-2 text-slate-800">
              <img src="/image/superadmin/inst-ush.png" alt="USH" className="w-7 h-7 rounded-full object-contain border border-slate-100" />
              Universitas Sugeng Hartono
            </span>
            <span className="inline-flex items-center gap-2 text-slate-800">
              <img src="/image/superadmin/inst-smak-pnk.png" alt="SMAK PNK" className="w-7 h-7 rounded-full object-contain border border-slate-100" />
              SMAK Pelita Nusantara Kasih
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Building2 className="w-4 h-4" /> Schools • Universities • Companies • Language Centers
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPartnerSubmitted(false);
              setIsPartnerModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer transition-colors"
          >
            <span>Become a Partner</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 4 Canonical Programs */}
      <section id="programs" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600">
              Our Programs
            </p>
            <h2 className="text-2xl font-black text-[#111C4E] mt-1">
              Relevant Programs for Real-World Needs
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              From foundational English to academic and professional communication, designed for learners, educators, and organizations.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 hover:text-blue-800 cursor-pointer"
          >
            <span>Access Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PROGRAMS.map((p) => (
            <div
              key={p.code}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <img
                    src={p.image}
                    alt={p.code}
                    className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-100 p-1"
                  />
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${p.badgeClass}`}>
                    {p.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-[#111C4E]">{p.code}</h3>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">{p.level}</p>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{p.desc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                <span>Explore {p.code}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SMF Approach Banner */}
      <section id="smf" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">
        <div className="rounded-3xl bg-[#111C4E] text-white p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
          <div className="md:col-span-1 space-y-2">
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-amber-300 text-[10px] font-extrabold uppercase">
              SMF Approach
            </span>
            <h3 className="text-xl font-black">Standardized Monitoring Framework</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Pemantauan pembelajaran berbasis data ilmiah yang menyatukan asesmen, persepsi feedback, dan keterlibatan belajar siswa.
            </p>
          </div>
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { name: 'MOELAS', desc: 'Monitoring for Online English Language Assessment Scale (Quiz, Test, Assignment Analytics).' },
              { name: 'FUSPOEL', desc: 'Feedback, Usefulness, Satisfaction, and Perception in Online English Learning.' },
              { name: 'OSEL – OSE', desc: 'Online Self-Regulated English Learning & 4-Dimension Online Student Engagement.' },
            ].map((dim) => (
              <div key={dim.name} className="p-4 rounded-2xl bg-white/10 border border-white/10 space-y-1.5">
                <p className="text-xs font-black text-amber-300">{dim.name}</p>
                <p className="text-[11px] text-slate-200 leading-relaxed">{dim.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-semibold">© {new Date().getFullYear()} Elingway — AI-Powered Digital English Village.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={onOpenLogin} className="hover:text-slate-800 font-semibold cursor-pointer">
              Portal Login
            </button>
            <button
              type="button"
              onClick={() => {
                setPartnerSubmitted(false);
                setIsPartnerModalOpen(true);
              }}
              className="hover:text-slate-800 font-semibold cursor-pointer"
            >
              Partnership Inquiry
            </button>
          </div>
        </div>
      </footer>

      {/* Partner with Elingway Modal (Transparent Blur) */}
      {isPartnerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsPartnerModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <h3 className="text-sm font-extrabold text-[#111C4E]">Partner with Elingway</h3>
              <button
                type="button"
                onClick={() => setIsPartnerModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {partnerSubmitted ? (
              <div className="p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="text-sm font-extrabold text-slate-800">Terima kasih!</p>
                <p className="text-xs text-slate-500">
                  Permintaan kemitraan untuk <strong>{partnerOrg}</strong> telah diterima. Tim Elingway akan menghubungi Anda melalui <strong>{partnerEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            ) : (
              <form
                className="p-5 space-y-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPartnerSubmitted(true);
                }}
              >
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nama Institusi / Perusahaan
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={(e) => setPartnerOrg(e.target.value)}
                    placeholder="mis. Universitas Sugeng Hartono"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Email Resmi
                  </label>
                  <input
                    type="email"
                    required
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="contact@institution.ac.id"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kategori Organisasi
                  </label>
                  <select
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option>University / Higher Education</option>
                    <option>Secondary School (SMA / SMK)</option>
                    <option>Corporate / Enterprise</option>
                    <option>Language Center</option>
                  </select>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPartnerModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer"
                  >
                    Kirim Permintaan
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
