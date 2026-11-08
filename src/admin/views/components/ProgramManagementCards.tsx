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
  activeActionId?: string | null;
}

export const ProgramManagementCards: React.FC<ProgramManagementCardsProps> = ({
  cards,
  onSelectAction,
  activeActionId,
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

  const getColorClasses = (color: ProgramActionCard['color']) => {
    switch (color) {
      case 'emerald':
        return {
          iconBg: 'bg-emerald-50 text-emerald-600',
          arrowColor: 'text-emerald-600 group-hover:translate-x-0.5',
          borderActive: 'border-emerald-500 ring-2 ring-emerald-100',
        };
      case 'purple':
        return {
          iconBg: 'bg-purple-50 text-purple-600',
          arrowColor: 'text-purple-600 group-hover:translate-x-0.5',
          borderActive: 'border-purple-500 ring-2 ring-purple-100',
        };
      case 'pink':
        return {
          iconBg: 'bg-pink-50 text-pink-600',
          arrowColor: 'text-pink-600 group-hover:translate-x-0.5',
          borderActive: 'border-pink-500 ring-2 ring-pink-100',
        };
      case 'blue':
        return {
          iconBg: 'bg-blue-50 text-blue-600',
          arrowColor: 'text-blue-600 group-hover:translate-x-0.5',
          borderActive: 'border-blue-500 ring-2 ring-blue-100',
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-50 text-amber-600',
          arrowColor: 'text-amber-600 group-hover:translate-x-0.5',
          borderActive: 'border-amber-500 ring-2 ring-amber-100',
        };
      case 'violet':
        return {
          iconBg: 'bg-violet-50 text-violet-600',
          arrowColor: 'text-violet-600 group-hover:translate-x-0.5',
          borderActive: 'border-violet-500 ring-2 ring-violet-100',
        };
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
          Program Management
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Access and manage all aspects of your language learning programs.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {cards.map((card) => {
          const styling = getColorClasses(card.color);
          const isActive = activeActionId === card.id;

          return (
            <div
              key={card.id}
              onClick={() => onSelectAction && onSelectAction(card.id)}
              className={`bg-white rounded-2xl border p-4 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group ${
                isActive
                  ? styling.borderActive
                  : 'border-slate-100 hover:border-slate-200'
              }`}
            >
              <div>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mb-3.5 ${styling.iconBg}`}
                >
                  {getIcon(card.icon)}
                </div>
                <h3 className="font-extrabold text-xs text-slate-800 leading-tight">
                  {card.title}
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug mt-1.5 font-normal">
                  {card.description}
                </p>
              </div>

              <div className="flex justify-end pt-3 mt-1">
                <ArrowRight
                  className={`w-3.5 h-3.5 transition-transform ${styling.arrowColor}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

