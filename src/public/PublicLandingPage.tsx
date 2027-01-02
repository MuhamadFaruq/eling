import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { PublicVerifyModal } from '../components/PublicVerifyModal';

interface PublicLandingPageProps {
  onOpenLogin: () => void;
  onEnterDemoDashboard?: () => void;
}

const COLLABORATION_PARTNERS = [
  {
    name: 'Pascasarjana UNTAG Cirebon',
    category: 'Postgraduate Program',
    logo: '/image/partners/untag-cirebon.webp',
  },
  {
    name: 'Fakultas Pertanian UNMA',
    category: 'Faculty Collaboration',
    logo: '/image/partners/unma.png',
  },
  {
    name: 'UPT Bahasa UGJ Cirebon',
    category: 'Language Resource Center',
    logo: '/image/partners/ugj-upt-bahasa.png',
  },
  {
    name: 'Universitas Kuningan (UNIKU)',
    category: 'Higher Education',
    logo: '/image/partners/uniku.png',
  },
  {
    name: 'UIBBC Cirebon',
    category: 'Higher Education',
    logo: '/image/partners/uibbc.png',
  },
  {
    name: 'Yayasan As-Salaam Cirebon',
    category: 'Primary & Secondary Education',
    logo: '/image/partners/assalaam-cirebon.png',
  },
  {
    name: 'Universitas Muhammadiyah Cirebon (UMC)',
    category: 'Higher Education',
    logo: '/image/partners/umc.png',
  },
  {
    name: 'DKUKMPP Kota Cirebon',
    category: 'Government & UMKM',
    logo: '/image/partners/dkukmpp-cirebon.svg',
  },
];

const MEDIA_COVERAGES = [
  {
    name: 'Liputan6.com',
    topic: 'National Feature',
    headline: 'Elingway: AI-Powered Digital English Village for Global Learners',
    brandColor: 'text-[#F97316]',
    image: '/image/media/liputan6.webp',
  },
  {
    name: 'Radar Cirebon',
    topic: 'Digital English Village',
    headline: 'Launching Digital English Learning Ecosystem with Institutional Partners',
    brandColor: 'text-[#1D4ED8]',
    image: '/image/media/radar-cirebon.webp',
  },
  {
    name: 'Kabar Cirebon',
    topic: 'Soft Launch Coverage',
    headline: 'Elingway Soft Launch Introduces Adaptive English Learning Platform',
    brandColor: 'text-[#DC2626]',
    image: '/image/media/kabar-cirebon-1.webp',
  },
  {
    name: 'RMOL Jabar',
    topic: 'West Java Press',
    headline: 'Digitalizing Campus English Learning Through AI & Monitoring Analytics',
    brandColor: 'text-[#B91C1C]',
    image: '/image/media/rmol-jabar.webp',
  },
  {
    name: 'About Cirebon',
    topic: 'Community Spotlight',
    headline: 'Elingway Online Foreign Language Learning Platform Officially Launched',
    brandColor: 'text-[#0284C7]',
    image: '/image/media/about-cirebon.webp',
  },
  {
    name: 'Kilas Cirebon',
    topic: 'Education Innovation',
    headline: 'Strengthening English Proficiency for Universities & Local Communities',
    brandColor: 'text-[#0F766E]',
    image: '/image/media/kilas-cirebon.webp',
  },
  {
    name: 'Kabar Cirebon',
    topic: 'Campus Collaboration',
    headline: 'Multi-Campus Collaboration to Accelerate Student English Readiness',
    brandColor: 'text-[#DC2626]',
    image: '/image/media/kabar-cirebon-2.webp',
  },
  {
    name: 'Citrust.id',
    topic: 'Technology & Campus',
    headline: 'Combining Interactive LearnSpace, AI Coaching, and QR Credentials',
    brandColor: 'text-[#059669]',
    image: '/image/media/citrust.webp',
  },
  {
    name: 'Media Cirebon',
    topic: 'Local Press Release',
    headline: 'Building an Accessible Digital English Village from Cirebon to Global',
    brandColor: 'text-[#1E3A8A]',
    image: '/image/media/media-cirebon.webp',
  },
];

