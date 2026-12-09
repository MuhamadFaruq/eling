import React from 'react';
import {
  Package,
  FileText,
  Users,
  Calendar,
  BarChart3,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { ProgramActionCard } from '../../models/adminModel';

interface ProgramManagementCardsProps {
  cards: ProgramActionCard[];
  onSelectAction?: (id: string) => void;
}

export const ProgramManagementCards: React.FC<ProgramManagementCardsProps> = ({
  cards,
  onSelectAction,
}) => {
  const getIcon = (icon: ProgramActionCard['icon']) => {
    switch (icon) {
      case 'package':
        return <Package className="w-5 h-5" />;
      case 'file':
        return <FileText className="w-5 h-5" />;
      case 'users':
        return <Users className="w-5 h-5" />;
      case 'calendar':
        return <Calendar className="w-5 h-5" />;
      case 'chart':
        return <BarChart3 className="w-5 h-5" />;
      case 'settings':
        return <Settings className="w-5 h-5" />;
    }
  };

  // Cohesive, restrained brand palette (Emerald, Navy-Blue, Slate)
  const getColorClasses = (icon: ProgramActionCard['icon']) => {
    switch (icon) {
      case 'package':
      case 'chart':
        return {
          iconBg: 'bg-emerald-50 text-emerald-700',
          arrowColor: 'text-emerald-600',
          hoverBorder: 'hover:border-emerald-300',
        };
      case 'users':
      case 'calendar':
        return {
          iconBg: 'bg-blue-50 text-blue-700',
          arrowColor: 'text-blue-600',
          hoverBorder: 'hover:border-blue-300',
        };
      case 'file':
      case 'settings':
      default:
        return {
          iconBg: 'bg-slate-100 text-[#111C4E]',
          arrowColor: 'text-slate-600',
          hoverBorder: 'hover:border-slate-300',
        };
    }
  };

  return (
    <section aria-labelledby="program-management-heading" className="space-y-3">
      <div>
        <h2
          id="program-management-heading"
          className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight"
        >
          Program Management
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Access and manage all aspects of your language learning programs.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {cards.map((card) => {
          const styling = getColorClasses(card.icon);

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectAction?.(card.id)}
              className={`w-full text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-sm ${styling.hoverBorder} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-all cursor-pointer flex items-center justify-between gap-3.5 group`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styling.iconBg}`}
                >
                  {getIcon(card.icon)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-[13px] text-slate-800 leading-tight">
                    {card.title}
                  </h3>
                  <p className="text-[11.5px] text-slate-500 leading-snug mt-1">
                    {card.description}
                  </p>
                </div>
              </div>

              <ArrowRight
                className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${styling.arrowColor}`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
