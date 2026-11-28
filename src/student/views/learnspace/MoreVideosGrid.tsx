import React, { useState } from 'react';
import { Check, Play, Lock, ChevronRight } from 'lucide-react';
import { VideoItem } from '../../models/learnSpaceModel';

interface MoreVideosGridProps {
  videos: VideoItem[];
  selectedVideoId: number;
  onSelectVideo: (id: number) => void;
}

export const MoreVideosGrid: React.FC<MoreVideosGridProps> = ({
  videos,
  selectedVideoId,
  onSelectVideo,
}) => {
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-extrabold text-slate-800">
          More Videos in This Unit
        </h4>
        <button type="button" onClick={() => setNote(`Showing all ${videos.length} stored video(s) in this unit.`)} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors">
          View All <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      {note ? <p className="text-[11px] text-slate-500">{note}</p> : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {videos.map((vid) => {
          const isSelected = vid.id === selectedVideoId;

          return (
            <div
              key={vid.id}
              onClick={() => onSelectVideo(vid.id)}
              className={`group bg-white rounded-xl border p-2.5 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-emerald-500 shadow-sm ring-1 ring-emerald-500/30'
                  : 'border-slate-200/80 hover:border-slate-300 hover:shadow-2xs'
              }`}
            >
              <div>
                {/* Thumbnail */}
                <div className="relative rounded-lg overflow-hidden aspect-video bg-slate-100">
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {/* Duration pill */}
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-black/75 text-white tracking-tight">
                    {vid.duration}
                  </span>
                </div>

                {/* Info & Status row */}
                <div className="mt-2 flex items-start justify-between gap-1.5">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-700 transition-colors">
                      {vid.title}
                    </h5>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {vid.description}
                    </p>
                  </div>

                  {/* Status Indicator */}
                  <div className="shrink-0 mt-0.5">
                    {vid.status === 'completed' && (
                      <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-2xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                    {vid.status === 'playing' && (
                      <div className="w-5 h-5 rounded-full border border-slate-300 bg-white text-slate-700 flex items-center justify-center shadow-2xs">
                        <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                      </div>
                    )}
                    {vid.status === 'locked' && (
                      <div className="w-5 h-5 rounded-md border border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
