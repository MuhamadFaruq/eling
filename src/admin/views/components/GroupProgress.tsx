import React from 'react';
import { GroupProgressItem } from '../../models/adminModel';

interface GroupProgressProps {
  items: GroupProgressItem[];
}

export const GroupProgress: React.FC<GroupProgressProps> = ({ items }) => {
  return (
    <div className="space-y-4">
      {items.map((g) => (
        <div key={g.id} className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-700">{g.group}</span>
            <span className="text-slate-800">{g.progress}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className={`h-2.5 rounded-full ${g.color} transition-all duration-500`} style={{ width: `${g.progress}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
};
