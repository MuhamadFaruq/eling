import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ElingInsight } from '../../models/adminModel';

interface ElingInsightsCardProps {
  insight: ElingInsight;
}

export const ElingInsightsCard: React.FC<ElingInsightsCardProps> = ({ insight }) => {
  return (
    <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-cyan-50 via-blue-50 to-indigo-50 border border-blue-100/80 flex items-start gap-3.5">
      <div className="p-2.5 rounded-xl bg-white shadow-2xs text-blue-600">
        <Sparkles className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <h4 className="text-xs font-bold text-slate-800">{insight.title}</h4>
        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
          {insight.description}
        </p>
        <button className="mt-2.5 text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1.5 transition-colors cursor-pointer">
          <span>{insight.actionText}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