interface ProgramItem {
  code: string;
  badge: string;
  badgeClass: string;
  image: string;
  level: string;
  desc: string;
  audience: string;
  modules: string[];
  outcome: string;
  orgType: string;
}

const PROGRAMS: ProgramItem[] = [
  {
    code: 'SHINE',
    badge: 'General English',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    image: '/image/prog-shine.png',
    level: 'Beginner to Advanced (CEFR A1 - C1)',
    desc: 'Build a strong foundation in English for everyday, campus, and academic communication.',
    audience: 'High school students, university freshmen, and foundational learners',
    modules: [
      'Watch & Explore interactive video lessons with highlighted vocabulary',
      'Gamified comprehension drills (Listening, Reading, Grammar, Vocabulary)',
      'Interactive SmartBook reader with personal notes and reflection journal',
    ],
    outcome: 'CEFR-mapped progress report and QR-verified completion certificate',
    orgType: 'University / Higher Education',
  },
  {
    code: 'GLORY',
    badge: 'Business English',
    badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200/70',
    image: '/image/prog-glory.png',
    level: 'Business & Professional',
    desc: 'Develop practical English skills for workplace communication, leadership, and global teams.',
    audience: 'Corporate teams, professionals, and final-year career-ready graduates',
    modules: [
      'Workplace role-play scenarios with 24/7 Meet Eling AI Speaking Coach',
      'Business email, report writing, and presentation feedback via MasterFeedback',
      'Cohort progress tracking for HR and Learning & Development managers',
    ],
    outcome: 'Workplace proficiency score breakdown and official enterprise certificate',
    orgType: 'Corporate / Enterprise',
  },
  {
    code: 'TRIUMPH',
    badge: 'Test Preparation',
    badgeClass: 'bg-rose-50 text-rose-800 border border-rose-200/70',
    image: '/image/prog-triumph.png',
    level: 'TOEFL ITP, IELTS, TOEIC',
    desc: 'Prepare for standardized exams with structured strategy modules, timed sections, and analytics.',
    audience: 'University graduation candidates, scholarship applicants, and test takers',
    modules: [
      'Timed Adaptive CAT exam simulations with section-level diagnostics',
      'Targeted weak-skill drills across Listening, Structure, Reading, and Writing',
      'Score progression tracking integrated with lecturer review',
    ],
    outcome: 'Predicted score analytics and verified test-readiness academic report',
    orgType: 'University / Higher Education',
  },
  {
    code: 'EXCLUSIVE',
    badge: 'Academic & Specific',
    badgeClass: 'bg-indigo-50 text-indigo-800 border border-indigo-200/70',
    image: '/image/prog-academic.png',
    level: 'Custom Institutional Programs',
    desc: 'Tailored English programs aligned with faculty, government, or specialized industry needs.',
    audience: 'Universities, language centers, government agencies, and specialized cohorts',
    modules: [
      'Custom curriculum mapping aligned with institutional syllabus and KPIs',
      'Dedicated tenant branding, class-level access control, and B2B billing workflow',
      'Full SMF monitoring (MOELAS, FUSPOEL, OSEL-OSE) for academic leadership',
    ],
    outcome: 'Co-branded academic reports and institution-wide analytics dashboard',
    orgType: 'University / Higher Education',
  },
];

