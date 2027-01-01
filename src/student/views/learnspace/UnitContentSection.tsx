import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  Gamepad2,
  Headphones,
  Lock,
  PlayCircle,
  Printer,
  Sparkles,
} from 'lucide-react';
import { SignedAudio, VideoPlayer } from '../../../components/VideoPlayer';

export interface StudentUnitContentItem {
  id: string;
  programCode: string;
  unitNumber: number;
  unitTitle: string;
  contentType: 'watch_explore' | 'gamified' | 'smartbook';
  title: string;
  description: string;
  learningObjectives?: string;
  bodyText: string;
  videoUrl: string;
  audioUrl: string;
  pptUrl: string;
  embeddedQuiz: { question: string; options: string[]; answerIndex: number }[];
  durationLabel: string;
  progressStatus: 'not-started' | 'in-progress' | 'completed';
  quizScore: number | null;
  locked?: boolean;
}

function extractYouTubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      return id || null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const parts = parsed.pathname.split('/');
        return parts[2] || null;
      }
      return parsed.searchParams.get('v') || null;
    }
  } catch {
    return null;
  }
  return null;
}

function toYouTubeEmbedUrl(rawUrl: string): string | null {
  const id = extractYouTubeId(rawUrl);
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

function getYouTubeThumbnailUrl(rawUrl: string): string | null {
  const id = extractYouTubeId(rawUrl);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url) || url.startsWith('/api/files/');
}

function isDirectAudioFile(url: string): boolean {
  return /\.(mp3|wav|ogg|m4a)(\?.*)?$/i.test(url);
}

