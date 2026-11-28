import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  BarChart2,
  Target,
  Play,
  Pause,
  Volume2,
  Subtitles,
  Settings,
  Maximize2
} from 'lucide-react';
import { UnitInfo, AboutVideoDetails } from '../../models/learnSpaceModel';

interface VideoPlayerCardProps {
  unitInfo: UnitInfo;
  aboutVideo: AboutVideoDetails;
  activeInfoTab: 'overview' | 'takeaways' | 'transcript';
  onSelectInfoTab: (tab: 'overview' | 'takeaways' | 'transcript') => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrevUnit: () => void;
  onNextUnit: () => void;
}

export const VideoPlayerCard: React.FC<VideoPlayerCardProps> = ({
  unitInfo,
  aboutVideo,
  activeInfoTab,
  onSelectInfoTab,
  isPlaying,
  onTogglePlay: _onTogglePlay,
  onPrevUnit,
  onNextUnit,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [playerNote, setPlayerNote] = useState('No video file is loaded.');
  void _onTogglePlay;
  return (
    <div className="space-y-3.5">
      {/* Unit Selector & Course Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-xs sm:text-sm font-extrabold text-slate-800">
            Course: {unitInfo.courseName}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
            {unitInfo.programBadge}
          </span>
        </div>

        {/* Unit pagination */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white border border-slate-200/70 rounded-lg px-2.5 py-1 self-start sm:self-auto shadow-2xs">
          <button
            onClick={onPrevUnit}
            className="p-0.5 hover:text-emerald-600 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span>Unit {unitInfo.unitNumber}: {unitInfo.unitName}</span>
          <button
            onClick={onNextUnit}
            className="p-0.5 hover:text-emerald-600 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Video & Details Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Video Player Box (7 cols) */}
        <div ref={stageRef} className="xl:col-span-7 bg-slate-900 rounded-2xl overflow-hidden relative shadow-md flex flex-col justify-between group min-h-[280px] sm:min-h-[340px]">
          {/* Video Thumbnail Background */}
          <img
            src="/image/video-campus-life.webp"
            alt="Campus Life Video"
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Dark Overlay for Play state */}
          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors" />

          {/* Top Overlay Badge */}
          <div className="relative z-10 p-3 sm:p-4">
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-[#34A853] text-white shadow-xs">
              Unit {unitInfo.unitNumber}
            </span>
            <h3 className="text-lg sm:text-xl font-black text-white drop-shadow-md mt-1.5 leading-tight">
              Campus Life in English
            </h3>
          </div>

          {/* Central Play Button */}
          <div className="relative z-10 flex items-center justify-center">
            <button
              onClick={() => setPlayerNote('No video file is loaded.')}
              className="w-14 h-14 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-transform hover:scale-110 shadow-lg cursor-pointer backdrop-blur-xs border border-white/30"
              aria-label="Play Video"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-1" />
              )}
            </button>
          </div>

          {/* Bottom Player Controls Bar */}
          <div className="relative z-10 p-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
            {/* Progress line */}
            <div className="w-full bg-white/30 hover:bg-white/50 h-1.5 rounded-full overflow-hidden mb-2.5 cursor-pointer">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                style={{ width: '0%' }}
              />
            </div>

            <div className="flex items-center justify-between text-white text-xs">
              <div className="flex items-center gap-3">
                <button onClick={() => setPlayerNote('No video file is loaded.')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  <Play className="w-4 h-4 fill-current" />
                </button>
                <button onClick={() => setPlayerNote('No video file is loaded.')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  <Volume2 className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-medium text-slate-300">
                  0:00 · {playerNote}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button onClick={() => setPlayerNote('No subtitle file is loaded.')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  <Subtitles className="w-4 h-4" />
                </button>
                <button onClick={() => setPlayerNote('Playback settings need a video file.')} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    const node = stageRef.current;
                    if (node && document.fullscreenElement !== node) void node.requestFullscreen?.();
                    else void document.exitFullscreen?.();
                  }}
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* About This Video Card (5 cols) */}
        <div className="xl:col-span-5 bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div>
            {/* Sub-tabs: Overview, Key Takeaways, Transcript */}
            <div className="flex items-center gap-1 border-b border-slate-100 pb-2 mb-3 text-xs font-bold">
              <button
                onClick={() => onSelectInfoTab('overview')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  activeInfoTab === 'overview'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => onSelectInfoTab('takeaways')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  activeInfoTab === 'takeaways'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Key Takeaways
              </button>
              <button
                onClick={() => onSelectInfoTab('transcript')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  activeInfoTab === 'transcript'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Transcript
              </button>
            </div>

            {/* Tab 1: Overview */}
            {activeInfoTab === 'overview' && (
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                    {aboutVideo.title}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    {aboutVideo.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-50">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">{aboutVideo.duration}</p>
                      <p className="text-[10px] text-slate-400">Video Duration</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-blue-500 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 leading-tight truncate">
                        {aboutVideo.level}
                      </p>
                      <p className="text-[10px] text-slate-400">Level</p>
                    </div>
                  </div>
                </div>

                {/* Unit Learning Goals */}
                <div className="pt-2 border-t border-slate-50">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-1.5">
                    <Target className="w-3.5 h-3.5 text-blue-600" />
                    <span>Unit Learning Goals</span>
                  </div>
                  <ul className="space-y-1 text-[11.5px] text-slate-600">
                    {aboutVideo.learningGoals.map((goal, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                        <span>{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Tab 2: Key Takeaways */}
            {activeInfoTab === 'takeaways' && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-800">Key Takeaways</h4>
                <ul className="space-y-2 text-xs text-slate-600">
                  {aboutVideo.keyTakeaways.map((point, i) => (
                    <li key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tab 3: Transcript */}
            {activeInfoTab === 'transcript' && (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                <h4 className="text-xs font-bold text-slate-800">Transcript</h4>
                {aboutVideo.transcriptLines.map((line, i) => (
                  <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-0.5">
                      <span className="text-blue-700">{line.speaker}</span>
                      <span>{line.time}</span>
                    </div>
                    <p className="text-slate-700 leading-snug">{line.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
