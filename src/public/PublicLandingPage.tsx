import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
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
    'Elingway empowers schools and universities (such as USH & SMAK PNK) with multimodal LearnSpace, 5-type / 6-skill assessments, AI + Tutor MasterFeedback, and SMF monitoring (MOELAS, FUSPOEL, OSEL-OSE).',
  corporate:
    'For enterprises, our GLORY & EXCLUSIVE programs deliver Business English, Presentation Skills, and measurable quarterly workforce proficiency analytics.',
  analytics:
    'Elingway\'s Standardized Monitoring Framework (SMF) integrates MOELAS, FUSPOEL, and OSEL-OSE to identify at-risk learners early and generate executive reports automatically.',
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
        'Our TRIUMPH program is specifically designed for TOEFL ITP/iBT, IELTS, & TOEIC preparation with timed simulations, 6 core skills, and MOELAS analytics.',
      );
    } else if (q.includes('smf') || q.includes('analytics') || q.includes('monitor')) {
      setAiResponse(PUBLIC_AI_ANSWERS.analytics);
    } else if (q.includes('corp') || q.includes('business') || q.includes('glory')) {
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

      {/* Unified Hero + Docked 3 Solution Cards Canvas (Mockup Page 1) */}
      <section className="relative overflow-hidden bg-[#EEF6FF]">
        <img
          src="/image/public-hero-village.jpg"
          alt="Elingway AI-Powered Digital English Village"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        {/* Gentle left readability fade + bottom seamless white blend */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#F4F9FF]/95 via-[#F4F9FF]/55 via-38% to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/85 to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-8">
          {/* Hero Top Row: Left Headline + Center Students Showcase + Right Meet Eling Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Hero Copy (5 cols) */}
            <div className="lg:col-span-5 space-y-4 pt-2 pb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-200/80 text-blue-700 text-[11px] font-bold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>From Indonesia to a Global Learning Community</span>
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#111C4E] tracking-tight leading-[1.1]">
                AI-Powered Digital <br />
                English Village
              </h1>

              <p className="text-sm sm:text-[15px] font-bold text-slate-800 leading-relaxed max-w-md">
                Transforming Language Learning Through Technology, Assessment, and Learning Analytics.
              </p>
              <p className="text-xs sm:text-[13px] text-slate-600 font-medium leading-relaxed max-w-md">
                Delivering structured, measurable, and adaptive English learning powered by AI and our Standardized Monitoring Framework (SMF).
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#solutions"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/95 hover:bg-white border border-emerald-300 text-emerald-700 text-xs sm:text-sm font-bold shadow-2xs cursor-pointer transition-colors"
                >
                  <span>Partner with Elingway</span>
                </button>
              </div>
            </div>

            {/* Center Clear Showcase Window for Students & Campus (3 cols) */}
            <div className="hidden lg:block lg:col-span-3 min-h-[280px]" />

            {/* Right Public Meet Eling AI Widget (4 cols) */}
            <div className="lg:col-span-4">
              <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/image/meet-eling-robot.png"
                    alt="Meet Eling AI"
                    className="w-12 h-12 rounded-2xl object-contain bg-sky-50 border border-sky-100 p-1 shrink-0"
                  />
                  <div>
                    <h2 className="text-sm font-extrabold text-[#111C4E]">Meet Eling</h2>
                    <p className="text-[11px] font-semibold text-slate-500">Your AI Co-Facilitator</p>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50/90 border border-slate-100 text-[11.5px] text-slate-700 leading-relaxed">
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
                      className="p-2 rounded-xl bg-slate-50/90 hover:bg-blue-50/80 border border-slate-200/70 hover:border-blue-300 text-left transition-all cursor-pointer space-y-1"
                    >
                      {card.icon}
                      <p className="text-[10px] font-extrabold text-slate-800 leading-tight">{card.label}</p>
                      <p className="text-[9px] text-slate-500 leading-tight">{card.sub}</p>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAskAi} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="How can Elingway support your organization?"
                    className="flex-1 px-3 py-2 text-[11.5px] rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors shrink-0"
                    aria-label="Ask Eling AI"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* 3 Horizontal Solution Cards Docked Seamlessly at Bottom of Hero */}
          <div id="solutions" className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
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
                desc: 'Data-driven insights to monitor progress, measure outcomes, and inform decisions.',
                image: '/image/hero_laptop.webp',
                icon: <BarChart3 className="w-4 h-4 text-teal-600" />,
                bg: 'bg-teal-50',
              },
            ].map((sol) => (
              <div
                key={sol.title}
                onClick={onOpenLogin}
                className="group bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 p-3 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.12)] hover:shadow-md hover:border-blue-200 transition-all flex items-stretch gap-3 cursor-pointer"
              >
                <div className="w-28 sm:w-32 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <img
                    src={sol.image}
                    alt={sol.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-start gap-2">
                      <span className={`w-7 h-7 rounded-lg ${sol.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                        {sol.icon}
                      </span>
                      <h3 className="text-xs sm:text-[13px] font-extrabold text-[#111C4E] leading-snug">
                        {sol.title}
                      </h3>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                      {sol.desc}
                    </p>
                  </div>
                  <div className="flex justify-end pt-1">
                    <span className="w-6 h-6 rounded-full bg-slate-100 group-hover:bg-blue-50 text-slate-500 group-hover:text-blue-600 flex items-center justify-center transition-colors">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trusted Partners Bar (Seamless directly beneath Solution Cards) */}
      <section id="partners" className="bg-white border-b border-slate-100 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-slate-600">
            <span className="text-[11px] font-semibold text-slate-400 leading-tight max-w-[130px]">
              Trusted by Educational and Professional Institutions
            </span>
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
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFBEB] border border-amber-200/70">
            <span className="text-[11px] font-bold text-slate-700 leading-tight">
              Let&apos;s build a stronger English-ready generation together.
            </span>
            <button
              type="button"
              onClick={() => {
                setPartnerSubmitted(false);
                setIsPartnerModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer shrink-0 transition-colors"
            >
              <span>Become a Partner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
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
              Evidence-based learning monitoring that unifies assessment performance, feedback perception, and student engagement.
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
                <p className="text-sm font-extrabold text-slate-800">Thank You!</p>
                <p className="text-xs text-slate-500">
                  Your partnership inquiry for <strong>{partnerOrg}</strong> has been received. The Elingway team will reach out to <strong>{partnerEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Close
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
                    Institution / Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={(e) => setPartnerOrg(e.target.value)}
                    placeholder="e.g. Universitas Sugeng Hartono"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Official Email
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
                    Organization Category
                  </label>
                  <select
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option>University / Higher Education</option>
                    <option>Secondary School (High School)</option>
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
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer"
                  >
                    Submit Inquiry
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
