import React from 'react';
import { ArrowRight } from 'lucide-react';
import { InstitutionItem } from '../../models/superadminModel';

interface InstitutionOverviewProps {
  institutions: InstitutionItem[];
  onToggleStatus?: (id: string) => void;
}

export const InstitutionOverview: React.FC<InstitutionOverviewProps> = ({ institutions, onToggleStatus }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-bold text-sm text-slate-800">Institution Overview</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Active academic partner nodes</p>
        </div>
        <button className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer">
          <span>See All</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-3.5">
        {institutions.map((inst) => (
          <div
            key={inst.id}
            className="p-4 rounded-2xl border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
          >
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-xs text-slate-800">{inst.name}</h4>
                <button
                  onClick={() => onToggleStatus && onToggleStatus(inst.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${
                    inst.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {inst.status}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">{inst.type}</p>
            </div>

            <div className="flex items-center gap-6 text-xs text-slate-600 self-end sm:self-center">
              <div className="text-center">
                <span className="font-bold text-slate-800 block">{inst.users}</span>
                <span className="text-[10px] text-slate-400">Users</span>
              </div>
              <div className="text-center">
                <span className="font-bold text-slate-800 block">{inst.programs}</span>
                <span className="text-[10px] text-slate-400">Programs</span>
              </div>
              <div className="text-center">
                <span className="font-bold text-slate-800 block">{inst.avgCompletion}</span>
                <span className="text-[10px] text-slate-400">Avg. Completion</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
