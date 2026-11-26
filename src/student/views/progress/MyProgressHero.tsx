import React from 'react';
import { BarChart3, Quote } from 'lucide-react';
import { MyProgressTab } from '../../models/myProgressModel';

interface MyProgressHeroProps {
  activeTab: MyProgressTab;
}

export const MyProgressHero: React.FC<MyProgressHeroProps> = ({ activeTab }) => {
  const getSlogan = () => {
    switch (activeTab) {
      case 'overview':
        return ['Track', 'Learn', 'Achieve', 'Grow'];
      case 'skills':
      case 'assessment-results':
        return ['Practice', 'Improve', 'Build Fluency'];
      case 'analytics':
        return ['Explore', 'Analyze', 'Improve'];
      case 'goals-plan':
        return ['Set Goals', 'Make a Plan', 'Achieve More'];
      default:
        return ['Track', 'Learn', 'Achieve', 'Grow'];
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
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Progress</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200/60">
                Level B1
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-1 leading-relaxed">
              Track your learning journey, see your achievements, and find out what to focus on next.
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
              alt="Student"
              className="w-full h-full object-contain filter drop-shadow-md"
              onError={(e) => {
                // fallback if image not found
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
              &ldquo;Progress is not just about the destination, but also about the growth along the way.&rdquo;
            </p>
            <p className="text-[11px] font-semibold text-teal-700 mt-1 flex items-center gap-1">
              Keep going, Alya! 🌱
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
