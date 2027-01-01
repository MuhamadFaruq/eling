import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileQuestion,
  Gamepad2,
  Globe,
  Headphones,
  Image as ImageIcon,
  Layers,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Trash2,
  Type,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { SignedAudio, SignedImage, VideoPlayer } from '../VideoPlayer';
import { uploadBinaryFile } from '../../lib/apiClient';
import {
  GamifiedActivityItem,
  GamifiedTemplateKey,
  LearnSpaceAnalyticsData,
  LearnSpaceUnitRecord,
  SmartBookBlock,
  SmartBookBlockType,
  SmartBookChapter,
  SmartBookTabKey,
  StudentLearnSpaceUnit,
  StudentProgressPatch,
  StudentUnitProgress,
  UnlockRuleType,
  UnitChecklistResult,
  UnitVocabItem,
  WatchVideoItem,
  learnspaceUnitApi,
} from '../../lib/learnspaceUnitApi';
import { DynamicUnitPlayer } from '../../student/views/learnspace/DynamicUnitPlayer';
import { VocabHighlightedText } from './VocabHighlightedText';

type StudioScreen = 'library' | 'editor' | 'preview' | 'access' | 'analytics';
type EditorModeTab = 'watch' | 'gamified' | 'smartbook';
type DeviceViewport = 'desktop' | 'tablet' | 'phone';

const GAMIFIED_TEMPLATES: Array<{
  key: GamifiedTemplateKey;
  label: string;
  short: string;
}> = [
    { key: 'listening_quest', label: 'Listening Quest', short: 'Dialog & detail audio' },
    { key: 'reading_challenge', label: 'Reading Challenge', short: 'Pemahaman bacaan' },
    { key: 'grammar_match', label: 'Grammar Match', short: 'Struktur & tata bahasa' },
    { key: 'vocabulary_game', label: 'Vocabulary Game', short: 'Dari Bank Kosakata Unit' },
    { key: 'real_life_scenario', label: 'Real-Life Scenario', short: 'Situasi nyata kampus/kerja' },
    { key: 'quick_quiz', label: 'Kuis Cepat', short: 'Cek pemahaman singkat' },
  ];

const SMARTBOOK_TABS: Array<{ key: SmartBookTabKey; label: string }> = [
  { key: 'content', label: 'Content' },
  { key: 'key_points', label: 'Key Points' },
  { key: 'examples', label: 'Examples' },
  { key: 'practice', label: 'Practice' },
  { key: 'reflection', label: 'Reflection' },
];

function isGamifiedActivityIncomplete(a: GamifiedActivityItem): boolean {
  if (!Array.isArray(a.questions) || a.questions.length === 0) return true;
  return a.questions.some((q) => {
    if (!String(q.prompt || '').trim() || !String(q.feedback || '').trim()) return true;
    const qType = q.questionType || 'multiple_choice';
    if (qType === 'matching') {
      return (
        !Array.isArray(q.pairs) ||
        q.pairs.filter((p) => String(p?.left || '').trim() && String(p?.right || '').trim()).length < 2
      );
    }
    if (qType === 'word_order') {
      return String(q.sentence || '').trim().split(/\s+/).filter(Boolean).length < 3;
    }
    if (qType === 'fill_blank') {
      const hasAccepted =
        Array.isArray(q.acceptedAnswers) &&
        q.acceptedAnswers.some((ans) => String(ans || '').trim().length > 0);
      const hasOptionFallback =
        Array.isArray(q.options) && Boolean(String(q.options[q.answerIndex] || '').trim());
      return !hasAccepted && !hasOptionFallback;
    }
    return (
      !Array.isArray(q.options) ||
      q.options.filter((o) => String(o || '').trim()).length < 2 ||
      q.answerIndex < 0 ||
      q.answerIndex >= q.options.length
    );
  });
}

function computeLocalChecklist(unit: LearnSpaceUnitRecord): UnitChecklistResult {
  const validObj = (unit.objectives || []).filter((o) => o.trim().length > 3);
  const validVoc = (unit.vocabulary || []).filter((v) => v.word.trim() && v.definition.trim());
  const videos = unit.watchVideos || [];
  const mainVid = videos.find((v) => v.isMain) || videos[0];
  const missingTrans = videos.filter((v) => (v.transcript || '').trim().length < 20);
  const acts = unit.gamifiedActivities || [];
  const brokenActs = acts.filter(isGamifiedActivityIncomplete);
  const chs = unit.smartbookChapters || [];
  const emptyChs = chs.filter(
    (c) => !(c.tabs?.content?.length > 0) || !(c.tabs?.reflection?.length > 0)
  );

  const items = [
    {
      key: 'objectives',
      mode: 'unit' as const,
      label: 'Learning Objectives Unit terisi (min. 2)',
      passed: validObj.length >= 2,
      detail:
        validObj.length >= 2
          ? `${validObj.length} learning objectives aktif.`
          : 'Isi minimal 2 learning objectives di strip atas Unit.',
    },
    {
      key: 'vocabulary',
      mode: 'unit' as const,
      label: 'Bank Kosakata Unit terisi (min. 3 kata)',
      passed: validVoc.length >= 3,
      detail:
        validVoc.length >= 3
          ? `${validVoc.length} kosakata terhubung ke 3 mode.`
          : 'Tambahkan minimal 3 kosakata beserta definisinya.',
    },
    {
      key: 'watch_main',
      mode: 'watch' as const,
      label: 'Watch & Explore: Video utama tersedia',
      passed: Boolean(mainVid && mainVid.title.trim()),
      detail: mainVid ? `Video utama: ${mainVid.title}` : 'Belum ada video utama.',
    },
    {
      key: 'watch_transcript',
      mode: 'watch' as const,
      label: 'Watch & Explore: Transcript semua video terisi',
      passed: videos.length > 0 && missingTrans.length === 0,
      detail:
        videos.length > 0 && missingTrans.length === 0
          ? 'Semua transcript siap untuk penanda kosakata.'
          : `Lengkapi transcript pada: ${missingTrans.map((v) => v.title).join(', ') || 'video'}.`,
    },
    {
      key: 'gamified_complete',
      mode: 'gamified' as const,
      label: 'Gamified: Soal, kunci jawaban & feedback lengkap',
      passed: acts.length > 0 && brokenActs.length === 0,
      detail:
        acts.length > 0 && brokenActs.length === 0
          ? `${acts.length} aktivitas siap dimainkan.`
          : acts.length === 0
            ? 'Tambahkan minimal 1 aktivitas Gamified.'
            : `Lengkapi soal/feedback: ${brokenActs.map((a) => a.title).join(', ')}.`,
    },
    {
      key: 'smartbook_complete',
      mode: 'smartbook' as const,
      label: 'SmartBook: Setiap bab memiliki Content & Reflection',
      passed: chs.length > 0 && emptyChs.length === 0,
      detail:
        chs.length > 0 && emptyChs.length === 0
          ? `${chs.length} bab lengkap.`
          : chs.length === 0
            ? 'Tambahkan minimal 1 bab SmartBook.'
            : `Tab Content / Reflection masih kosong pada: ${emptyChs.map((c) => `${c.number} ${c.title}`).join(', ')}.`,
    },
  ];
  const passedCount = items.filter((i) => i.passed).length;
  return {
    readyToPublish: passedCount === items.length,
    passedCount,
    totalCount: items.length,
    items,
  };
}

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

