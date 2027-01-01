import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Landmark,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { PublicVerifyModal } from '../components/PublicVerifyModal';

interface PublicLandingPageProps {
  onOpenLogin: () => void;
  onEnterDemoDashboard?: () => void;
}

const PUBLIC_AI_TOPICS = [
  {
    key: 'recommend',
    label: 'Pilih Program',
    sub: 'S1, kerja, pemula',
    question: 'Program bahasa Inggris mana yang cocok untuk mahasiswa S1?',
    icon: <GraduationCap className="w-4 h-4 text-blue-600" />,
  },
  {
    key: 'corporate',
    label: 'TOEFL & Kerja',
    sub: 'TRIUMPH & GLORY',
    question: 'Apa bedanya program TRIUMPH untuk TOEFL dan GLORY untuk kerja?',
    icon: <Briefcase className="w-4 h-4 text-amber-600" />,
  },
  {
    key: 'analytics',
    label: 'Kampus & QR',
    sub: 'SMF & sertifikat',
    question: 'Jelaskan tentang monitoring SMF dan sertifikat resmi ber-QR Code.',
    icon: <BarChart3 className="w-4 h-4 text-emerald-600" />,
  },
];

interface PublicChatMessage {
  id: string;
  sender: 'eling' | 'visitor';
  text: string;
}

const CORPORATE_SOLUTION_IMAGES = [
  '/image/superadmin/photo_2023-09-30%2020.03.31.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.38.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.43.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.45.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.47.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.48.jpg',
  '/image/superadmin/photo_2023-09-30%2020.03.51.jpg',
];

const ANALYTICS_SOLUTION_IMAGES = [
  '/image/superadmin/IMG_0281.jpg',
  '/image/superadmin/IMG_0303.jpg',
  '/image/superadmin/IMG_0092.jpg',
];

const COLLABORATION_PARTNERS = [
  {
    name: 'Pascasarjana UNTAG Cirebon',
    category: 'Postgraduate Program',
    logo: '/image/partners/untag-cirebon.webp',
  },
  {
    name: 'Fakultas Pertanian Universitas Majalengka (UNMA)',
    category: 'Faculty Collaboration',
    logo: '/image/partners/unma.png',
  },
  {
    name: 'UPT Bahasa Universitas Swadaya Gunung Jati (UGJ) Cirebon',
    category: 'Language Resource Center',
    logo: '/image/partners/ugj-upt-bahasa.png',
  },
  {
    name: 'Universitas Kuningan (UNIKU)',
    category: 'Higher Education',
    logo: '/image/partners/uniku.png',
  },
  {
    name: 'Universitas Islam Bunga Bangsa Cirebon (UIBBC)',
    category: 'Higher Education',
    logo: '/image/partners/uibbc.png',
  },
  {
    name: 'Yayasan As-Salaam Cirebon (SD Plus & SMP Plus As-Salaam Cirebon)',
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
    category: 'Government & UMKM Collaboration',
    logo: '/image/partners/dkukmpp-cirebon.svg',
  },
];

