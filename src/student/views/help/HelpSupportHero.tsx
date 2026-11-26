import React from 'react';
import { HelpCircle, Quote } from 'lucide-react';
import { HelpSupportTab } from '../../models/helpSupportModel';

interface HelpSupportHeroProps {
  activeTab: HelpSupportTab;
}

export const HelpSupportHero: React.FC<HelpSupportHeroProps> = ({ activeTab }) => {
  const getSlogan = () => {
    switch (activeTab) {
      case 'help-center':
        return ['Learning Support', 'Always', 'With You'];
      case 'submit-request':
        return ['Fast Resolution', 'Care & Care', 'Every Step'];
      case 'live-chat':
        return ['Instant Help', 'Live & Friendly', '24/7 Assisted'];
      case 'tutorials-guides':
        return ['Step by Step', 'Clear Visuals', 'Learn Faster'];
      case 'faqs':
        return ['Quick Answers', 'Clear Solutions', 'Instant Clarity'];
      default:
        return ['Learning Support', 'Always', 'With You'];
    }
  };

  const sloganWords = getSlogan();

  return (
    <div className="relative bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-white rounded-2xl p-5 border border-blue-100/60 shadow-sm overflow-hidden mb-6">
      {/* Decorative background glows */}
      <div className="absolute top-0 right-1/4 w-72 h-72 bg-indigo-100/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 right-10 w-56 h-56 bg-blue-100/40 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
        {/* Left: Title & Description */}
        <div className="flex items-start gap-4 max-w-xl">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Help &amp; Support</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/60">
                24/7 Center
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-1 leading-relaxed">
              We&apos;re here to help you have the best learning experience with Elingway.
            </p>
          </div>
        </div>

        {/* Center: Handwriting Slogan & Mascot Illustration */}
        <div className="hidden md:flex items-center gap-6 relative">
          <div className="text-right">
            {sloganWords.map((word, i) => (
              <div
                key={i}
                className="font-serif italic font-semibold text-sm leading-tight text-indigo-600 select-none"
                style={{
                  fontFamily: 'cursive, system-ui',
                  transform: `rotate(${i % 2 === 0 ? '-3deg' : '2deg'})`,
                }}
              >
                {word}
              </div>
            ))}
          </div>
          <div className="w-20 h-20 relative shrink-0">
            <img
              src="/image/girl.png"
              alt="Student Support"
              className="w-full h-full object-contain filter drop-shadow-md"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        </div>

        {/* Right: Motivational Quote Card */}
        <div className="bg-white/90 backdrop-blur-sm rounded-xl p-3.5 border border-indigo-100/80 shadow-sm max-w-sm flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Quote className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-gray-700 italic font-medium leading-relaxed">
              &ldquo;Your questions matter. We&apos;re here to support your learning journey.&rdquo;
            </p>
            <p className="text-[11px] font-semibold text-teal-700 mt-1 flex items-center gap-1">
              — Elingway Team 🌱
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
