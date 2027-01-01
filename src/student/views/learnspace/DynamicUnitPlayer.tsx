import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Headphones,
  Highlighter,
  Layers,
  Lock,
  Maximize2,
  MessageCircleQuestion,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Play,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Square,
  Star,
  StickyNote,
  Sun,
  Trash2,
  Trophy,
  Video,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import { SignedAudio, SignedImage, VideoPlayer } from '../../../components/VideoPlayer';
import {
  GamifiedActivityItem,
  GamifiedQuestionItem,
  SmartBookBlock,
  SmartBookChapter,
  SmartBookTabKey,
  StudentBookAnnotation,
  StudentLearnSpaceUnit,
  StudentProgressPatch,
} from '../../../lib/learnspaceUnitApi';
import {
  ReaderFontScale,
  ReaderPaperTheme,
  VocabHighlightedText,
} from '../../../components/learnspace-editor/VocabHighlightedText';
import { LearnSpaceTab } from '../../models/learnSpaceModel';
import { navigateTo } from '../../../lib/navigate';

function toYouTubeEmbed(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (host.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return url;
      const v = u.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

const SMARTBOOK_TABS: Array<{ key: SmartBookTabKey; label: string }> = [
  { key: 'content', label: 'Content' },
  { key: 'key_points', label: 'Key Points' },
  { key: 'examples', label: 'Examples' },
  { key: 'practice', label: 'Practice' },
  { key: 'reflection', label: 'Reflection' },
];

const FONT_SCALES: ReaderFontScale[] = ['sm', 'base', 'lg', 'xl'];

const READER_PREF_KEY = 'elingway_smartbook_reader_prefs';

function loadReaderPrefs(): {
  theme: ReaderPaperTheme;
  fontScale: ReaderFontScale;
  layout: 'scroll' | 'book';
  tocCollapsed: boolean;
} {
  try {
    const raw = localStorage.getItem(READER_PREF_KEY);
    if (!raw) return { theme: 'light', fontScale: 'base', layout: 'scroll', tocCollapsed: false };
    const parsed = JSON.parse(raw);
    return {
      theme: ['light', 'sepia', 'dark'].includes(parsed?.theme) ? parsed.theme : 'light',
      fontScale: ['sm', 'base', 'lg', 'xl'].includes(parsed?.fontScale) ? parsed.fontScale : 'base',
      layout: parsed?.layout === 'book' ? 'book' : 'scroll',
      tocCollapsed: Boolean(parsed?.tocCollapsed),
    };
  } catch {
    return { theme: 'light', fontScale: 'base', layout: 'scroll', tocCollapsed: false };
  }
}

function extractBlockPlainText(blk: SmartBookBlock): string {
  const parts: string[] = [];
  if (blk.heading) parts.push(blk.heading);
  if (blk.text) parts.push(blk.text.replace(/\*\*/g, '').replace(/\*/g, ''));
  if (blk.caption) parts.push(blk.caption);
  if (blk.question) parts.push(blk.question);
  if (Array.isArray(blk.cards)) {
    for (const c of blk.cards) {
      parts.push(`${c.front}. ${c.back}. ${c.example || ''}`);
    }
  }
  if (Array.isArray(blk.items)) {
    for (const it of blk.items) {
      parts.push(`${it.title}. ${it.content}`);
    }
  }
  if (Array.isArray(blk.rows)) {
    for (const r of blk.rows) {
      if (Array.isArray(r)) parts.push(r.join(', '));
    }
  }
  return parts.filter(Boolean).join('. ');
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function exportChapterCleanPdf(
  unit: StudentLearnSpaceUnit,
  chapter: SmartBookChapter,
  annotations: StudentBookAnnotation[]
) {
  const chapterAnnotations = annotations.filter((a) => a.chapterId === chapter.id);
  const tabSections = SMARTBOOK_TABS.map((t) => {
    const blocks = chapter.tabs?.[t.key] || [];
    if (blocks.length === 0) return '';
    const renderedBlocks = blocks
      .map((blk) => {
        if (blk.type === 'text' || blk.type === 'callout') {
          const boxStyle =
            blk.type === 'callout'
              ? 'background:#f0f9ff;border-left:4px solid #0284c7;padding:12px 14px;border-radius:8px;margin:10px 0;'
              : 'margin:10px 0;';
          return `<div style="${boxStyle}">
            ${blk.heading ? `<h4 style="margin:0 0 6px;font-size:14px;color:#0f172a;">${escapeHtml(blk.heading)}</h4>` : ''}
            <p style="margin:0;white-space:pre-line;font-size:13px;line-height:1.65;color:#334155;">${escapeHtml(
              (blk.text || '').replace(/\*\*/g, '')
            )}</p>
          </div>`;
        }
        if (blk.type === 'table') {
          const ths = (blk.headers || [])
            .map(
              (h) =>
                `<th style="border:1px solid #cbd5e1;padding:7px 10px;background:#f1f5f9;text-align:left;font-size:12px;">${escapeHtml(h)}</th>`
            )
            .join('');
          const trs = (blk.rows || [])
            .map(
              (r) =>
                `<tr>${r
                  .map(
                    (c) =>
                      `<td style="border:1px solid #cbd5e1;padding:7px 10px;font-size:12px;">${escapeHtml(c)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('');
          return `<div style="margin:12px 0;">
            ${blk.heading ? `<h4 style="margin:0 0 6px;font-size:14px;">${escapeHtml(blk.heading)}</h4>` : ''}
            <table style="width:100%;border-collapse:collapse;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
          </div>`;
        }
        if (blk.type === 'flashcards') {
          const cards = (blk.cards || [])
            .map(
              (c) =>
                `<li style="margin-bottom:6px;font-size:12.5px;"><strong>${escapeHtml(c.front)}</strong>: ${escapeHtml(c.back)} ${
                  c.example ? `<em>("${escapeHtml(c.example)}")</em>` : ''
                }</li>`
            )
            .join('');
          return `<div style="margin:10px 0;padding:10px 14px;border:1px solid #e2e8f0;border-radius:8px;">
            <h4 style="margin:0 0 6px;font-size:13.5px;">${escapeHtml(blk.heading || 'Flashcards')}</h4>
            <ul style="margin:0;padding-left:18px;">${cards}</ul>
          </div>`;
        }
        if (blk.type === 'accordion') {
          const items = (blk.items || [])
            .map(
              (it) =>
                `<div style="margin-bottom:8px;"><strong style="font-size:12.5px;">Q: ${escapeHtml(it.title)}</strong><div style="font-size:12.5px;color:#334155;">${escapeHtml(it.content)}</div></div>`
            )
            .join('');
          return `<div style="margin:10px 0;">${
            blk.heading ? `<h4 style="margin:0 0 6px;font-size:13.5px;">${escapeHtml(blk.heading)}</h4>` : ''
          }${items}</div>`;
        }
        if (blk.type === 'inline_quiz') {
          return `<div style="margin:10px 0;padding:10px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12.5px;">
            <strong>Self-Check: ${escapeHtml(blk.question || '')}</strong>
            <ol style="margin:6px 0 0;padding-left:20px;">${(blk.options || [])
              .map((o) => `<li>${escapeHtml(o)}</li>`)
              .join('')}</ol>
          </div>`;
        }
        return '';
      })
      .join('');
    if (!renderedBlocks.trim()) return '';
    return `<section style="margin-top:18px;">
      <h3 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;color:#0f172a;">${escapeHtml(t.label)}</h3>
      ${renderedBlocks}
    </section>`;
  }).join('');

  const vocabHtml =
    unit.vocabulary.length > 0
      ? `<section style="margin-top:22px;padding-top:12px;border-top:2px solid #e2e8f0;">
          <h3 style="font-size:15px;margin:0 0 8px;">Unit Vocabulary Glossary</h3>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6;">
            ${unit.vocabulary
              .map(
                (v) =>
                  `<li><strong>${escapeHtml(v.word)}</strong>: ${escapeHtml(v.definition)} ${
                    v.example ? `<em>("${escapeHtml(v.example)}")</em>` : ''
                  }</li>`
              )
              .join('')}
          </ul>
        </section>`
      : '';

  const chapterReflection = (unit.progress.reflectionAnswers || {})[chapter.id] || '';
  const reflectionHtml = chapterReflection.trim()
    ? `<section style="margin-top:20px;padding:12px 14px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;">
        <h3 style="font-size:14px;margin:0 0 6px;color:#065f46;">Jawaban Refleksi Mahasiswa</h3>
        <p style="margin:0;white-space:pre-line;font-size:12.5px;line-height:1.6;color:#0f172a;">${escapeHtml(
          chapterReflection
        )}</p>
      </section>`
    : '';

  const notesHtml =
    chapterAnnotations.length > 0
      ? `<section style="margin-top:20px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;">
          <h3 style="font-size:14px;margin:0 0 8px;">Catatan &amp; Stabilo Pribadi Mahasiswa</h3>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6;">
            ${chapterAnnotations
              .map(
                (a) =>
                  `<li>"${escapeHtml(a.quote)}"${
                    a.note ? ` (${escapeHtml(a.note)})` : ''
                  }</li>`
              )
              .join('')}
          </ul>
        </section>`
      : '';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(`${chapter.number} ${chapter.title} - SmartBook ELINGWAY`)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 28px auto; padding: 0 20px; color: #0f172a; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div style="border-bottom:3px solid #0da678;padding-bottom:12px;margin-bottom:16px;">
    <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#07805c;letter-spacing:0.06em;">
      ELINGWAY SmartBook Module · ${escapeHtml(unit.programCode)} · ${escapeHtml(unit.courseTitle)}
    </div>
    <h1 style="margin:4px 0;font-size:22px;">Unit ${unit.unitNumber}: ${escapeHtml(unit.unitTitle)}</h1>
    <h2 style="margin:0;font-size:16px;color:#2563eb;">Bab ${escapeHtml(chapter.number)}: ${escapeHtml(chapter.title)}</h2>
  </div>
  ${tabSections}
  ${reflectionHtml}
  ${vocabHtml}
  ${notesHtml}
</body>
</html>`;

  const w = window.open('', '_blank', 'width=860,height=720');
  if (!w) {
    window.print();
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    w.print();
  }, 250);
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) | 0;
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure order differs when length >= 2
  if (arr.length >= 2 && arr.every((v, idx) => v === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

interface DynamicUnitPlayerProps {
  units: StudentLearnSpaceUnit[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
  activeTab: LearnSpaceTab;
  onTabChange: (tab: LearnSpaceTab) => void;
  onSaveProgress: (unitId: string, patch: StudentProgressPatch) => Promise<void>;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  onAskEling?: (prompt: string) => Promise<string>;
}

export const DynamicUnitPlayer: React.FC<DynamicUnitPlayerProps> = ({
  units,
  selectedUnitId,
  onSelectUnit,
  activeTab,
  onTabChange,
  onSaveProgress,
  isFocusMode = false,
  onToggleFocusMode,
  onAskEling,
}) => {
  const unit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) || units[0] || null,
    [units, selectedUnitId]
  );

  // Watch state
  const [videoIdx, setVideoIdx] = useState(0);
  const [watchSubTab, setWatchSubTab] = useState<'overview' | 'takeaways' | 'transcript'>('overview');

  // Gamified runner state
  const [playingAct, setPlayingAct] = useState<GamifiedActivityItem | null>(null);
  const [qCursor, setQCursor] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [accumulatedPoints, setAccumulatedPoints] = useState(0);
  const [questionResolved, setQuestionResolved] = useState(false);
  const [questionEarnedPoints, setQuestionEarnedPoints] = useState(0);
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [isSpeakingDialogue, setIsSpeakingDialogue] = useState(false);

  // Interactive Gamified mechanics state (Matching, Word Order, Fill Blank)
  const [selectedLeftPairIdx, setSelectedLeftPairIdx] = useState<number | null>(null);
  const [matchedPairIndices, setMatchedPairIndices] = useState<number[]>([]);
  const [pairMistakes, setPairMistakes] = useState(0);
  const [wrongRightIdx, setWrongRightIdx] = useState<number | null>(null);
  const [orderedTokenIndices, setOrderedTokenIndices] = useState<number[]>([]);
  const [wordOrderCorrect, setWordOrderCorrect] = useState<boolean | null>(null);
  const [fillBlankInput, setFillBlankInput] = useState('');
  const [fillBlankCorrect, setFillBlankCorrect] = useState<boolean | null>(null);

  // Kotobee SmartBook Reader state
  const initialPrefs = useMemo(() => loadReaderPrefs(), []);
  const [readerTheme, setReaderTheme] = useState<ReaderPaperTheme>(initialPrefs.theme);
  const [fontScale, setFontScale] = useState<ReaderFontScale>(initialPrefs.fontScale);
  const [readerLayout, setReaderLayout] = useState<'scroll' | 'book'>(initialPrefs.layout);
  const [tocCollapsed, setTocCollapsed] = useState<boolean>(initialPrefs.tocCollapsed);
  const [leftSideTab, setLeftSideTab] = useState<'toc' | 'glossary'>('toc');
  const [glossaryFilter, setGlossaryFilter] = useState<string>('');
  const [chapterIdx, setChapterIdx] = useState(0);
  const [bookSubTab, setBookSubTab] = useState<SmartBookTabKey>('content');
  const [bookPageIdx, setBookPageIdx] = useState(0);
  const [inlineQuizAnswers, setInlineQuizAnswers] = useState<Record<string, number>>({});
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});
  const [zoomImage, setZoomImage] = useState<{ url: string; caption?: string } | null>(null);
  const [reflectionDraft, setReflectionDraft] = useState<string>('');
  const [reflectionSaving, setReflectionSaving] = useState<boolean>(false);
  const [reflectionSavedNotice, setReflectionSavedNotice] = useState<boolean>(false);
  const [inlineElingLoading, setInlineElingLoading] = useState<boolean>(false);
  const [inlineElingAnswer, setInlineElingAnswer] = useState<{
    quote: string;
    answer: string;
  } | null>(null);

  // Kotobee In-Book Search
  const [bookSearchOpen, setBookSearchOpen] = useState(false);
  const [appearanceMenuOpen, setAppearanceMenuOpen] = useState(false);
  const [bookSearchQuery, setBookSearchQuery] = useState('');
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);

  // Kotobee Chapter Read-Aloud (TTS)
  const [speakingBlockId, setSpeakingBlockId] = useState<string | null>(null);
  const [ttsRate, setTtsRate] = useState<1 | 0.85>(1);
  const ttsActiveRef = useRef(false);

  // Kotobee Highlights & Personal Notebook
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [notebookScope, setNotebookScope] = useState<'chapter' | 'all'>('chapter');
  const [pendingQuote, setPendingQuote] = useState<string>('');
  const [pendingNote, setPendingNote] = useState<string>('');
  const [pendingColor, setPendingColor] = useState<StudentBookAnnotation['color']>('yellow');
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [editingAnnNote, setEditingAnnNote] = useState<string>('');
  const readerContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        READER_PREF_KEY,
        JSON.stringify({ theme: readerTheme, fontScale, layout: readerLayout, tocCollapsed })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [readerTheme, fontScale, readerLayout, tocCollapsed]);

  const stopSpeech = useCallback(() => {
    ttsActiveRef.current = false;
    setSpeakingBlockId(null);
    setIsSpeakingDialogue(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    const chId = unit?.smartbookChapters[chapterIdx]?.id;
    if (!chId) return;
    setReflectionDraft((unit?.progress.reflectionAnswers || {})[chId] || '');
    setReflectionSavedNotice(false);
  }, [unit?.id, unit?.progress.reflectionAnswers, unit?.smartbookChapters, chapterIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomImage) {
          setZoomImage(null);
          return;
        }
        if (pendingQuote) {
          setPendingQuote('');
          return;
        }
        if (appearanceMenuOpen) {
          setAppearanceMenuOpen(false);
          return;
        }
        if (bookSearchOpen) {
          setBookSearchOpen(false);
          return;
        }
        if (isFocusMode && onToggleFocusMode) {
          onToggleFocusMode();
          return;
        }
      }

      if (activeTab === 'smartbook' && readerLayout === 'book' && !zoomImage) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const curBlocksLen =
          (unit?.smartbookChapters[chapterIdx]?.tabs?.[bookSubTab] || []).length;
        const pagesCount = Math.max(1, Math.ceil(curBlocksLen / 2));
        if (e.key === 'ArrowRight') {
          setBookPageIdx((p) => Math.min(pagesCount - 1, p + 1));
        } else if (e.key === 'ArrowLeft') {
          setBookPageIdx((p) => Math.max(0, p - 1));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    pendingQuote,
    appearanceMenuOpen,
    bookSearchOpen,
    zoomImage,
    isFocusMode,
    onToggleFocusMode,
    activeTab,
    readerLayout,
    unit,
    chapterIdx,
    bookSubTab,
  ]);

  const resetQuestionMechanics = () => {
    setPickedOption(null);
    setQuestionResolved(false);
    setQuestionEarnedPoints(0);
    setSelectedLeftPairIdx(null);
    setMatchedPairIndices([]);
    setPairMistakes(0);
    setWrongRightIdx(null);
    setOrderedTokenIndices([]);
    setWordOrderCorrect(null);
    setFillBlankInput('');
    setFillBlankCorrect(null);
  };

  const startActivity = (act: GamifiedActivityItem) => {
    stopSpeech();
    setPlayingAct(act);
    setQCursor(0);
    setAccumulatedPoints(0);
    setFinishedScore(null);
    resetQuestionMechanics();
  };

  const curVideo = unit?.watchVideos[videoIdx] || unit?.watchVideos[0] || null;
  const curChapter = unit?.smartbookChapters[chapterIdx] || unit?.smartbookChapters[0] || null;
  const allTabBlocks = useMemo(
    () => (curChapter ? curChapter.tabs?.[bookSubTab] || [] : []),
    [curChapter, bookSubTab]
  );

  // Paginated Book View slices 2 blocks per spread page
  const BLOCKS_PER_BOOK_PAGE = 2;
  const totalBookPages = Math.max(1, Math.ceil(allTabBlocks.length / BLOCKS_PER_BOOK_PAGE));
  const visibleBlocks = useMemo(() => {
    if (readerLayout === 'scroll') return allTabBlocks;
    const safePage = Math.min(bookPageIdx, totalBookPages - 1);
    const start = safePage * BLOCKS_PER_BOOK_PAGE;
    return allTabBlocks.slice(start, start + BLOCKS_PER_BOOK_PAGE);
  }, [allTabBlocks, readerLayout, bookPageIdx, totalBookPages]);

  // Full-text In-Book Search across all chapters and tabs
  const searchResults = useMemo(() => {
    const q = bookSearchQuery.trim().toLowerCase();
    if (!unit || q.length < 2) return [];
    const hits: Array<{
      chapterIndex: number;
      chapterLabel: string;
      tab: SmartBookTabKey;
      tabLabel: string;
      blockId: string;
      blockIndex: number;
      snippet: string;
    }> = [];
    unit.smartbookChapters.forEach((ch, cIdx) => {
      SMARTBOOK_TABS.forEach((t) => {
        (ch.tabs?.[t.key] || []).forEach((blk, bIdx) => {
          const plain = extractBlockPlainText(blk);
          const pos = plain.toLowerCase().indexOf(q);
          if (pos !== -1) {
            const start = Math.max(0, pos - 36);
            const end = Math.min(plain.length, pos + q.length + 54);
            const snippet = `${start > 0 ? '...' : ''}${plain.slice(start, end)}${
              end < plain.length ? '...' : ''
            }`;
            hits.push({
              chapterIndex: cIdx,
              chapterLabel: `${ch.number} ${ch.title}`,
              tab: t.key,
              tabLabel: t.label,
              blockId: blk.id,
              blockIndex: bIdx,
              snippet,
            });
          }
        });
      });
    });
    return hits.slice(0, 20);
  }, [unit, bookSearchQuery]);

  // Read-Aloud sequential chapter TTS
  const handleReadChapterAloud = () => {
    if (speakingBlockId) {
      stopSpeech();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const queue = allTabBlocks
      .map((blk) => ({ id: blk.id, text: extractBlockPlainText(blk) }))
      .filter((item) => item.text.trim().length > 0);
    if (queue.length === 0) return;

    window.speechSynthesis.cancel();
    ttsActiveRef.current = true;

    const speakStep = (idx: number) => {
      if (!ttsActiveRef.current || idx >= queue.length) {
        ttsActiveRef.current = false;
        setSpeakingBlockId(null);
        return;
      }
      setSpeakingBlockId(queue[idx].id);
      const u = new SpeechSynthesisUtterance(queue[idx].text);
      u.lang = 'en-US';
      u.rate = ttsRate;
      u.onend = () => speakStep(idx + 1);
      u.onerror = () => {
        ttsActiveRef.current = false;
        setSpeakingBlockId(null);
      };
      window.speechSynthesis.speak(u);
    };
    speakStep(0);
  };

  // Play Gamified Listening Dialogue TTS
  const playListeningScript = (script: string, rate: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeakingDialogue(true);
    const u = new SpeechSynthesisUtterance(script);
    u.lang = 'en-US';
    u.rate = rate;
    u.onend = () => setIsSpeakingDialogue(false);
    u.onerror = () => setIsSpeakingDialogue(false);
    window.speechSynthesis.speak(u);
  };

  // Capture text selection inside SmartBook for Kotobee Highlighter & Notes
  const handleReaderTextSelection = () => {
    if (typeof window === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const selectedText = sel.toString().replace(/\s+/g, ' ').trim();
    if (selectedText.length < 3 || selectedText.length > 450) return;
    if (
      readerContentRef.current &&
      sel.anchorNode &&
      readerContentRef.current.contains(sel.anchorNode)
    ) {
      setPendingQuote(selectedText);
    }
  };

  if (!unit) return null;

  const annotations = unit.progress.annotations || [];
  const curChapterAnnotations = curChapter
    ? annotations.filter((a) => a.chapterId === curChapter.id)
    : [];
  const isChapterBookmarked = curChapter
    ? unit.progress.bookmarkedChapterIds.includes(curChapter.id)
    : false;

  const paperSurfaceClass =
    readerTheme === 'dark'
      ? 'bg-[#0F172A] border-slate-700 text-slate-100'
      : readerTheme === 'sepia'
        ? 'bg-[#FBF5E8] border-[#DFC9A3] text-[#2D2216]'
        : 'bg-white border-slate-200 text-slate-900';

  const subSurfaceClass =
    readerTheme === 'dark'
      ? 'bg-slate-800/90 border-slate-700 text-slate-100'
      : readerTheme === 'sepia'
        ? 'bg-[#F4EAD5] border-[#DFC9A3] text-[#2D2216]'
        : 'bg-slate-50 border-slate-200 text-slate-800';

  const mutedTextClass =
    readerTheme === 'dark'
      ? 'text-slate-400'
      : readerTheme === 'sepia'
        ? 'text-[#6E563A]'
        : 'text-slate-500';

  const adjustFontSize = (delta: -1 | 1) => {
    const idx = FONT_SCALES.indexOf(fontScale);
    const next = FONT_SCALES[Math.max(0, Math.min(FONT_SCALES.length - 1, idx + delta))];
    setFontScale(next);
  };

  const renderGamifiedQuestion = (q: GamifiedQuestionItem) => {
    const qType = q.questionType || 'multiple_choice';

    // 1. MATCHING PAIRS MECHANIC
    if (qType === 'matching' && Array.isArray(q.pairs) && q.pairs.length >= 2) {
      const pairs = q.pairs;
      const rightTiles = deterministicShuffle(
        pairs.map((p, idx) => ({ text: p.right, pairIdx: idx })),
        q.id
      );

      return (
        <div className="space-y-3">
          <p className="text-xs text-violet-700 font-bold">
            Klik 1 kartu di kolom kiri, lalu klik pasangannya yang sesuai di kolom kanan ({matchedPairIndices.length}/{pairs.length} cocok):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              {pairs.map((p, lIdx) => {
                const isMatched = matchedPairIndices.includes(lIdx);
                const isSelected = selectedLeftPairIdx === lIdx;
                return (
                  <button
                    key={`L-${lIdx}`}
                    type="button"
                    disabled={isMatched || questionResolved}
                    onClick={() => {
                      setWrongRightIdx(null);
                      setSelectedLeftPairIdx(isSelected ? null : lIdx);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:cursor-default ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                        : isSelected
                          ? 'bg-violet-100 border-2 border-[#7c5cd6] text-violet-950'
                          : 'bg-white border-slate-200 hover:border-violet-400 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{p.left}</span>
                      {isMatched && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              {rightTiles.map((tile, rRenderIdx) => {
                const isMatched = matchedPairIndices.includes(tile.pairIdx);
                const isWrong = wrongRightIdx === rRenderIdx;
                return (
                  <button
                    key={`R-${rRenderIdx}`}
                    type="button"
                    disabled={isMatched || selectedLeftPairIdx === null || questionResolved}
                    onClick={() => {
                      if (selectedLeftPairIdx === null) return;
                      if (tile.pairIdx === selectedLeftPairIdx) {
                        const nextMatched = [...matchedPairIndices, tile.pairIdx];
                        setMatchedPairIndices(nextMatched);
                        setSelectedLeftPairIdx(null);
                        setWrongRightIdx(null);
                        if (nextMatched.length >= pairs.length) {
                          const earned =
                            pairMistakes === 0 ? 1 : pairMistakes === 1 ? 0.8 : 0.6;
                          setQuestionEarnedPoints(earned);
                          setQuestionResolved(true);
                        }
                      } else {
                        setPairMistakes((m) => m + 1);
                        setWrongRightIdx(rRenderIdx);
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                        : isWrong
                          ? 'bg-rose-50 border-rose-400 text-rose-900'
                          : selectedLeftPairIdx !== null
                            ? 'bg-white border-violet-300 hover:bg-violet-50 text-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>
          </div>
          {wrongRightIdx !== null && (
            <p className="text-[11px] font-bold text-rose-600">
              Pasangan belum tepat. Coba pilih kartu kanan lain yang sesuai!
            </p>
          )}
        </div>
      );
    }

    // 2. WORD ORDER / SENTENCE BUILDER MECHANIC
    if (qType === 'word_order' && (q.sentence || '').trim()) {
      const targetSentence = (q.sentence || '').trim();
      const rawTokens = targetSentence.split(/\s+/).filter(Boolean);
      const scrambled = deterministicShuffle(
        rawTokens.map((word, origIdx) => ({ word, origIdx })),
        q.id
      );

      return (
        <div className="space-y-3">
          {/* Sentence Construction Tray */}
          <div className="min-h-[54px] p-3 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-wrap items-center gap-1.5">
            {orderedTokenIndices.length === 0 ? (
              <span className="text-xs text-slate-400 font-medium">
                Ketuk kepingan kata di bawah secara berurutan untuk menyusun kalimat...
              </span>
            ) : (
              orderedTokenIndices.map((scrIdx, pos) => (
                <button
                  key={`picked-${scrIdx}-${pos}`}
                  type="button"
                  disabled={questionResolved}
                  onClick={() =>
                    setOrderedTokenIndices((prev) => prev.filter((_, i) => i !== pos))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#111C4E] text-white text-xs font-bold cursor-pointer disabled:cursor-default"
                >
                  {scrambled[scrIdx]?.word}
                </button>
              ))
            )}
          </div>

          {/* Scrambled Word Bank */}
          <div className="flex flex-wrap gap-1.5">
            {scrambled.map((tok, scrIdx) => {
              const used = orderedTokenIndices.includes(scrIdx);
              return (
                <button
                  key={`bank-${scrIdx}`}
                  type="button"
                  disabled={used || questionResolved}
                  onClick={() => setOrderedTokenIndices((prev) => [...prev, scrIdx])}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    used
                      ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                      : 'bg-white border-slate-300 hover:border-violet-400 hover:bg-violet-50 text-slate-800'
                  }`}
                >
                  {tok.word}
                </button>
              );
            })}
          </div>

          {!questionResolved && (
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={orderedTokenIndices.length === 0}
                onClick={() => setOrderedTokenIndices([])}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-40"
              >
                Reset Kata
              </button>
              <button
                type="button"
                disabled={orderedTokenIndices.length < scrambled.length}
                onClick={() => {
                  const built = orderedTokenIndices
                    .map((idx) => scrambled[idx]?.word || '')
                    .join(' ')
                    .replace(/\s+([?.!,])/g, '$1')
                    .trim()
                    .toLowerCase();
                  const expected = targetSentence
                    .replace(/\s+([?.!,])/g, '$1')
                    .trim()
                    .toLowerCase();
                  const ok = built === expected;
                  setWordOrderCorrect(ok);
                  setQuestionEarnedPoints(ok ? 1 : 0);
                  setQuestionResolved(true);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#7c5cd6] hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold cursor-pointer"
              >
                Periksa Susunan Kalimat
              </button>
            </div>
          )}

          {questionResolved && wordOrderCorrect === false && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
              Susunan yang benar: <strong className="font-extrabold">{targetSentence}</strong>
            </div>
          )}
        </div>
      );
    }

    // 3. FILL IN THE BLANK MECHANIC
    if (qType === 'fill_blank') {
      const accepted = (
        q.acceptedAnswers && q.acceptedAnswers.length > 0
          ? q.acceptedAnswers
          : [q.options?.[q.answerIndex] || '']
      )
        .map((a) => a.trim())
        .filter(Boolean);

      const submitFillBlank = () => {
        if (!fillBlankInput.trim() || questionResolved) return;
        const clean = fillBlankInput.trim().toLowerCase();
        const ok = accepted.some((ans) => ans.toLowerCase() === clean);
        setFillBlankCorrect(ok);
        setQuestionEarnedPoints(ok ? 1 : 0);
        setQuestionResolved(true);
      };

      return (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              disabled={questionResolved}
              value={fillBlankInput}
              onChange={(e) => setFillBlankInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitFillBlank();
                }
              }}
              placeholder="Ketik kata/frasa bahasa Inggris yang tepat..."
              className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:outline-none ${
                questionResolved
                  ? fillBlankCorrect
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : 'bg-rose-50 border-rose-400 text-rose-900'
                  : 'bg-white border-slate-300 focus:border-violet-500 text-slate-900'
              }`}
            />
            {!questionResolved && (
              <button
                type="button"
                disabled={!fillBlankInput.trim()}
                onClick={submitFillBlank}
                className="px-4 py-2.5 rounded-xl bg-[#7c5cd6] hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold cursor-pointer"
              >
                Periksa Jawaban
              </button>
            )}
          </div>
          {questionResolved && !fillBlankCorrect && accepted[0] && (
            <p className="text-xs text-rose-700 font-semibold">
              Jawaban yang tepat: <strong className="font-extrabold">{accepted.join(' / ')}</strong>
            </p>
          )}
        </div>
      );
    }

    // 4. DEFAULT MULTIPLE CHOICE MECHANIC
    return (
      <div className="space-y-2">
        {q.options.map((opt, oi) => {
          const chosen = pickedOption === oi;
          const isRight = oi === q.answerIndex;
          return (
            <button
              key={oi}
              type="button"
              disabled={questionResolved}
              onClick={() => {
                setPickedOption(oi);
                setQuestionEarnedPoints(isRight ? 1 : 0);
                setQuestionResolved(true);
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border font-semibold transition-colors cursor-pointer ${
                !questionResolved
                  ? 'bg-white border-slate-200 hover:border-violet-400'
                  : isRight
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                    : chosen
                      ? 'bg-rose-50 border-rose-400 text-rose-900'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    );
  };

  const renderKotobeeBlock = (blk: SmartBookBlock) => {
    const matchedVocab = unit.vocabulary.find(
      (v) => v.word.toLowerCase() === (blk.vocabWord || '').toLowerCase()
    );
    const isBeingSpoken = speakingBlockId === blk.id;
    const isSearchFocused = focusedBlockId === blk.id;

    return (
      <div
        key={blk.id}
        className={`rounded-xl transition-all ${
          isBeingSpoken
            ? 'ring-2 ring-[#0da678] p-3 bg-emerald-500/10'
            : isSearchFocused
              ? 'ring-2 ring-amber-400 p-3 bg-amber-500/10'
              : 'space-y-1.5'
        }`}
      >
        {blk.type === 'text' && (
          <div className="space-y-1.5">
            {blk.heading && <h4 className="text-sm sm:text-base font-black">{blk.heading}</h4>}
            <VocabHighlightedText
              text={blk.text || ''}
              vocabulary={unit.vocabulary}
              format={blk.format || 'paragraph'}
              readerTheme={readerTheme}
              fontScale={fontScale}
              studentHighlights={curChapterAnnotations}
              onWordClick={(voc) => {
                void onSaveProgress(unit.id, { vocabWordClicked: voc.word });
              }}
            />
          </div>
        )}

        {blk.type === 'callout' && (
          <div
            className={`p-4 rounded-xl border-l-4 space-y-1.5 ${
              readerTheme === 'dark'
                ? blk.calloutVariant === 'important'
                  ? 'bg-amber-950/50 border-amber-400'
                  : blk.calloutVariant === 'culture'
                    ? 'bg-violet-950/50 border-violet-400'
                    : blk.calloutVariant === 'tip'
                      ? 'bg-emerald-950/50 border-emerald-400'
                      : 'bg-sky-950/50 border-sky-400'
                : blk.calloutVariant === 'important'
                  ? 'bg-amber-50/90 border-amber-500'
                  : blk.calloutVariant === 'culture'
                    ? 'bg-violet-50/90 border-violet-500'
                    : blk.calloutVariant === 'tip'
                      ? 'bg-emerald-50/90 border-emerald-500'
                      : 'bg-sky-50/90 border-sky-600'
            }`}
          >
            {blk.heading && <h4 className="text-xs sm:text-sm font-black">{blk.heading}</h4>}
            <VocabHighlightedText
              text={blk.text || ''}
              vocabulary={unit.vocabulary}
              readerTheme={readerTheme}
              fontScale={fontScale}
              studentHighlights={curChapterAnnotations}
              onWordClick={(voc) => {
                void onSaveProgress(unit.id, { vocabWordClicked: voc.word });
              }}
            />
          </div>
        )}

        {blk.type === 'flashcards' && (
          <div className="space-y-2.5">
            {blk.heading && (
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-black flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#2563eb]" />
                  <span>{blk.heading}</span>
                </h4>
                <span className={`text-[11px] font-semibold ${mutedTextClass}`}>
                  Ketuk kartu untuk membalik
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(blk.cards || []).map((c) => {
                const flipped = Boolean(flippedCardIds[c.id]);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setFlippedCardIds((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
                    }
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer min-h-[108px] flex flex-col justify-between ${
                      flipped
                        ? 'bg-[#111C4E] border-[#111C4E] text-white'
                        : `${subSurfaceClass} hover:border-sky-400`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-70">
                        {flipped ? 'Arti & Contoh' : 'Istilah / Kata Kunci'}
                      </span>
                      <RotateCcw className="w-3.5 h-3.5 opacity-60" />
                    </div>
                    <div className="mt-1.5">
                      <p className={flipped ? 'text-xs font-semibold leading-relaxed' : 'text-sm font-black'}>
                        {flipped ? c.back : c.front}
                      </p>
                      {flipped && c.example && (
                        <p className="text-[11px] italic text-emerald-200 mt-1.5">
                          &ldquo;{c.example}&rdquo;
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {blk.type === 'accordion' && (
          <div className="space-y-2">
            {blk.heading && <h4 className="text-xs sm:text-sm font-black">{blk.heading}</h4>}
            {(blk.items || []).map((it) => (
              <details
                key={it.id}
                className={`group rounded-xl border px-3.5 py-2.5 ${subSurfaceClass}`}
              >
                <summary className="text-xs sm:text-[13px] font-extrabold cursor-pointer flex items-center justify-between gap-2 list-none">
                  <span>{it.title}</span>
                  <ChevronDown className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180 opacity-70" />
                </summary>
                <div className="pt-2 mt-2 border-t border-current/10">
                  <VocabHighlightedText
                    text={it.content}
                    vocabulary={unit.vocabulary}
                    readerTheme={readerTheme}
                    fontScale={fontScale}
                  />
                </div>
              </details>
            ))}
          </div>
        )}

        {blk.type === 'table' && (
          <div className="space-y-2 overflow-x-auto">
            {blk.heading && <h4 className="text-xs sm:text-sm font-black">{blk.heading}</h4>}
            <table
              className={`w-full text-xs sm:text-[13px] border-collapse rounded-xl overflow-hidden border ${
                readerTheme === 'dark'
                  ? 'border-slate-700'
                  : readerTheme === 'sepia'
                    ? 'border-[#DFC9A3]'
                    : 'border-slate-200'
              }`}
            >
              <thead>
                <tr
                  className={
                    readerTheme === 'dark'
                      ? 'bg-slate-800 text-slate-100'
                      : readerTheme === 'sepia'
                        ? 'bg-[#EFE1C6] text-[#2D2216]'
                        : 'bg-slate-100 text-slate-900'
                  }
                >
                  {(blk.headers || []).map((h, hi) => (
                    <th key={hi} className="px-3 py-2 text-left font-extrabold border border-current/15">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(blk.rows || []).map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 border border-current/15">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {blk.type === 'image' && blk.mediaUrl && (
          <figure className="space-y-1.5">
            <div className={`relative group rounded-xl border p-2 text-center ${subSurfaceClass}`}>
              <SignedImage
                src={blk.mediaUrl}
                alt={blk.caption || curChapter?.title || 'SmartBook image'}
                onClick={() => setZoomImage({ url: blk.mediaUrl!, caption: blk.caption })}
                className="max-h-96 w-auto mx-auto rounded-lg object-contain cursor-zoom-in"
              />
              <button
                type="button"
                aria-label="Perbesar gambar"
                onClick={() => setZoomImage({ url: blk.mediaUrl!, caption: blk.caption })}
                className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111C4E]/85 hover:bg-[#111C4E] text-white text-[11px] font-bold cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Perbesar Gambar</span>
              </button>
            </div>
            {blk.caption && (
              <figcaption className={`text-[11px] italic text-center ${mutedTextClass}`}>
                {blk.caption}
              </figcaption>
            )}
          </figure>
        )}

        {blk.type === 'video' && blk.mediaUrl && (
          <div className="space-y-1">
            {toYouTubeEmbed(blk.mediaUrl) ? (
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-900">
                <iframe
                  src={toYouTubeEmbed(blk.mediaUrl)!}
                  title={blk.caption || 'Video'}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <VideoPlayer src={blk.mediaUrl} controls className="w-full aspect-video rounded-xl bg-slate-900" />
            )}
            {blk.caption && <p className={`text-[11px] ${mutedTextClass}`}>{blk.caption}</p>}
          </div>
        )}

        {blk.type === 'audio' && (blk.mediaUrl || blk.text) && (
          <div className={`p-3.5 rounded-xl border space-y-2 ${subSurfaceClass}`}>
            {blk.mediaUrl ? (
              <SignedAudio src={blk.mediaUrl} controls className="w-full" />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Headphones className="w-4 h-4 text-[#0da678]" />
                  <span>Audio Pelafalan / Dialog</span>
                </span>
                <button
                  type="button"
                  onClick={() => playListeningScript(blk.text || '', ttsRate)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0da678] text-white text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Putar Suara</span>
                </button>
              </div>
            )}
            {blk.caption && <p className={`text-[11px] ${mutedTextClass}`}>{blk.caption}</p>}
          </div>
        )}

        {blk.type === 'vocab_popup' && (matchedVocab || blk.vocabWord) && (
          <div
            onClick={() =>
              void onSaveProgress(unit.id, {
                vocabWordClicked: matchedVocab?.word || blk.vocabWord || '',
              })
            }
            className={`p-3.5 rounded-xl border space-y-1 text-xs cursor-pointer ${
              readerTheme === 'dark'
                ? 'bg-sky-950/50 border-sky-700 text-sky-100'
                : 'bg-sky-50 border-sky-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#2563eb]" />
                <span>Kosakata Kunci: {matchedVocab?.word || blk.vocabWord}</span>
              </p>
              <button
                type="button"
                aria-label="Dengarkan pengucapan kosakata"
                onClick={(e) => {
                  e.stopPropagation();
                  playListeningScript(matchedVocab?.word || blk.vocabWord || '', 0.95);
                }}
                className="p-1 rounded-lg hover:bg-sky-200/40 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {matchedVocab && <p>{matchedVocab.definition}</p>}
            {matchedVocab?.example && (
              <p className="opacity-80 italic">&ldquo;{matchedVocab.example}&rdquo;</p>
            )}
            {blk.text && <p className="text-[11px] opacity-80">{blk.text}</p>}
          </div>
        )}

        {blk.type === 'inline_quiz' && (
          <div className={`p-4 rounded-xl border space-y-2 text-xs ${subSurfaceClass}`}>
            <p className="font-extrabold">Cek Pemahaman: {blk.question}</p>
            {(blk.options || []).map((o, oi) => {
              const picked = inlineQuizAnswers[blk.id];
              const isRight = oi === blk.answerIndex;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => setInlineQuizAnswers((p) => ({ ...p, [blk.id]: oi }))}
                  className={`w-full text-left px-3 py-2 rounded-lg border font-medium cursor-pointer ${
                    picked === undefined
                      ? readerTheme === 'dark'
                        ? 'bg-slate-900 border-slate-700 hover:border-sky-400'
                        : 'bg-white border-slate-200 hover:border-sky-400 text-slate-800'
                      : isRight
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                        : picked === oi
                          ? 'bg-rose-100 border-rose-400 text-rose-950'
                          : 'opacity-50 border-slate-300'
                  }`}
                >
                  {o}
                </button>
              );
            })}
            {inlineQuizAnswers[blk.id] !== undefined && blk.feedback && (
              <p className="text-[11px] font-bold text-[#0da678]">{blk.feedback}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Unified Unit Header & Single Sequential Mode Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
              {unit.programCode} · {unit.courseTitle}
            </span>
            {units.length > 1 ? (
              <select
                aria-label="Pilih Unit LearnSpace"
                value={unit.id}
                onChange={(e) => {
                  stopSpeech();
                  onSelectUnit(e.target.value);
                  setVideoIdx(0);
                  setChapterIdx(0);
                  setBookPageIdx(0);
                  setPlayingAct(null);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-black text-slate-900 bg-white cursor-pointer"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unitNumber}: {u.unitTitle}
                  </option>
                ))}
              </select>
            ) : (
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Unit {unit.unitNumber}: {unit.unitTitle}
              </h3>
            )}
          </div>
          <span className="text-[11px] text-slate-500 font-semibold">{unit.cefrLevel}</span>
        </div>

        {/* Unified 4-Step Learning Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onTabChange('watch-explore');
            }}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
              activeTab === 'watch-explore'
                ? 'bg-[#0da678] border-[#0da678] text-white'
                : unit.progress.watchCompleted
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 hover:bg-emerald-50'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <Video className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1. Watch &amp; Explore</span>
            </span>
            {unit.progress.watchCompleted && (
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'watch-explore' ? 'text-white' : 'text-emerald-600'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onTabChange('gamified');
            }}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
              activeTab === 'gamified'
                ? 'bg-[#7c5cd6] border-[#7c5cd6] text-white'
                : unit.locks.gamifiedLocked
                  ? 'bg-slate-50 border-slate-200 text-slate-400'
                  : unit.progress.gamifiedCompleted
                    ? 'bg-violet-50/70 border-violet-200 text-violet-900 hover:bg-violet-50'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {unit.locks.gamifiedLocked ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">2. Gamified</span>
            </span>
            {unit.progress.gamifiedCompleted && (
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'gamified' ? 'text-white' : 'text-violet-600'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onTabChange('smartbook');
            }}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
              activeTab === 'smartbook'
                ? 'bg-[#2563eb] border-[#2563eb] text-white'
                : unit.locks.smartbookLocked
                  ? 'bg-slate-50 border-slate-200 text-slate-400'
                  : unit.progress.smartbookCompleted
                    ? 'bg-sky-50/70 border-sky-200 text-sky-900 hover:bg-sky-50'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {unit.locks.smartbookLocked ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">3. SmartBook</span>
            </span>
            {unit.progress.smartbookCompleted && (
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'smartbook' ? 'text-white' : 'text-sky-600'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            disabled={unit.locks.assessmentLocked}
            onClick={() => {
              stopSpeech();
              navigateTo('assessment');
            }}
            title={unit.locks.assessmentLockReason || 'Buka Assessment Tasks'}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 transition-colors ${
              unit.locks.assessmentLocked
                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100 cursor-pointer'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {unit.locks.assessmentLocked ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span className="truncate">4. Assessment</span>
            </span>
            {!unit.locks.assessmentLocked && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: WATCH & EXPLORE                                               */}
      {/* ===================================================================== */}
      {activeTab === 'watch-explore' && curVideo && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0da678]">
                  {videoIdx === 0 ? 'Main Unit Video' : `Supporting Video #${videoIdx + 1}`} · {curVideo.duration}
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">{curVideo.title}</h3>
              </div>
              {unit.progress.watchedVideoIds.includes(curVideo.id) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sudah Ditonton</span>
                </span>
              )}
            </div>

            {toYouTubeEmbed(curVideo.videoUrl) ? (
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                <iframe
                  src={toYouTubeEmbed(curVideo.videoUrl)!}
                  title={curVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : curVideo.videoUrl ? (
              <VideoPlayer
                src={curVideo.videoUrl}
                poster={curVideo.thumbnail}
                controls
                className="w-full aspect-video rounded-xl bg-slate-900"
              />
            ) : null}

            {/* Subtabs: Overview, Key Takeaways, Interactive Transcript */}
            <div className="flex flex-wrap border-b border-slate-200 gap-2">
              {[
                { id: 'overview' as const, label: 'Overview & Learning Goals' },
                { id: 'takeaways' as const, label: 'Key Takeaways' },
                { id: 'transcript' as const, label: 'Transcript (Klik Kosakata)' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWatchSubTab(t.id)}
                  className={`px-3 py-2 text-xs font-extrabold border-b-2 -mb-px cursor-pointer ${
                    watchSubTab === t.id
                      ? 'border-[#0da678] text-[#0da678]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {watchSubTab === 'overview' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-700 leading-relaxed">{curVideo.overview}</p>
                {unit.objectives.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1">
                    <p className="font-extrabold text-emerald-900">Unit Learning Goals:</p>
                    {unit.objectives.map((o, idx) => (
                      <p key={idx} className="text-emerald-800">
                        • {o}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {watchSubTab === 'takeaways' && (
              <ul className="space-y-2 text-xs text-slate-700">
                {(curVideo.keyTakeaways || [])
                  .filter((k) => k.trim())
                  .map((k, idx) => (
                    <li key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      • {k}
                    </li>
                  ))}
              </ul>
            )}

            {watchSubTab === 'transcript' && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <p className="text-[11px] font-bold text-amber-800">
                  Klik kata ber-highlight kuning untuk membaca definisi &amp; mendengar pengucapannya.
                </p>
                <VocabHighlightedText
                  text={curVideo.transcript}
                  vocabulary={unit.vocabulary}
                  onWordClick={(voc) => {
                    void onSaveProgress(unit.id, { vocabWordClicked: voc.word });
                  }}
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  void onSaveProgress(unit.id, {
                    watchedVideoId: curVideo.id,
                    watchCompleted: videoIdx >= unit.watchVideos.length - 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tandai Video Ini Selesai</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await onSaveProgress(unit.id, {
                    watchedVideoId: curVideo.id,
                    watchCompleted: true,
                  });
                  onTabChange('gamified');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
              >
                <span>Selesaikan Watch &amp; Lanjut ke Gamified</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Supporting Videos Row */}
          {unit.watchVideos.length > 1 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <p className="text-xs font-black text-slate-800">
                Daftar Video dalam Unit {unit.unitNumber} ({unit.watchVideos.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {unit.watchVideos.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVideoIdx(idx)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      videoIdx === idx
                        ? 'bg-emerald-50 border-emerald-400'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#0da678] text-white flex items-center justify-center shrink-0">
                      <Video className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{v.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {idx === 0 ? 'Utama' : 'Pendukung'} · {v.duration}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: GAMIFIED COMPREHENSION                                        */}
      {/* ===================================================================== */}
      {activeTab === 'gamified' && (
        <>
          {unit.locks.gamifiedLocked ? (
            <div className="bg-white rounded-2xl border border-amber-200 p-6 text-center space-y-3">
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                <img
                  src="/image/brand/mascot-pose-01.webp"
                  alt="Maskot Eling"
                  className="w-16 h-16 object-contain"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center">
                  <Lock className="w-3.5 h-3.5" />
                </span>
              </div>
              <h3 className="text-sm font-black text-slate-900">Mode Gamified Masih Terkunci</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">{unit.locks.gamifiedLockReason}</p>
              <button
                type="button"
                onClick={() => onTabChange('watch-explore')}
                className="px-4 py-2 rounded-xl bg-[#0da678] text-white text-xs font-extrabold cursor-pointer"
              >
                Kembali ke Watch &amp; Explore
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-violet-50 border border-violet-100 p-1 flex items-center justify-center shrink-0">
                    <img
                      src="/image/brand/mascot-pose-02.webp"
                      alt="Maskot Eling Gamified"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Gamified Comprehension · Unit {unit.unitNumber}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Selesaikan seluruh {unit.gamifiedActivities.length} aktivitas berurutan untuk membuka SmartBook.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 font-extrabold text-violet-900">
                    Skor Rata-Rata: {unit.progress.gamifiedScore}/100
                  </span>
                  {!unit.locks.smartbookLocked && (
                    <button
                      type="button"
                      onClick={() => onTabChange('smartbook')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#2563eb] text-white font-extrabold cursor-pointer"
                    >
                      Buka SmartBook
                    </button>
                  )}
                </div>
              </div>

              {/* Active Game Runner */}
              {playingAct ? (
                <div className="bg-white rounded-2xl border-2 border-violet-300 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10.5px] font-extrabold uppercase text-violet-700">
                        {playingAct.template.replace(/_/g, ' ')} · 3 Bintang ≥ {playingAct.star3MinScore}
                      </span>
                      <h4 className="text-base font-black text-slate-900">{playingAct.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setPlayingAct(null);
                      }}
                      className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Tutup Aktivitas
                    </button>
                  </div>

                  {finishedScore !== null ? (
                    <div className="p-6 rounded-2xl bg-violet-50 border border-violet-200 text-center space-y-3">
                      <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                      <p className="text-lg font-black text-slate-900">Skor Anda: {finishedScore} / 100</p>
                      <div className="flex justify-center gap-1">
                        {[1, 2, 3].map((st) => {
                          const earned =
                            finishedScore >= playingAct.star3MinScore
                              ? 3
                              : finishedScore >= 70
                                ? 2
                                : finishedScore >= 40
                                  ? 1
                                  : 0;
                          return (
                            <Star
                              key={st}
                              className={`w-6 h-6 ${
                                st <= earned ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => startActivity(playingAct)}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold cursor-pointer"
                        >
                          Main Lagi
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlayingAct(null)}
                          className="px-4 py-2 rounded-xl bg-[#7c5cd6] text-white text-xs font-extrabold cursor-pointer"
                        >
                          Kembali ke Daftar Aktivitas
                        </button>
                      </div>
                    </div>
                  ) : (
                    (() => {
                      const q = playingAct.questions[qCursor];
                      if (!q) return null;
                      return (
                        <div className="space-y-3.5 text-xs">
                          <p className="text-slate-600">{playingAct.instruction}</p>

                          {/* Listening Quest Audio Player */}
                          {(playingAct.audioUrl || (playingAct.audioScript || '').trim()) && (
                            <div className="p-3.5 rounded-xl bg-[#111C4E] text-white space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-extrabold flex items-center gap-1.5 text-emerald-300">
                                  <Headphones className="w-4 h-4" />
                                  <span>Audio Dialog Listening</span>
                                </span>
                                {!playingAct.audioUrl && playingAct.audioScript && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => playListeningScript(playingAct.audioScript!, 1)}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-bold cursor-pointer"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                      <span>Putar Normal (1.0x)</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => playListeningScript(playingAct.audioScript!, 0.8)}
                                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                                    >
                                      Lambat (0.8x)
                                    </button>
                                    {isSpeakingDialogue && (
                                      <button
                                        type="button"
                                        onClick={stopSpeech}
                                        className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
                                      >
                                        Berhenti
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                              {playingAct.audioUrl && (
                                <SignedAudio src={playingAct.audioUrl} controls className="w-full" />
                              )}
                            </div>
                          )}

                          {playingAct.context && (
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                              {playingAct.context}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-extrabold text-slate-900">
                              Soal {qCursor + 1}/{playingAct.questions.length}: {q.prompt}
                            </p>
                            <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[10.5px] font-bold shrink-0">
                              {(q.questionType || 'multiple_choice').replace(/_/g, ' ')}
                            </span>
                          </div>

                          {renderGamifiedQuestion(q)}

                          {questionResolved && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-emerald-900 font-semibold">{q.feedback}</p>
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextTotalPoints = accumulatedPoints + questionEarnedPoints;
                                  if (qCursor + 1 < playingAct.questions.length) {
                                    setAccumulatedPoints(nextTotalPoints);
                                    setQCursor((c) => c + 1);
                                    resetQuestionMechanics();
                                  } else {
                                    const pct = Math.round(
                                      (nextTotalPoints / Math.max(1, playingAct.questions.length)) * 100
                                    );
                                    setFinishedScore(pct);
                                    await onSaveProgress(unit.id, {
                                      activityResult: { activityId: playingAct.id, score: pct },
                                    });
                                  }
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-[#7c5cd6] text-white font-extrabold shrink-0 cursor-pointer"
                              >
                                {qCursor + 1 < playingAct.questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {unit.gamifiedActivities.map((act, idx) => {
                    const saved = unit.progress.activityScores[act.id];
                    const hasAudio = Boolean(act.audioUrl || (act.audioScript || '').trim());
                    return (
                      <div
                        key={act.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-800 text-[10.5px] font-extrabold">
                              #{idx + 1} · {act.template.replace(/_/g, ' ')}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((st) => (
                                <Star
                                  key={st}
                                  className={`w-3.5 h-3.5 ${
                                    st <= (saved?.stars || 0)
                                      ? 'text-amber-500 fill-amber-400'
                                      : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <h4 className="text-sm font-black text-slate-900">{act.title}</h4>
                          <p className="text-xs text-slate-500 leading-relaxed">{act.instruction}</p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-600">
                            {saved ? `Best: ${saved.score}/100` : `${act.questions.length} Soal`}
                            {hasAudio ? ' · Audio' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => startActivity(act)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#7c5cd6] hover:bg-violet-700 text-white text-xs font-extrabold cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>{saved ? 'Main Lagi' : 'Mainkan'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODE 3: SMARTBOOK (FULL KOTOBEE INTERACTIVE READER)                   */}
      {/* ===================================================================== */}
      {activeTab === 'smartbook' && (
        <>
          {unit.locks.smartbookLocked ? (
            <div className="bg-white rounded-2xl border border-amber-200 p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-slate-900">SmartBook Masih Terkunci</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">{unit.locks.smartbookLockReason}</p>
              <button
                type="button"
                onClick={() => onTabChange('gamified')}
                className="px-4 py-2 rounded-xl bg-[#7c5cd6] text-white text-xs font-extrabold cursor-pointer"
              >
                Selesaikan Gamified Comprehension
              </button>
            </div>
          ) : (
            curChapter && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left TOC & Unit Glossary Panel (3 cols when expanded) */}
                {!tocCollapsed && (
                  <div className="lg:col-span-3 space-y-3">
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
                      {/* Chapter Reading Progress Bar */}
                      {(() => {
                        const readSet = new Set(unit.progress.readChapterIds || []);
                        const readCount = unit.progress.smartbookCompleted
                          ? unit.smartbookChapters.length
                          : unit.smartbookChapters.filter((c) => readSet.has(c.id)).length;
                        const totalCh = Math.max(1, unit.smartbookChapters.length);
                        const pct = Math.round((readCount / totalCh) * 100);
                        return (
                          <div className="space-y-1 px-0.5">
                            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-700">
                              <span>Progres Baca Buku</span>
                              <span className="text-[#0da678]">
                                {readCount}/{totalCh} Bab ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-[#0da678] rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })()}

                      {/* Switcher: Daftar Bab vs Glosarium Unit */}
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 text-xs font-extrabold">
                        <button
                          type="button"
                          onClick={() => setLeftSideTab('toc')}
                          className={`py-1.5 rounded-lg cursor-pointer ${
                            leftSideTab === 'toc'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Daftar Bab
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeftSideTab('glossary')}
                          className={`py-1.5 rounded-lg cursor-pointer ${
                            leftSideTab === 'glossary'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Glosarium ({unit.vocabulary.length})
                        </button>
                      </div>

                      {leftSideTab === 'toc' ? (
                        <div className="space-y-1">
                          {unit.smartbookChapters.map((ch, idx) => {
                            const active = chapterIdx === idx;
                            const bmk = unit.progress.bookmarkedChapterIds.includes(ch.id);
                            const isChRead =
                              unit.progress.smartbookCompleted ||
                              (unit.progress.readChapterIds || []).includes(ch.id);
                            const chNoteCount = annotations.filter((a) => a.chapterId === ch.id).length;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => {
                                  stopSpeech();
                                  setChapterIdx(idx);
                                  setBookPageIdx(0);
                                  setFocusedBlockId(null);
                                }}
                                className={`w-full px-2.5 py-2 rounded-xl text-xs text-left flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? 'bg-sky-50 border border-sky-300 text-sky-950 font-extrabold'
                                    : 'text-slate-700 hover:bg-slate-50 font-semibold'
                                }`}
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  {isChRead ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0da678] shrink-0" />
                                  ) : (
                                    <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {ch.number} {ch.title}
                                  </span>
                                </span>
                                <span className="flex items-center gap-1 shrink-0">
                                  {chNoteCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                                      {chNoteCount}
                                    </span>
                                  )}
                                  {bmk && (
                                    <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={glossaryFilter}
                            onChange={(e) => setGlossaryFilter(e.target.value)}
                            placeholder="Filter kosakata..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-sky-500"
                          />
                          <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                            {unit.vocabulary
                              .filter(
                                (v) =>
                                  !glossaryFilter.trim() ||
                                  v.word.toLowerCase().includes(glossaryFilter.trim().toLowerCase()) ||
                                  v.definition
                                    .toLowerCase()
                                    .includes(glossaryFilter.trim().toLowerCase())
                              )
                              .map((voc) => (
                                <div
                                  key={voc.id}
                                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-black text-slate-900">{voc.word}</span>
                                    <button
                                      type="button"
                                      aria-label={`Ucapkan ${voc.word}`}
                                      onClick={() => {
                                        playListeningScript(voc.word, 0.95);
                                        void onSaveProgress(unit.id, { vocabWordClicked: voc.word });
                                      }}
                                      className="p-1 rounded-md hover:bg-sky-100 text-sky-700 cursor-pointer"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <p className="text-[11px] text-slate-700 leading-snug">
                                    {voc.definition}
                                  </p>
                                  {voc.example && (
                                    <p className="text-[10.5px] text-slate-500 italic">
                                      &ldquo;{voc.example}&rdquo;
                                    </p>
                                  )}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Quick Highlighter Tip Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-1.5 text-xs">
                      <p className="font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Highlighter className="w-3.5 h-3.5 text-amber-600" />
                        <span>Stabilo, Catatan &amp; Tanya AI</span>
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Blok kalimat mana pun di dalam bab untuk memberi stabilo 4 warna, menulis catatan pribadi, atau menanyakan maknanya langsung ke Meet Eling AI.
                      </p>
                    </div>
                  </div>
                )}

                {/* Center Kotobee SmartBook Reader (9 cols or 12 cols when TOC collapsed) */}
                <div
                  className={`${
                    tocCollapsed ? 'lg:col-span-12' : 'lg:col-span-9'
                  } rounded-2xl border p-4 sm:p-6 space-y-4 transition-colors ${paperSurfaceClass}`}
                >
                  {/* Row 1: Chapter Header + Kotobee Reader Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/10">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title={tocCollapsed ? 'Tampilkan Daftar Bab' : 'Sembunyikan Daftar Bab'}
                        aria-label={tocCollapsed ? 'Tampilkan Daftar Bab' : 'Sembunyikan Daftar Bab'}
                        onClick={() => setTocCollapsed((c) => !c)}
                        className="p-1.5 rounded-lg border border-current/20 hover:bg-current/5 cursor-pointer"
                      >
                        {tocCollapsed ? (
                          <PanelLeftOpen className="w-4 h-4" />
                        ) : (
                          <PanelLeftClose className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Bab sebelumnya"
                        disabled={chapterIdx <= 0}
                        onClick={() => {
                          stopSpeech();
                          setChapterIdx((i) => Math.max(0, i - 1));
                          setBookPageIdx(0);
                        }}
                        className="p-1.5 rounded-lg border border-current/20 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Bab berikutnya"
                        disabled={chapterIdx >= unit.smartbookChapters.length - 1}
                        onClick={() => {
                          stopSpeech();
                          setChapterIdx((i) => Math.min(unit.smartbookChapters.length - 1, i + 1));
                          setBookPageIdx(0);
                        }}
                        className="p-1.5 rounded-lg border border-current/20 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <h3 className="text-base font-black ml-1">
                        {curChapter.number} {curChapter.title}
                      </h3>
                    </div>

                    {/* Decluttered Kotobee Reader Toolbar (Progressive Disclosure) */}
                    <div className="relative flex flex-wrap items-center gap-1.5 text-xs">
                      {/* 1. Read-Aloud TTS */}
                      <button
                        type="button"
                        onClick={handleReadChapterAloud}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
                          speakingBlockId
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'border-current/20 hover:bg-current/5'
                        }`}
                      >
                        {speakingBlockId ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[#0da678]" />
                            <span>Dengarkan</span>
                          </>
                        )}
                      </button>

                      {/* 2. Aa Tampilan Popover Button (Font Size, Paper Theme, Scroll vs Book, TTS Speed) */}
                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={appearanceMenuOpen}
                          onClick={() => setAppearanceMenuOpen((o) => !o)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-extrabold cursor-pointer ${
                            appearanceMenuOpen
                              ? 'bg-[#2563eb] border-[#2563eb] text-white'
                              : 'border-current/20 hover:bg-current/5'
                          }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Aa Tampilan</span>
                        </button>

                        {appearanceMenuOpen && (
                          <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-xl p-3.5 z-40 space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-black text-slate-900">Pengaturan Baca</span>
                              <button
                                type="button"
                                aria-label="Tutup pengaturan tampilan"
                                onClick={() => setAppearanceMenuOpen(false)}
                                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Font Scale */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-600">Ukuran Teks</span>
                              <div className="inline-flex items-center rounded-xl border border-slate-200 overflow-hidden">
                                <button
                                  type="button"
                                  disabled={fontScale === 'sm'}
                                  onClick={() => adjustFontSize(-1)}
                                  className="px-3 py-1.5 font-extrabold hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                >
                                  A-
                                </button>
                                <span className="px-2.5 py-1.5 text-[11px] font-bold bg-slate-50 border-x border-slate-200 uppercase">
                                  {fontScale}
                                </span>
                                <button
                                  type="button"
                                  disabled={fontScale === 'xl'}
                                  onClick={() => adjustFontSize(1)}
                                  className="px-3 py-1.5 font-extrabold hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                                >
                                  A+
                                </button>
                              </div>
                            </div>

                            {/* Paper Theme */}
                            <div className="space-y-1">
                              <span className="block text-[11px] font-bold text-slate-600">Warna Kertas</span>
                              <div className="grid grid-cols-3 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setReaderTheme('light')}
                                  className={`py-1.5 rounded-xl border font-bold cursor-pointer flex items-center justify-center gap-1 ${
                                    readerTheme === 'light'
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-white text-slate-800 border-slate-200'
                                  }`}
                                >
                                  <Sun className="w-3 h-3" />
                                  <span>Putih</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReaderTheme('sepia')}
                                  className={`py-1.5 rounded-xl border font-bold cursor-pointer ${
                                    readerTheme === 'sepia'
                                      ? 'bg-[#6E563A] text-white border-[#6E563A]'
                                      : 'bg-[#FBF5E8] text-[#2D2216] border-[#DFC9A3]'
                                  }`}
                                >
                                  Sepia
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReaderTheme('dark')}
                                  className={`py-1.5 rounded-xl border font-bold cursor-pointer flex items-center justify-center gap-1 ${
                                    readerTheme === 'dark'
                                      ? 'bg-sky-500 text-slate-950 border-sky-500'
                                      : 'bg-slate-900 text-slate-100 border-slate-800'
                                  }`}
                                >
                                  <Moon className="w-3 h-3" />
                                  <span>Malam</span>
                                </button>
                              </div>
                            </div>

                            {/* Layout Mode */}
                            <div className="space-y-1">
                              <span className="block text-[11px] font-bold text-slate-600">Mode Halaman</span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReaderLayout('scroll');
                                    setBookPageIdx(0);
                                  }}
                                  className={`py-1.5 rounded-xl border font-bold cursor-pointer ${
                                    readerLayout === 'scroll'
                                      ? 'bg-[#0da678] text-white border-[#0da678]'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  Gulir Vertikal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReaderLayout('book');
                                    setBookPageIdx(0);
                                  }}
                                  className={`py-1.5 rounded-xl border font-bold cursor-pointer ${
                                    readerLayout === 'book'
                                      ? 'bg-[#0da678] text-white border-[#0da678]'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  Halaman Buku
                                </button>
                              </div>
                            </div>

                            {/* TTS Speed */}
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <span className="text-[11px] font-bold text-slate-600">Kecepatan Suara</span>
                              <div className="inline-flex gap-1">
                                {[0.85, 1].map((spd) => (
                                  <button
                                    key={spd}
                                    type="button"
                                    onClick={() => setTtsRate(spd as 1 | 0.85)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                      ttsRate === spd
                                        ? 'bg-[#111C4E] text-white'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {spd === 1 ? 'Normal (1x)' : 'Lambat (0.85x)'}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 3. Search */}
                      <button
                        type="button"
                        aria-label="Cari kata di dalam buku"
                        onClick={() => setBookSearchOpen((o) => !o)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-bold cursor-pointer ${
                          bookSearchOpen
                            ? 'bg-[#2563eb] border-[#2563eb] text-white'
                            : 'border-current/20 hover:bg-current/5'
                        }`}
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Cari</span>
                      </button>

                      {/* 4. Notes & Bookmark */}
                      <button
                        type="button"
                        onClick={() => setNotebookOpen((o) => !o)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-bold cursor-pointer ${
                          notebookOpen
                            ? 'bg-amber-500 border-amber-500 text-slate-950'
                            : 'border-current/20 hover:bg-current/5'
                        }`}
                      >
                        <StickyNote className="w-3.5 h-3.5" />
                        <span>Catatan ({annotations.length})</span>
                      </button>

                      <button
                        type="button"
                        title={isChapterBookmarked ? 'Bab tersimpan di Bookmark' : 'Tandai Bookmark Bab'}
                        aria-label="Tandai Bookmark Bab"
                        onClick={() =>
                          void onSaveProgress(unit.id, { toggleBookmarkChapterId: curChapter.id })
                        }
                        className={`p-1.5 rounded-xl border cursor-pointer ${
                          isChapterBookmarked
                            ? 'bg-amber-100 border-amber-400 text-amber-900'
                            : 'border-current/20 hover:bg-current/5'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isChapterBookmarked ? 'fill-amber-500 text-amber-600' : ''}`}
                        />
                      </button>

                      {/* 5. Focus & PDF */}
                      {onToggleFocusMode && (
                        <button
                          type="button"
                          title={isFocusMode ? 'Keluar Mode Fokus' : 'Mode Fokus Lebar'}
                          onClick={onToggleFocusMode}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-bold cursor-pointer ${
                            isFocusMode
                              ? 'bg-[#111C4E] border-[#111C4E] text-white'
                              : 'border-current/20 hover:bg-current/5'
                          }`}
                        >
                          {isFocusMode ? (
                            <>
                              <Minimize2 className="w-3.5 h-3.5" />
                              <span>Normal</span>
                            </>
                          ) : (
                            <>
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>Fokus</span>
                            </>
                          )}
                        </button>
                      )}

                      {unit.accessConfig?.allowPdfExport !== false && (
                        <button
                          type="button"
                          title="Cetak atau simpan PDF Bab ini"
                          onClick={() => exportChapterCleanPdf(unit, curChapter, annotations)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-current/20 font-bold hover:bg-current/5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible In-Book Search Panel */}
                  {bookSearchOpen && (
                    <div className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${subSurfaceClass}`}>
                      <div className="flex items-center gap-2">
                        <Search className="w-4 h-4 opacity-60 shrink-0" />
                        <input
                          type="text"
                          autoFocus
                          value={bookSearchQuery}
                          onChange={(e) => setBookSearchQuery(e.target.value)}
                          placeholder="Ketik kata atau kalimat untuk mencari di seluruh bab SmartBook..."
                          className="flex-1 bg-transparent focus:outline-none font-semibold"
                        />
                        <button
                          type="button"
                          aria-label="Tutup pencarian buku"
                          onClick={() => {
                            setBookSearchOpen(false);
                            setBookSearchQuery('');
                          }}
                          className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {bookSearchQuery.trim().length >= 2 && (
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pt-1 border-t border-current/10">
                          {searchResults.length === 0 ? (
                            <p className={`text-[11px] ${mutedTextClass}`}>
                              Tidak ditemukan kecocokan untuk &ldquo;{bookSearchQuery}&rdquo; di unit ini.
                            </p>
                          ) : (
                            searchResults.map((hit, hi) => (
                              <button
                                key={`${hit.blockId}-${hi}`}
                                type="button"
                                onClick={() => {
                                  setChapterIdx(hit.chapterIndex);
                                  setBookSubTab(hit.tab);
                                  setBookPageIdx(Math.floor(hit.blockIndex / BLOCKS_PER_BOOK_PAGE));
                                  setFocusedBlockId(hit.blockId);
                                  setBookSearchOpen(false);
                                }}
                                className="w-full text-left p-2 rounded-lg hover:bg-current/10 transition-colors cursor-pointer space-y-0.5"
                              >
                                <p className="text-[10.5px] font-extrabold text-[#0da678]">
                                  Bab {hit.chapterLabel} · {hit.tabLabel}
                                </p>
                                <p className="text-xs truncate">{hit.snippet}</p>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Collapsible Personal Notebook (Highlights & Notes) */}
                  {notebookOpen && (
                    <div className={`p-4 rounded-xl border space-y-3 text-xs ${subSurfaceClass}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StickyNote className="w-4 h-4 text-amber-500" />
                          <span className="font-black">Buku Catatan &amp; Stabilo Saya</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNotebookScope('chapter')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              notebookScope === 'chapter'
                                ? 'bg-[#111C4E] text-white'
                                : 'border border-current/20'
                            }`}
                          >
                            Bab Ini ({curChapterAnnotations.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setNotebookScope('all')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              notebookScope === 'all'
                                ? 'bg-[#111C4E] text-white'
                                : 'border border-current/20'
                            }`}
                          >
                            Semua Bab ({annotations.length})
                          </button>
                          <button
                            type="button"
                            aria-label="Tutup panel catatan"
                            onClick={() => setNotebookOpen(false)}
                            className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {(notebookScope === 'chapter' ? curChapterAnnotations : annotations).length === 0 ? (
                        <p className={`text-[11px] ${mutedTextClass}`}>
                          Belum ada stabilo atau catatan tersimpan. Blok kalimat pada isi bacaan di bawah untuk menandai bagian penting.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {(notebookScope === 'chapter' ? curChapterAnnotations : annotations).map((ann) => {
                            const targetChIdx = unit.smartbookChapters.findIndex(
                              (c) => c.id === ann.chapterId
                            );
                            const targetCh = unit.smartbookChapters[targetChIdx];
                            const isEditing = editingAnnId === ann.id;
                            return (
                              <div
                                key={ann.id}
                                className="p-3 rounded-xl border border-current/15 bg-current/[0.03] space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (targetChIdx >= 0) setChapterIdx(targetChIdx);
                                      setBookSubTab(ann.tab || 'content');
                                      setBookPageIdx(0);
                                    }}
                                    className="text-[10.5px] font-extrabold text-[#2563eb] hover:underline cursor-pointer"
                                  >
                                    {targetCh ? `Bab ${targetCh.number} ${targetCh.title}` : 'Bab'} · {ann.tab}
                                  </button>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAnnId(isEditing ? null : ann.id);
                                        setEditingAnnNote(ann.note || '');
                                      }}
                                      className="text-[10.5px] font-bold hover:underline cursor-pointer"
                                    >
                                      {isEditing ? 'Batal' : 'Edit Catatan'}
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Hapus stabilo dan catatan"
                                      onClick={() =>
                                        void onSaveProgress(unit.id, { deleteAnnotationId: ann.id })
                                      }
                                      className="text-rose-500 hover:text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                                <p className="italic font-medium">&ldquo;{ann.quote}&rdquo;</p>
                                {isEditing ? (
                                  <div className="flex items-center gap-1.5 pt-1">
                                    <input
                                      type="text"
                                      value={editingAnnNote}
                                      onChange={(e) => setEditingAnnNote(e.target.value)}
                                      placeholder="Tulis catatan..."
                                      className="flex-1 px-2.5 py-1 rounded-lg border border-current/25 bg-transparent text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onSaveProgress(unit.id, {
                                          updateAnnotation: { id: ann.id, note: editingAnnNote },
                                        });
                                        setEditingAnnId(null);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-[#0da678] text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Simpan
                                    </button>
                                  </div>
                                ) : (
                                  ann.note && (
                                    <p className="text-[11.5px] font-bold text-[#0da678]">
                                      Catatan: {ann.note}
                                    </p>
                                  )
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Floating Viewport-Anchored Dock for Text Highlighting & Meet Eling AI */}
                  {(pendingQuote || inlineElingAnswer) && (
                    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[88] w-[calc(100%-1.5rem)] max-w-2xl space-y-2">
                      {inlineElingAnswer && (
                        <div className="p-3.5 rounded-2xl bg-white border-2 border-sky-300 text-slate-800 shadow-2xl space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-[#2563eb] flex items-center gap-1.5">
                              <MessageCircleQuestion className="w-4 h-4" />
                              <span>Penjelasan Meet Eling AI</span>
                            </span>
                            <button
                              type="button"
                              aria-label="Tutup penjelasan Eling"
                              onClick={() => setInlineElingAnswer(null)}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="italic text-slate-500 line-clamp-1">
                            &ldquo;{inlineElingAnswer.quote}&rdquo;
                          </p>
                          <p className="leading-relaxed whitespace-pre-line font-medium max-h-40 overflow-y-auto">
                            {inlineElingLoading
                              ? 'Meet Eling sedang menganalisis kalimat ini untuk Anda...'
                              : inlineElingAnswer.answer}
                          </p>
                        </div>
                      )}

                      {pendingQuote && (
                        <div className="p-3.5 rounded-2xl bg-[#111C4E] text-white border border-slate-700 shadow-2xl space-y-2.5 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <p className="italic text-slate-200 line-clamp-1">
                              &ldquo;{pendingQuote}&rdquo;
                            </p>
                            <button
                              type="button"
                              aria-label="Tutup bar stabilo"
                              onClick={() => {
                                setPendingQuote('');
                                setPendingNote('');
                              }}
                              className="p-0.5 text-slate-300 hover:text-white cursor-pointer shrink-0"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-300 mr-0.5">Stabilo:</span>
                            {(
                              [
                                { id: 'yellow', label: 'Kuning', cls: 'bg-yellow-300 text-slate-950' },
                                { id: 'green', label: 'Hijau', cls: 'bg-emerald-300 text-slate-950' },
                                { id: 'sky', label: 'Biru', cls: 'bg-sky-300 text-slate-950' },
                                { id: 'pink', label: 'Pink', cls: 'bg-pink-300 text-slate-950' },
                              ] as const
                            ).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setPendingColor(c.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${c.cls} ${
                                  pendingColor === c.id ? 'ring-2 ring-white' : 'opacity-80'
                                }`}
                              >
                                {c.label}
                              </button>
                            ))}

                            <button
                              type="button"
                              onClick={() => playListeningScript(pendingQuote, ttsRate)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer ml-auto"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>Suara</span>
                            </button>

                            {onAskEling && (
                              <button
                                type="button"
                                disabled={inlineElingLoading}
                                onClick={async () => {
                                  const quoteCopy = pendingQuote;
                                  setInlineElingLoading(true);
                                  setInlineElingAnswer({ quote: quoteCopy, answer: '' });
                                  const ans = await onAskEling(
                                    `Jelaskan arti, kosakata penting, dan tata bahasa kalimat bahasa Inggris ini secara singkat dan ramah: "${quoteCopy}"`
                                  );
                                  setInlineElingAnswer({ quote: quoteCopy, answer: ans });
                                  setInlineElingLoading(false);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563eb] hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-60"
                              >
                                <MessageCircleQuestion className="w-3 h-3" />
                                <span>{inlineElingLoading ? 'Bertanya...' : 'Tanya Eling AI'}</span>
                              </button>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={pendingNote}
                              onChange={(e) => setPendingNote(e.target.value)}
                              placeholder="Tulis catatan pribadi (opsional)..."
                              className="flex-1 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-300 focus:outline-none focus:border-emerald-400"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await onSaveProgress(unit.id, {
                                  addAnnotation: {
                                    chapterId: curChapter.id,
                                    tab: bookSubTab,
                                    quote: pendingQuote,
                                    note: pendingNote,
                                    color: pendingColor,
                                  },
                                });
                                setPendingQuote('');
                                setPendingNote('');
                                if (typeof window !== 'undefined') {
                                  window.getSelection()?.removeAllRanges();
                                }
                              }}
                              className="px-4 py-1.5 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
                            >
                              Simpan Stabilo
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 5 SmartBook Subtabs */}
                  <div className="flex flex-wrap border-b border-current/15 gap-1">
                    {SMARTBOOK_TABS.map((t) => {
                      const count = (curChapter.tabs?.[t.key] || []).length;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            setBookSubTab(t.key);
                            setBookPageIdx(0);
                            setFocusedBlockId(null);
                          }}
                          className={`px-3 py-2 text-xs font-extrabold border-b-2 -mb-px cursor-pointer ${
                            bookSubTab === t.key
                              ? readerTheme === 'dark'
                                ? 'border-sky-400 text-sky-300'
                                : 'border-[#2563eb] text-[#2563eb]'
                              : `${mutedTextClass} border-transparent hover:opacity-100`
                          }`}
                        >
                          {t.label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Blocks Renderer (Scroll Mode or Kotobee Paginated Book Spread) */}
                  <div
                    ref={readerContentRef}
                    onMouseUp={handleReaderTextSelection}
                    className={
                      readerLayout === 'book'
                        ? `rounded-2xl border-2 p-5 sm:p-7 min-h-[340px] flex flex-col justify-between gap-6 ${
                            readerTheme === 'dark'
                              ? 'border-slate-700 bg-slate-900/70'
                              : readerTheme === 'sepia'
                                ? 'border-[#D5BC90] bg-[#FDF9F0] shadow-inner'
                                : 'border-slate-200 bg-slate-50/40 shadow-inner'
                          }`
                        : 'space-y-4 max-w-3xl'
                    }
                  >
                    <div className="space-y-5">
                      {visibleBlocks.length === 0 ? (
                        <p className={`text-xs py-4 ${mutedTextClass}`}>
                          Belum ada konten pada subtab ini. Pilih subtab lainnya di atas.
                        </p>
                      ) : (
                        visibleBlocks.map((blk) => renderKotobeeBlock(blk))
                      )}

                      {/* Interactive Student Reflection Journal on Reflection Tab */}
                      {bookSubTab === 'reflection' && (
                        <div className={`p-4 rounded-xl border space-y-2.5 text-xs ${subSurfaceClass}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-black flex items-center gap-1.5">
                              <PenLine className="w-4 h-4 text-[#0da678]" />
                              <span>Lembar Jawaban Refleksi Saya · Bab {curChapter.number}</span>
                            </span>
                            {(reflectionSavedNotice ||
                              Boolean((unit.progress.reflectionAnswers || {})[curChapter.id])) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0da678]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Tersimpan di Akun Anda</span>
                              </span>
                            )}
                          </div>
                          <textarea
                            rows={4}
                            value={reflectionDraft}
                            onChange={(e) => {
                              setReflectionDraft(e.target.value);
                              setReflectionSavedNotice(false);
                            }}
                            placeholder="Ketik jawaban refleksi bahasa Inggris Anda di sini..."
                            className={`w-full p-3 rounded-xl border text-xs leading-relaxed focus:outline-none focus:border-[#0da678] ${
                              readerTheme === 'dark'
                                ? 'bg-slate-900 border-slate-700 text-slate-100'
                                : 'bg-white border-slate-200 text-slate-900'
                            }`}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`text-[11px] ${mutedTextClass}`}>
                              {
                                reflectionDraft
                                  .trim()
                                  .split(/\s+/)
                                  .filter(Boolean).length
                              }{' '}
                              kata ditulis
                            </span>
                            <button
                              type="button"
                              disabled={reflectionSaving}
                              onClick={async () => {
                                setReflectionSaving(true);
                                await onSaveProgress(unit.id, {
                                  saveReflection: {
                                    chapterId: curChapter.id,
                                    answer: reflectionDraft,
                                  },
                                  markChapterReadId: curChapter.id,
                                });
                                setReflectionSaving(false);
                                setReflectionSavedNotice(true);
                              }}
                              className="px-4 py-1.5 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                            >
                              {reflectionSaving ? 'Menyimpan...' : 'Simpan Jawaban Refleksi'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {readerLayout === 'book' && allTabBlocks.length > 0 && (
                      <div className="pt-4 border-t border-current/10 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          disabled={bookPageIdx <= 0}
                          onClick={() => setBookPageIdx((p) => Math.max(0, p - 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-current/20 font-bold disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Hal. Sebelumnya</span>
                        </button>
                        <span className={`font-extrabold ${mutedTextClass}`}>
                          Halaman {Math.min(bookPageIdx + 1, totalBookPages)} dari {totalBookPages}
                        </span>
                        <button
                          type="button"
                          disabled={bookPageIdx + 1 >= totalBookPages}
                          onClick={() =>
                            setBookPageIdx((p) => Math.min(totalBookPages - 1, p + 1))
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-current/20 font-bold disabled:opacity-35 cursor-pointer"
                        >
                          <span>Hal. Berikutnya</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Complete SmartBook & Unlock Assessment Footer */}
                  <div className="pt-3 border-t border-current/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs ${mutedTextClass}`}>
                        Bab {chapterIdx + 1} dari {unit.smartbookChapters.length}
                      </span>
                      {!(
                        unit.progress.smartbookCompleted ||
                        (unit.progress.readChapterIds || []).includes(curChapter.id)
                      ) && (
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveProgress(unit.id, { markChapterReadId: curChapter.id })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-current/20 text-[11px] font-bold hover:bg-current/5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0da678]" />
                          <span>Tandai Bab Ini Selesai</span>
                        </button>
                      )}
                    </div>
                    {chapterIdx + 1 < unit.smartbookChapters.length ? (
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          void onSaveProgress(unit.id, { markChapterReadId: curChapter.id });
                          setChapterIdx((i) => i + 1);
                          setBookPageIdx(0);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#2563eb] text-white text-xs font-extrabold cursor-pointer"
                      >
                        Tandai Selesai &amp; Bab Berikutnya
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          stopSpeech();
                          await onSaveProgress(unit.id, {
                            markChapterReadId: curChapter.id,
                            smartbookCompleted: true,
                          });
                          navigateTo('assessment');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Selesaikan SmartBook &amp; Buka Assessment Tasks</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* Fullscreen Image Lightbox Modal */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-slate-900 border border-slate-700 rounded-2xl p-3 sm:p-4 space-y-2.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="text-xs font-bold truncate">
                {zoomImage.caption || 'Pratinjau Gambar Penuh'}
              </span>
              <button
                type="button"
                aria-label="Tutup pratinjau gambar"
                onClick={() => setZoomImage(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tutup (Esc)</span>
              </button>
            </div>
            <div className="max-h-[78vh] overflow-auto flex items-center justify-center bg-slate-950 rounded-xl p-2">
              <SignedImage
                src={zoomImage.url}
                alt={zoomImage.caption || 'Zoomed SmartBook illustration'}
                className="max-w-full max-h-[74vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