const MEDIA_COVERAGES = [
  { name: 'Liputan6', image: '/image/media/liputan6.webp' },
  { name: 'Kabar Cirebon', image: '/image/media/kabar-cirebon-1.webp' },
  { name: 'Kabar Cirebon', image: '/image/media/kabar-cirebon-2.webp' },
  { name: 'Radar Cirebon', image: '/image/media/radar-cirebon.webp' },
  { name: 'Kilas Cirebon', image: '/image/media/kilas-cirebon.webp' },
  { name: 'About Cirebon', image: '/image/media/about-cirebon.webp' },
  { name: 'RMOL Jabar', image: '/image/media/rmol-jabar.webp' },
  { name: 'Citrust.id', image: '/image/media/citrust.webp' },
  { name: 'Media Cirebon', image: '/image/media/media-cirebon.webp' },
];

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
  const [aiLoading, setAiLoading] = useState(false);
  const [publicChat, setPublicChat] = useState<PublicChatMessage[]>([
    {
      id: 'welcome',
      sender: 'eling',
      text: 'Halo! Saya Eling, asisten AI Elingway. Tanyakan apa saja dalam Bahasa Indonesia atau English tentang program, biaya kampus, sertifikat QR, atau monitoring SMF!',
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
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
  const [solutionSlideTick, setSolutionSlideTick] = useState(0);
  const [previewModal, setPreviewModal] = useState<{
    title: string;
    caption: string;
    images: string[];
    index: number;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSolutionSlideTick((prev) => prev + 1);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!previewModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewModal(null);
      } else if (e.key === 'ArrowRight' && previewModal.images.length > 1) {
        setPreviewModal((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      } else if (e.key === 'ArrowLeft' && previewModal.images.length > 1) {
        setPreviewModal((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
            : null
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewModal]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [publicChat, aiLoading]);

  const sendPublicAiQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || aiLoading) return;
    const recentHistory = publicChat.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text.slice(0, 500),
    }));
    setPublicChat((prev) => [
      ...prev,
      { id: `v-${Date.now()}`, sender: 'visitor', text: question },
    ]);
    setAiInput('');
    setAiLoading(true);

    try {
      const res = await fetch('/api/public/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, history: recentHistory }),
      });
      const json = await res.json().catch(() => null);
      const replyText =
        res.ok && json?.data?.reply
          ? String(json.data.reply)
          : 'Maaf, Eling sedang sibuk sebentar. Anda bisa klik "Partner with Elingway" untuk konsultasi langsung bersama tim kami!';
      setPublicChat((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, sender: 'eling', text: replyText },
      ]);
    } catch {
      setPublicChat((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'eling',
          text: 'Koneksi ke server sedang terputus. Silakan coba lagi sebentar atau hubungi tim kami melalui tombol "Partner with Elingway".',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPublicAiQuestion(aiInput);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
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
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="#solutions" className="hover:text-blue-700 transition-colors">Solutions</a>
            <a href="#programs" className="hover:text-blue-700 transition-colors">Programs</a>
            <a href="#smf" className="hover:text-blue-700 transition-colors">SMF Approach</a>
            <a href="#partners" className="hover:text-blue-700 transition-colors">Our Partners</a>
            <button
              type="button"
              onClick={() => {
                setVerifyCodeInput('');
                setIsVerifyPromptOpen(true);
              }}
              className="inline-flex items-center gap-1 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verify Certificate</span>
            </button>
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
          src="/image/superadmin/hero_landing.webp"
          alt="Elingway AI-Powered Digital English Village"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        {/* Soft white-blue left readability gradient + bottom seamless white blend */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-[#E8F2FF]/65 via-35% to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/95 via-white/45 to-transparent pointer-events-none" />

        <div className="relative max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 lg:pt-14 pb-8">
          {/* Hero Top Row: Left Headline + Center Students Showcase + Right Meet Eling Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Hero Copy (4 cols) */}
            <div className="lg:col-span-4 space-y-4 pt-2 pb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-200/80 text-blue-700 text-[11px] font-bold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>From Indonesia to a Global Learning Community</span>
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#111C4E] tracking-tight leading-[1.1] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                AI-Powered Digital <br />
                English Village
              </h1>

              <p className="text-sm sm:text-[15px] font-bold text-slate-900 leading-relaxed max-w-md drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                Transforming Language Learning Through Technology, Assessment, and Learning Analytics.
              </p>
              <p className="text-xs sm:text-[13px] text-slate-800 font-semibold leading-relaxed max-w-md drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                Delivering structured, measurable, and adaptive English learning powered by AI and our Standardized Monitoring Framework (SMF).
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#programs"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
                >
                  <span>Explore Programs</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/95 hover:bg-white border border-slate-300 text-[#111C4E] text-xs sm:text-sm font-bold shadow-2xs cursor-pointer transition-colors"
                >
                  <span>Access Portal</span>
                </button>
              </div>
            </div>

            {/* Center Clear Showcase Window for Students & Campus (4 cols) */}
            <div className="hidden lg:block lg:col-span-4 min-h-[280px]" />

            {/* Right Public Meet Eling AI Widget (4 cols) */}
            <div className="lg:col-span-4">
              <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-white/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <img
                        src="/image/brand/mascot-pose-01.webp"
                        alt="Meet Eling AI"
                        className="w-12 h-12 object-contain"
                      />
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-[#111C4E]">Meet Eling</h2>
                      <p className="text-[11px] font-semibold text-slate-500">AI Concierge · ID / EN</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                    Live AI
                  </span>
                </div>

                {/* Scrollable Mini Chat Stream */}
                <div className="max-h-[175px] overflow-y-auto space-y-2 pr-1">
                  {publicChat.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === 'visitor' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[92%] px-3 py-2 rounded-2xl text-[11.5px] leading-relaxed whitespace-pre-line ${
                          msg.sender === 'visitor'
                            ? 'bg-[#111C4E] text-white rounded-br-sm'
                            : 'bg-slate-50/95 border border-slate-100 text-slate-700 rounded-bl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="flex justify-start">
                      <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-slate-50 border border-slate-100 text-[11px] text-slate-500 inline-flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                        <span>Eling sedang mengetik...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {PUBLIC_AI_TOPICS.map((card) => (
                    <button
                      key={card.key}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void sendPublicAiQuestion(card.question)}
                      className="p-2 rounded-xl bg-slate-50/90 hover:bg-blue-50/80 border border-slate-200/70 hover:border-blue-300 text-left transition-all cursor-pointer disabled:opacity-60 space-y-1"
                    >
                      {card.icon}
                      <p className="text-[10.5px] font-extrabold text-slate-800 leading-tight">{card.label}</p>
                      <p className="text-[10px] font-medium text-slate-600 leading-tight">{card.sub}</p>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAskAi} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    disabled={aiLoading}
                    placeholder="Tanya Eling (ID / EN)..."
                    className="flex-1 px-3 py-2 text-[11.5px] rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer transition-colors shrink-0"
                    aria-label="Ask Eling AI"
                  >
                    {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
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
                image: '/image/superadmin/Education_Institutional_Solutions.jpg',
                icon: <Landmark className="w-4 h-4 text-blue-600" />,
                bg: 'bg-blue-50',
              },
              {
                title: 'Corporate Learning Solutions',
                desc: 'Customized English training and assessment for a more competent global workforce.',
                image: CORPORATE_SOLUTION_IMAGES[0],
                images: CORPORATE_SOLUTION_IMAGES,
                icon: <Users className="w-4 h-4 text-emerald-600" />,
                bg: 'bg-emerald-50',
              },
              {
                title: 'Assessment & Learning Analytics',
                desc: 'Data-driven insights to monitor progress, measure outcomes, and inform decisions.',
                image: ANALYTICS_SOLUTION_IMAGES[0],
                images: ANALYTICS_SOLUTION_IMAGES,
                icon: <BarChart3 className="w-4 h-4 text-teal-600" />,
                bg: 'bg-teal-50',
              },
            ].map((sol) => (
              <div
                key={sol.title}
                onClick={onOpenLogin}
                className="group bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 p-3 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.12)] hover:shadow-md hover:border-blue-200 transition-all flex items-stretch gap-3 cursor-pointer"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const solImages = 'images' in sol && sol.images ? sol.images : [sol.image];
                    const activeIdx =
                      'images' in sol && sol.images ? solutionSlideTick % sol.images.length : 0;
                    setPreviewModal({
                      title: sol.title,
                      caption: 'Elingway Community & Institutional Workshop',
                      images: solImages,
                      index: activeIdx,
                    });
                  }}
                  aria-label={`Preview foto ${sol.title}`}
                  className="group/img relative w-28 sm:w-32 rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {'images' in sol && sol.images ? (
                    sol.images.map((imgSrc, idx) => (
                      <img
                        key={imgSrc}
                        src={imgSrc}
                        alt={`${sol.title} ${idx + 1}`}
                        className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-in-out group-hover:scale-105 ${
                          idx === solutionSlideTick % sol.images.length ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                        }`}
                      />
                    ))
                  ) : (
                    <img
                      src={sol.image}
                      alt={sol.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/65 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity pointer-events-none">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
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
      <section id="partners" className="bg-white border-b border-slate-100 py-6">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap md:flex-nowrap items-center gap-6">
          <span className="text-xs sm:text-[13px] font-semibold text-slate-600 leading-snug max-w-[190px] shrink-0">
            Trusted by Educational &amp; Professional Institutions
          </span>

          <div className="flex-1 min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]">
            <div className="flex w-max items-center gap-8 animate-partner-marquee">
              {[...COLLABORATION_PARTNERS, ...COLLABORATION_PARTNERS].map((partner, idx) => (
                <span
                  key={`${partner.name}-${idx}`}
                  className="group/partner inline-flex items-center gap-3 text-sm font-bold text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors"
                >
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    className="w-10 h-10 rounded-full object-contain border border-slate-200/80 bg-white p-1 shrink-0 shadow-2xs grayscale opacity-85 group-hover/partner:grayscale-0 group-hover/partner:opacity-100 transition-all duration-300"
                  />
                  <span>{partner.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Media Coverage ("As Seen On") */}
      <section id="media-coverage" className="bg-slate-50/70 border-b border-slate-100 py-5">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap md:flex-nowrap items-center gap-6">
          <div className="shrink-0 max-w-[190px]">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">
              As Seen On
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-slate-600 leading-snug">
              Media Coverage &amp; Press Clippings
            </span>
          </div>

          <div className="flex-1 min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]">
            <div className="flex w-max items-center gap-5 animate-media-marquee">
              {[...MEDIA_COVERAGES, ...MEDIA_COVERAGES].map((media, idx) => {
                const realIdx = idx % MEDIA_COVERAGES.length;
                return (
                  <button
                    key={`${media.image}-${idx}`}
                    type="button"
                    onClick={() =>
                      setPreviewModal({
                        title: `As Seen On — ${media.name}`,
                        caption: 'Elingway Soft Launch & Media Coverage',
                        images: MEDIA_COVERAGES.map((m) => m.image),
                        index: realIdx,
                      })
                    }
                    className="group/media inline-flex items-center gap-3 px-3 py-2 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    <div className="w-14 h-10 rounded-lg overflow-hidden border border-slate-100 bg-slate-50 shrink-0">
                      <img
                        src={media.image}
                        alt={`Liputan ${media.name}`}
                        className="w-full h-full object-cover object-top group-hover/media:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="text-left pr-1">
                      <span className="block text-xs font-extrabold text-[#111C4E] whitespace-nowrap">
                        {media.name}
                      </span>
                      <span className="block text-[10px] font-medium text-slate-500 whitespace-nowrap">
                        Lihat kliping
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Capability Highlights */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { value: '4 Programs', label: 'SHINE, GLORY, TRIUMPH & EXCLUSIVE tracks', accent: 'text-blue-700' },
            { value: '6 Core Skills', label: 'Listening, Reading, Speaking, Writing, Vocab & Grammar', accent: 'text-emerald-700' },
            { value: '3 SMF Pillars', label: 'MOELAS, FUSPOEL & OSEL-OSE early warning analytics', accent: 'text-amber-700' },
            { value: '100% Verifiable', label: 'Official Raport & Certificate with public QR verification', accent: 'text-purple-700' },
          ].map((stat) => (
            <div
              key={stat.value}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs"
            >
              <p className={`text-lg sm:text-xl font-black tracking-tight ${stat.accent}`}>
                {stat.value}
              </p>
              <p className="text-[11px] font-medium text-slate-600 mt-1 leading-snug">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Canonical Programs */}
      <section id="programs" className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-12 w-full space-y-6">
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

      {/* How Implementation Works (4 Steps) */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 w-full space-y-5">
        <div className="max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            Fast Campus Onboarding
          </p>
          <h2 className="text-2xl font-black text-[#111C4E] mt-1">
            How Your Institution Launches in 4 Simple Steps
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Designed so universities, schools, and corporate L&amp;D teams can go live without heavy IT setup.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              title: 'Verified Raport & Certificates',
              desc: 'Issue official bilingual academic reports and QR-verifiable certificates in one click.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-2.5"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-blue-50 text-blue-700 text-xs font-black">
                {item.step}
              </span>
              <h3 className="text-sm font-extrabold text-[#111C4E]">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SMF Approach Banner */}
      <section id="smf" className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 w-full">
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

      {/* Enterprise Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white pt-10 pb-6">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <img src="/image/brand/logo-icon.png" alt="Elingway" className="h-8 w-auto object-contain" />
                <span className="text-sm font-black text-[#111C4E]">ELINGWAY</span>
              </div>
              <p className="text-slate-500 leading-relaxed">
                AI-Powered Digital English Village for universities, schools, and enterprise language programs across Indonesia and beyond.
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Platform</p>
              <ul className="space-y-1.5 text-slate-600 font-medium">
                <li><a href="#solutions" className="hover:text-blue-700">Solutions</a></li>
                <li><a href="#programs" className="hover:text-blue-700">Programs (SHINE – EXCLUSIVE)</a></li>
                <li><a href="#smf" className="hover:text-blue-700">SMF Approach</a></li>
                <li><a href="#partners" className="hover:text-blue-700">Institutional Partners</a></li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Access &amp; Trust</p>
              <ul className="space-y-1.5 text-slate-600 font-medium">
                <li>
                  <button type="button" onClick={onOpenLogin} className="hover:text-blue-700 cursor-pointer">
                    Portal Login
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyCodeInput('');
                      setIsVerifyPromptOpen(true);
                    }}
                    className="inline-flex items-center gap-1 hover:text-emerald-700 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verify Official Certificate</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setPartnerSubmitted(false);
                      setPartnerError(null);
                      setIsPartnerModalOpen(true);
                    }}
                    className="hover:text-blue-700 cursor-pointer"
                  >
                    Request Institutional Demo
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-extrabold text-[#111C4E] uppercase tracking-wider text-[10.5px]">Partnership Desk</p>
              <a
                href="mailto:partnership@elingway.id"
                className="flex items-center gap-2 text-slate-600 hover:text-blue-700 font-medium"
              >
                <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>partnership@elingway.id</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setPartnerSubmitted(false);
                  setPartnerError(null);
                  setIsPartnerModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Consult Partnership Team</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <p className="font-semibold">© {new Date().getFullYear()} Elingway — AI-Powered Digital English Village.</p>
            <p className="text-slate-400">Multi-Campus LMS • Adaptive CAT • SMF Monitoring</p>
          </div>
        </div>
      </footer>

      {/* Verify Certificate Code Prompt Modal */}
      {isVerifyPromptOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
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
                  Verify Official Certificate / Raport
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsVerifyPromptOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter the verification code or certificate number printed on an official ELINGWAY academic document.
              </p>
              <div>
                <label htmlFor="verify-cert-code-input" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Verification Code / Certificate No.
                </label>
                <input
                  id="verify-cert-code-input"
                  type="text"
                  required
                  value={verifyCodeInput}
                  onChange={(e) => setVerifyCodeInput(e.target.value)}
                  placeholder="e.g. ELW-CERT-2026-0001"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsVerifyPromptOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!verifyCodeInput.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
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

      {/* Partner with Elingway Modal (Transparent Blur) */}
      {isPartnerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4"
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
                {partnerTicketId && (
                  <p className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    Reference ID: {partnerTicketId}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Your partnership inquiry for <strong>{partnerOrg}</strong> has been saved. The Elingway team will reach out to <strong>{partnerEmail}</strong>.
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
                  <div role="alert" className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                    {partnerError}
                  </div>
                )}
                <div>
                  <label htmlFor="partner-org-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Institution / Company Name
                  </label>
                  <input
                    id="partner-org-name"
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={(e) => setPartnerOrg(e.target.value)}
                    placeholder="e.g. Universitas Sugeng Hartono"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-official-email" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Official Email
                  </label>
                  <input
                    id="partner-official-email"
                    type="email"
                    required
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="contact@institution.ac.id"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                    WhatsApp / Phone Number (Optional)
                  </label>
                  <input
                    id="partner-phone"
                    type="tel"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="e.g. +62 812-3456-7890"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="partner-org-type" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Organization Category
                  </label>
                  <select
                    id="partner-org-type"
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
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
                    disabled={partnerSubmitting}
                    className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-400 text-slate-900 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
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
                aria-label="Tutup preview"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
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
                  aria-label="Foto sebelumnya"
                  className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white border border-white/15 cursor-pointer transition-colors"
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
                  aria-label="Foto berikutnya"
                  className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white border border-white/15 cursor-pointer transition-colors"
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
