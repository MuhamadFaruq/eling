import React from 'react';
import { ArrowRight, Play, Download, FileText, FileSpreadsheet } from 'lucide-react';
import {
  UserGuideItem,
  VideoTutorialItem,
} from '../../../models/helpSupportModel';

interface HelpResourcesRowProps {
  videos: VideoTutorialItem[];
  guides: UserGuideItem[];
  onPlayVideo: (title: string) => void;
  onDownloadGuide: (title: string) => void;
}

export const HelpResourcesRow: React.FC<HelpResourcesRowProps> = ({
  videos,
  guides,
  onPlayVideo,
  onDownloadGuide,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left: Video Tutorials (6 cols) */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Video Tutorials
          </h3>
          <button
            type="button"
            onClick={() => onPlayVideo('Elingway Video Library')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
          >
            <span>View All Videos</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {videos.map((vid) => (
            <div
              key={vid.id}
              onClick={() => onPlayVideo(vid.title)}
              className="group cursor-pointer space-y-1.5"
            >
              <div className="relative h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                <img
                  src={vid.thumbnail}
                  alt={vid.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-white/90 text-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <Play className="w-3.5 h-3.5 fill-slate-800 ml-0.5" />
                  </div>
                </div>
                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9.5px] font-bold">
                  {vid.duration}
                </span>
              </div>
              <p className="text-[11px] font-bold text-slate-800 leading-snug line-clamp-2">
                {vid.title}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Right: User Guides & Downloads (6 cols) */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            User Guides &amp; Downloads
          </h3>
          <button
            type="button"
            onClick={() => onDownloadGuide('Complete Resource Bundle')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
          >
            <span>View All Resources</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          {guides.map((guide, idx) => {
            const isXlsx = guide.format === 'XLSX';
            const badgeStyle = isXlsx
              ? 'bg-emerald-500 text-white'
              : idx === 0
                ? 'bg-rose-500 text-white'
                : 'bg-blue-600 text-white';

            return (
              <div
                key={guide.id}
                onClick={() => onDownloadGuide(guide.title)}
                className="rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-sm transition-all p-3 flex flex-col justify-between cursor-pointer space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${badgeStyle}`}
                  >
                    {isXlsx ? (
                      <FileSpreadsheet className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-slate-800 leading-tight">
                      {guide.title}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                      ({guide.meta})
                    </p>
                  </div>
                </div>

                <div className="flex justify-center pt-1 text-blue-600">
                  <Download className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