const EmbeddedMediaPlayer: React.FC<{ videoUrl: string; title: string }> = ({ videoUrl, title }) => {
  const ytEmbed = toYouTubeEmbedUrl(videoUrl);
  if (ytEmbed) {
    return (
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
        <iframe
          src={ytEmbed}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (isDirectVideoFile(videoUrl)) {
    return (
      <VideoPlayer
        src={videoUrl}
        controls
        className="w-full aspect-video rounded-xl bg-slate-900 border border-slate-200"
      />
    );
  }
  return (
    <div className="aspect-video rounded-xl bg-slate-900/95 text-white flex flex-col items-center justify-center p-4 text-center border border-slate-200">
      <PlayCircle className="w-10 h-10 text-emerald-400 mb-2" />
      <p className="text-xs font-bold mb-2">{title}</p>
      <a
        href={videoUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"
      >
        <span>Open Video Resource</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};

export const UnitContentSection: React.FC<{
  contentType: 'watch_explore' | 'gamified' | 'smartbook';
  items: StudentUnitContentItem[];
  onMarkProgress: (contentId: string, status: 'in-progress' | 'completed', quizScore?: number) => void;
}> = ({ contentType, items, onMarkProgress }) => {
  const filtered = useMemo(
    () => items.filter((i) => i.contentType === contentType),
    [items, contentType]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});
  const [watchInfoTab, setWatchInfoTab] = useState<'overview' | 'objectives' | 'notes'>('overview');
  const [gamifiedFilter, setGamifiedFilter] = useState<'all' | 'todo' | 'completed'>('all');
  const [smartbookTab, setSmartbookTab] = useState<'content' | 'objectives' | 'practice'>('content');
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});

  if (filtered.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800">No units published yet</h3>
        <p className="text-xs text-slate-500 mt-1">
          This page lists units from the learning catalog. Superadmin publishes them by program and unit.
        </p>
      </div>
    );
  }

  const activeItem =
    filtered.find((i) => i.id === selectedId && !i.locked) ||
    filtered.find((i) => !i.locked) ||
    filtered[0]!;

  const handleQuizSubmit = (item: StudentUnitContentItem) => {
    const q = item.embeddedQuiz[0];
    if (!q) return;
    const chosen = quizChoice[item.id];
    if (chosen === undefined) return;
    const score = chosen === q.answerIndex ? 100 : 50;
    onMarkProgress(item.id, 'completed', score);
  };

  const renderEmbeddedQuiz = (item: StudentUnitContentItem) => {
    if (item.embeddedQuiz.length === 0) return null;
    return (
      <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-2.5">
        <p className="text-xs font-extrabold text-indigo-900">
          {contentType === 'gamified' ? 'Quiz Sisipan Unit:' : 'Quick Practice:'}{' '}
          {item.embeddedQuiz[0]!.question}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {item.embeddedQuiz[0]!.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setQuizChoice((prev) => ({ ...prev, [item.id]: idx }))}
              className={`px-3 py-2 rounded-lg text-left text-xs font-semibold border cursor-pointer ${
                quizChoice[item.id] === idx
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
              }`}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => handleQuizSubmit(item)}
          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
        >
          Check Answer &amp; Save Progress
        </button>
      </div>
    );
  };

  // 1. WATCH & EXPLORE (Aligned with Slide 3 of 12.pdf)
  if (contentType === 'watch_explore') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                {activeItem.programCode} Program
              </span>
              <span className="text-xs font-bold text-slate-600">
                Unit {activeItem.unitNumber}: {activeItem.unitTitle}
              </span>
            </div>
            <button
              type="button"
              disabled={activeItem.locked}
              onClick={() => onMarkProgress(activeItem.id, 'completed')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                activeItem.progressStatus === 'completed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-[#10B981] hover:bg-emerald-600 text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {activeItem.progressStatus === 'completed' ? 'Completed' : 'Mark Unit Complete'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Embedded Video Player */}
            <div className="lg:col-span-7 space-y-2">
              {activeItem.videoUrl ? (
                <EmbeddedMediaPlayer videoUrl={activeItem.videoUrl} title={activeItem.title} />
              ) : (
                <div className="aspect-video rounded-xl bg-slate-100 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <PlayCircle className="w-8 h-8 mb-1" />
                  <span>No video URL provided for this unit yet.</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span className="font-bold text-slate-700">{activeItem.title}</span>
                {activeItem.videoUrl && (
                  <a
                    href={activeItem.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                  >
                    <span>Open Original</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Right Info Tabs: Overview / Learning Objectives / Notes */}
            <div className="lg:col-span-5 bg-slate-50/80 rounded-xl border border-slate-100 p-3.5 space-y-3">
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200/80">
                {(['overview', 'objectives', 'notes'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setWatchInfoTab(tab)}
                    className={`flex-1 py-1.5 rounded-md text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                      watchInfoTab === tab
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'overview'
                      ? 'Overview'
                      : tab === 'objectives'
                        ? 'Learning Goals'
                        : 'Reading Notes'}
                  </button>
                ))}
              </div>

              {watchInfoTab === 'overview' && (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <p className="font-extrabold text-slate-800">About This Video</p>
                    <p className="text-slate-600 mt-1 leading-relaxed">
                      {activeItem.description || 'No description provided for this video.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-semibold">Duration: {activeItem.durationLabel}</span>
                  </div>
                </div>
              )}

              {watchInfoTab === 'objectives' && (
                <div className="space-y-1.5 text-xs">
                  <p className="font-extrabold text-slate-800">Unit Learning Goals</p>
                  <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                    {activeItem.learningObjectives || 'No learning objectives listed yet.'}
                  </p>
                </div>
              )}

              {watchInfoTab === 'notes' && (
                <div className="space-y-1.5 text-xs">
                  <p className="font-extrabold text-slate-800">Key Takeaways &amp; Notes</p>
                  <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                    {activeItem.bodyText || 'No transcript or reading notes added yet.'}
                  </p>
                </div>
              )}

              {renderEmbeddedQuiz(activeItem)}
            </div>
          </div>
        </div>

        {/* More Videos in This Unit / Program */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold text-slate-800">
              More Videos ({filtered.length})
            </h4>
            <span className="text-[11px] text-slate-400">Sequential unlock by unit</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((item) => {
              const isSelected = item.id === activeItem.id;
              const thumbUrl = getYouTubeThumbnailUrl(item.videoUrl);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.locked}
                  onClick={() => {
                    if (!item.locked) setSelectedId(item.id);
                  }}
                  className={`rounded-xl border text-left transition-all overflow-hidden flex flex-col justify-between ${
                    item.locked
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                      : isSelected
                        ? 'bg-emerald-50/70 border-emerald-300 cursor-pointer'
                        : 'bg-white border-slate-200/80 hover:border-emerald-200 cursor-pointer'
                  }`}
                >
                  <div className="relative w-full aspect-video bg-slate-900 overflow-hidden">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.title}
                        className={`w-full h-full object-cover ${item.locked ? 'opacity-50 grayscale' : ''}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <PlayCircle className="w-8 h-8 text-emerald-400" />
                      </div>
                    )}
                    <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/70 text-white">
                      Unit {item.unitNumber}
                    </span>
                    <span className="absolute bottom-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-white">
                      {item.durationLabel}
                    </span>
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow-xs">
                      {item.locked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      ) : item.progressStatus === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <PlayCircle className="w-4 h-4 text-blue-600" />
                      )}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-xs font-extrabold text-slate-800 line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-2">
                      {item.description || item.unitTitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. GAMIFIED COMPREHENSION (Aligned with Slide 4 top of 12.pdf)
  if (contentType === 'gamified') {
    const completedCount = filtered.filter((i) => i.progressStatus === 'completed').length;
    const visibleItems = filtered.filter((i) => {
      if (gamifiedFilter === 'completed') return i.progressStatus === 'completed';
      if (gamifiedFilter === 'todo') return i.progressStatus !== 'completed';
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Gamified Comprehension
                </h3>
                <p className="text-[11px] text-slate-500">
                  {completedCount} of {filtered.length} unit activities completed
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200/70">
              {(
                [
                  { id: 'all', label: `All (${filtered.length})` },
                  { id: 'todo', label: `To Do (${filtered.length - completedCount})` },
                  { id: 'completed', label: `Completed (${completedCount})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setGamifiedFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    gamifiedFilter === pill.id
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Activity Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleItems.map((item) => {
              const isSelected = item.id === activeItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.locked}
                  onClick={() => {
                    if (!item.locked) setSelectedId(item.id);
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all space-y-2 ${
                    item.locked
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                      : isSelected
                        ? 'bg-indigo-50/70 border-indigo-300 cursor-pointer'
                        : 'bg-white border-slate-200/80 hover:border-indigo-200 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                      {item.programCode} · Unit {item.unitNumber}
                    </span>
                    {item.locked ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    ) : item.progressStatus === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-indigo-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">{item.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {item.description || item.unitTitle}
                    </p>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500">
                      {item.quizScore !== null ? `Score: ${item.quizScore} / 100` : item.progressStatus}
                    </span>
                    {item.quizScore !== null && (
                      <span className="inline-flex items-center gap-1 text-amber-600">
                        <Award className="w-3.5 h-3.5" />
                        <span>{item.quizScore}%</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Gamified Activity Workspace */}
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-slate-800">
                  Unit {activeItem.unitNumber}: {activeItem.title}
                </h4>
                {activeItem.learningObjectives && (
                  <p className="text-xs text-slate-600 mt-0.5 whitespace-pre-line">
                    {activeItem.learningObjectives}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={activeItem.locked}
                onClick={() => onMarkProgress(activeItem.id, 'completed')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                  activeItem.progressStatus === 'completed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-[#10B981] hover:bg-emerald-600 text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {activeItem.progressStatus === 'completed'
                    ? `Completed${activeItem.quizScore !== null ? ` (Score ${activeItem.quizScore})` : ''}`
                    : 'Mark Activity Complete'}
                </span>
              </button>
            </div>

            {activeItem.pptUrl && (
              <div className="space-y-2">
                {toYouTubeEmbedUrl(activeItem.pptUrl) ? (
                  <EmbeddedMediaPlayer videoUrl={activeItem.pptUrl} title={activeItem.title} />
                ) : (
                  <a
                    href={activeItem.pptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Buka Presentasi (PPT)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {activeItem.bodyText && (
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {activeItem.bodyText}
              </div>
            )}

            {renderEmbeddedQuiz(activeItem)}
          </div>
        </div>
      </div>
    );
  }

  // 3. SMARTBOOK (Aligned with Slide 4 bottom of 12.pdf)
  const isBookmarked = Boolean(bookmarkedIds[activeItem.id]);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              SmartBook — Multimodal Learning
            </h3>
            <p className="text-[11px] text-slate-500">
              {activeItem.programCode} · Unit {activeItem.unitNumber} ({activeItem.unitTitle})
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setBookmarkedIds((prev) => ({ ...prev, [activeItem.id]: !prev[activeItem.id] }))
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              isBookmarked
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isBookmarked ? 'Bookmarked' : 'Add to Bookmark'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Topic Outline Sidebar */}
        <div className="lg:col-span-4 bg-slate-50/80 rounded-xl border border-slate-100 p-3 space-y-2">
          <p className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide px-1">
            Unit Topics ({filtered.length})
          </p>
          <div className="space-y-1.5">
            {filtered.map((item) => {
              const isSelected = item.id === activeItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.locked}
                  onClick={() => {
                    if (!item.locked) setSelectedId(item.id);
                  }}
                  className={`w-full px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                    item.locked
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : isSelected
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer'
                        : 'bg-white text-slate-700 border border-slate-200/70 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <span className="truncate">
                    {item.unitNumber}. {item.title}
                  </span>
                  {item.locked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  ) : item.progressStatus === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right SmartBook Reader */}
        <div className="lg:col-span-8 bg-slate-50/70 rounded-xl border border-slate-100 p-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-800">{activeItem.title}</h4>
            <button
              type="button"
              disabled={activeItem.locked}
              onClick={() => onMarkProgress(activeItem.id, 'completed')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                activeItem.progressStatus === 'completed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-[#10B981] hover:bg-emerald-600 text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {activeItem.progressStatus === 'completed' ? 'Completed' : 'Mark Topic Complete'}
              </span>
            </button>
          </div>

          {/* Sub-tabs: Content / Learning Objectives / Practice */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200/80">
            {(
              [
                { id: 'content', label: 'Content & Media' },
                { id: 'objectives', label: 'Learning Objectives' },
                { id: 'practice', label: 'Quick Practice' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSmartbookTab(tab.id)}
                className={`flex-1 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  smartbookTab === tab.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {smartbookTab === 'content' && (
            <div className="space-y-3">
              {activeItem.videoUrl && (
                <EmbeddedMediaPlayer videoUrl={activeItem.videoUrl} title={activeItem.title} />
              )}
              {activeItem.audioUrl && (
                <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-purple-700">
                    <Headphones className="w-4 h-4" />
                    <span>Audio Narration</span>
                  </div>
                  {isDirectAudioFile(activeItem.audioUrl) ? (
                    <SignedAudio src={activeItem.audioUrl} controls className="w-full" />
                  ) : (
                    <a
                      href={activeItem.audioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:underline"
                    >
                      <span>Open Audio Resource</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {activeItem.bodyText || activeItem.description || 'No reading text provided for this topic yet.'}
              </div>
            </div>
          )}

          {smartbookTab === 'objectives' && (
            <div className="p-3.5 rounded-xl bg-white border border-emerald-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {activeItem.learningObjectives || 'No learning objectives listed for this SmartBook unit yet.'}
            </div>
          )}

          {smartbookTab === 'practice' && (
            <div>
              {activeItem.embeddedQuiz.length > 0 ? (
                renderEmbeddedQuiz(activeItem)
              ) : (
                <div className="p-4 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-500">
                  No quick practice quiz attached to this SmartBook unit yet.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
