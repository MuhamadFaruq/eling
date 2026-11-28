import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementStatItem,
  AnnouncementStatus,
  AnnouncementTemplateItem,
  AnnouncementsTab,
  initialAnnouncementTemplates,
} from '../models/announcementsModel';

export interface NewAnnouncementInput {
  title: string;
  preview: string;
  audience: AnnouncementAudience;
  category: AnnouncementCategory;
  publishDate: string;
  publishTime: string;
  status: AnnouncementStatus;
}

export function useAnnouncements() {
  const [activeTab, setActiveTab] = useState<AnnouncementsTab>('all');
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [templates] = useState<AnnouncementTemplateItem[]>(
    initialAnnouncementTemplates
  );

  // Search & applied filters
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedAudience, setAppliedAudience] = useState('All Audiences');
  const [appliedCategory, setAppliedCategory] = useState('All Categories');
  const [appliedStatus, setAppliedStatus] = useState('All Statuses');
  const [appliedDateRange, setAppliedDateRange] = useState('Last 3 Months');

  // Draft sidebar filters
  const [draftAudience, setDraftAudience] = useState('All Audiences');
  const [draftCategory, setDraftCategory] = useState('All Categories');
  const [draftStatus, setDraftStatus] = useState('All Statuses');
  const [draftDateRange, setDraftDateRange] = useState('Last 3 Months');

  // Mini Calendar & Pagination
  const [selectedDay, setSelectedDay] = useState<number>(17);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & toast
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getAnnouncements()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          const mapped: AnnouncementItem[] = res.data.map((a: any, idx: number) => ({
            id: a.id || `ann-${idx}`,
            title: a.title,
            preview: a.content,
            audiences: (a.audience || 'All Users').split(',').map((s: string) => s.trim()) as AnnouncementAudience[],
            category: (a.type as AnnouncementCategory) || 'General',
            publishDate: a.publishDate || 'Mar 15, 2025',
            publishTime: '09:00',
            status: (a.status as AnnouncementStatus) || 'Published',
          }));
          setAnnouncements(mapped);
        }
      })
      .catch(() => {
        // Offline: keep empty (honest), not mock list
      });
  }, []);

  const stats = useMemo<AnnouncementStatItem[]>(() => {
    const toLearners = announcements.filter((a) =>
      a.audiences.some((x) => /learner/i.test(x)),
    ).length;
    const toTutors = announcements.filter((a) =>
      a.audiences.some((x) => /tutor/i.test(x)),
    ).length;
    const toAll = announcements.filter((a) =>
      a.audiences.some((x) => /all users/i.test(x)),
    ).length;
    return [
      {
        id: 'an-1',
        label: 'Total Announcements',
        value: String(announcements.length),
        change: 'From live roster',
        type: 'total',
      },
      {
        id: 'an-2',
        label: 'Sent to Learners',
        value: String(toLearners),
        change: 'Audience includes learners',
        type: 'learners',
      },
      {
        id: 'an-3',
        label: 'Sent to Tutors',
        value: String(toTutors),
        change: 'Audience includes tutors',
        type: 'tutors',
      },
      {
        id: 'an-4',
        label: 'Sent to All Users',
        value: String(toAll),
        change: 'Broadcast to all users',
        type: 'all-users',
      },
    ];
  }, [announcements]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return announcements.filter((item) => {
      if (activeTab === 'scheduled' && item.status !== 'Scheduled') return false;
      if (activeTab === 'drafts' && item.status !== 'Draft') return false;
      if (activeTab === 'archived' && item.status !== 'Archived') return false;

      if (
        appliedAudience !== 'All Audiences' &&
        !item.audiences.includes(appliedAudience as AnnouncementAudience)
      ) {
        return false;
      }
      if (
        appliedCategory !== 'All Categories' &&
        item.category !== appliedCategory
      ) {
        return false;
      }
      if (appliedStatus !== 'All Statuses' && item.status !== appliedStatus) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.preview} ${item.category} ${item.audiences.join(
          ' '
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    announcements,
    activeTab,
    appliedAudience,
    appliedCategory,
    appliedStatus,
    searchQuery,
  ]);

  const applyFilters = () => {
    setAppliedAudience(draftAudience);
    setAppliedCategory(draftCategory);
    setAppliedStatus(draftStatus);
    setAppliedDateRange(draftDateRange);
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setDraftAudience('All Audiences');
    setDraftCategory('All Categories');
    setDraftStatus('All Statuses');
    setDraftDateRange('Last 3 Months');
    setAppliedAudience('All Audiences');
    setAppliedCategory('All Categories');
    setAppliedStatus('All Statuses');
    setAppliedDateRange('Last 3 Months');
    setCurrentPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredAnnouncements.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAnnouncements.map((a) => a.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addAnnouncement = async (input: NewAnnouncementInput) => {
    const newAnn: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      title: input.title.trim(),
      preview: input.preview.trim(),
      iconType: 'megaphone',
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      audiences: [input.audience],
      category: input.category,
      publishDate: input.publishDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      publishTime: input.publishTime || '09:00',
      status: input.status,
    };

    try {
      const res = await adminApi.createAnnouncement({
        title: newAnn.title,
        content: newAnn.preview,
        audience: input.audience,
        type: input.category,
        status: input.status,
        publishDate: newAnn.publishDate,
      });
      if (!res?.success) {
        showToast(res?.message || 'Failed to publish announcement.');
        return;
      }
      if (res.data?.id) {
        newAnn.id = String(res.data.id);
      }
      setAnnouncements((prev) => [newAnn, ...prev]);
      setIsCreateModalOpen(false);
      setIsTemplateModalOpen(false);
      setIsScheduleModalOpen(false);
      showToast(`Announcement "${newAnn.title}" (${newAnn.status}) saved.`);
    } catch {
      showToast('Failed to save announcement to server.');
    }
  };

  const updateStatus = (id: string, status: AnnouncementStatus) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    adminApi
      .updateAnnouncementStatus(id, status)
      .then(() => showToast(`Announcement status updated to ${status}.`))
      .catch(() => showToast('Failed to save announcement status to server.'));
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      const res = await adminApi.deleteAnnouncement(id);
      if (res?.success) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        showToast('Announcement deleted.');
      } else {
        showToast(res?.message || 'Failed to delete announcement.');
      }
    } catch {
      showToast('Failed to delete announcement from server.');
    }
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    announcements: filteredAnnouncements,
    templates,
    searchQuery,
    setSearchQuery,
    appliedDateRange,
    draftAudience,
    setDraftAudience,
    draftCategory,
    setDraftCategory,
    draftStatus,
    setDraftStatus,
    draftDateRange,
    setDraftDateRange,
    applyFilters,
    clearAllFilters,
    selectedDay,
    setSelectedDay,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    toastMessage,
    showToast,
    addAnnouncement,
    updateStatus,
    deleteAnnouncement,
  };
}