const LANDING_FAQS = [
  {
    q: 'How quickly can a university, school, or company launch ELINGWAY?',
    a: 'Most institutions go live within 3 to 7 working days. We set up your dedicated institutional workspace, import student or employee cohorts via Excel, assign lecturers, and activate your selected programs without requiring internal IT servers.',
  },
  {
    q: 'Can ELINGWAY programs be customized to our campus curriculum or graduation requirements?',
    a: 'Yes. Through the EXCLUSIVE track and our structured unit system, programs can be aligned with campus TOEFL/IELTS graduation thresholds, faculty syllabi, or corporate communication goals.',
  },
  {
    q: 'How does public QR Certificate and Academic Report verification work?',
    a: 'Every official Academic Report and Certificate generated by ELINGWAY carries a unique verification code and QR code. Anyone (employers, universities, or accreditation teams) can scan the QR or click "Verify Certificate" on this page to confirm authenticity instantly.',
  },
  {
    q: 'What devices do students need to access LearnSpace and Meet Eling AI?',
    a: 'ELINGWAY runs directly in modern web browsers on laptops, tablets, and smartphones with no app installation required. Learners can watch lessons, complete gamified exercises, read SmartBooks, and practice with Meet Eling AI from any device.',
  },
  {
    q: 'How does SMF (MOELAS, FUSPOEL, OSEL-OSE) help lecturers and academic leaders?',
    a: 'Instead of only showing final exam scores, SMF tracks assessment performance (MOELAS), learner feedback perception (FUSPOEL), and self-regulated engagement (OSEL-OSE). Lecturers and admins receive early-warning alerts when students fall behind.',
  },
];

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  onOpenLogin,
  onEnterDemoDashboard,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);
  const [partnerError, setPartnerError] = useState<string | null>(null);
  const [partnerTicketId, setPartnerTicketId] = useState<string | null>(null);
  const [partnerOrg, setPartnerOrg] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerType, setPartnerType] = useState('University / Higher Education');

  const [isVerifyPromptOpen, setIsVerifyPromptOpen] = useState(false);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [activeVerifyCode, setActiveVerifyCode] = useState<string | null>(null);

  const [selectedProgram, setSelectedProgram] = useState<ProgramItem | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [previewModal, setPreviewModal] = useState<{
    title: string;
    caption: string;
    images: string[];
    index: number;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewModal) setPreviewModal(null);
        else if (selectedProgram) setSelectedProgram(null);
        else if (isPartnerModalOpen) setIsPartnerModalOpen(false);
        else if (isVerifyPromptOpen) setIsVerifyPromptOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      } else if (previewModal && previewModal.images.length > 1) {
        if (e.key === 'ArrowRight') {
          setPreviewModal((prev) =>
            prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
          );
        } else if (e.key === 'ArrowLeft') {
          setPreviewModal((prev) =>
            prev
              ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
              : null
          );
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    previewModal,
    selectedProgram,
    isPartnerModalOpen,
    isVerifyPromptOpen,
    mobileMenuOpen,
  ]);

  const openPartnerModalWithType = (orgType?: string) => {
    if (orgType) setPartnerType(orgType);
    setPartnerSubmitted(false);
    setPartnerError(null);
    setSelectedProgram(null);
    setMobileMenuOpen(false);
    setIsPartnerModalOpen(true);
  };

  const openVerifyModal = () => {
    setVerifyCodeInput('');
    setMobileMenuOpen(false);
    setIsVerifyPromptOpen(true);
  };

  const askElingFromModal = (question: string) => {
    setSelectedProgram(null);
    window.dispatchEvent(new CustomEvent('eling:open-chat', { detail: { question } }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col overflow-x-clip">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/image/brand/logo-icon.png"
              alt="Elingway"
              className="h-9 w-auto object-contain"
            />
            <div className="leading-tight">
              <span className="block text-sm font-black tracking-tight text-[#111C4E]">
                ELINGWAY
              </span>
              <span className="hidden sm:block text-[10px] font-semibold text-slate-500">
                Digital English Village
              </span>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600" aria-label="Main navigation">
            <a href="#programs" className="hover:text-blue-700 transition-colors">Programs</a>
            <a href="#smf" className="hover:text-blue-700 transition-colors">SMF Approach</a>
            <a href="#partners" className="hover:text-blue-700 transition-colors">Partners</a>
            <a href="#faq" className="hover:text-blue-700 transition-colors">FAQ</a>
            <button
              type="button"
              onClick={openVerifyModal}
              className="inline-flex items-center gap-1.5 hover:text-emerald-700 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verify Certificate</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onEnterDemoDashboard && (
              <button
                type="button"
                onClick={onEnterDemoDashboard}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <span>Demo Portal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3.5 sm:px-4 min-h-[40px] rounded-xl border border-slate-200 sm:border-emerald-300 bg-white hover:bg-emerald-50 text-[#111C4E] sm:text-emerald-700 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openPartnerModalWithType()}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold shadow-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>Partner with Elingway</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#111C4E] text-xs font-bold cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white shadow-lg">
            <nav className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-4 space-y-1.5" aria-label="Mobile navigation">
              {[
                { href: '#programs', label: 'Programs (SHINE - EXCLUSIVE)' },
                { href: '#smf', label: 'SMF Monitoring Approach' },
                { href: '#partners', label: 'Institutional Partners & Press' },
                { href: '#faq', label: 'Frequently Asked Questions' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3.5 min-h-[44px] rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 hover:text-[#111C4E]"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
              ))}

              <div className="pt-2 mt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={openVerifyModal}
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Official Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPartnerModalWithType()}
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer"
                >
                  <span>Partner with Elingway</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {onEnterDemoDashboard && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onEnterDemoDashboard();
                    }}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    <span>Open Demo Portal</span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Clean Full-Bleed Staging Hero Canvas */}
      <section className="relative overflow-hidden bg-[#EEF6FF] min-h-[460px] sm:min-h-[520px] lg:min-h-[580px] flex items-center">
        <img
          src="/image/superadmin/hero_landing.webp"
          alt="Elingway AI-Powered Digital English Village"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        {/* Soft left readability gradient so copy stays crisp while Soft Launch photo shines on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 via-42% to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/40 to-transparent pointer-events-none" />

        <div className="relative max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 lg:py-20 w-full">
          <div className="max-w-xl space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 border border-blue-200/80 text-blue-700 text-xs font-bold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>From Indonesia to a Global Learning Community</span>
            </span>

            <h1 className="text-3xl sm:text-5xl font-black text-[#111C4E] tracking-tight leading-[1.1] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              AI-Powered Digital <br />
              English Village
            </h1>

            <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed max-w-lg drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              Transforming Language Learning Through Technology, Assessment, and Learning Analytics.
            </p>
            <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed max-w-lg drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              Delivering structured, measurable, and adaptive English learning powered by AI and our Standardized Monitoring Framework (SMF).
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#programs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-sm font-extrabold shadow-sm transition-colors"
              >
                <span>Explore Programs</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl bg-white/95 hover:bg-white border border-slate-300 text-[#111C4E] text-sm font-bold shadow-2xs cursor-pointer transition-colors"
              >
                <span>Access Portal</span>
              </button>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>QR-Verified Certificates</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Adaptive CAT &amp; SMF Analytics</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>24/7 Meet Eling AI</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted Partners Bar (Full-Width, Prominent Logos) */}
      <section id="partners" className="scroll-mt-20 bg-white border-b border-slate-100 py-9 sm:py-10">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-5">
          <div className="text-center space-y-1">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              Institutional Trust
            </span>
            <h2 className="text-base sm:text-lg font-black text-[#111C4E]">
              Trusted by Universities, Schools &amp; Government Institutions
            </h2>
          </div>

          <div className="marquee-track-viewport w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="flex w-max items-center gap-10 sm:gap-12 py-2 animate-partner-marquee">
              {[...COLLABORATION_PARTNERS, ...COLLABORATION_PARTNERS].map((partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="inline-flex items-center gap-3.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-100"
                >
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                  />
                  <div className="leading-snug">
                    <span className="block text-sm font-extrabold text-[#111C4E]">
                      {partner.name}
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      {partner.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Canonical Programs (Surface 2: Soft Brand Sky) */}
      <section id="programs" className="scroll-mt-20 bg-[#EEF5FF] border-b border-blue-100/80 py-14 sm:py-16 w-full">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600">
                Our Programs
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-[#111C4E] mt-1">
                Relevant Programs for Real-World Needs
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                From foundational English to academic testing and corporate communication, built for measurable outcomes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPartnerModalWithType()}
              className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-xs font-extrabold text-blue-700 cursor-pointer transition-colors"
            >
              <span>Request Syllabus &amp; Proposal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROGRAMS.map((p) => (
              <div
                key={p.code}
                className="bg-[#F8FAFC] hover:bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col items-center justify-between text-center gap-5"
              >
                <div className="flex flex-col items-center space-y-3">
                  <img
                    src={p.image}
                    alt={p.code}
                    loading="lazy"
                    decoding="async"
                    className="w-14 h-14 rounded-2xl object-contain bg-white border border-slate-200/70 p-1.5 shadow-2xs"
                  />
                  <span className={`px-3 py-1 rounded-full text-[10.5px] font-bold ${p.badgeClass}`}>
                    {p.badge}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-[#111C4E]">{p.code}</h3>
                    <p className="text-xs font-bold text-slate-700">{p.level}</p>
                    <p className="text-xs text-slate-600 pt-1 leading-relaxed">{p.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProgram(p)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-xs font-extrabold text-blue-700 cursor-pointer transition-colors"
                >
                  <span>View {p.code} Curriculum</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How Implementation Works (4 Steps) + SMF Approach (Surface 3: Deep Brand Navy Anchor) */}
      <section className="bg-gradient-to-br from-[#0F1845] via-[#111C4E] to-[#1A2B6D] text-white py-14 sm:py-16 w-full">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="space-y-7">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Fast Campus Onboarding
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                How Your Institution Launches in 4 Simple Steps
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Designed so universities, schools, and corporate L&amp;D teams can go live without heavy IT setup.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: 'Institution Onboarding',
                  desc: 'Configure campus branding, admin access, programs, and pricing in a dedicated tenant workspace.',
                },
                {
                  step: '02',
                  title: 'Bulk Enrollment & Scheduling',
                  desc: 'Import learners via Excel, verify payment access, assign tutors, and publish class timetables.',
                },
                {
                  step: '03',
                  title: 'AI LearnSpace & SMF Tracking',
                  desc: 'Learners practice with Meet Eling & Adaptive CAT while SMF flags at-risk students early.',
                },
                {
                  step: '04',
                  title: 'Verified Academic Reports',
                  desc: 'Issue official bilingual academic reports and QR-verifiable certificates in one click.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-white/[0.07] hover:bg-white/[0.11] backdrop-blur-xs rounded-2xl border border-white/15 p-6 flex flex-col items-center justify-center text-center space-y-2.5 transition-colors"
                >
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FACC15] text-slate-900 text-xs font-black shadow-xs">
                    {item.step}
                  </span>
                  <h3 className="text-sm font-extrabold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-200 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SMF Approach Banner */}
          <div id="smf" className="scroll-mt-20 rounded-3xl bg-white/[0.06] border border-white/15 p-6 sm:p-9 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-1 space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-300 text-[10.5px] font-extrabold uppercase tracking-wider">
                SMF Approach
              </span>
              <h2 className="text-xl sm:text-2xl font-black leading-tight text-white">
                Standardized Monitoring Framework
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                Evidence-based learning monitoring that unifies assessment performance, feedback perception, and student engagement.
              </p>
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                { name: 'MOELAS', desc: 'Monitoring for Online English Language Assessment Scale (Quiz, Test, Assignment Analytics).' },
                { name: 'FUSPOEL', desc: 'Feedback, Usefulness, Satisfaction, and Perception in Online English Learning.' },
                { name: 'OSEL - OSE', desc: 'Online Self-Regulated English Learning & 4-Dimension Online Student Engagement.' },
              ].map((dim) => (
                <div key={dim.name} className="p-4 rounded-2xl bg-[#0B1235]/60 border border-white/10 space-y-1.5">
                  <p className="text-xs font-black text-amber-300">{dim.name}</p>
                  <p className="text-xs text-slate-200 leading-relaxed">{dim.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Media Coverage & Platform Impact Proof Band (Surface 2: Soft Brand Sky) */}
      <section id="media-coverage" className="scroll-mt-20 bg-[#EEF5FF] border-b border-blue-100/80 py-14 w-full">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '8+ Institutions', label: 'Universities, schools & government collaborations', accent: 'text-blue-700' },
              { value: '9+ Press Features', label: 'Covered by Liputan6, Radar Cirebon, Kabar Cirebon & more', accent: 'text-emerald-700' },
              { value: '3 SMF Pillars', label: 'MOELAS, FUSPOEL & OSEL-OSE early warning analytics', accent: 'text-amber-700' },
              { value: '100% Verifiable', label: 'Official Academic Reports & QR-verified Certificates', accent: 'text-purple-700' },
            ].map((stat) => (
              <div
                key={stat.value}
                className="bg-white rounded-2xl border border-blue-100/90 p-5 shadow-2xs flex flex-col items-center justify-center text-center"
              >
                <p className={`text-lg sm:text-2xl font-black tracking-tight ${stat.accent}`}>
                  {stat.value}
                </p>
                <p className="text-xs font-medium text-slate-600 mt-1.5 leading-snug max-w-[220px]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Continuous Smooth-Gliding Press Clipping Marquee */}
          <div className="space-y-8 pt-2">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-2xl sm:text-3xl font-black text-[#111C4E] tracking-tight">
                Trusted &amp; Featured in National &amp; Regional Media
              </h2>
              <div className="w-14 h-1 rounded-full bg-[#FACC15] mx-auto" />
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                ELINGWAY has been covered by leading national and regional media outlets across Indonesia.
              </p>
            </div>

            <div className="marquee-track-viewport w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
              <div className="flex w-max items-stretch gap-4 sm:gap-6 py-2 animate-media-marquee">
                {[...MEDIA_COVERAGES, ...MEDIA_COVERAGES].map((media, idx) => {
                  const realIdx = idx % MEDIA_COVERAGES.length;
                  return (
                    <button
                      key={`${media.image}-${idx}`}
                      type="button"
                      onClick={() =>
                        setPreviewModal({
                          title: `As Seen On: ${media.name}`,
                          caption: `${media.headline} (${media.topic})`,
                          images: MEDIA_COVERAGES.map((m) => m.image),
                          index: realIdx,
                        })
                      }
                      className="group w-[260px] sm:w-[350px] shrink-0 bg-white rounded-3xl border border-blue-100/90 hover:border-blue-300 shadow-xs hover:shadow-md p-4 sm:p-5 flex flex-col justify-between gap-4 text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <div className="space-y-3.5">
                        <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-50">
                          <img
                            src={media.image}
                            alt={`${media.name} press clipping`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover object-[center_14%] group-hover:scale-[1.03] transition-transform duration-500"
                          />
                          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[10.5px] font-bold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
                            <ZoomIn className="w-3 h-3" />
                            <span>Read Clipping</span>
                          </span>
                        </div>

                        <h3 className="text-sm font-extrabold text-[#111C4E] leading-snug line-clamp-2 whitespace-normal">
                          {media.headline}
                        </h3>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 text-center space-y-0.5">
                        <p className={`text-lg font-black tracking-tight ${media.brandColor}`}>
                          {media.name}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500">{media.topic}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section (Surface 1: Crisp White) */}
      <section id="faq" className="scroll-mt-20 bg-white py-14 sm:py-16 w-full">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600">
              Frequently Asked Questions
            </p>
            <h2 className="text-2xl font-black text-[#111C4E] leading-tight">
              Clear Answers Before You Partner
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Everything university leaders, lecturers, HR teams, and learners ask before launching ELINGWAY.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={openVerifyModal}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verify an Official Certificate</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-2.5">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 min-h-[52px] flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-extrabold text-[#111C4E] leading-snug">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0 text-xs sm:text-[13px] text-slate-600 leading-relaxed border-t border-slate-100">
                      <p className="pt-3">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </section>

      {/* Closing B2B Conversion CTA Section (Full-Bleed Brand Navy with Subtle Grid) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F1845] via-[#111C4E] to-[#1B2E7A] text-white py-16 sm:py-20 w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-6">
          <div className="space-y-2.5">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
              Launch Your Digital English Village?
            </h2>
            <p className="text-xs sm:text-base font-extrabold uppercase tracking-wider text-[#FACC15]">
              Bring Measurable English Outcomes to Your Campus &amp; Organization!
            </p>
          </div>

          <div className="rounded-3xl bg-white/[0.09] backdrop-blur-xs border border-white/20 p-6 sm:p-10 shadow-2xl space-y-5">
            <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
              All-in-One LearnSpace, Meet Eling AI, Adaptive CAT &amp; SMF Monitoring
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl mx-auto">
              Schedule a live walkthrough tailored for universities, schools, and enterprise L&amp;D teams. Issue official bilingual Academic Reports and QR-verifiable certificates from day one.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openPartnerModalWithType()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl bg-white hover:bg-slate-100 text-[#111C4E] text-xs sm:text-sm font-extrabold shadow-md cursor-pointer transition-colors"
              >
                <span>Schedule Institutional Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                <span>Access Portal</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white pt-10 pb-20 sm:pb-8">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <img src="/image/brand/logo-icon.png" alt="Elingway" className="h-8 w-auto object-contain" />
                <span className="text-sm font-black text-[#111C4E]">ELINGWAY</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                AI-Powered Digital English Village for universities, schools, and enterprise language programs across Indonesia and beyond.
              </p>
              <div className="space-y-1.5 text-[11.5px] text-slate-500">
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Indonesia · Multi-Campus Cloud Platform</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Consultation: Mon - Fri, 08:00 - 17:00 WIB</span>
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Platform</p>
              <ul className="space-y-2 text-slate-600 font-medium">
                <li><a href="#programs" className="hover:text-blue-700 py-0.5 inline-block">Programs (SHINE - EXCLUSIVE)</a></li>
                <li><a href="#smf" className="hover:text-blue-700 py-0.5 inline-block">SMF Approach</a></li>
                <li><a href="#partners" className="hover:text-blue-700 py-0.5 inline-block">Institutional Partners</a></li>
                <li><a href="#faq" className="hover:text-blue-700 py-0.5 inline-block">FAQ</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Access &amp; Trust</p>
              <ul className="space-y-2 text-slate-600 font-medium">
                <li>
                  <button type="button" onClick={onOpenLogin} className="hover:text-blue-700 py-0.5 cursor-pointer">
                    Portal Login
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openVerifyModal}
                    className="inline-flex items-center gap-1.5 hover:text-emerald-700 py-0.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verify Official Certificate</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPartnerModalWithType()}
                    className="hover:text-blue-700 py-0.5 cursor-pointer"
                  >
                    Request Institutional Demo
                  </button>
                </li>
                <li>
                  <a href="#media-coverage" className="hover:text-blue-700 py-0.5 inline-block">
                    Media &amp; Press Clippings
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Partnership Desk</p>
              <a
                href="mailto:partnership@elingway.id"
                className="flex items-center gap-2 text-slate-700 hover:text-blue-700 font-semibold"
              >
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <span>partnership@elingway.id</span>
              </a>
              <button
                type="button"
                onClick={() => openPartnerModalWithType()}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Consult Partnership Team</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-slate-500">
            <p className="font-semibold">© {new Date().getFullYear()} Elingway. AI-Powered Digital English Village.</p>
            <p className="text-slate-500">Multi-Campus LMS · Adaptive CAT · SMF Monitoring</p>
          </div>
        </div>
      </footer>

      {/* Program Curriculum Detail Modal */}
      {selectedProgram && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedProgram(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-detail-title"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={selectedProgram.image}
                  alt={selectedProgram.code}
                  className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200 p-1"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 id="program-detail-title" className="text-base font-black text-[#111C4E]">
                      {selectedProgram.code}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${selectedProgram.badgeClass}`}>
                      {selectedProgram.badge}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-500">{selectedProgram.level}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                aria-label="Close program details"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs overflow-y-auto">
              <p className="text-slate-700 leading-relaxed">{selectedProgram.desc}</p>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Ideal For
                </p>
                <p className="font-bold text-slate-800">{selectedProgram.audience}</p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Key Learning Components
                </p>
                <ul className="space-y-1.5">
                  {selectedProgram.modules.map((m) => (
                    <li key={m} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-emerald-900">Verified Outcome</p>
                  <p className="text-emerald-800 mt-0.5">{selectedProgram.outcome}</p>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPartnerModalWithType(selectedProgram.orgType)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer transition-colors"
                >
                  Request Institutional Proposal
                </button>
                <button
                  type="button"
                  onClick={() =>
                    askElingFromModal(
                      `Tell me about the curriculum and key outcomes of the ${selectedProgram.code} (${selectedProgram.level}) program.`
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer transition-colors"
                >
                  Ask Eling AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProgram(null);
                    onOpenLogin();
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Portal Login
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Verify Certificate Code Prompt Modal */}
      {isVerifyPromptOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsVerifyPromptOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="public-verify-prompt-title"
        >
          <form
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const clean = verifyCodeInput.trim();
              if (!clean) return;
              setIsVerifyPromptOpen(false);
              setActiveVerifyCode(clean);
            }}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h3 id="public-verify-prompt-title" className="text-sm font-extrabold text-[#111C4E]">
                  Verify Official Certificate / Academic Report
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsVerifyPromptOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter the verification code or certificate number printed on an official ELINGWAY Academic Report or Certificate (or scan its QR code directly).
              </p>
              <div>
                <label htmlFor="verify-cert-code-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Verification Code / Certificate No.
                </label>
                <input
                  id="verify-cert-code-input"
                  type="text"
                  required
                  value={verifyCodeInput}
                  onChange={(e) => setVerifyCodeInput(e.target.value)}
                  placeholder="e.g. ELW-CERT-2026-0001"
                  className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsVerifyPromptOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!verifyCodeInput.trim()}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  Verify Credential
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {activeVerifyCode && (
        <PublicVerifyModal
          code={activeVerifyCode}
          onClose={() => setActiveVerifyCode(null)}
        />
      )}

      {/* Partner with Elingway Modal */}
      {isPartnerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsPartnerModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <h3 id="partner-modal-title" className="text-sm font-extrabold text-[#111C4E]">
                Partner with Elingway
              </h3>
              <button
                type="button"
                onClick={() => setIsPartnerModalOpen(false)}
                aria-label="Close partnership modal"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {partnerSubmitted ? (
              <div className="p-6 text-center space-y-3 overflow-y-auto">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="text-sm font-extrabold text-slate-800">Thank You!</p>
                {partnerTicketId && (
                  <p className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    Reference ID: {partnerTicketId}
                  </p>
                )}
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your partnership inquiry for <strong>{partnerOrg}</strong> has been saved. The Elingway team will reach out to <strong>{partnerEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(false)}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                className="p-5 space-y-3.5 overflow-y-auto"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (partnerSubmitting) return;
                  setPartnerSubmitting(true);
                  setPartnerError(null);
                  try {
                    const res = await fetch('/api/public/partnership-inquiry', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        organizationName: partnerOrg.trim(),
                        email: partnerEmail.trim(),
                        phone: partnerPhone.trim(),
                        organizationType: partnerType,
                      }),
                    });
                    const json = await res.json().catch(() => null);
                    if (!res.ok || !json?.success) {
                      throw new Error(json?.message || 'Failed to submit inquiry. Please try again.');
                    }
                    setPartnerTicketId(json.data?.ticketId || null);
                    setPartnerSubmitted(true);
                  } catch (err: unknown) {
                    setPartnerError(err instanceof Error ? err.message : 'Failed to submit inquiry.');
                  } finally {
                    setPartnerSubmitting(false);
                  }
                }}
              >
                {partnerError && (
                  <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {partnerError}
                  </div>
                )}
                <div>
                  <label htmlFor="partner-org-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Institution / Company Name
                  </label>
                  <input
                    id="partner-org-name"
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={(e) => setPartnerOrg(e.target.value)}
                    placeholder="e.g. Universitas Sugeng Hartono"
                    className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-official-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Official Email
                  </label>
                  <input
                    id="partner-official-email"
                    type="email"
                    required
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="contact@institution.ac.id"
                    className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-phone" className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp / Phone Number (Optional)
                  </label>
                  <input
                    id="partner-phone"
                    type="tel"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="e.g. +62 812-3456-7890"
                    className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-org-type" className="block text-xs font-bold text-slate-700 mb-1">
                    Organization Category
                  </label>
                  <select
                    id="partner-org-type"
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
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
                    className="min-h-[44px] px-4 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={partnerSubmitting}
                    className="min-h-[44px] px-5 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    {partnerSubmitting ? 'Submitting...' : 'Submit Inquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Large Image Preview Lightbox */}
      {previewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewModal.title}
          onClick={() => setPreviewModal(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between text-white px-1">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold">{previewModal.title}</span>
                  {previewModal.images.length > 1 && (
                    <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
                      {previewModal.index + 1} / {previewModal.images.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">{previewModal.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModal(null)}
                aria-label="Close preview"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {previewModal.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index - 1 + prev.images.length) % prev.images.length,
                          }
                        : null
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 z-10 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={previewModal.images[previewModal.index]}
                alt={`${previewModal.title} ${previewModal.index + 1}`}
                className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl bg-slate-900/40"
              />

              {previewModal.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewModal((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
                    )
                  }
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 z-10 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