export const LearnSpaceStudio: React.FC<{
  programOptions?: string[];
  canPublish?: boolean;
  isSuperadmin?: boolean;
  readOnly?: boolean;
  initialUnitId?: string;
  onBack?: () => void;
}> = ({
  programOptions,
  canPublish = true,
  isSuperadmin = false,
  readOnly = false,
  initialUnitId,
  onBack,
}) => {
    const [screen, setScreen] = useState<StudioScreen>(initialUnitId && !readOnly ? 'editor' : 'library');
    const [units, setUnits] = useState<LearnSpaceUnitRecord[]>([]);
    const [dbPrograms, setDbPrograms] = useState<string[]>([]);
    const [dbCourses, setDbCourses] = useState<string[]>([]);
    const [dbInstitutions, setDbInstitutions] = useState<Array<{ id: number; name: string; code: string }>>([]);
    const [dbClasses, setDbClasses] = useState<Array<{ name: string; program: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [programFilter, setProgramFilter] = useState<string>('ALL');
    const [courseFilter, setCourseFilter] = useState<string>('ALL');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'Draft' | 'In Review' | 'Published'>('ALL');
    const [toast, setToast] = useState<{
      message: string;
      tone: 'success' | 'error' | 'warning' | 'loading';
      progress?: number;
    } | null>(null);

    // Active editing unit
    const [draft, setDraft] = useState<LearnSpaceUnitRecord | null>(null);
    const [modeTab, setModeTab] = useState<EditorModeTab>('watch');
    const [viewport, setViewport] = useState<DeviceViewport>('desktop');
    const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
    const [checklistOpen, setChecklistOpen] = useState(false);

    // Sub-selections inside the 3 modes
    const [selectedVideoIdx, setSelectedVideoIdx] = useState(0);
    const [watchSubTab, setWatchSubTab] = useState<'overview' | 'takeaways' | 'transcript'>('overview');
    const [selectedActIdx, setSelectedActIdx] = useState(0);
    const [selectedChapterIdx, setSelectedChapterIdx] = useState(0);
    const [smartTab, setSmartTab] = useState<SmartBookTabKey>('content');
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

    // Shared Unit drawer / inline adders
    const [newObjective, setNewObjective] = useState('');
    const [editingVocabId, setEditingVocabId] = useState<string | null>(null);
    const [newVocabWord, setNewVocabWord] = useState('');
    const [newVocabDef, setNewVocabDef] = useState('');
    const [newVocabEx, setNewVocabEx] = useState('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createProg, setCreateProg] = useState('SHINE');
    const [createCourse, setCreateCourse] = useState('Academic English Readiness');
    const [createLevel, setCreateLevel] = useState('Elementary – Pre-Intermediate');
    const [createNum, setCreateNum] = useState(1);
    const [createTitle, setCreateTitle] = useState('');
    const [createFromTemplate, setCreateFromTemplate] = useState(true);

    // Preview Mahasiswa simulation state (uses real DynamicUnitPlayer)
    const [simMode, setSimMode] = useState<EditorModeTab>('watch');
    const [simProgress, setSimProgress] = useState<StudentUnitProgress>({
      watchCompleted: false,
      watchedVideoIds: [],
      gamifiedCompleted: false,
      gamifiedScore: 0,
      gamifiedStars: 0,
      activityScores: {},
      smartbookCompleted: false,
      bookmarkedChapterIds: [],
      readChapterIds: [],
      reflectionAnswers: {},
      annotations: [],
    });

    // Review & Cross-Institution Modals
    const [revisionModalOpen, setRevisionModalOpen] = useState(false);
    const [revisionNoteInput, setRevisionNoteInput] = useState('');
    const [copyInstModalUnit, setCopyInstModalUnit] = useState<LearnSpaceUnitRecord | null>(null);
    const [targetInstId, setTargetInstId] = useState<number>(0);

    // Analytics state
    const [analytics, setAnalytics] = useState<LearnSpaceAnalyticsData | null>(null);
    const [analyticsUnitId, setAnalyticsUnitId] = useState<string>('');

    const mediaUploadRef = useRef<HTMLInputElement>(null);
    const importJsonRef = useRef<HTMLInputElement>(null);
    const [uploadTarget, setUploadTarget] = useState<'watch_video' | 'watch_thumb' | 'block_media' | null>(null);
    const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const notify = useCallback(
      (msg: string, explicitTone?: 'success' | 'error' | 'warning' | 'loading', progress?: number) => {
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
          toastTimerRef.current = null;
        }
        const lower = msg.toLowerCase();
        const tone: 'success' | 'error' | 'warning' | 'loading' =
          explicitTone ||
          (lower.includes('gagal') ||
          lower.includes('melebihi') ||
          lower.includes('tidak valid') ||
          lower.includes('ditolak') ||
          lower.includes('terputus') ||
          lower.includes('error')
            ? 'error'
            : lower.includes('belum lengkap') || lower.includes('terkunci') || lower.includes('revisi')
              ? 'warning'
              : 'success');

        setToast({ message: msg, tone, progress });

        if (tone !== 'loading') {
          const durationMs = tone === 'error' ? 6000 : tone === 'warning' ? 5000 : 3800;
          toastTimerRef.current = setTimeout(() => {
            setToast(null);
            toastTimerRef.current = null;
          }, durationMs);
        }
      },
      []
    );

    const loadUnits = useCallback(async () => {
      setLoading(true);
      try {
        const [res, catRes] = await Promise.all([
          learnspaceUnitApi.listUnits(),
          learnspaceUnitApi.getCatalogMeta().catch(() => null),
        ]);
        if (catRes?.success && catRes.data) {
          if (Array.isArray(catRes.data.programs)) {
            const codes = catRes.data.programs.map((p: { code: string }) => p.code).filter(Boolean);
            setDbPrograms(codes);
            if (codes[0]) setCreateProg((prev) => (codes.includes(prev) ? prev : codes[0]));
          }
          if (Array.isArray(catRes.data.courses)) {
            const titles = catRes.data.courses.map((c: { title: string }) => c.title).filter(Boolean);
            setDbCourses(titles);
            if (titles[0]) setCreateCourse((prev) => prev || titles[0]);
          }
          if (Array.isArray(catRes.data.institutions)) {
            setDbInstitutions(catRes.data.institutions);
          }
          if (Array.isArray(catRes.data.classes)) {
            setDbClasses(catRes.data.classes);
          }
        }
        if (res?.success && Array.isArray(res.data)) {
          setUnits(res.data);
          if (initialUnitId) {
            const matched = res.data.find((u: LearnSpaceUnitRecord) => u.id === initialUnitId);
            if (matched) {
              setDraft(matched);
              setAnalyticsUnitId(matched.id);
              setScreen('editor');
              return;
            }
          }
          if (res.data[0]) {
            setDraft((prev) => prev || res.data[0]);
            setAnalyticsUnitId((prev) => prev || res.data[0].id);
          }
        }
      } catch {
        notify('Gagal memuat daftar unit LearnSpace.');
      } finally {
        setLoading(false);
      }
    }, [notify, initialUnitId]);

    useEffect(() => {
      void loadUnits();
    }, [loadUnits]);

    useEffect(() => {
      if (screen !== 'analytics') return;
      learnspaceUnitApi
        .getAnalytics(analyticsUnitId || draft?.id)
        .then((res) => {
          if (res?.success) setAnalytics(res.data);
        })
        .catch(() => { });
    }, [screen, analyticsUnitId, draft?.id]);

    // Debounced Autosave when draft changes
    const updateDraft = (updater: (prev: LearnSpaceUnitRecord) => LearnSpaceUnitRecord) => {
      setDraft((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        next.checklist = computeLocalChecklist(next);
        setSaveState('dirty');
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = setTimeout(async () => {
          setSaveState('saving');
          try {
            const saved = await learnspaceUnitApi.updateUnit(next.id, {
              programCode: next.programCode,
              courseTitle: next.courseTitle,
              unitNumber: next.unitNumber,
              unitTitle: next.unitTitle,
              cefrLevel: next.cefrLevel,
              unlockRule: next.unlockRule,
              accessConfig: next.accessConfig,
              objectives: next.objectives,
              vocabulary: next.vocabulary,
              watchVideos: next.watchVideos,
              gamifiedActivities: next.gamifiedActivities,
              smartbookChapters: next.smartbookChapters,
            });
            if (saved?.success && saved.data) {
              setUnits((list) => list.map((u) => (u.id === saved.data.id ? saved.data : u)));
              setSaveState('saved');
            }
          } catch {
            setSaveState('dirty');
          }
        }, 900);
        return next;
      });
    };

    const handleManualSave = async (
      publishStatus?: 'Published' | 'In Review' | 'Draft',
      reviewNoteOverride?: string
    ) => {
      if (!draft) return;
      const localCheck = computeLocalChecklist(draft);
      if (publishStatus === 'Published' && !localCheck.readyToPublish) {
        setChecklistOpen(true);
        notify('Unit belum lengkap. Cek item bertanda seru (!) pada Checklist Publish.');
        return;
      }
      setSaveState('saving');
      try {
        const res = await learnspaceUnitApi.updateUnit(draft.id, {
          programCode: draft.programCode,
          courseTitle: draft.courseTitle,
          unitNumber: draft.unitNumber,
          unitTitle: draft.unitTitle,
          cefrLevel: draft.cefrLevel,
          unlockRule: draft.unlockRule,
          accessConfig: draft.accessConfig,
          objectives: draft.objectives,
          vocabulary: draft.vocabulary,
          watchVideos: draft.watchVideos,
          gamifiedActivities: draft.gamifiedActivities,
          smartbookChapters: draft.smartbookChapters,
          ...(publishStatus ? { status: publishStatus } : {}),
          ...(reviewNoteOverride !== undefined ? { reviewNote: reviewNoteOverride } : {}),
        });
        if (res?.success && res.data) {
          setDraft(res.data);
          setUnits((list) => list.map((u) => (u.id === res.data.id ? res.data : u)));
          setSaveState('saved');
          if (publishStatus === 'Published') {
            setChecklistOpen(false);
            notify(`Unit ${res.data.unitNumber}: ${res.data.unitTitle} berhasil di-Publish ke seluruh 3 mode.`);
          } else if (publishStatus === 'In Review') {
            notify(`Unit ${res.data.unitNumber} diajukan untuk review Admin.`);
          } else if (publishStatus === 'Draft' && reviewNoteOverride) {
            setRevisionModalOpen(false);
            setRevisionNoteInput('');
            notify(`Permintaan revisi dikirim untuk Unit ${res.data.unitNumber}.`);
          } else {
            notify('Perubahan unit tersimpan.');
          }
        }
      } catch (err: any) {
        setSaveState('dirty');
        notify(err?.message || 'Gagal menyimpan unit.');
      }
    };

    const handleExportUnitJson = (u: LearnSpaceUnitRecord) => {
      const payload = {
        format: 'elingway-learnspace-unit-v1',
        exportedAt: new Date().toISOString(),
        unit: {
          programCode: u.programCode,
          courseTitle: u.courseTitle,
          unitNumber: u.unitNumber,
          unitTitle: u.unitTitle,
          cefrLevel: u.cefrLevel,
          unlockRule: u.unlockRule,
          accessConfig: u.accessConfig,
          objectives: u.objectives,
          vocabulary: u.vocabulary,
          watchVideos: u.watchVideos,
          gamifiedActivities: u.gamifiedActivities,
          smartbookChapters: u.smartbookChapters,
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `unit-${u.unitNumber}-${u.unitTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify(`Paket Unit ${u.unitNumber} diekspor ke JSON.`);
    };

    const handleImportUnitJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const src = parsed?.unit || parsed;
        if (!src?.unitTitle) {
          notify('File JSON tidak valid: unitTitle tidak ditemukan.');
          return;
        }
        const res = await learnspaceUnitApi.createUnit({
          programCode: src.programCode || 'SHINE',
          courseTitle: src.courseTitle || 'Academic English Readiness',
          unitNumber: Number(src.unitNumber) || 1,
          unitTitle: `${String(src.unitTitle)} (Import)`,
          cefrLevel: src.cefrLevel || 'Elementary - Pre-Intermediate',
          unlockRule: src.unlockRule || 'complete_prev',
          accessConfig: src.accessConfig,
          objectives: Array.isArray(src.objectives) ? src.objectives : [],
          vocabulary: Array.isArray(src.vocabulary) ? src.vocabulary : [],
          watchVideos: Array.isArray(src.watchVideos) ? src.watchVideos : [],
          gamifiedActivities: Array.isArray(src.gamifiedActivities) ? src.gamifiedActivities : [],
          smartbookChapters: Array.isArray(src.smartbookChapters) ? src.smartbookChapters : [],
          useTemplate: false,
        });
        if (res?.success && res.data) {
          setUnits((prev) => [...prev, res.data]);
          setDraft(res.data);
          setScreen('editor');
          notify(`Paket Unit "${res.data.unitTitle}" berhasil diimpor sebagai Draft.`);
        }
      } catch (err: any) {
        notify(err?.message || 'Gagal mengimpor file JSON unit.');
      }
    };

    const handleCreateUnit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!createTitle.trim()) return;
      try {
        const res = await learnspaceUnitApi.createUnit({
          programCode: createProg,
          courseTitle: createCourse.trim() || 'Academic English Readiness',
          cefrLevel: createLevel.trim() || 'Elementary – Pre-Intermediate',
          unitNumber: createNum,
          unitTitle: createTitle.trim(),
          useTemplate: createFromTemplate,
        });
        if (res?.success && res.data) {
          setUnits((prev) => [...prev, res.data]);
          setDraft(res.data);
          setIsCreateModalOpen(false);
          setCreateTitle('');
          setScreen('editor');
          notify(`Unit "${res.data.unitTitle}" dibuat — silakan edit 3 mode LearnSpace.`);
        }
      } catch (err: any) {
        notify(err?.message || 'Gagal membuat unit.');
      }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !draft || !uploadTarget) return;
      try {
        notify(`Mengunggah "${file.name}"...`, 'loading', 0);
        const uploaded = await uploadBinaryFile(file, 'materials', (pct) => {
          notify(`Mengunggah "${file.name}"...`, 'loading', pct);
        });
        const url = uploaded.downloadUrl;
        if (uploadTarget === 'watch_video') {
          updateDraft((prev) => {
            const videos = [...prev.watchVideos];
            if (videos[selectedVideoIdx]) {
              videos[selectedVideoIdx] = { ...videos[selectedVideoIdx], videoUrl: url };
            }
            return { ...prev, watchVideos: videos };
          });
        } else if (uploadTarget === 'watch_thumb') {
          updateDraft((prev) => {
            const videos = [...prev.watchVideos];
            if (videos[selectedVideoIdx]) {
              videos[selectedVideoIdx] = { ...videos[selectedVideoIdx], thumbnail: url };
            }
            return { ...prev, watchVideos: videos };
          });
        } else if (uploadTarget === 'block_media' && selectedBlockId) {
          updateDraft((prev) => {
            const chs = [...prev.smartbookChapters];
            const ch = chs[selectedChapterIdx];
            if (!ch) return prev;
            const nextBlocks = (ch.tabs[smartTab] || []).map((b) =>
              b.id === selectedBlockId ? { ...b, mediaUrl: url } : b
            );
            chs[selectedChapterIdx] = { ...ch, tabs: { ...ch.tabs, [smartTab]: nextBlocks } };
            return { ...prev, smartbookChapters: chs };
          });
        }
        notify(`File "${file.name}" berhasil dipasang.`);
      } catch (err: any) {
        notify(err?.message || 'Gagal mengunggah file media.');
      } finally {
        setUploadTarget(null);
      }
    };

    const effectivePrograms = useMemo(() => {
      const merged = new Set<string>([
        ...(programOptions || []),
        ...dbPrograms,
        ...units.map((u) => u.programCode),
      ]);
      if (merged.size === 0) {
        ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE'].forEach((p) => merged.add(p));
      }
      return Array.from(merged);
    }, [programOptions, dbPrograms, units]);

    const coursesList = useMemo(
      () =>
        Array.from(
          new Set([...dbCourses, ...units.map((u) => u.courseTitle)].filter(Boolean))
        ),
      [dbCourses, units]
    );

    const filteredUnits = useMemo(() => {
      const q = search.trim().toLowerCase();
      return units.filter((u) => {
        if (programFilter !== 'ALL' && u.programCode !== programFilter) return false;
        if (courseFilter !== 'ALL' && u.courseTitle !== courseFilter) return false;
        if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
        if (!q) return true;
        return (
          u.unitTitle.toLowerCase().includes(q) ||
          u.courseTitle.toLowerCase().includes(q) ||
          u.programCode.toLowerCase().includes(q)
        );
      });
    }, [units, programFilter, courseFilter, statusFilter, search]);

    const activeChecklist = useMemo(
      () => (draft ? computeLocalChecklist(draft) : null),
      [draft]
    );

    const curVideo: WatchVideoItem | null = draft?.watchVideos[selectedVideoIdx] || draft?.watchVideos[0] || null;
    const curAct: GamifiedActivityItem | null =
      draft?.gamifiedActivities[selectedActIdx] || draft?.gamifiedActivities[0] || null;
    const curChapter: SmartBookChapter | null =
      draft?.smartbookChapters[selectedChapterIdx] || draft?.smartbookChapters[0] || null;
    const curBlocks: SmartBookBlock[] = curChapter?.tabs?.[smartTab] || [];
    const selectedBlock = curBlocks.find((b) => b.id === selectedBlockId) || null;

    // Insert a new SmartBook block into the active chapter & tab
    const insertSmartBookBlock = (type: SmartBookBlockType) => {
      if (!draft || !curChapter) return;
      const firstVocab = draft.vocabulary[0]?.word || 'facility';
      const newBlock: SmartBookBlock = {
        id: `blk-${Date.now()}`,
        type,
        ...(type === 'text'
          ? { heading: 'Subjudul Bagian', text: 'Tulis penjelasan materi atau dialog contoh di sini.' }
          : type === 'image'
            ? { mediaUrl: '/image/video-campus-life.webp', caption: 'Keterangan gambar ilustrasi unit.' }
            : type === 'video'
              ? { mediaUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE', caption: 'Video penjelasan singkat.' }
              : type === 'audio'
                ? { mediaUrl: '', caption: 'Rekaman pelafalan / dialog audio.' }
                : type === 'vocab_popup'
                  ? { vocabWord: firstVocab, text: 'Klik kata kunci untuk membaca definisi dari Bank Kosakata Unit.' }
                  : {
                    question: 'Pertanyaan latihan cepat untuk mengecek pemahaman bacaan:',
                    options: ['Pilihan A (Benar)', 'Pilihan B', 'Pilihan C'],
                    answerIndex: 0,
                    feedback: 'Tepat! Penjelasan singkat mengapa jawaban tersebut benar.',
                  }),
      };
      updateDraft((prev) => {
        const chs = [...prev.smartbookChapters];
        const target = chs[selectedChapterIdx];
        if (!target) return prev;
        const list = [...(target.tabs[smartTab] || []), newBlock];
        chs[selectedChapterIdx] = { ...target, tabs: { ...target.tabs, [smartTab]: list } };
        return { ...prev, smartbookChapters: chs };
      });
      setSelectedBlockId(newBlock.id);
    };

    // Add a Gamified activity from one of the 6 templates
    const addActivityFromTemplate = (tpl: GamifiedTemplateKey, label: string) => {
      if (!draft) return;
      const voc = draft.vocabulary[0];
      const autoQuestion =
        tpl === 'vocabulary_game' && voc
          ? {
            id: `q-${Date.now()}`,
            prompt: `Which vocabulary word matches: "${voc.definition}"?`,
            options: [
              voc.word,
              draft.vocabulary[1]?.word || 'schedule',
              draft.vocabulary[2]?.word || 'dormitory',
              'auditorium',
            ],
            answerIndex: 0,
            feedback: `Benar! "${voc.word}" — ${voc.definition}`,
          }
          : {
            id: `q-${Date.now()}`,
            prompt: `Pertanyaan latihan ${label}:`,
            options: ['Pilihan jawaban A', 'Pilihan jawaban B (Kunci)', 'Pilihan jawaban C', 'Pilihan jawaban D'],
            answerIndex: 1,
            feedback: 'Penjelasan mengapa pilihan B merupakan jawaban yang paling tepat.',
          };

      const nextAct: GamifiedActivityItem = {
        id: `act-${Date.now()}`,
        template: tpl,
        title: `${label}: ${draft.unitTitle}`,
        instruction: `Selesaikan tantangan ${label} berikut dengan teliti.`,
        context: tpl === 'listening_quest' || tpl === 'reading_challenge' ? 'Tulis transkrip dialog atau kutipan bacaan pendek di sini.' : '',
        maxScore: 100,
        star3MinScore: 90,
        questions: [autoQuestion],
      };

      const nextIdx = draft.gamifiedActivities.length;
      updateDraft((prev) => ({
        ...prev,
        gamifiedActivities: [...prev.gamifiedActivities, nextAct],
      }));
      setSelectedActIdx(nextIdx);
      notify(`Aktivitas "${label}" ditambahkan ke urutan #${nextIdx + 1}.`);
    };

    const scrollToElement = (elementId: string) => {
      window.setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    };

    const handleJumpToChecklistItem = (key: string, targetIdx?: number) => {
      if (!draft) return;
      setChecklistOpen(false);
      if (key === 'objectives') {
        scrollToElement('ls-unit-objectives');
        return;
      }
      if (key === 'vocabulary') {
        scrollToElement('ls-unit-vocabulary');
        return;
      }
      if (key === 'watch_main') {
        setModeTab('watch');
        setSelectedVideoIdx(typeof targetIdx === 'number' ? targetIdx : 0);
        setWatchSubTab('overview');
        scrollToElement('ls-mode-workspace');
        return;
      }
      if (key === 'watch_transcript') {
        const firstMissing = draft.watchVideos.findIndex(
          (v) => (v.transcript || '').trim().length < 20
        );
        setModeTab('watch');
        setSelectedVideoIdx(
          typeof targetIdx === 'number' ? targetIdx : firstMissing >= 0 ? firstMissing : 0
        );
        setWatchSubTab('transcript');
        scrollToElement('ls-mode-workspace');
        return;
      }
      if (key === 'gamified_complete') {
        const firstBroken = draft.gamifiedActivities.findIndex(isGamifiedActivityIncomplete);
        setModeTab('gamified');
        setSelectedActIdx(
          typeof targetIdx === 'number' ? targetIdx : firstBroken >= 0 ? firstBroken : 0
        );
        scrollToElement('ls-mode-workspace');
        return;
      }
      if (key === 'smartbook_complete') {
        const firstEmpty = draft.smartbookChapters.findIndex(
          (c) => !(c.tabs?.content?.length > 0) || !(c.tabs?.reflection?.length > 0)
        );
        const idx = typeof targetIdx === 'number' ? targetIdx : firstEmpty >= 0 ? firstEmpty : 0;
        const targetCh = draft.smartbookChapters[idx];
        setModeTab('smartbook');
        setSelectedChapterIdx(idx);
        setSmartTab(targetCh && !(targetCh.tabs?.content?.length > 0) ? 'content' : 'reflection');
        scrollToElement('ls-mode-workspace');
      }
    };

    // Simulation lock check for Preview Mahasiswa (computed from simProgress)
    const simWatchDone = simProgress.watchCompleted;
    const simGameDone = simProgress.gamifiedCompleted;
    const simGameScore = simProgress.gamifiedScore;
    const simBookDone = simProgress.smartbookCompleted;
    const simGamifiedLocked = draft?.unlockRule !== 'unlocked' && !simWatchDone;
    const simSmartbookLocked =
      draft?.unlockRule !== 'unlocked' &&
      (!simGameDone ||
        (draft?.unlockRule === 'min_score_70' && simGameScore < 70) ||
        (draft?.unlockRule === 'min_2_stars' && simProgress.gamifiedStars < 2));
    const simAssessmentLocked = draft?.unlockRule !== 'unlocked' && (simSmartbookLocked || !simBookDone);

    const previewStudentUnit: StudentLearnSpaceUnit | null = useMemo(() => {
      if (!draft) return null;
      return {
        ...draft,
        progress: simProgress,
        locks: {
          watchLocked: false,
          gamifiedLocked: simGamifiedLocked,
          smartbookLocked: simSmartbookLocked,
          assessmentLocked: simAssessmentLocked,
          gamifiedLockReason: simGamifiedLocked
            ? 'Selesaikan mode 1 (Watch & Explore) terlebih dahulu untuk membuka Gamified Comprehension.'
            : '',
          smartbookLockReason: simSmartbookLocked
            ? 'Selesaikan aktivitas Gamified Comprehension sesuai aturan unlock unit.'
            : '',
          assessmentLockReason: simAssessmentLocked
            ? 'Selesaikan bacaan & latihan SmartBook untuk membuka Assessment Tasks.'
            : '',
        },
      };
    }, [draft, simProgress, simGamifiedLocked, simSmartbookLocked, simAssessmentLocked]);

    return (
      <div className="space-y-4">
        <input
          ref={importJsonRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImportUnitJson}
        />
        <input
          ref={mediaUploadRef}
          type="file"
          accept={
            uploadTarget === 'watch_video'
              ? 'video/*'
              : uploadTarget === 'watch_thumb'
                ? 'image/*'
                : selectedBlock?.type === 'image'
                  ? 'image/*'
                  : selectedBlock?.type === 'video'
                    ? 'video/*'
                    : selectedBlock?.type === 'audio'
                      ? 'audio/*'
                      : 'video/*,audio/*,image/*'
          }
          className="hidden"
          onChange={handleFileUpload}
        />

        {toast && (
          <div
            role={toast.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`fixed top-5 right-5 z-[95] w-[calc(100vw-2rem)] max-w-sm rounded-2xl border shadow-xl p-3.5 transition-all ${
              toast.tone === 'error'
                ? 'bg-white border-rose-200 text-slate-900'
                : toast.tone === 'warning'
                  ? 'bg-white border-amber-300 text-slate-900'
                  : toast.tone === 'loading'
                    ? 'bg-white border-sky-200 text-slate-900'
                    : 'bg-white border-emerald-200 text-slate-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  toast.tone === 'error'
                    ? 'bg-rose-100 text-rose-600'
                    : toast.tone === 'warning'
                      ? 'bg-amber-100 text-amber-700'
                      : toast.tone === 'loading'
                        ? 'bg-sky-100 text-sky-600'
                        : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {toast.tone === 'error' || toast.tone === 'warning' ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : toast.tone === 'loading' ? (
                  <Upload className="w-4 h-4 animate-pulse" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-slate-900">
                    {toast.tone === 'error'
                      ? 'Terjadi Kendala'
                      : toast.tone === 'warning'
                        ? 'Perhatian'
                        : toast.tone === 'loading'
                          ? `Mengunggah File${typeof toast.progress === 'number' ? ` (${toast.progress}%)` : ''}`
                          : 'Berhasil'}
                  </p>
                  <button
                    type="button"
                    aria-label="Tutup notifikasi"
                    onClick={() => {
                      if (toastTimerRef.current) {
                        clearTimeout(toastTimerRef.current);
                        toastTimerRef.current = null;
                      }
                      setToast(null);
                    }}
                    className="p-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed break-words">{toast.message}</p>
                {toast.tone === 'loading' && typeof toast.progress === 'number' && (
                  <div className="pt-1">
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0da678] transition-all duration-150"
                        style={{ width: `${Math.max(4, Math.min(100, toast.progress))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Studio Top Sub-Navigation (Matches Blueprint 5 Views) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer mr-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Katalog File</span>
              </button>
            )}
            {[
              { id: 'library' as const, label: `Course & Unit (${units.length})`, icon: Layers },
              ...(!readOnly ? [{ id: 'editor' as const, label: 'Editor Unit (3-Panel)', icon: BookOpen }] : []),
              { id: 'preview' as const, label: 'Preview Mahasiswa', icon: Eye },
              { id: 'access' as const, label: 'Hak Akses', icon: Shield },
              { id: 'analytics' as const, label: 'Analitik LearnSpace', icon: BarChart3 },
            ].map((nav) => {
              const Icon = nav.icon;
              const active = screen === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setScreen(nav.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${active
                    ? 'bg-[#0da678] text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/70'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </div>

          {!readOnly && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111C4E] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Unit Baru</span>
            </button>
          )}
        </div>

        {/* ===================================================================== */}
        {/* SCREEN 1: COURSE & UNIT LIBRARY                                       */}
        {/* ===================================================================== */}
        {screen === 'library' && (
          <div className="space-y-4">
            <div className="bg-[#111C4E] text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
                  Satu Editor Unit · Tiga Mode Berurutan
                </span>
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  Course &amp; Unit LearnSpace Library
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Setiap Unit membungkus Watch &amp; Explore → Gamified Comprehension → SmartBook → Assessment Tasks, dengan Learning Objectives &amp; Bank Kosakata bersama.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center shrink-0">
                <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10">
                  <p className="text-lg font-black">{coursesList.length || 1}</p>
                  <p className="text-[10.5px] text-slate-300 font-semibold">Course</p>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10">
                  <p className="text-lg font-black">{units.length}</p>
                  <p className="text-[10.5px] text-slate-300 font-semibold">Total Unit</p>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30">
                  <p className="text-lg font-black text-emerald-300">
                    {units.filter((u) => u.status === 'Published').length}/{units.length}
                  </p>
                  <p className="text-[10.5px] text-emerald-200 font-semibold">Published</p>
                </div>
              </div>
            </div>

            {/* Search & Filter Strip */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari judul unit, course, atau kode program..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={programFilter}
                  onChange={(e) => setProgramFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                >
                  <option value="ALL">Semua Program</option>
                  {effectivePrograms.map((p) => (
                    <option key={p} value={p}>
                      {p} Program
                    </option>
                  ))}
                </select>
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                >
                  <option value="ALL">Semua Course</option>
                  {coursesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Draft">Draft</option>
                  <option value="In Review">In Review</option>
                  <option value="Published">Published</option>
                </select>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => importJsonRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                  </button>
                )}
              </div>
            </div>

            {/* Unit Cards Grid */}
            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                Memuat daftar unit LearnSpace...
              </div>
            ) : filteredUnits.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                <p className="text-sm font-extrabold text-slate-800">Tidak ada unit yang cocok</p>
                <p className="text-xs text-slate-500">Klik tombol &ldquo;Unit Baru&rdquo; di kanan atas untuk membuat unit LearnSpace pertama.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredUnits.map((u) => {
                  const ck = computeLocalChecklist(u);
                  const watchOk = ck.items.filter((i) => i.mode === 'watch').every((i) => i.passed);
                  const gameOk = ck.items.filter((i) => i.mode === 'gamified').every((i) => i.passed);
                  const bookOk = ck.items.filter((i) => i.mode === 'smartbook').every((i) => i.passed);

                  return (
                    <div
                      key={u.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3.5 hover:border-emerald-400 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-extrabold">
                            {u.programCode} · {u.courseTitle}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${u.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : u.status === 'In Review'
                                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                          >
                            {u.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-black text-slate-900">
                            Unit {u.unitNumber}: {u.unitTitle}
                          </h3>
                          <p className="text-[11px] text-slate-500 font-medium">{u.cefrLevel}</p>
                          {u.reviewNote && (
                            <p className="mt-1 px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-[10.5px] font-semibold text-rose-800 line-clamp-2">
                              Revisi: {u.reviewNote}
                            </p>
                          )}
                        </div>

                        {/* 3-Mode Completeness Indicators */}
                        <div className="space-y-1.5 pt-1 text-[11px]">
                          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
                            <span className="font-bold text-emerald-900">1. Watch &amp; Explore</span>
                            <span className="font-extrabold text-emerald-700">
                              {u.watchVideos.length} video {watchOk ? '✓' : '!'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-violet-50/70 border border-violet-100">
                            <span className="font-bold text-violet-900">2. Gamified</span>
                            <span className="font-extrabold text-violet-700">
                              {u.gamifiedActivities.length} aktivitas {gameOk ? '✓' : '!'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-50/70 border border-sky-100">
                            <span className="font-bold text-sky-900">3. SmartBook</span>
                            <span className="font-extrabold text-sky-700">
                              {u.smartbookChapters.length} bab {bookOk ? '✓' : '!'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraft(u);
                                setSelectedVideoIdx(0);
                                setSelectedActIdx(0);
                                setSelectedChapterIdx(0);
                                setScreen('editor');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
                            >
                              Editor Unit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setDraft(u);
                              setScreen('preview');
                            }}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            Preview
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {!readOnly && (
                            <button
                              type="button"
                              title="Ekspor Paket Unit (.json)"
                              onClick={() => handleExportUnitJson(u)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isSuperadmin && dbInstitutions.length > 1 && (
                            <button
                              type="button"
                              title="Salin ke Institusi Lain"
                              onClick={() => {
                                const other = dbInstitutions.find((i) => i.id !== u.institutionId) || dbInstitutions[0];
                                setTargetInstId(other?.id || 1);
                                setCopyInstModalUnit(u);
                              }}
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!readOnly && (
                            <button
                              type="button"
                              title="Duplikat Unit"
                            onClick={async () => {
                              try {
                                const res = await learnspaceUnitApi.duplicateUnit(u.id);
                                if (res?.success && res.data) {
                                  setUnits((prev) => [...prev, res.data]);
                                  notify(`Unit "${u.unitTitle}" berhasil diduplikasi.`);
                                }
                              } catch (err: any) {
                                notify(err?.message || 'Gagal duplikasi.');
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          )}
                          {canPublish && units.length > 1 && (
                            <button
                              type="button"
                              title="Hapus Unit"
                              onClick={async () => {
                                try {
                                  await learnspaceUnitApi.deleteUnit(u.id);
                                  setUnits((prev) => prev.filter((item) => item.id !== u.id));
                                  if (draft?.id === u.id) {
                                    setDraft(units.find((item) => item.id !== u.id) || null);
                                  }
                                  notify('Unit dihapus.');
                                } catch (err: any) {
                                  notify(err?.message || 'Gagal menghapus unit.');
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 2: 3-PANEL KOTOBEE-STYLE UNIT EDITOR                           */}
        {/* ===================================================================== */}
        {screen === 'editor' && draft && (
          <div className="space-y-3.5">
            {/* Editor Topbar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreen('library')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  ← Course &amp; Unit
                </button>
                <div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold">
                    <select
                      value={draft.programCode}
                      onChange={(e) => updateDraft((p) => ({ ...p, programCode: e.target.value }))}
                      className="px-1.5 py-0.5 rounded border border-slate-200 text-[11px] font-extrabold text-slate-800 bg-white"
                    >
                      {effectivePrograms.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <span>›</span>
                    <input
                      type="text"
                      list="ls-courses-datalist"
                      value={draft.courseTitle}
                      onChange={(e) => updateDraft((p) => ({ ...p, courseTitle: e.target.value }))}
                      className="px-1.5 py-0.5 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 text-[11px] font-bold text-slate-700 bg-transparent"
                    />
                    <datalist id="ls-courses-datalist">
                      {coursesList.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-black text-slate-500">Unit</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={draft.unitNumber}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, unitNumber: Number(e.target.value) || 1 }))
                      }
                      className="w-14 px-2 py-0.5 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                    />
                    <input
                      type="text"
                      value={draft.unitTitle}
                      onChange={(e) => updateDraft((p) => ({ ...p, unitTitle: e.target.value }))}
                      className="px-2 py-0.5 rounded-lg border border-slate-200 text-sm font-black text-slate-900 min-w-[200px]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${draft.status === 'Published'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : draft.status === 'In Review'
                      ? 'bg-sky-50 text-sky-700 border border-sky-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                >
                  {draft.status} · v{draft.version}
                </span>
                <span className="text-[11px] font-bold text-slate-500 px-2">
                  {saveState === 'saving'
                    ? 'Menyimpan...'
                    : saveState === 'dirty'
                      ? 'Belum tersimpan'
                      : '✓ Tersimpan otomatis'}
                </span>
                <button
                  type="button"
                  onClick={() => setScreen('preview')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Mahasiswa</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleManualSave()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
                {!canPublish && draft.status !== 'In Review' && (
                  <button
                    type="button"
                    onClick={() => void handleManualSave('In Review')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Ajukan Review</span>
                  </button>
                )}
                {canPublish && draft.status === 'In Review' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRevisionNoteInput(draft.reviewNote || '');
                      setRevisionModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Minta Revisi</span>
                  </button>
                )}
                {canPublish && (
                  <button
                    type="button"
                    onClick={() => setChecklistOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Publish Unit ({activeChecklist?.passedCount}/{activeChecklist?.totalCount})</span>
                  </button>
                )}
              </div>
            </div>

            {draft.reviewNote && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">Catatan Revisi dari Admin:</p>
                  <p className="mt-0.5">{draft.reviewNote}</p>
                </div>
              </div>
            )}

            {/* Automatic Pre-Publish Checklist Gate */}
            {checklistOpen && activeChecklist && (
              <div className="bg-white rounded-2xl border-2 border-amber-400 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">
                      Checklist Kelengkapan Sebelum Publish — Unit {draft.unitNumber}: {draft.unitTitle}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Dicek otomatis dari isi 3 mode LearnSpace. Unit tidak bisa terbit setengah-setengah.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChecklistOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {activeChecklist.items.map((item) => {
                    const missingVideos =
                      item.key === 'watch_transcript'
                        ? draft.watchVideos
                            .map((v, idx) => ({ idx, label: v.title || `Video #${idx + 1}` }))
                            .filter(({ idx }) => (draft.watchVideos[idx]?.transcript || '').trim().length < 20)
                        : [];
                    const brokenActivities =
                      item.key === 'gamified_complete'
                        ? draft.gamifiedActivities
                            .map((a, idx) => ({ idx, label: a.title || `Aktivitas #${idx + 1}` }))
                            .filter(({ idx }) => isGamifiedActivityIncomplete(draft.gamifiedActivities[idx]))
                        : [];
                    const emptyChapters =
                      item.key === 'smartbook_complete'
                        ? draft.smartbookChapters
                            .map((c, idx) => ({ idx, label: `${c.number} ${c.title}`.trim() }))
                            .filter(({ idx }) => {
                              const ch = draft.smartbookChapters[idx];
                              return !(ch?.tabs?.content?.length > 0) || !(ch?.tabs?.reflection?.length > 0);
                            })
                        : [];
                    const subTargets = [...missingVideos, ...brokenActivities, ...emptyChapters];

                    return (
                      <div key={item.key} className="py-2 space-y-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleJumpToChecklistItem(item.key)}
                          className={`w-full text-left flex items-start justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl transition-colors cursor-pointer ${
                            item.passed ? 'hover:bg-slate-50' : 'hover:bg-amber-50/80'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center font-black shrink-0 mt-0.5 ${
                                item.passed
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {item.passed ? '✓' : '!'}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{item.label}</p>
                              <p className="text-[11px] text-slate-500">{item.detail}</p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                              item.passed
                                ? 'text-slate-500 bg-slate-100'
                                : 'text-amber-900 bg-amber-100 border border-amber-300'
                            }`}
                          >
                            {item.passed ? 'Lihat →' : 'Perbaiki →'}
                          </span>
                        </button>

                        {!item.passed && subTargets.length > 0 && (
                          <div className="pl-7 flex flex-wrap gap-1.5">
                            {subTargets.map((t) => (
                              <button
                                key={`${item.key}-${t.idx}`}
                                type="button"
                                onClick={() => handleJumpToChecklistItem(item.key, t.idx)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold cursor-pointer"
                              >
                                Buka: {t.label} →
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!activeChecklist.readyToPublish}
                    onClick={() => void handleManualSave('Published')}
                    className="px-4 py-2 rounded-xl bg-[#0da678] hover:bg-[#07805c] disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Publish Unit Sekarang
                  </button>
                  {draft.status === 'Published' && (
                    <button
                      type="button"
                      onClick={() => void handleManualSave('Draft')}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Kembalikan ke Draft
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setChecklistOpen(false);
                      setScreen('preview');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Preview sebagai Mahasiswa Dulu
                  </button>
                </div>
              </div>
            )}

            {/* Shared Unit-Level Strip (Objectives + Vocabulary Bank + Unlock Rule) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Diisi Sekali di Level Unit — Dipakai Bersama Ketiga Mode
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">Level CEFR:</span>
                  <input
                    type="text"
                    list="ls-cefr-datalist"
                    value={draft.cefrLevel}
                    onChange={(e) => updateDraft((p) => ({ ...p, cefrLevel: e.target.value }))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold"
                  />
                  <datalist id="ls-cefr-datalist">
                    <option value="A1 Beginner" />
                    <option value="A2 Elementary" />
                    <option value="Elementary – Pre-Intermediate" />
                    <option value="B1 Intermediate" />
                    <option value="B2 Upper-Intermediate" />
                    <option value="C1 Advanced" />
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                {/* 1. Shared Learning Objectives */}
                <div
                  id="ls-unit-objectives"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2"
                >
                  <p className="text-xs font-extrabold text-slate-800">
                    Learning Objectives ({draft.objectives.length})
                  </p>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {draft.objectives.map((obj, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={obj}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.objectives];
                              next[idx] = e.target.value;
                              return { ...p, objectives: next };
                            })
                          }
                          className="flex-1 px-2 py-1 rounded-lg border border-slate-200/80 bg-white text-[11.5px] text-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              objectives: p.objectives.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newObjective}
                      onChange={(e) => setNewObjective(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (!newObjective.trim()) return;
                          updateDraft((p) => ({
                            ...p,
                            objectives: [...p.objectives, newObjective.trim()],
                          }));
                          setNewObjective('');
                        }
                      }}
                      placeholder="Tambah learning objective..."
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newObjective.trim()) return;
                        updateDraft((p) => ({
                          ...p,
                          objectives: [...p.objectives, newObjective.trim()],
                        }));
                        setNewObjective('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* 2. Shared Unit Vocabulary Bank */}
                <div
                  id="ls-unit-vocabulary"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2"
                >
                  <p className="text-xs font-extrabold text-slate-800">
                    Bank Kosakata Unit ({draft.vocabulary.length})
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    Klik kata untuk edit definisi — otomatis berubah di 3 mode.
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                    {draft.vocabulary.map((v) => (
                      <span
                        key={v.id}
                        title={`Klik untuk edit: ${v.definition}${v.example ? ` — "${v.example}"` : ''}`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold text-slate-900 ${editingVocabId === v.id
                          ? 'bg-sky-100 border-sky-400'
                          : 'bg-amber-100/90 border-amber-300'
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVocabId(v.id);
                            setNewVocabWord(v.word);
                            setNewVocabDef(v.definition);
                            setNewVocabEx(v.example || '');
                          }}
                          className="cursor-pointer hover:underline"
                        >
                          {v.word}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingVocabId === v.id) {
                              setEditingVocabId(null);
                              setNewVocabWord('');
                              setNewVocabDef('');
                              setNewVocabEx('');
                            }
                            updateDraft((p) => ({
                              ...p,
                              vocabulary: p.vocabulary.filter((item) => item.id !== v.id),
                            }));
                          }}
                          className="text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={newVocabWord}
                      onChange={(e) => setNewVocabWord(e.target.value)}
                      placeholder="Kata (e.g. seminar)"
                      className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11.5px]"
                    />
                    <input
                      type="text"
                      value={newVocabDef}
                      onChange={(e) => setNewVocabDef(e.target.value)}
                      placeholder="Definisi singkat..."
                      className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11.5px]"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newVocabEx}
                      onChange={(e) => setNewVocabEx(e.target.value)}
                      placeholder="Contoh kalimat (opsional)..."
                      className="flex-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11.5px]"
                    />
                    {editingVocabId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVocabId(null);
                          setNewVocabWord('');
                          setNewVocabDef('');
                          setNewVocabEx('');
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-600 cursor-pointer"
                      >
                        Batal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!newVocabWord.trim() || !newVocabDef.trim()) return;
                        if (editingVocabId) {
                          updateDraft((p) => ({
                            ...p,
                            vocabulary: p.vocabulary.map((item) =>
                              item.id === editingVocabId
                                ? {
                                  ...item,
                                  word: newVocabWord.trim(),
                                  definition: newVocabDef.trim(),
                                  example: newVocabEx.trim(),
                                }
                                : item
                            ),
                          }));
                          setEditingVocabId(null);
                        } else {
                          const item: UnitVocabItem = {
                            id: `voc-${Date.now()}`,
                            word: newVocabWord.trim(),
                            definition: newVocabDef.trim(),
                            example: newVocabEx.trim(),
                          };
                          updateDraft((p) => ({ ...p, vocabulary: [...p.vocabulary, item] }));
                        }
                        setNewVocabWord('');
                        setNewVocabDef('');
                        setNewVocabEx('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0da678] text-white text-xs font-bold cursor-pointer"
                    >
                      {editingVocabId ? 'Update' : '+ Kata'}
                    </button>
                  </div>
                </div>

                {/* 3. Sequential Unlock Rule */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                  <p className="text-xs font-extrabold text-slate-800">Aturan Unlock (Sekali Atur)</p>
                  <p className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                    ▶ Watch → 🎮 Gamified → 📖 SmartBook → ☑ Assessment
                  </p>
                  <label className="block text-[10.5px] font-bold text-slate-600">
                    Syarat membuka mode berikutnya:
                  </label>
                  <select
                    value={draft.unlockRule}
                    onChange={(e) =>
                      updateDraft((p) => ({ ...p, unlockRule: e.target.value as UnlockRuleType }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="complete_prev">Selesai 100% mode sebelumnya</option>
                    <option value="min_score_70">Selesai + skor minimum 70</option>
                    <option value="min_2_stars">Selesai + minimal 2 bintang</option>
                    <option value="unlocked">Tanpa kunci (semua mode terbuka)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 3 Large Color-Coded Mode Switcher Tabs */}
            <div id="ls-mode-workspace" className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setModeTab('watch')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${modeTab === 'watch'
                  ? 'bg-emerald-50 border-2 border-[#0da678]'
                  : 'bg-white border-slate-200 hover:border-emerald-300'
                  }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#0da678] text-white flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">1. Watch &amp; Explore</p>
                  <p className="text-[11px] text-slate-500 font-semibold">
                    {draft.watchVideos.length} video · transcript berkosakata
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setModeTab('gamified')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${modeTab === 'gamified'
                  ? 'bg-violet-50 border-2 border-[#7c5cd6]'
                  : 'bg-white border-slate-200 hover:border-violet-300'
                  }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#7c5cd6] text-white flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">2. Gamified Comprehension</p>
                  <p className="text-[11px] text-slate-500 font-semibold">
                    {draft.gamifiedActivities.length} aktivitas · skor &amp; bintang
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setModeTab('smartbook')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${modeTab === 'smartbook'
                  ? 'bg-sky-50 border-2 border-[#2563eb]'
                  : 'bg-white border-slate-200 hover:border-sky-300'
                  }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">3. SmartBook</p>
                  <p className="text-[11px] text-slate-500 font-semibold">
                    {draft.smartbookChapters.length} bab · blok interaktif Kotobee
                  </p>
                </div>
              </button>
            </div>

            {/* ================================================================= */}
            {/* 3-PANEL KOTOBEE WORKSPACE: LEFT STRUCTURE | CENTER CANVAS | RIGHT */}
            {/* ================================================================= */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* LEFT PANEL: STRUKTUR (3 cols) */}
              <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
                {modeTab === 'watch' && (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-slate-800">Video dalam Unit</p>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-slate-400 mr-1">#1 = Utama</span>
                        <button
                          type="button"
                          disabled={selectedVideoIdx <= 0}
                          onClick={() => {
                            if (selectedVideoIdx <= 0) return;
                            updateDraft((p) => {
                              const arr = [...p.watchVideos];
                              [arr[selectedVideoIdx - 1], arr[selectedVideoIdx]] = [
                                arr[selectedVideoIdx],
                                arr[selectedVideoIdx - 1],
                              ];
                              return {
                                ...p,
                                watchVideos: arr.map((v, i) => ({ ...v, isMain: i === 0 })),
                              };
                            });
                            setSelectedVideoIdx((i) => i - 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                          title="Naikkan urutan video"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedVideoIdx >= draft.watchVideos.length - 1}
                          onClick={() => {
                            if (selectedVideoIdx >= draft.watchVideos.length - 1) return;
                            updateDraft((p) => {
                              const arr = [...p.watchVideos];
                              [arr[selectedVideoIdx + 1], arr[selectedVideoIdx]] = [
                                arr[selectedVideoIdx],
                                arr[selectedVideoIdx + 1],
                              ];
                              return {
                                ...p,
                                watchVideos: arr.map((v, i) => ({ ...v, isMain: i === 0 })),
                              };
                            });
                            setSelectedVideoIdx((i) => i + 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                          title="Turunkan urutan video"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {draft.watchVideos.map((vid, idx) => {
                        const complete = Boolean(vid.title.trim() && (vid.transcript || '').trim().length >= 20);
                        return (
                          <div
                            key={vid.id}
                            onClick={() => setSelectedVideoIdx(idx)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${selectedVideoIdx === idx
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                              : 'bg-slate-50/70 border-slate-200/70 text-slate-700 hover:bg-slate-100'
                              }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold">{vid.title || 'Tanpa Judul'}</p>
                              <p className="text-[10.5px] text-slate-500">
                                {idx === 0 ? 'Video Utama' : 'Pendukung'} · {vid.duration || '00:00'}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-black ${complete ? 'text-emerald-600' : 'text-amber-600'
                                }`}
                            >
                              {complete ? '✓' : '!'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextVid: WatchVideoItem = {
                          id: `vid-${Date.now()}`,
                          title: 'Video Pendukung Baru',
                          videoUrl: '',
                          thumbnail: '/image/video-campus-life.webp',
                          duration: '05:00',
                          isMain: draft.watchVideos.length === 0,
                          subtitleLang: 'en',
                          overview: 'Deskripsi ringkas isi video pendukung.',
                          keyTakeaways: ['Poin penting pertama dari video ini.'],
                          transcript: '',
                        };
                        const nextIdx = draft.watchVideos.length;
                        updateDraft((p) => ({ ...p, watchVideos: [...p.watchVideos, nextVid] }));
                        setSelectedVideoIdx(nextIdx);
                      }}
                      className="w-full py-2 rounded-xl border border-dashed border-emerald-400 text-emerald-700 hover:bg-emerald-50 text-xs font-extrabold cursor-pointer"
                    >
                      + Tambah Video Pendukung
                    </button>
                  </>
                )}

                {modeTab === 'gamified' && (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-slate-800">Urutan Aktivitas</p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={selectedActIdx <= 0}
                          onClick={() => {
                            if (selectedActIdx <= 0) return;
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              [arr[selectedActIdx - 1], arr[selectedActIdx]] = [
                                arr[selectedActIdx],
                                arr[selectedActIdx - 1],
                              ];
                              return { ...p, gamifiedActivities: arr };
                            });
                            setSelectedActIdx((i) => i - 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                          title="Naikkan urutan"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedActIdx >= draft.gamifiedActivities.length - 1}
                          onClick={() => {
                            if (selectedActIdx >= draft.gamifiedActivities.length - 1) return;
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              [arr[selectedActIdx + 1], arr[selectedActIdx]] = [
                                arr[selectedActIdx],
                                arr[selectedActIdx + 1],
                              ];
                              return { ...p, gamifiedActivities: arr };
                            });
                            setSelectedActIdx((i) => i + 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                          title="Turunkan urutan"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {draft.gamifiedActivities.map((act, idx) => {
                        const ok =
                          act.questions.length > 0 &&
                          act.questions.every((q) => q.prompt.trim() && q.feedback.trim());
                        return (
                          <div
                            key={act.id}
                            onClick={() => setSelectedActIdx(idx)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${selectedActIdx === idx
                              ? 'bg-violet-50 border-violet-300 text-violet-950 font-bold'
                              : 'bg-slate-50/70 border-slate-200/70 text-slate-700 hover:bg-slate-100'
                              }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold">
                                {idx + 1}. {act.title}
                              </p>
                              <p className="text-[10.5px] text-slate-500">
                                {act.questions.length} soal · 3★ ≥ {act.star3MinScore}
                              </p>
                            </div>
                            <span className={`text-[11px] font-black ${ok ? 'text-emerald-600' : 'text-amber-600'}`}>
                              {ok ? '✓' : '!'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] text-slate-500 pt-1">
                      Klik salah satu Template Aktivitas di panel kanan untuk menambah aktivitas baru.
                    </p>
                  </>
                )}

                {modeTab === 'smartbook' && (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-slate-800">Daftar Bab SmartBook</p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={selectedChapterIdx <= 0}
                          onClick={() => {
                            if (selectedChapterIdx <= 0) return;
                            updateDraft((p) => {
                              const arr = [...p.smartbookChapters];
                              [arr[selectedChapterIdx - 1], arr[selectedChapterIdx]] = [
                                arr[selectedChapterIdx],
                                arr[selectedChapterIdx - 1],
                              ];
                              return { ...p, smartbookChapters: arr };
                            });
                            setSelectedChapterIdx((i) => i - 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedChapterIdx >= draft.smartbookChapters.length - 1}
                          onClick={() => {
                            if (selectedChapterIdx >= draft.smartbookChapters.length - 1) return;
                            updateDraft((p) => {
                              const arr = [...p.smartbookChapters];
                              [arr[selectedChapterIdx + 1], arr[selectedChapterIdx]] = [
                                arr[selectedChapterIdx],
                                arr[selectedChapterIdx + 1],
                              ];
                              return { ...p, smartbookChapters: arr };
                            });
                            setSelectedChapterIdx((i) => i + 1);
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {draft.smartbookChapters.map((ch, idx) => {
                        const ok =
                          (ch.tabs?.content?.length || 0) > 0 &&
                          (ch.tabs?.reflection?.length || 0) > 0;
                        return (
                          <div
                            key={ch.id}
                            onClick={() => {
                              setSelectedChapterIdx(idx);
                              setSelectedBlockId(null);
                            }}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${selectedChapterIdx === idx
                              ? 'bg-sky-50 border-sky-300 text-sky-950 font-bold'
                              : 'bg-slate-50/70 border-slate-200/70 text-slate-700 hover:bg-slate-100'
                              }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold">
                                {ch.number} {ch.title}
                              </p>
                              <p className="text-[10.5px] text-slate-500">
                                {(ch.tabs?.content?.length || 0)} blok Content ·{' '}
                                {(ch.tabs?.reflection?.length || 0)} Reflection
                              </p>
                            </div>
                            <span className={`text-[11px] font-black ${ok ? 'text-emerald-600' : 'text-amber-600'}`}>
                              {ok ? '✓' : '!'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = draft.smartbookChapters.length + 1;
                        const nextCh: SmartBookChapter = {
                          id: `ch-${Date.now()}`,
                          number: `${draft.unitNumber}.${nextIdx}`,
                          title: 'Bab SmartBook Baru',
                          tabs: {
                            content: [
                              {
                                id: `b-${Date.now()}`,
                                type: 'text',
                                heading: 'Pengantar Bab',
                                text: 'Tulis uraian materi bab ini.',
                              },
                            ],
                            key_points: [],
                            examples: [],
                            practice: [],
                            reflection: [],
                          },
                        };
                        updateDraft((p) => ({
                          ...p,
                          smartbookChapters: [...p.smartbookChapters, nextCh],
                        }));
                        setSelectedChapterIdx(draft.smartbookChapters.length);
                      }}
                      className="w-full py-2 rounded-xl border border-dashed border-sky-400 text-sky-700 hover:bg-sky-50 text-xs font-extrabold cursor-pointer"
                    >
                      + Tambah Bab SmartBook
                    </button>
                  </>
                )}
              </div>

              {/* CENTER PANEL: INTERACTIVE KOTOBEE CANVAS (6 cols) */}
              <div className="lg:col-span-6 bg-slate-100/80 rounded-2xl border border-slate-200 p-3.5 space-y-3">
                <div
                  className={`bg-white rounded-xl border border-slate-200 p-4 sm:p-5 mx-auto transition-all space-y-4 ${viewport === 'phone'
                    ? 'max-w-[350px]'
                    : viewport === 'tablet'
                      ? 'max-w-[500px]'
                      : 'max-w-[680px]'
                    }`}
                >
                  {/* MODE 1 CANVAS: WATCH & EXPLORE */}
                  {modeTab === 'watch' && curVideo && (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#0da678]">
                          Watch &amp; Explore · {selectedVideoIdx === 0 ? 'Video Utama' : 'Video Pendukung'}
                        </span>
                        {draft.watchVideos.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              updateDraft((p) => ({
                                ...p,
                                watchVideos: p.watchVideos.filter((_, i) => i !== selectedVideoIdx),
                              }));
                              setSelectedVideoIdx(0);
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Hapus Video
                          </button>
                        )}
                      </div>

                      <h3 className="text-lg font-black text-slate-900">{curVideo.title}</h3>

                      {/* Live Video Player / Poster */}
                      {toYouTubeEmbed(curVideo.videoUrl) ? (
                        <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                          <iframe
                            src={toYouTubeEmbed(curVideo.videoUrl)!}
                            title={curVideo.title}
                            className="w-full h-full"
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
                      ) : (
                        <div className="aspect-video rounded-xl bg-[#0b3d5c] text-white p-5 flex flex-col justify-between">
                          <span className="self-start px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[11px] font-bold">
                            Unit {draft.unitNumber} · {curVideo.duration}
                          </span>
                          <div>
                            <p className="text-lg font-black">{curVideo.title}</p>
                            <p className="text-xs text-slate-300 mt-1">
                              Tempel URL YouTube atau unggah file MP4 di panel kanan.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Watch Subtabs */}
                      <div className="flex border-b border-slate-200 gap-2">
                        {[
                          { id: 'overview' as const, label: 'Overview' },
                          { id: 'takeaways' as const, label: 'Key Takeaways' },
                          { id: 'transcript' as const, label: 'Transcript (Vocab Highlight)' },
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setWatchSubTab(t.id)}
                            className={`px-3 py-2 text-xs font-extrabold border-b-2 -mb-px cursor-pointer ${watchSubTab === t.id
                              ? 'border-[#0da678] text-[#0da678]'
                              : 'border-transparent text-slate-500 hover:text-slate-800'
                              }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {watchSubTab === 'overview' && (
                        <div className="space-y-2.5">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase">
                            About This Video (Overview)
                          </label>
                          <textarea
                            rows={3}
                            value={curVideo.overview}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.watchVideos];
                                arr[selectedVideoIdx] = { ...curVideo, overview: e.target.value };
                                return { ...p, watchVideos: arr };
                              })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                            placeholder="Ringkasan topik & konteks percakapan di video ini..."
                          />
                          <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs space-y-1">
                            <p className="font-extrabold text-emerald-900">
                              Unit Learning Goals (Otomatis dari Level Unit):
                            </p>
                            {draft.objectives.map((o, i) => (
                              <p key={i} className="text-emerald-800">
                                • {o}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {watchSubTab === 'takeaways' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase">
                            Key Takeaways (Satu poin per baris)
                          </label>
                          <textarea
                            rows={4}
                            value={(curVideo.keyTakeaways || []).join('\n')}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.watchVideos];
                                arr[selectedVideoIdx] = {
                                  ...curVideo,
                                  keyTakeaways: e.target.value.split('\n'),
                                };
                                return { ...p, watchVideos: arr };
                              })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                            placeholder="Tulis poin-poin inti video (tekan Enter untuk baris baru)..."
                          />
                        </div>
                      )}

                      {watchSubTab === 'transcript' && (
                        <div className="space-y-3">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase">
                            Transcript Video (Kata dari Bank Kosakata Unit otomatis di-highlight)
                          </label>
                          <textarea
                            rows={5}
                            value={curVideo.transcript}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.watchVideos];
                                arr[selectedVideoIdx] = { ...curVideo, transcript: e.target.value };
                                return { ...p, watchVideos: arr };
                              })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                            placeholder="[00:12] Speaker: Write video transcript here..."
                          />
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                            <p className="text-[10.5px] font-extrabold uppercase text-slate-500">
                              Live Preview Transcript Mahasiswa (Klik kata kuning):
                            </p>
                            <VocabHighlightedText
                              text={curVideo.transcript}
                              vocabulary={draft.vocabulary}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* MODE 2 CANVAS: GAMIFIED COMPREHENSION BUILDER */}
                  {modeTab === 'gamified' && curAct && (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#7c5cd6]">
                          Aktivitas {selectedActIdx + 1} · {curAct.template.replace(/_/g, ' ')}
                        </span>
                        {draft.gamifiedActivities.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              updateDraft((p) => ({
                                ...p,
                                gamifiedActivities: p.gamifiedActivities.filter(
                                  (_, i) => i !== selectedActIdx
                                ),
                              }));
                              setSelectedActIdx(0);
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Hapus Aktivitas
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                            Judul Aktivitas
                          </label>
                          <input
                            type="text"
                            value={curAct.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.gamifiedActivities];
                                arr[selectedActIdx] = { ...curAct, title: e.target.value };
                                return { ...p, gamifiedActivities: arr };
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                            Jenis Template
                          </label>
                          <select
                            value={curAct.template}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.gamifiedActivities];
                                arr[selectedActIdx] = {
                                  ...curAct,
                                  template: e.target.value as GamifiedTemplateKey,
                                };
                                return { ...p, gamifiedActivities: arr };
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                          >
                            {GAMIFIED_TEMPLATES.map((t) => (
                              <option key={t.key} value={t.key}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                        <div>
                          <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                            Skor Maksimum Aktivitas
                          </label>
                          <input
                            type="number"
                            min={10}
                            max={1000}
                            step={10}
                            value={curAct.maxScore}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.gamifiedActivities];
                                arr[selectedActIdx] = {
                                  ...curAct,
                                  maxScore: Math.max(10, Number(e.target.value) || 100),
                                };
                                return { ...p, gamifiedActivities: arr };
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                            Syarat 3 Bintang: Skor ≥ {curAct.star3MinScore}%
                          </label>
                          <input
                            type="range"
                            min={60}
                            max={100}
                            step={5}
                            value={curAct.star3MinScore}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.gamifiedActivities];
                                arr[selectedActIdx] = {
                                  ...curAct,
                                  star3MinScore: Number(e.target.value),
                                };
                                return { ...p, gamifiedActivities: arr };
                              })
                            }
                            className="w-full accent-violet-600"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                          Instruksi untuk Mahasiswa
                        </label>
                        <input
                          type="text"
                          value={curAct.instruction}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              arr[selectedActIdx] = { ...curAct, instruction: e.target.value };
                              return { ...p, gamifiedActivities: arr };
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                          Konteks Bacaan / Transkrip Audio / Skenario (Opsional)
                        </label>
                        <textarea
                          rows={2}
                          value={curAct.context || ''}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              arr[selectedActIdx] = { ...curAct, context: e.target.value };
                              return { ...p, gamifiedActivities: arr };
                            })
                          }
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      {curAct.template === 'vocabulary_game' && draft.vocabulary.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const generated = draft.vocabulary.map((voc, i) => {
                              const distractors = draft.vocabulary
                                .filter((other) => other.id !== voc.id)
                                .slice(0, 3)
                                .map((d) => d.word);
                              while (distractors.length < 3) {
                                distractors.push(['seminar', 'campus', 'syllabus'][distractors.length] || 'study');
                              }
                              const answerIndex = i % 4;
                              const opts = [...distractors];
                              opts.splice(answerIndex, 0, voc.word);
                              return {
                                id: `q-voc-${Date.now()}-${i}`,
                                prompt: `Which vocabulary word means: "${voc.definition}"?`,
                                options: opts,
                                answerIndex,
                                feedback: `Correct! "${voc.word}" — ${voc.definition}`,
                              };
                            });
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              arr[selectedActIdx] = { ...curAct, questions: generated };
                              return { ...p, gamifiedActivities: arr };
                            });
                            notify(`${generated.length} soal Vocabulary Game dibuat otomatis dari Bank Kosakata Unit!`);
                          }}
                          className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-extrabold cursor-pointer"
                        >
                          ✦ Buat {draft.vocabulary.length} Soal Otomatis dari Bank Kosakata Unit
                        </button>
                      )}

                      {/* Questions Builder */}
                      <div className="space-y-3">
                        {curAct.questions.map((q, qIdx) => (
                          <div
                            key={q.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-violet-800">
                                Soal #{qIdx + 1}
                              </span>
                              {curAct.questions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraft((p) => {
                                      const arr = [...p.gamifiedActivities];
                                      arr[selectedActIdx] = {
                                        ...curAct,
                                        questions: curAct.questions.filter((_, i) => i !== qIdx),
                                      };
                                      return { ...p, gamifiedActivities: arr };
                                    })
                                  }
                                  className="text-[11px] text-rose-600 font-bold cursor-pointer"
                                >
                                  Hapus Soal
                                </button>
                              )}
                            </div>

                            <input
                              type="text"
                              value={q.prompt}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const arr = [...p.gamifiedActivities];
                                  const qs = [...curAct.questions];
                                  qs[qIdx] = { ...q, prompt: e.target.value };
                                  arr[selectedActIdx] = { ...curAct, questions: qs };
                                  return { ...p, gamifiedActivities: arr };
                                })
                              }
                              placeholder="Tulis pertanyaan..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                            />

                            <div className="space-y-1.5">
                              {q.options.map((opt, optIdx) => {
                                const isKey = q.answerIndex === optIdx;
                                return (
                                  <div key={optIdx} className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) =>
                                        updateDraft((p) => {
                                          const arr = [...p.gamifiedActivities];
                                          const qs = [...curAct.questions];
                                          const opts = [...q.options];
                                          opts[optIdx] = e.target.value;
                                          qs[qIdx] = { ...q, options: opts };
                                          arr[selectedActIdx] = { ...curAct, questions: qs };
                                          return { ...p, gamifiedActivities: arr };
                                        })
                                      }
                                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft((p) => {
                                          const arr = [...p.gamifiedActivities];
                                          const qs = [...curAct.questions];
                                          qs[qIdx] = { ...q, answerIndex: optIdx };
                                          arr[selectedActIdx] = { ...curAct, questions: qs };
                                          return { ...p, gamifiedActivities: arr };
                                        })
                                      }
                                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${isKey
                                        ? 'bg-[#0da678] text-white'
                                        : 'bg-white border border-slate-200 text-slate-500'
                                        }`}
                                    >
                                      {isKey ? '✓ Kunci' : 'Kunci'}
                                    </button>
                                    {q.options.length > 2 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateDraft((p) => {
                                            const arr = [...p.gamifiedActivities];
                                            const qs = [...curAct.questions];
                                            const opts = q.options.filter((_, i) => i !== optIdx);
                                            qs[qIdx] = {
                                              ...q,
                                              options: opts,
                                              answerIndex: Math.min(q.answerIndex, opts.length - 1),
                                            };
                                            arr[selectedActIdx] = { ...curAct, questions: qs };
                                            return { ...p, gamifiedActivities: arr };
                                          })
                                        }
                                        className="px-1.5 py-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                        title="Hapus pilihan"
                                      >
                                        ×
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const arr = [...p.gamifiedActivities];
                                    const qs = [...curAct.questions];
                                    qs[qIdx] = { ...q, options: [...q.options, 'Pilihan baru'] };
                                    arr[selectedActIdx] = { ...curAct, questions: qs };
                                    return { ...p, gamifiedActivities: arr };
                                  })
                                }
                                className="text-[11px] font-bold text-violet-700 hover:underline cursor-pointer"
                              >
                                + Tambah Pilihan Jawaban
                              </button>
                            </div>

                            <input
                              type="text"
                              value={q.feedback}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const arr = [...p.gamifiedActivities];
                                  const qs = [...curAct.questions];
                                  qs[qIdx] = { ...q, feedback: e.target.value };
                                  arr[selectedActIdx] = { ...curAct, questions: qs };
                                  return { ...p, gamifiedActivities: arr };
                                })
                              }
                              placeholder="Feedback penjelasan setelah mahasiswa menjawab..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 text-xs"
                            />
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => {
                              const arr = [...p.gamifiedActivities];
                              arr[selectedActIdx] = {
                                ...curAct,
                                questions: [
                                  ...curAct.questions,
                                  {
                                    id: `q-${Date.now()}`,
                                    prompt: 'Pertanyaan baru...',
                                    options: ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'],
                                    answerIndex: 0,
                                    feedback: 'Penjelasan jawaban benar.',
                                  },
                                ],
                              };
                              return { ...p, gamifiedActivities: arr };
                            })
                          }
                          className="w-full py-2 rounded-xl border border-dashed border-violet-400 text-violet-700 hover:bg-violet-50 text-xs font-extrabold cursor-pointer"
                        >
                          + Tambah Soal dalam Aktivitas Ini
                        </button>
                      </div>
                    </div>
                  )}

                  {/* MODE 3 CANVAS: KOTOBEE-STYLE SMARTBOOK CHAPTER EDITOR */}
                  {modeTab === 'smartbook' && curChapter && (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={curChapter.number}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const chs = [...p.smartbookChapters];
                                chs[selectedChapterIdx] = { ...curChapter, number: e.target.value };
                                return { ...p, smartbookChapters: chs };
                              })
                            }
                            className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-xs font-black text-sky-700"
                          />
                          <input
                            type="text"
                            value={curChapter.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const chs = [...p.smartbookChapters];
                                chs[selectedChapterIdx] = { ...curChapter, title: e.target.value };
                                return { ...p, smartbookChapters: chs };
                              })
                            }
                            className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 text-sm font-black text-slate-900"
                          />
                        </div>
                        {draft.smartbookChapters.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              updateDraft((p) => ({
                                ...p,
                                smartbookChapters: p.smartbookChapters.filter(
                                  (_, i) => i !== selectedChapterIdx
                                ),
                              }));
                              setSelectedChapterIdx(0);
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Hapus Bab
                          </button>
                        )}
                      </div>

                      {/* 5 SmartBook Subtabs */}
                      <div className="flex flex-wrap border-b border-slate-200 gap-1">
                        {SMARTBOOK_TABS.map((t) => {
                          const count = curChapter.tabs?.[t.key]?.length || 0;
                          return (
                            <button
                              key={t.key}
                              type="button"
                              onClick={() => {
                                setSmartTab(t.key);
                                setSelectedBlockId(null);
                              }}
                              className={`px-3 py-2 text-xs font-extrabold border-b-2 -mb-px cursor-pointer ${smartTab === t.key
                                ? 'border-[#2563eb] text-[#2563eb]'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                                }`}
                            >
                              {t.label} ({count})
                            </button>
                          );
                        })}
                      </div>

                      {/* Interactive Kotobee Blocks Canvas */}
                      {curBlocks.length === 0 ? (
                        <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center space-y-1.5">
                          <p className="text-xs font-bold text-slate-700">
                            Tab {smartTab.replace('_', ' ')} ini masih kosong
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Klik tombol di panel kanan (Teks, Gambar, Video, Audio, Popup Kosakata, atau Kuis Sisipan) untuk menyisipkan blok.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {curBlocks.map((blk, bIdx) => {
                            const isSel = selectedBlockId === blk.id;
                            const matchedVocab = draft.vocabulary.find(
                              (v) => v.word.toLowerCase() === (blk.vocabWord || '').toLowerCase()
                            );
                            return (
                              <div
                                key={blk.id}
                                onClick={() => setSelectedBlockId(blk.id)}
                                className={`relative p-3.5 rounded-xl border-2 transition-all cursor-pointer ${isSel
                                  ? 'border-[#2563eb] bg-sky-50/40'
                                  : 'border-slate-100 hover:border-slate-300 bg-white'
                                  }`}
                              >
                                {isSel && (
                                  <div className="absolute -top-3 right-2 flex items-center gap-1 bg-[#111C4E] text-white rounded-lg px-1.5 py-0.5 shadow-xs">
                                    <button
                                      type="button"
                                      disabled={bIdx === 0}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDraft((p) => {
                                          const chs = [...p.smartbookChapters];
                                          const list = [...curBlocks];
                                          [list[bIdx - 1], list[bIdx]] = [list[bIdx], list[bIdx - 1]];
                                          chs[selectedChapterIdx] = {
                                            ...curChapter,
                                            tabs: { ...curChapter.tabs, [smartTab]: list },
                                          };
                                          return { ...p, smartbookChapters: chs };
                                        });
                                      }}
                                      className="p-1 disabled:opacity-40 cursor-pointer"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={bIdx >= curBlocks.length - 1}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDraft((p) => {
                                          const chs = [...p.smartbookChapters];
                                          const list = [...curBlocks];
                                          [list[bIdx + 1], list[bIdx]] = [list[bIdx], list[bIdx + 1]];
                                          chs[selectedChapterIdx] = {
                                            ...curChapter,
                                            tabs: { ...curChapter.tabs, [smartTab]: list },
                                          };
                                          return { ...p, smartbookChapters: chs };
                                        });
                                      }}
                                      className="p-1 disabled:opacity-40 cursor-pointer"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDraft((p) => {
                                          const chs = [...p.smartbookChapters];
                                          const list = curBlocks.filter((item) => item.id !== blk.id);
                                          chs[selectedChapterIdx] = {
                                            ...curChapter,
                                            tabs: { ...curChapter.tabs, [smartTab]: list },
                                          };
                                          return { ...p, smartbookChapters: chs };
                                        });
                                        setSelectedBlockId(null);
                                      }}
                                      className="p-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}

                                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                                  Blok {blk.type.replace('_', ' ')}
                                </span>

                                {blk.type === 'text' && (
                                  <div className="space-y-1">
                                    {blk.heading && (
                                      <p className="text-sm font-extrabold text-slate-900">{blk.heading}</p>
                                    )}
                                    <VocabHighlightedText
                                      text={blk.text || ''}
                                      vocabulary={draft.vocabulary}
                                    />
                                  </div>
                                )}

                                {blk.type === 'image' && (
                                  <div className="space-y-1.5">
                                    {blk.mediaUrl ? (
                                      <SignedImage
                                        src={blk.mediaUrl}
                                        alt={blk.caption || 'SmartBook illustration'}
                                        className="w-full max-h-52 object-cover rounded-lg border border-slate-200"
                                      />
                                    ) : (
                                      <div className="p-6 rounded-lg bg-slate-100 text-center text-xs text-slate-500">
                                        Unggah atau isi URL gambar di panel properti kanan
                                      </div>
                                    )}
                                    {blk.caption && (
                                      <p className="text-[11px] text-slate-500 italic">{blk.caption}</p>
                                    )}
                                  </div>
                                )}

                                {blk.type === 'video' && (
                                  <div className="space-y-1.5">
                                    {toYouTubeEmbed(blk.mediaUrl || '') ? (
                                      <div className="aspect-video rounded-lg overflow-hidden bg-slate-900">
                                        <iframe
                                          src={toYouTubeEmbed(blk.mediaUrl || '')!}
                                          title={blk.caption || 'SmartBook video'}
                                          className="w-full h-full"
                                          allowFullScreen
                                        />
                                      </div>
                                    ) : blk.mediaUrl ? (
                                      <VideoPlayer src={blk.mediaUrl} controls className="w-full rounded-lg" />
                                    ) : (
                                      <div className="p-5 rounded-lg bg-slate-900 text-white text-xs text-center">
                                        Isi URL YouTube / MP4 di panel kanan
                                      </div>
                                    )}
                                    {blk.caption && <p className="text-[11px] text-slate-500">{blk.caption}</p>}
                                  </div>
                                )}

                                {blk.type === 'audio' && (
                                  <div className="space-y-1.5">
                                    {blk.mediaUrl ? (
                                      <SignedAudio src={blk.mediaUrl} controls className="w-full" />
                                    ) : (
                                      <div className="p-3 rounded-lg bg-slate-100 text-xs text-slate-600">
                                        Unggah file audio (.mp3/.wav) di panel kanan
                                      </div>
                                    )}
                                    {blk.caption && <p className="text-[11px] text-slate-500">{blk.caption}</p>}
                                  </div>
                                )}

                                {blk.type === 'vocab_popup' && (
                                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-1 text-xs">
                                    <p className="font-extrabold text-sky-900">
                                      ✦ Popup Kosakata: &ldquo;{blk.vocabWord}&rdquo;
                                    </p>
                                    <p className="text-slate-700">
                                      {matchedVocab
                                        ? matchedVocab.definition
                                        : 'Pilih kata dari Bank Kosakata Unit di panel kanan.'}
                                    </p>
                                  </div>
                                )}

                                {blk.type === 'inline_quiz' && (
                                  <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1.5 text-xs">
                                    <p className="font-extrabold text-slate-900">? {blk.question}</p>
                                    {(blk.options || []).map((o, oi) => (
                                      <div
                                        key={oi}
                                        className={`px-2.5 py-1.5 rounded-lg border ${blk.answerIndex === oi
                                          ? 'bg-emerald-100 border-emerald-400 font-bold text-emerald-950'
                                          : 'bg-white border-slate-200 text-slate-600'
                                          }`}
                                      >
                                        {o} {blk.answerIndex === oi ? '✓' : ''}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Viewport Bar */}
                <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-500">Preview Canvas:</span>
                    {[
                      { id: 'desktop' as const, label: 'Desktop', icon: Monitor },
                      { id: 'tablet' as const, label: 'Tablet', icon: Tablet },
                      { id: 'phone' as const, label: 'HP', icon: Smartphone },
                    ].map((vp) => {
                      const Icon = vp.icon;
                      return (
                        <button
                          key={vp.id}
                          type="button"
                          onClick={() => setViewport(vp.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer ${viewport === vp.id
                            ? 'bg-[#111C4E] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{vp.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Penutup Unit: ☑ Assessment Tasks ({draft.unlockRule === 'unlocked' ? 'Terbuka' : 'Terkunci s.d. SmartBook selesai'})
                  </span>
                </div>
              </div>

              {/* RIGHT PANEL: CONTEXTUAL TOOLBOX & INSPECTOR (3 cols) */}
              <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
                {modeTab === 'watch' && curVideo && (
                  <>
                    <p className="text-xs font-black text-slate-800">Toolbox · Watch &amp; Explore</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setUploadTarget('watch_video');
                          mediaUploadRef.current?.click();
                        }}
                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50 text-xs font-bold flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#0da678]" />
                        <span>Upload MP4</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadTarget('watch_thumb');
                          mediaUploadRef.current?.click();
                        }}
                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50 text-xs font-bold flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-4 h-4 text-[#0da678]" />
                        <span>Thumbnail</span>
                      </button>
                    </div>

                    <div className="space-y-2.5 pt-1 border-t border-slate-100 text-xs">
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">
                          Judul Video
                        </label>
                        <input
                          type="text"
                          value={curVideo.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const arr = [...p.watchVideos];
                              arr[selectedVideoIdx] = { ...curVideo, title: e.target.value };
                              return { ...p, watchVideos: arr };
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">
                          URL Video (YouTube / MP4)
                        </label>
                        <input
                          type="text"
                          value={curVideo.videoUrl}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const arr = [...p.watchVideos];
                              arr[selectedVideoIdx] = { ...curVideo, videoUrl: e.target.value };
                              return { ...p, watchVideos: arr };
                            })
                          }
                          placeholder="https://www.youtube.com/watch?v=..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">
                          URL Thumbnail Poster
                        </label>
                        <input
                          type="text"
                          value={curVideo.thumbnail}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const arr = [...p.watchVideos];
                              arr[selectedVideoIdx] = { ...curVideo, thumbnail: e.target.value };
                              return { ...p, watchVideos: arr };
                            })
                          }
                          placeholder="/image/video-campus-life.webp"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">
                            Durasi
                          </label>
                          <input
                            type="text"
                            value={curVideo.duration}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.watchVideos];
                                arr[selectedVideoIdx] = { ...curVideo, duration: e.target.value };
                                return { ...p, watchVideos: arr };
                              })
                            }
                            placeholder="12:34"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">
                            Subtitle
                          </label>
                          <select
                            value={curVideo.subtitleLang}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const arr = [...p.watchVideos];
                                arr[selectedVideoIdx] = {
                                  ...curVideo,
                                  subtitleLang: e.target.value as any,
                                };
                                return { ...p, watchVideos: arr };
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="en_id">EN + ID</option>
                            <option value="en">English</option>
                            <option value="none">Belum ada</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWatchSubTab('transcript')}
                        className="w-full py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs cursor-pointer"
                      >
                        ✦ Cek Penanda Kosakata di Transcript
                      </button>
                    </div>
                  </>
                )}

                {modeTab === 'gamified' && (
                  <>
                    <p className="text-xs font-black text-slate-800">Template Aktivitas</p>
                    <p className="text-[11px] text-slate-500">
                      Klik template untuk menambah aktivitas baru di akhir urutan main mahasiswa.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {GAMIFIED_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.key}
                          type="button"
                          onClick={() => addActivityFromTemplate(tpl.key, tpl.label)}
                          className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-violet-400 hover:bg-violet-50 text-left transition-colors cursor-pointer space-y-0.5"
                        >
                          <p className="text-xs font-extrabold text-slate-800 leading-tight">{tpl.label}</p>
                          <p className="text-[10px] text-slate-500 leading-tight">{tpl.short}</p>
                        </button>
                      ))}
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600">
                      Achievement &amp; Leaderboard bukan konten manual — sistem otomatis menghitungnya dari skor &amp; syarat bintang tiap aktivitas.
                    </div>
                  </>
                )}

                {modeTab === 'smartbook' && (
                  <>
                    <p className="text-xs font-black text-slate-800">Sisipkan Blok (Kotobee)</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { type: 'text' as const, label: 'Teks', icon: Type },
                        { type: 'image' as const, label: 'Gambar', icon: ImageIcon },
                        { type: 'video' as const, label: 'Video', icon: Video },
                        { type: 'audio' as const, label: 'Audio', icon: Headphones },
                        { type: 'vocab_popup' as const, label: 'Popup Kosakata', icon: Sparkles },
                        { type: 'inline_quiz' as const, label: 'Kuis Sisipan', icon: FileQuestion },
                      ].map((b) => {
                        const Icon = b.icon;
                        return (
                          <button
                            key={b.type}
                            type="button"
                            onClick={() => insertSmartBookBlock(b.type)}
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-sky-400 hover:bg-sky-50 text-xs font-bold flex flex-col items-center gap-1 cursor-pointer"
                          >
                            <Icon className="w-4 h-4 text-[#2563eb]" />
                            <span>{b.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Block Inspector */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5 text-xs">
                      <p className="font-extrabold text-slate-800">Properti Blok Terpilih</p>
                      {!selectedBlock ? (
                        <p className="text-[11px] text-slate-500">
                          Klik salah satu blok di canvas tengah untuk mengedit isi, media, atau kunci kuisnya.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedBlock.type === 'text' && (
                            <>
                              <input
                                type="text"
                                value={selectedBlock.heading || ''}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, heading: e.target.value } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                placeholder="Subjudul blok..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                              />
                              <textarea
                                rows={5}
                                value={selectedBlock.text || ''}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, text: e.target.value } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                placeholder="Isi paragraf..."
                                className="w-full p-2 rounded-lg border border-slate-200"
                              />
                            </>
                          )}

                          {(selectedBlock.type === 'image' ||
                            selectedBlock.type === 'video' ||
                            selectedBlock.type === 'audio') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadTarget('block_media');
                                    mediaUploadRef.current?.click();
                                  }}
                                  className="w-full py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 font-bold cursor-pointer"
                                >
                                  Unggah File dari Komputer
                                </button>
                                <input
                                  type="text"
                                  value={selectedBlock.mediaUrl || ''}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const chs = [...p.smartbookChapters];
                                      const list = curBlocks.map((b) =>
                                        b.id === selectedBlock.id ? { ...b, mediaUrl: e.target.value } : b
                                      );
                                      chs[selectedChapterIdx] = {
                                        ...curChapter!,
                                        tabs: { ...curChapter!.tabs, [smartTab]: list },
                                      };
                                      return { ...p, smartbookChapters: chs };
                                    })
                                  }
                                  placeholder="Atau tempel URL media..."
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.caption || ''}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const chs = [...p.smartbookChapters];
                                      const list = curBlocks.map((b) =>
                                        b.id === selectedBlock.id ? { ...b, caption: e.target.value } : b
                                      );
                                      chs[selectedChapterIdx] = {
                                        ...curChapter!,
                                        tabs: { ...curChapter!.tabs, [smartTab]: list },
                                      };
                                      return { ...p, smartbookChapters: chs };
                                    })
                                  }
                                  placeholder="Caption / keterangan..."
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                                />
                              </>
                            )}

                          {selectedBlock.type === 'vocab_popup' && (
                            <div className="space-y-2">
                              <div>
                                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">
                                  Pilih Kata dari Bank Kosakata Unit
                                </label>
                                <select
                                  value={selectedBlock.vocabWord || ''}
                                  onChange={(e) =>
                                    updateDraft((p) => {
                                      const chs = [...p.smartbookChapters];
                                      const list = curBlocks.map((b) =>
                                        b.id === selectedBlock.id ? { ...b, vocabWord: e.target.value } : b
                                      );
                                      chs[selectedChapterIdx] = {
                                        ...curChapter!,
                                        tabs: { ...curChapter!.tabs, [smartTab]: list },
                                      };
                                      return { ...p, smartbookChapters: chs };
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                                >
                                  {draft.vocabulary.map((v) => (
                                    <option key={v.id} value={v.word}>
                                      {v.word} — {v.definition.slice(0, 32)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <input
                                type="text"
                                value={selectedBlock.text || ''}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, text: e.target.value } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                placeholder="Catatan / instruksi popup..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                              />
                            </div>
                          )}

                          {selectedBlock.type === 'inline_quiz' && (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={selectedBlock.question || ''}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, question: e.target.value } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                placeholder="Pertanyaan kuis sisipan..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                              />
                              {(selectedBlock.options || []).map((opt, oi) => (
                                <div key={oi} className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) =>
                                      updateDraft((p) => {
                                        const chs = [...p.smartbookChapters];
                                        const nextOpts = [...(selectedBlock.options || [])];
                                        nextOpts[oi] = e.target.value;
                                        const list = curBlocks.map((b) =>
                                          b.id === selectedBlock.id ? { ...b, options: nextOpts } : b
                                        );
                                        chs[selectedChapterIdx] = {
                                          ...curChapter!,
                                          tabs: { ...curChapter!.tabs, [smartTab]: list },
                                        };
                                        return { ...p, smartbookChapters: chs };
                                      })
                                    }
                                    className="flex-1 px-2 py-1 rounded border border-slate-200"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDraft((p) => {
                                        const chs = [...p.smartbookChapters];
                                        const list = curBlocks.map((b) =>
                                          b.id === selectedBlock.id ? { ...b, answerIndex: oi } : b
                                        );
                                        chs[selectedChapterIdx] = {
                                          ...curChapter!,
                                          tabs: { ...curChapter!.tabs, [smartTab]: list },
                                        };
                                        return { ...p, smartbookChapters: chs };
                                      })
                                    }
                                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${selectedBlock.answerIndex === oi
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 text-slate-500'
                                      }`}
                                  >
                                    ✓
                                  </button>
                                  {(selectedBlock.options || []).length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft((p) => {
                                          const chs = [...p.smartbookChapters];
                                          const nextOpts = (selectedBlock.options || []).filter(
                                            (_, i) => i !== oi
                                          );
                                          const list = curBlocks.map((b) =>
                                            b.id === selectedBlock.id
                                              ? {
                                                ...b,
                                                options: nextOpts,
                                                answerIndex: Math.min(
                                                  b.answerIndex || 0,
                                                  nextOpts.length - 1
                                                ),
                                              }
                                              : b
                                          );
                                          chs[selectedChapterIdx] = {
                                            ...curChapter!,
                                            tabs: { ...curChapter!.tabs, [smartTab]: list },
                                          };
                                          return { ...p, smartbookChapters: chs };
                                        })
                                      }
                                      className="px-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const nextOpts = [...(selectedBlock.options || []), 'Pilihan baru'];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, options: nextOpts } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                              >
                                + Tambah Pilihan
                              </button>
                              <input
                                type="text"
                                value={selectedBlock.feedback || ''}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const chs = [...p.smartbookChapters];
                                    const list = curBlocks.map((b) =>
                                      b.id === selectedBlock.id ? { ...b, feedback: e.target.value } : b
                                    );
                                    chs[selectedChapterIdx] = {
                                      ...curChapter!,
                                      tabs: { ...curChapter!.tabs, [smartTab]: list },
                                    };
                                    return { ...p, smartbookChapters: chs };
                                  })
                                }
                                placeholder="Feedback penjelasan kuis..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 3: LIVE STUDENT UNLOCK SIMULATION PREVIEW                      */}
        {/* ===================================================================== */}
        {screen === 'preview' && draft && previewStudentUnit && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Preview Mahasiswa (WYSIWYG) - Unit {draft.unitNumber}: {draft.unitTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  Tampilan ini menggunakan pemutar mahasiswa sesungguhnya (Watch &amp; Explore, Gamified, dan SmartBook Reader) dengan aturan unlock: {draft.unlockRule}.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSimMode('watch');
                    setSimProgress({
                      watchCompleted: false,
                      watchedVideoIds: [],
                      gamifiedCompleted: false,
                      gamifiedScore: 0,
                      gamifiedStars: 0,
                      activityScores: {},
                      smartbookCompleted: false,
                      bookmarkedChapterIds: [],
                      readChapterIds: [],
                      reflectionAnswers: {},
                      annotations: [],
                    });
                    notify('Simulasi progres mahasiswa direset.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Simulasi</span>
                </button>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setScreen('editor')}
                    className="px-3.5 py-1.5 rounded-xl bg-[#111C4E] text-white text-xs font-bold cursor-pointer"
                  >
                    Kembali ke Editor
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: '1. Watch & Explore', locked: false, done: simWatchDone },
                { label: '2. Gamified Comprehension', locked: simGamifiedLocked, done: simGameDone },
                { label: '3. SmartBook', locked: simSmartbookLocked, done: simBookDone },
                { label: '4. Assessment Tasks', locked: simAssessmentLocked, done: false },
              ].map((st, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs font-bold"
                >
                  <span className="text-slate-800 truncate">{st.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] shrink-0 ${st.done
                      ? 'bg-emerald-100 text-emerald-800'
                      : st.locked
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-sky-100 text-sky-800'
                      }`}
                  >
                    {st.done ? 'Selesai' : st.locked ? 'Terkunci' : 'Terbuka'}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 sm:p-4">
              <DynamicUnitPlayer
                units={[previewStudentUnit]}
                selectedUnitId={draft.id}
                onSelectUnit={() => {}}
                activeTab={simMode === 'watch' ? 'watch-explore' : simMode === 'gamified' ? 'gamified' : 'smartbook'}
                onTabChange={(t) =>
                  setSimMode(t === 'watch-explore' ? 'watch' : t === 'gamified' ? 'gamified' : 'smartbook')
                }
                onSaveProgress={async (_unitId: string, patch: StudentProgressPatch) => {
                  setSimProgress((prev) => {
                    const next = { ...prev };
                    if (patch.watchCompleted !== undefined) next.watchCompleted = patch.watchCompleted;
                    if (patch.watchedVideoId && !next.watchedVideoIds.includes(patch.watchedVideoId)) {
                      next.watchedVideoIds = [...next.watchedVideoIds, patch.watchedVideoId];
                    }
                    if (patch.activityResult) {
                      const prevAct = next.activityScores[patch.activityResult.activityId];
                      const bestScore = Math.max(prevAct?.score || 0, patch.activityResult.score);
                      const stars = bestScore >= 90 ? 3 : bestScore >= 70 ? 2 : bestScore > 0 ? 1 : 0;
                      next.activityScores = {
                        ...next.activityScores,
                        [patch.activityResult.activityId]: {
                          score: bestScore,
                          stars,
                          attempts: (prevAct?.attempts || 0) + 1,
                        },
                      };
                      const vals = Object.values(next.activityScores);
                      const avg = vals.length
                        ? Math.round(vals.reduce((s, a) => s + a.score, 0) / vals.length)
                        : 0;
                      next.gamifiedScore = avg;
                      next.gamifiedStars = avg >= 90 ? 3 : avg >= 70 ? 2 : avg > 0 ? 1 : 0;
                      next.gamifiedCompleted = true;
                    }
                    if (patch.smartbookCompleted !== undefined) next.smartbookCompleted = patch.smartbookCompleted;
                    if (patch.toggleBookmarkChapterId) {
                      const exists = next.bookmarkedChapterIds.includes(patch.toggleBookmarkChapterId);
                      next.bookmarkedChapterIds = exists
                        ? next.bookmarkedChapterIds.filter((c) => c !== patch.toggleBookmarkChapterId)
                        : [...next.bookmarkedChapterIds, patch.toggleBookmarkChapterId];
                    }
                    if (patch.markChapterReadId) {
                      const curRead = next.readChapterIds || [];
                      if (!curRead.includes(patch.markChapterReadId)) {
                        next.readChapterIds = [...curRead, patch.markChapterReadId];
                      }
                    }
                    if (patch.saveReflection) {
                      next.reflectionAnswers = {
                        ...(next.reflectionAnswers || {}),
                        [patch.saveReflection.chapterId]: patch.saveReflection.answer,
                      };
                    }
                    if (patch.addAnnotation) {
                      next.annotations = [
                        ...(next.annotations || []),
                        {
                          id: `sim-ann-${Date.now()}`,
                          chapterId: patch.addAnnotation.chapterId,
                          tab: patch.addAnnotation.tab,
                          blockId: patch.addAnnotation.blockId,
                          quote: patch.addAnnotation.quote,
                          note: patch.addAnnotation.note,
                          color: patch.addAnnotation.color,
                          createdAt: new Date().toISOString(),
                        },
                      ];
                    }
                    if (patch.updateAnnotation) {
                      next.annotations = (next.annotations || []).map((a) =>
                        a.id === patch.updateAnnotation!.id
                          ? {
                              ...a,
                              note: patch.updateAnnotation!.note,
                              ...(patch.updateAnnotation!.color ? { color: patch.updateAnnotation!.color } : {}),
                            }
                          : a
                      );
                    }
                    if (patch.deleteAnnotationId) {
                      next.annotations = (next.annotations || []).filter(
                        (a) => a.id !== patch.deleteAnnotationId
                      );
                    }
                    return next;
                  });
                }}
              />
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 4: ROLE × PERMISSION MATRIX                                    */}
        {/* ===================================================================== */}
        {screen === 'access' && (
          <div className="space-y-4">
            {draft && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Pengaturan Hak Akses Unit</h3>
                    <p className="text-xs text-slate-500">
                      Kontrol ekspor PDF SmartBook dan batasan akses kelas untuk unit terpilih.
                    </p>
                  </div>
                  <select
                    value={draft.id}
                    onChange={(e) => {
                      const found = units.find((u) => u.id === e.target.value);
                      if (found) setDraft(found);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.programCode} - Unit {u.unitNumber}: {u.unitTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-black text-slate-900">Kebijakan Unduh / Cetak SmartBook</p>
                    <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canPublish}
                        checked={draft.accessConfig?.allowPdfExport !== false}
                        onChange={(e) => {
                          const allowPdfExport = e.target.checked;
                          updateDraft((prev) => ({
                            ...prev,
                            accessConfig: {
                              allowPdfExport,
                              allowedClasses: prev.accessConfig?.allowedClasses || [],
                            },
                          }));
                          notify(
                            allowPdfExport
                              ? 'Ekspor PDF SmartBook diaktifkan untuk mahasiswa.'
                              : 'Ekspor PDF SmartBook dinonaktifkan untuk melindungi materi.'
                          );
                        }}
                        className="mt-0.5 rounded border-slate-300 text-emerald-600"
                      />
                      <span>
                        <strong className="block text-slate-900">Izinkan Ekspor PDF Bab SmartBook</strong>
                        Jika dimatikan, tombol PDF pada reader mahasiswa disembunyikan.
                      </span>
                    </label>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-slate-900">Batasi ke Kelas Tertentu</p>
                      {(draft.accessConfig?.allowedClasses?.length || 0) > 0 && canPublish && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              accessConfig: {
                                allowPdfExport: prev.accessConfig?.allowPdfExport !== false,
                                allowedClasses: [],
                              },
                            }))
                          }
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Buka untuk Semua Kelas
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Kosongkan pilihan agar unit dapat diakses semua mahasiswa dalam program {draft.programCode}.
                    </p>
                    {dbClasses.length === 0 ? (
                      <p className="text-[11px] font-semibold text-slate-500 italic">
                        Belum ada daftar kelas terdaftar di institusi ini.
                      </p>
                    ) : (
                      <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {dbClasses.map((cls) => {
                          const selectedList = draft.accessConfig?.allowedClasses || [];
                          const checked = selectedList.includes(cls.name);
                          return (
                            <label
                              key={cls.name}
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                disabled={!canPublish}
                                checked={checked}
                                onChange={(e) => {
                                  const nextClasses = e.target.checked
                                    ? [...selectedList, cls.name]
                                    : selectedList.filter((c) => c !== cls.name);
                                  updateDraft((prev) => ({
                                    ...prev,
                                    accessConfig: {
                                      allowPdfExport: prev.accessConfig?.allowPdfExport !== false,
                                      allowedClasses: nextClasses,
                                    },
                                  }));
                                }}
                                className="rounded border-slate-300 text-emerald-600"
                              />
                              <span className="truncate">{cls.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">Matriks Hak Akses Kelola LearnSpace</h3>
                <p className="text-xs text-slate-500">
                  Terintegrasi dengan RBAC multi-institusi ELINGWAY. Setiap aksi Publish tercatat otomatis di Audit Logs.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-3 text-left">Izin / Aksi</th>
                      <th className="py-2.5 px-3 text-center">Super Admin</th>
                      <th className="py-2.5 px-3 text-center">Admin Institusi</th>
                      <th className="py-2.5 px-3 text-center">Tutor / Dosen</th>
                      <th className="py-2.5 px-3 text-center">Mahasiswa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      ['Buat & Edit Draft Unit (3 Mode)', true, true, true, false],
                      ['Ajukan Review Unit ke Admin', true, true, true, false],
                      ['Kelola Bank Kosakata & Learning Objectives', true, true, true, false],
                      ['Publish Unit, Minta Revisi & Atur Hak Akses', true, true, false, false],
                      ['Salin Unit Lintas Institusi & Hapus Unit', true, false, false, false],
                      ['Lihat Analitik Penyelesaian, Skor & Reflection', true, true, true, false],
                      ['Akses Belajar 3 Mode & Simpan Bookmark', true, true, true, true],
                    ].map(([label, sa, adm, tut, stu], idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{label as string}</td>
                        {[sa, adm, tut, stu].map((allowed, ci) => (
                          <td key={ci} className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${allowed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'
                                }`}
                            >
                              {allowed ? 'Diizinkan' : '-'}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 5: LEARNSPACE UNIT ANALYTICS                                   */}
        {/* ===================================================================== */}
        {screen === 'analytics' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Analitik LearnSpace per Unit</h3>
                <p className="text-xs text-slate-500">
                  Data hasil belajar nyata mahasiswa (penyelesaian 3 mode, skor aktivitas, &amp; kosakata yang paling sering dibuka).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={analyticsUnitId}
                  onChange={(e) => setAnalyticsUnitId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.programCode} - Unit {u.unitNumber}: {u.unitTitle}
                    </option>
                  ))}
                </select>
                {analytics && (
                  <button
                    type="button"
                    onClick={() => {
                      const lines: string[] = [
                        'Section,Label,Metric1,Metric2,Detail',
                        `KPI,Mahasiswa Aktif,${analytics.activeLearners},,${analytics.unit?.unitTitle || ''}`,
                        `KPI,Watch Completion,${analytics.watchCompletionPct}%,,`,
                        `KPI,Gamified Avg Score,${analytics.avgGamifiedScore}/100,,`,
                        `KPI,SmartBook Completion,${analytics.smartbookCompletionPct}%,,`,
                        ...analytics.activityBreakdown.map(
                          (a) => `Aktivitas,"${a.title.replace(/"/g, '""')}",${a.avgScore}/100,${a.attempts} percobaan,${a.template}`
                        ),
                        ...analytics.leaderboard.map(
                          (l) => `Leaderboard,"${l.studentName.replace(/"/g, '""')}",${l.score},${l.stars} bintang,${l.studentEmail}`
                        ),
                        ...(analytics.reflections || []).map(
                          (r) => `Reflection,"${r.studentName.replace(/"/g, '""')}","${r.chapterLabel.replace(/"/g, '""')}",,"${r.answer.replace(/"/g, '""')}"`
                        ),
                      ];
                      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `analitik-learnspace-unit-${analytics.unit?.unitNumber || 'all'}.csv`;
                      link.click();
                      URL.revokeObjectURL(url);
                      notify('Laporan analitik LearnSpace diekspor ke CSV.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor CSV</span>
                  </button>
                )}
              </div>
            </div>

            {analytics && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Mahasiswa Aktif Unit', val: String(analytics.activeLearners) },
                    { label: 'Selesai Watch & Explore', val: `${analytics.watchCompletionPct}%` },
                    { label: 'Rata-rata Skor Gamified', val: `${analytics.avgGamifiedScore}/100` },
                    { label: 'Selesai SmartBook', val: `${analytics.smartbookCompletionPct}%` },
                  ].map((k, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4">
                      <p className="text-xl font-black text-slate-900">{k.val}</p>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">{k.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                    <p className="text-xs font-black text-slate-900">Penyelesaian per Mode</p>
                    {[
                      { label: '1. Watch & Explore', pct: analytics.watchCompletionPct, cls: 'bg-[#0da678]' },
                      { label: '2. Gamified Comprehension', pct: analytics.gamifiedCompletionPct, cls: 'bg-[#7c5cd6]' },
                      { label: '3. SmartBook', pct: analytics.smartbookCompletionPct, cls: 'bg-[#2563eb]' },
                    ].map((b) => (
                      <div key={b.label} className="space-y-1 text-xs">
                        <div className="flex justify-between font-bold text-slate-700">
                          <span>{b.label}</span>
                          <span>{b.pct}%</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full ${b.cls}`} style={{ width: `${b.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                    <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <span>Insight &amp; Perlu Ditinjau Admin</span>
                    </p>
                    {analytics.adminReviewAlerts.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Belum ada anomali pada unit ini. Insight otomatis muncul seiring mahasiswa mengerjakan aktivitas &amp; membuka popup kosakata.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {analytics.adminReviewAlerts.map((al, i) => (
                          <li key={i} className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                            {al}
                          </li>
                        ))}
                      </ul>
                    )}

                    {analytics.leaderboard.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">
                          Top Mahasiswa Unit Ini:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {analytics.leaderboard.map((l, idx) => (
                            <span
                              key={l.studentEmail}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold"
                            >
                              <span>#{idx + 1} {l.studentName}</span>
                              <span className="text-emerald-700">({l.score})</span>
                              <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                    <p className="text-xs font-black text-slate-900">Skor per Aktivitas Gamified</p>
                    {analytics.activityBreakdown.length === 0 ? (
                      <p className="text-xs text-slate-500">Belum ada aktivitas Gamified pada unit ini.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {analytics.activityBreakdown.map((act) => (
                          <div key={act.id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2 font-bold text-slate-700">
                              <span className="truncate">{act.title}</span>
                              <span className="shrink-0 text-slate-500">
                                {act.avgScore}/100 ({act.attempts}x)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full ${act.avgScore >= 70 ? 'bg-[#7c5cd6]' : 'bg-amber-500'}`}
                                style={{ width: `${Math.min(100, act.avgScore)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                    <p className="text-xs font-black text-slate-900">
                      Jawaban Reflection Mahasiswa ({analytics.reflections?.length || 0})
                    </p>
                    {!analytics.reflections || analytics.reflections.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Belum ada jawaban Reflection yang dikirim mahasiswa pada unit ini.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {analytics.reflections.map((refItem, idx) => (
                          <div
                            key={`${refItem.studentEmail}-${refItem.chapterId}-${idx}`}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-slate-900">{refItem.studentName}</span>
                              <span className="text-[10.5px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                                {refItem.chapterLabel}
                              </span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap">{refItem.answer}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Create New Unit Modal */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-[85] bg-slate-900/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateUnit}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Buat Unit LearnSpace Baru</h3>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Program</label>
                  <select
                    value={createProg}
                    onChange={(e) => setCreateProg(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    {effectivePrograms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Unit</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={createNum}
                    onChange={(e) => setCreateNum(Number(e.target.value) || 1)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">Nama Course</label>
                <input
                  type="text"
                  required
                  list="ls-courses-datalist"
                  value={createCourse}
                  onChange={(e) => setCreateCourse(e.target.value)}
                  placeholder="e.g. Academic English Readiness"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Judul Unit</label>
                  <input
                    type="text"
                    required
                    value={createTitle}
                    onChange={(e) => setCreateTitle(e.target.value)}
                    placeholder="e.g. Campus Facilities"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Level CEFR</label>
                  <input
                    type="text"
                    list="ls-cefr-datalist"
                    value={createLevel}
                    onChange={(e) => setCreateLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createFromTemplate}
                  onChange={(e) => setCreateFromTemplate(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                <span>Isi awal dengan template lengkap 3 mode (Watch + 5 Game + SmartBook)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
                >
                  Buat &amp; Buka Editor
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Minta Revisi Modal (Admin/Superadmin -> Tutor) */}
        {revisionModalOpen && draft && (
          <div className="fixed inset-0 z-[85] bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Minta Revisi Unit</h3>
                <button
                  type="button"
                  onClick={() => setRevisionModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Status Unit {draft.unitNumber}: {draft.unitTitle} akan dikembalikan ke Draft agar Tutor dapat memperbaikinya.
              </p>
              <textarea
                rows={4}
                value={revisionNoteInput}
                onChange={(e) => setRevisionNoteInput(e.target.value)}
                placeholder="Tulis catatan revisi yang jelas untuk Tutor..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevisionModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!revisionNoteInput.trim()}
                  onClick={() => void handleManualSave('Draft', revisionNoteInput.trim())}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
                >
                  Kirim Permintaan Revisi
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Salin ke Institusi Lain Modal (Superadmin) */}
        {copyInstModalUnit && (
          <div className="fixed inset-0 z-[85] bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Salin Unit ke Institusi Lain</h3>
                <button
                  type="button"
                  onClick={() => setCopyInstModalUnit(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Salin Unit {copyInstModalUnit.unitNumber}: {copyInstModalUnit.unitTitle} sebagai Draft baru ke institusi tujuan:
              </p>
              <select
                value={targetInstId}
                onChange={(e) => setTargetInstId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                {dbInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} {inst.code ? `(${inst.code})` : ''}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCopyInstModalUnit(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await learnspaceUnitApi.copyToInstitution(copyInstModalUnit.id, targetInstId);
                      setCopyInstModalUnit(null);
                      notify('Unit berhasil disalin ke institusi tujuan.');
                    } catch (err: any) {
                      notify(err?.message || 'Gagal menyalin unit ke institusi.');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Salin Unit Sekarang
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };
