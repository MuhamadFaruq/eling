import React from 'react';

export const LearnSpaceHero: React.FC = () => {
  return (
    <div className="w-full rounded-2xl overflow-hidden border border-slate-100 shadow-2xs hover:shadow-xs transition-shadow">
      <img
        src="/image/learnspace-hero.webp"
        alt="LearnSpace - Explore, learn, and build your English skills through engaging and interactive learning experiences."
        className="w-full h-auto object-cover block"
      />
    </div>
  );
};
