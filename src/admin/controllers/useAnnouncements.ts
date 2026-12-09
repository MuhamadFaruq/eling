import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { teacherApi } from '../../teacher/services/teacherApi';
import {
  copyAnnouncementForWhatsApp,
  emitAnnouncementUnreadCount,
} from '../../lib/announcementShare';
import {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementDateRange,
  AnnouncementItem,
  AnnouncementStatItem,
  AnnouncementStatus,
  AnnouncementTemplateItem,
  AnnouncementsTab,
  initialAnnouncementTemplates,
} from '../models/announcementsModel';

export interface AnnouncementCampusOption {
  id: number;
  name: string;
}

export interface AnnouncementClassOption {
  name: string;
  program?: string;
  institutionId?: number;
}

export interface TeacherAssignedClassOption {
  classCode: string;
  className: string;
  program: string;
}

export interface AnnouncementFormInput {
  title: string;
  content: string;
  audience: AnnouncementAudience;
  category: AnnouncementCategory;
  publishDateIso: string; // YYYY-MM-DD
  publishTime: string; // HH:mm
  status: AnnouncementStatus;
  targetProgram: string;
  targetClass: string;
  isPinned: boolean;
  broadcastAllCampuses?: boolean;
  targetInstitutionId?: number;
}

export interface PendingDeleteTarget {
  mode: 'single' | 'bulk';
  ids: string[];
  label: string;
}

function normalizeAudience(raw: string): AnnouncementAudience {
  const s = raw.trim().toLowerCase();
  if (s.includes('learner') || s.includes('student')) return 'All Learners';
  if (s.includes('tutor') || s.includes('teacher')) return 'All Tutors';
  return 'All Users';
}

function getCategoryVisual(category: AnnouncementCategory): {
  iconType: AnnouncementItem['iconType'];
  iconBg: string;
} {
  switch (category) {
    case 'Academic':
      return { iconType: 'calendar', iconBg: 'bg-rose-50 text-rose-600 border-rose-100' };
    case 'System':
      return { iconType: 'monitor', iconBg: 'bg-blue-50 text-blue-600 border-blue-100' };
    case 'Learning Content':
      return { iconType: 'book', iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
    case 'Reminder':
      return { iconType: 'file', iconBg: 'bg-sky-50 text-sky-600 border-sky-100' };
    case 'Event':
      return { iconType: 'mic', iconBg: 'bg-purple-50 text-purple-600 border-purple-100' };
    case 'Survey':
      return { iconType: 'chart', iconBg: 'bg-teal-50 text-teal-600 border-teal-100' };
    case 'General':
    default:
      return { iconType: 'megaphone', iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100' };
  }
}

export function toLocalIsoDate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseAnnouncementDateIso(
  publishDate?: string | null,
  scheduledAt?: string | null,
  createdAt?: string | null
): string | null {
  const candidates = [publishDate, scheduledAt, createdAt];
  for (const raw of candidates) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalIsoDate(parsed);
    }
  }
  return null;
}

export function formatIsoToLabel(iso?: string | null): string {
  const clean = String(iso || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function mapApiRowToItem(a: any, idx = 0): AnnouncementItem {
  const category = (a.type as AnnouncementCategory) || 'General';
  const visual = getCategoryVisual(category);
  const audienceRaw = String(a.audience || 'All Users');
  const rawAudiences = audienceRaw
    .split(',')
    .map((s) => normalizeAudience(s));
  const publishDateIso = parseAnnouncementDateIso(
    a.publishDate,
    a.scheduledAt,
    a.createdAt
  );
  return {
    id: String(a.id || `ann-${idx}`),
    title: String(a.title || ''),
    preview: String(a.content || ''),
    iconType: visual.iconType,
    iconBg: visual.iconBg,
    audiences: Array.from(new Set(rawAudiences)),
    audienceRaw,
    category,
    publishDate:
      a.publishDate ||
      (publishDateIso ? formatIsoToLabel(publishDateIso) : formatIsoToLabel()),
    publishDateIso,
    publishTime: String(a.publishTime || '09:00'),
    scheduledAt: a.scheduledAt || null,
    targetProgram: a.targetProgram || null,
    targetClass: a.targetClass || null,
    isPinned: Boolean(a.isPinned),
    authorName: String(a.authorName || 'Admin'),
    viewsCount: Number(a.viewsCount || 0),
    isRead: typeof a.isRead === 'boolean' ? a.isRead : undefined,
    createdAt: a.createdAt || null,
    status: (a.status as AnnouncementStatus) || 'Published',
    institutionId: a.institutionId ? Number(a.institutionId) : undefined,
    institutionName: a.institutionName ? String(a.institutionName) : undefined,
  };
}

export function useAnnouncements(
  portalRole: 'admin' | 'superadmin' | 'teacher' = 'admin'
) {
  const isTeacher = portalRole === 'teacher';
  const [activeTab, setActiveTab] = useState<AnnouncementsTab>('all');
  const [teacherSection, setTeacherSection] = useState<'campus' | 'my-broadcasts'>('campus');
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [teacherMyBroadcasts, setTeacherMyBroadcasts] = useState<AnnouncementItem[]>([]);
  const [teacherAssignedClasses, setTeacherAssignedClasses] = useState<
    TeacherAssignedClassOption[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campusOptions, setCampusOptions] = useState<AnnouncementCampusOption[]>([]);
  const [programOptions, setProgramOptions] = useState<string[]>([]);
  const [classOptions, setClassOptions] = useState<AnnouncementClassOption[]>([]);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<number | 'all'>('all');
  const [serverReadOnly, setServerReadOnly] = useState<boolean>(false);
  const [templates] = useState<AnnouncementTemplateItem[]>(
    initialAnnouncementTemplates
  );

  // Live reactive search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('All Audiences');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [dateRangeFilter, setDateRangeFilter] =
    useState<AnnouncementDateRange>('All Time');

  // Real interactive calendar state
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);

  // Selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & toast
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formDefaultStatus, setFormDefaultStatus] =
    useState<AnnouncementStatus>('Published');
  const [editingItem, setEditingItem] = useState<AnnouncementItem | null>(null);
  const [templateDraft, setTemplateDraft] =
    useState<AnnouncementTemplateItem | null>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<AnnouncementItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteTarget | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // For teacher: Campus Notices tab is read-only; My Class Broadcasts tab is editable!
  const isReadOnly = isTeacher ? teacherSection === 'campus' : serverReadOnly;
  const canCreateBroadcast = isTeacher
    ? teacherAssignedClasses.length > 0
    : !serverReadOnly;
  const canBulkManage = !isTeacher && !serverReadOnly;

  const activeSourceList = useMemo(
    () =>
      isTeacher && teacherSection === 'my-broadcasts'
        ? teacherMyBroadcasts
        : announcements,
    [isTeacher, teacherSection, teacherMyBroadcasts, announcements]
  );

  const activeInstitutionId =
    portalRole === 'superadmin' && selectedInstitutionId !== 'all'
      ? selectedInstitutionId
      : undefined;

  const writeInstitutionId =
    portalRole === 'superadmin'
      ? selectedInstitutionId !== 'all'
        ? selectedInstitutionId
        : campusOptions[0]?.id ?? 1
      : undefined;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshAnnouncements = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isTeacher) {
        const res = await teacherApi.getAnnouncements();
        if (res?.success && res.data) {
          const campusMapped = Array.isArray(res.data.campusNotices)
            ? res.data.campusNotices.map((r: any, idx: number) =>
                mapApiRowToItem(r, idx)
              )
            : [];
          const myMapped = Array.isArray(res.data.myBroadcasts)
            ? res.data.myBroadcasts.map((r: any, idx: number) =>
                mapApiRowToItem(r, idx)
              )
            : [];
          setAnnouncements(campusMapped);
          setTeacherMyBroadcasts(myMapped);
          if (Array.isArray(res.meta?.assignedClasses)) {
            setTeacherAssignedClasses(res.meta.assignedClasses);
          }
          const unread =
            typeof res.meta?.unreadCount === 'number'
              ? res.meta.unreadCount
              : campusMapped.filter((n: AnnouncementItem) => n.isRead === false).length;
          emitAnnouncementUnreadCount(unread);
        }
      } else {
        const res = await adminApi.getAnnouncements(activeInstitutionId);
        if (res?.success && Array.isArray(res.data)) {
          setAnnouncements(
            res.data.map((row: any, idx: number) => mapApiRowToItem(row, idx))
          );
          if (typeof res.meta?.readOnly === 'boolean') {
            setServerReadOnly(res.meta.readOnly);
          }
          if (Array.isArray(res.meta?.campuses) && res.meta.campuses.length > 0) {
            setCampusOptions(
              res.meta.campuses.map((c: any) => ({
                id: Number(c.id),
                name: String(c.name || `Campus #${c.id}`),
              }))
            );
          }
        }
      }
    } catch {
      // Keep honest state on offline/error
    } finally {
      setIsLoading(false);
    }
  }, [isTeacher, activeInstitutionId]);

  useEffect(() => {
    void refreshAnnouncements();
  }, [refreshAnnouncements]);

  // Load live program & class lists for Admin / Superadmin target audience targeting
  useEffect(() => {
    if (isTeacher) return;
    let active = true;

    const loadTargetingOptions = async () => {
      try {
        const [progRes, classRes, instClassRes] = await Promise.all([
          adminApi.getPrograms().catch(() => null),
          adminApi
            .getClasses(
              activeInstitutionId,
              portalRole === 'superadmin' && selectedInstitutionId === 'all'
            )
            .catch(() => null),
          adminApi.getInstitutionClasses(activeInstitutionId).catch(() => null),
        ]);

        if (!active) return;

        const progSet = new Set<string>();
        const classMap = new Map<string, AnnouncementClassOption>();

        if (progRes?.success && Array.isArray(progRes.data)) {
          for (const p of progRes.data) {
            const label = String(p.name || p.code || '').trim();
            if (label) progSet.add(label);
          }
        }
        if (classRes?.success && Array.isArray(classRes.data)) {
          for (const c of classRes.data) {
            const name = String(c.name || c.classCode || '').trim();
            const program = String(c.program || '').trim() || undefined;
            const instId = c.institutionId ? Number(c.institutionId) : undefined;
            if (program) progSet.add(program);
            if (name) {
              const key = `${instId ?? 0}::${name.toLowerCase()}`;
              if (!classMap.has(key)) {
                classMap.set(key, { name, program, institutionId: instId });
              }
            }
          }
        }
        if (instClassRes?.success && Array.isArray(instClassRes.data)) {
          for (const c of instClassRes.data) {
            const name = String(c.name || c.class_name || '').trim();
            const program = String(c.program || '').trim() || undefined;
            const instId =
              c.institution_id || c.institutionId
                ? Number(c.institution_id || c.institutionId)
                : undefined;
            if (program) progSet.add(program);
            if (name) {
              const key = `${instId ?? 0}::${name.toLowerCase()}`;
              if (!classMap.has(key)) {
                classMap.set(key, { name, program, institutionId: instId });
              }
            }
          }
        }

        setProgramOptions(Array.from(progSet).sort((a, b) => a.localeCompare(b)));
        setClassOptions(
          Array.from(classMap.values()).sort((a, b) => a.name.localeCompare(b.name))
        );
      } catch {
        // Non-blocking optional targeting dropdowns
      }
    };

    void loadTargetingOptions();
    return () => {
      active = false;
    };
  }, [isTeacher, portalRole, activeInstitutionId, selectedInstitutionId]);

  useEffect(() => {
    setSelectedIds([]);
    setCurrentPage(1);
  }, [selectedInstitutionId, teacherSection]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    activeTab,
    searchQuery,
    audienceFilter,
    categoryFilter,
    statusFilter,
    dateRangeFilter,
    selectedDateIso,
  ]);

  const tabCounts = useMemo(() => {
    return {
      all: announcements.length,
      published: announcements.filter((a) => a.status === 'Published').length,
      scheduled: announcements.filter((a) => a.status === 'Scheduled').length,
      drafts: announcements.filter((a) => a.status === 'Draft').length,
      archived: announcements.filter((a) => a.status === 'Archived').length,
    };
  }, [announcements]);

  const teacherUnreadCount = useMemo(
    () => announcements.filter((a) => a.isRead === false).length,
    [announcements]
  );

  const announcementDateCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of activeSourceList) {
      if (item.publishDateIso) {
        counts[item.publishDateIso] = (counts[item.publishDateIso] || 0) + 1;
      }
    }
    return counts;
  }, [activeSourceList]);

  const stats = useMemo<AnnouncementStatItem[]>(() => {
    if (isTeacher) {
      const totalMyViews = teacherMyBroadcasts.reduce(
        (sum, a) => sum + (a.viewsCount || 0),
        0
      );

      return [
        {
          id: 'an-1',
          label: 'Campus Notices',
          value: String(announcements.length),
          change: 'Official notices for educators',
          type: 'total',
        },
        {
          id: 'an-2',
          label: 'Unread Notices',
          value: String(teacherUnreadCount),
          change: teacherUnreadCount > 0 ? 'Click notice to read' : 'All caught up',
          type: 'learners',
        },
        {
          id: 'an-3',
          label: 'My Class Broadcasts',
          value: String(teacherMyBroadcasts.length),
          change: `${teacherAssignedClasses.length} assigned class(es)`,
          type: 'tutors',
        },
        {
          id: 'an-4',
          label: 'Student Reads',
          value: String(totalMyViews),
          change: 'On your class broadcasts',
          type: 'all-users',
        },
      ];
    }

    const publishedCount = announcements.filter((a) => a.status === 'Published').length;
    const toLearners = announcements.filter((a) =>
      a.audiences.some((x) => /learner|all users/i.test(x))
    ).length;
    const toTutors = announcements.filter((a) =>
      a.audiences.some((x) => /tutor|all users/i.test(x))
    ).length;
    const totalReads = announcements.reduce((sum, a) => sum + (a.viewsCount || 0), 0);
    const pinnedCount = announcements.filter((a) => a.isPinned).length;

    return [
      {
        id: 'an-1',
        label: 'Total Announcements',
        value: String(announcements.length),
        change: `${publishedCount} published • ${pinnedCount} pinned`,
        type: 'total',
      },
      {
        id: 'an-2',
        label: 'Reaching Learners',
        value: String(toLearners),
        change: 'All Learners & All Users',
        type: 'learners',
      },
      {
        id: 'an-3',
        label: 'Reaching Tutors',
        value: String(toTutors),
        change: 'All Tutors & All Users',
        type: 'tutors',
      },
      {
        id: 'an-4',
        label: 'Total Unique Reads',
        value: String(totalReads),
        change: 'Tracked read receipts',
        type: 'all-users',
      },
    ];
  }, [
    announcements,
    isTeacher,
    teacherUnreadCount,
    teacherMyBroadcasts,
    teacherAssignedClasses.length,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      audienceFilter !== 'All Audiences' ||
      categoryFilter !== 'All Categories' ||
      statusFilter !== 'All Statuses' ||
      dateRangeFilter !== 'All Time' ||
      selectedDateIso !== null
  );

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const thisMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const cutoff3Months = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const cutoff6Months = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());

    return activeSourceList.filter((item) => {
      if (!isTeacher) {
        if (activeTab === 'published' && item.status !== 'Published') return false;
        if (activeTab === 'scheduled' && item.status !== 'Scheduled') return false;
        if (activeTab === 'drafts' && item.status !== 'Draft') return false;
        if (activeTab === 'archived' && item.status !== 'Archived') return false;
      }

      if (
        audienceFilter !== 'All Audiences' &&
        !item.audiences.includes(audienceFilter as AnnouncementAudience)
      ) {
        return false;
      }
      if (
        categoryFilter !== 'All Categories' &&
        item.category !== categoryFilter
      ) {
        return false;
      }
      if (
        !isReadOnly &&
        statusFilter !== 'All Statuses' &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (selectedDateIso && item.publishDateIso !== selectedDateIso) {
        return false;
      }

      if (dateRangeFilter !== 'All Time' && item.publishDateIso) {
        if (dateRangeFilter === 'This Month') {
          if (!item.publishDateIso.startsWith(thisMonthPrefix)) return false;
        } else {
          const [y, m, d] = item.publishDateIso.split('-').map(Number);
          const itemDate = new Date(y, m - 1, d);
          if (dateRangeFilter === 'Last 3 Months' && itemDate < cutoff3Months) {
            return false;
          }
          if (dateRangeFilter === 'Last 6 Months' && itemDate < cutoff6Months) {
            return false;
          }
        }
      }

      if (q) {
        const hay = `${item.title} ${item.preview} ${item.category} ${item.audiences.join(' ')} ${
          item.targetProgram || ''
        } ${item.targetClass || ''} ${item.authorName || ''} ${
          item.institutionName || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeSourceList,
    isTeacher,
    isReadOnly,
    activeTab,
    audienceFilter,
    categoryFilter,
    statusFilter,
    selectedDateIso,
    dateRangeFilter,
    searchQuery,
  ]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setAudienceFilter('All Audiences');
    setCategoryFilter('All Categories');
    setStatusFilter('All Statuses');
    setDateRangeFilter('All Time');
    setSelectedDateIso(null);
    setCurrentPage(1);
  };

  const toggleSelectDate = (isoDate: string) => {
    setSelectedDateIso((prev) => (prev === isoDate ? null : isoDate));
  };

  const changeCalendarMonth = (delta: number) => {
    setCalendarMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const jumpCalendarToday = () => {
    const now = new Date();
    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateIso(null);
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredAnnouncements.map((a) => a.id);
    const allVisibleSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleIds);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Modal openers
  const openCreateModal = (defaultStatus: AnnouncementStatus = 'Published') => {
    setEditingItem(null);
    setTemplateDraft(null);
    setFormDefaultStatus(defaultStatus);
    setIsFormModalOpen(true);
  };

  const openEditModal = (item: AnnouncementItem) => {
    setPreviewItem(null);
    setTemplateDraft(null);
    setEditingItem(item);
    setFormDefaultStatus(item.status);
    setIsFormModalOpen(true);
  };

  const openFromTemplate = (tpl: AnnouncementTemplateItem) => {
    setIsTemplateModalOpen(false);
    setEditingItem(null);
    setTemplateDraft(tpl);
    setFormDefaultStatus('Published');
    setIsFormModalOpen(true);
  };

  const copyForWhatsApp = async (item: AnnouncementItem) => {
    const ok = await copyAnnouncementForWhatsApp({
      title: item.title,
      content: item.preview,
      category: item.category,
      publishDate: item.publishDate,
      publishTime: item.publishTime,
      audience: item.audiences.join(', '),
      targetProgram: item.targetProgram,
      targetClass: item.targetClass,
      authorName: item.authorName,
      institutionName: item.institutionName,
      isPinned: item.isPinned,
    });
    showToast(
      ok
        ? 'Formatted announcement copied — ready to paste into WhatsApp!'
        : 'Unable to copy to clipboard.'
    );
  };

  const openPreviewModal = (item: AnnouncementItem) => {
    setPreviewItem(item);
    // Record persistent read receipt when staff/teacher opens an unread published campus notice
    if (
      item.status === 'Published' &&
      item.isRead === false &&
      (!isTeacher || teacherSection === 'campus')
    ) {
      const apiCall = isTeacher
        ? teacherApi.markAnnouncementRead(item.id)
        : adminApi.markStaffAnnouncementRead(item.id);
      apiCall
        .then((res) => {
          if (res?.success) {
            const nextViews =
              typeof res.data?.viewsCount === 'number'
                ? res.data.viewsCount
                : item.viewsCount;
            setAnnouncements((prev) => {
              const updated = prev.map((a) =>
                a.id === item.id ? { ...a, isRead: true, viewsCount: nextViews } : a
              );
              if (isTeacher) {
                emitAnnouncementUnreadCount(
                  updated.filter((n) => n.isRead === false).length
                );
              }
              return updated;
            });
            setPreviewItem((curr) =>
              curr && curr.id === item.id
                ? { ...curr, isRead: true, viewsCount: nextViews }
                : curr
            );
          }
        })
        .catch(() => {
          // Non-blocking read receipt
        });
    }
  };

  const saveAnnouncementForm = async (input: AnnouncementFormInput) => {
    setIsSubmitting(true);
    try {
      if (isTeacher) {
        const teacherPayload = {
          title: input.title.trim(),
          content: input.content.trim(),
          targetClass: input.targetClass,
          type: input.category,
          status: input.status,
          publishDate: input.publishDateIso,
          publishTime: input.publishTime || '09:00',
          isPinned: input.isPinned,
        };
        if (editingItem) {
          const res = await teacherApi.updateAnnouncement(
            editingItem.id,
            teacherPayload
          );
          if (!res?.success) {
            showToast(res?.message || 'Failed to update class announcement.');
            return;
          }
          const updatedItem = mapApiRowToItem(res.data);
          setTeacherMyBroadcasts((prev) =>
            prev
              .map((a) => (a.id === editingItem.id ? { ...a, ...updatedItem } : a))
              .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
          );
          setIsFormModalOpen(false);
          setEditingItem(null);
          showToast(`Class announcement "${updatedItem.title}" updated.`);
        } else {
          const createPayload = {
            ...teacherPayload,
            status:
              teacherPayload.status === 'Archived'
                ? 'Published'
                : teacherPayload.status,
          };
          const res = await teacherApi.createAnnouncement(createPayload);
          if (!res?.success) {
            showToast(res?.message || 'Failed to publish class announcement.');
            return;
          }
          setIsFormModalOpen(false);
          setTemplateDraft(null);
          setTeacherSection('my-broadcasts');
          await refreshAnnouncements();
          showToast(
            `Broadcast "${input.title.trim()}" sent to ${input.targetClass}.`
          );
        }
        return;
      }

      const effectiveInst = input.targetInstitutionId ?? writeInstitutionId;
      const payload = {
        title: input.title.trim(),
        content: input.content.trim(),
        audience: input.audience,
        type: input.category,
        status: input.status,
        publishDate: input.publishDateIso,
        publishTime: input.publishTime || '09:00',
        targetProgram: input.targetProgram || null,
        targetClass: input.targetClass || null,
        isPinned: input.isPinned,
        ...(editingItem
          ? {}
          : { broadcastAllCampuses: Boolean(input.broadcastAllCampuses) }),
      };

      if (editingItem) {
        const res = await adminApi.updateAnnouncement(
          editingItem.id,
          payload,
          editingItem.institutionId ?? effectiveInst
        );
        if (!res?.success) {
          showToast(res?.message || 'Failed to update announcement.');
          return;
        }
        const updatedItem = mapApiRowToItem(res.data);
        setAnnouncements((prev) =>
          prev
            .map((a) => (a.id === editingItem.id ? { ...a, ...updatedItem } : a))
            .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
        );
        setIsFormModalOpen(false);
        setEditingItem(null);
        showToast(`Announcement "${updatedItem.title}" updated.`);
      } else {
        const res = await adminApi.createAnnouncement(
          payload,
          input.broadcastAllCampuses ? undefined : effectiveInst
        );
        if (!res?.success) {
          showToast(res?.message || 'Failed to publish announcement.');
          return;
        }
        setIsFormModalOpen(false);
        setTemplateDraft(null);
        await refreshAnnouncements();
        if (res.data?.broadcastAllCampuses && res.data?.createdCount) {
          showToast(
            `Broadcast "${input.title.trim()}" sent to ${res.data.createdCount} campuses.`
          );
        } else {
          showToast(`Announcement "${input.title.trim()}" (${input.status}) saved.`);
        }
      }
    } catch {
      showToast('Failed to save announcement to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePin = async (item: AnnouncementItem) => {
    const nextPinned = !item.isPinned;
    const setter = isTeacher ? setTeacherMyBroadcasts : setAnnouncements;
    setter((prev) =>
      prev
        .map((a) => (a.id === item.id ? { ...a, isPinned: nextPinned } : a))
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
    );
    try {
      const res = isTeacher
        ? await teacherApi.updateAnnouncement(item.id, { isPinned: nextPinned })
        : await adminApi.updateAnnouncement(
            item.id,
            { isPinned: nextPinned },
            item.institutionId ?? activeInstitutionId
          );
      if (!res?.success) throw new Error(res?.message || 'Failed');
      showToast(nextPinned ? 'Announcement pinned to top.' : 'Announcement unpinned.');
    } catch {
      setter((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isPinned: item.isPinned } : a))
      );
      showToast('Failed to update pin status.');
    }
  };

  const updateStatus = (id: string, status: AnnouncementStatus) => {
    const list = isTeacher ? teacherMyBroadcasts : announcements;
    const setter = isTeacher ? setTeacherMyBroadcasts : setAnnouncements;
    const prevItem = list.find((a) => a.id === id);
    if (!prevItem) return;
    const prevStatus = prevItem.status;
    setter((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

    const req = isTeacher
      ? teacherApi.updateAnnouncement(id, { status })
      : adminApi.updateAnnouncementStatus(
          id,
          status,
          prevItem.institutionId ?? activeInstitutionId
        );

    req
      .then((res) => {
        if (!res?.success) throw new Error(res?.message || 'Failed');
        showToast(`Announcement status updated to ${status}.`);
      })
      .catch(() => {
        setter((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: prevStatus } : a))
        );
        showToast('Failed to save announcement status to server.');
      });
  };

  const requestDeleteSingle = (item: AnnouncementItem) => {
    setPendingDelete({
      mode: 'single',
      ids: [item.id],
      label: item.title,
    });
  };

  const requestDeleteBulk = () => {
    if (selectedIds.length === 0) return;
    setPendingDelete({
      mode: 'bulk',
      ids: [...selectedIds],
      label: `${selectedIds.length} selected announcement(s)`,
    });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsSubmitting(true);
    try {
      if (pendingDelete.mode === 'single') {
        const targetId = pendingDelete.ids[0];
        if (isTeacher) {
          const res = await teacherApi.deleteAnnouncement(targetId);
          if (!res?.success) {
            showToast(res?.message || 'Failed to delete class announcement.');
            return;
          }
          setTeacherMyBroadcasts((prev) => prev.filter((a) => a.id !== targetId));
          if (previewItem?.id === targetId) setPreviewItem(null);
          showToast('Class announcement deleted permanently.');
        } else {
          const targetItem = announcements.find((a) => a.id === targetId);
          const res = await adminApi.deleteAnnouncement(
            targetId,
            targetItem?.institutionId ?? activeInstitutionId
          );
          if (!res?.success) {
            showToast(res?.message || 'Failed to delete announcement.');
            return;
          }
          setAnnouncements((prev) => prev.filter((a) => a.id !== targetId));
          setSelectedIds((prev) => prev.filter((id) => id !== targetId));
          if (previewItem?.id === targetId) setPreviewItem(null);
          showToast('Announcement deleted permanently.');
        }
      } else {
        const res = await adminApi.bulkAnnouncementAction(
          pendingDelete.ids,
          'delete',
          activeInstitutionId
        );
        if (!res?.success) {
          showToast(res?.message || 'Failed to delete selected announcements.');
          return;
        }
        const removedSet = new Set(pendingDelete.ids);
        setAnnouncements((prev) => prev.filter((a) => !removedSet.has(a.id)));
        setSelectedIds([]);
        showToast(
          `Deleted ${res.data?.affectedCount ?? pendingDelete.ids.length} announcement(s).`
        );
      }
      setPendingDelete(null);
    } catch {
      showToast('Failed to delete announcement from server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const runBulkStatusAction = async (action: 'publish' | 'archive' | 'draft') => {
    if (selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      const res = await adminApi.bulkAnnouncementAction(
        selectedIds,
        action,
        activeInstitutionId
      );
      if (!res?.success) {
        showToast(res?.message || 'Bulk action failed.');
        return;
      }
      const nextStatus: AnnouncementStatus =
        action === 'publish'
          ? 'Published'
          : action === 'archive'
            ? 'Archived'
            : 'Draft';
      const idSet = new Set(selectedIds);
      setAnnouncements((prev) =>
        prev.map((a) => (idSet.has(a.id) ? { ...a, status: nextStatus } : a))
      );
      setSelectedIds([]);
      showToast(
        `${res.data?.affectedCount ?? idSet.size} announcement(s) moved to ${nextStatus}.`
      );
    } catch {
      showToast('Failed to apply bulk action.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isTeacher,
    isReadOnly,
    canCreateBroadcast,
    canBulkManage,
    teacherSection,
    setTeacherSection,
    teacherUnreadCount,
    teacherCampusCount: announcements.length,
    teacherMyBroadcastsCount: teacherMyBroadcasts.length,
    teacherAssignedClasses,
    isLoading,
    isSubmitting,
    activeTab,
    setActiveTab,
    tabCounts,
    stats,
    announcements: filteredAnnouncements,
    totalUnfilteredCount: activeSourceList.length,
    campusOptions,
    programOptions,
    classOptions,
    selectedInstitutionId,
    setSelectedInstitutionId,
    writeInstitutionId,
    templates,
    // Reactive filters
    searchQuery,
    setSearchQuery,
    audienceFilter,
    setAudienceFilter,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    dateRangeFilter,
    setDateRangeFilter,
    hasActiveFilters,
    clearAllFilters,
    // Real interactive calendar
    calendarMonth,
    changeCalendarMonth,
    jumpCalendarToday,
    selectedDateIso,
    toggleSelectDate,
    announcementDateCounts,
    // Selection & pagination
    selectedIds,
    setSelectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    // Modals & toast
    isFormModalOpen,
    setIsFormModalOpen,
    formDefaultStatus,
    editingItem,
    templateDraft,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    previewItem,
    setPreviewItem,
    pendingDelete,
    setPendingDelete,
    toastMessage,
    // Actions
    openCreateModal,
    openEditModal,
    openFromTemplate,
    openPreviewModal,
    copyForWhatsApp,
    saveAnnouncementForm,
    togglePin,
    updateStatus,
    requestDeleteSingle,
    requestDeleteBulk,
    confirmDelete,
    runBulkStatusAction,
  };
}
