import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  MailOpen,
  Megaphone,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { studentApi } from '../../services/studentApi';

export interface StudentAnnouncementItem {
  id: string;
  title: string;
  content: string;
  audience: string;
  category: string;
  publishDate: string;
  important: boolean;
  viewsCount?: number;
}

const FALLBACK_ANNOUNCEMENTS: StudentAnnouncementItem[] = [
  {
    id: 'sa-1',
    title: 'Midterm Exam Schedule',
    content:
      'Please find the complete schedule for the midterm exam for all classes. Make sure to check your assigned date, time limit, and room/platform before the session starts.',
    audience: 'All Learners',
    category: 'Assessment & Deadlines',
    publishDate: 'Mar 15, 2025 09:00',
    important: true,
  },
  {
    id: 'sa-2',
    title: 'E-Talks Session: Study Strategies',
    content:
      'Join our next E-Talks session on effective study strategies for English language learning. Open to all students across SHINE, GLORY, TRIUMPH, and EXCLUSIVE programs.',
    audience: 'All Learners',
    category: 'Event',
    publishDate: 'Mar 12, 2025 14:30',
    important: true,
  },
  {
    id: 'sa-3',
    title: 'New Material Available: Unit 4',
    content:
      'Unit 4 is now available in your LearnSpace. Start exploring the Watch & Explore video lessons, Gamified Comprehension, and SmartBook practice activities.',
    audience: 'All Learners',
    category: 'Learning Resources',
    publishDate: 'Mar 10, 2025 10:00',
    important: false,
  },
  {
    id: 'sa-4',
    title: 'Class Schedule Update (GE-A1)',
    content:
      'Please note the updated schedule for GE-A1 on March 20, 2025. The class will be held online via Zoom / Elingway Live Room A.',
    audience: 'All Learners',
    category: 'Class Schedule',
    publishDate: 'Mar 5, 2025 15:00',
    important: false,
  },
  {
    id: 'sa-5',
    title: 'Reminder: Assignment 2 Due',
    content:
      'Do not forget to submit Assignment 2 before the deadline via Direct Answer or PDF/DOCX upload. Late submissions will require Tutor approval.',
    audience: 'All Learners',
    category: 'Assessment & Deadlines',
    publishDate: 'Mar 3, 2025 08:00',
    important: false,
  },
  {
    id: 'sa-6',
    title: 'Learning Tip: Improving Listening Skills',
    content:
      'Here are practical tips to help you improve your listening skills for academic purposes: shadow short campus dialogues and review SmartBook audio transcripts.',
    audience: 'All Learners',
    category: 'Learning Tips',
    publishDate: 'Feb 28, 2025 11:00',
    important: false,
  },
];

const UPCOMING_EVENTS = [
  { date: '12', month: 'Mar', title: 'E-Talks Session: Study Strategies', meta: '14:30 – 16:00 • Online (Zoom)' },
  { date: '20', month: 'Mar', title: 'GE-A1 Class (Updated Schedule)', meta: '10:00 – 11:30 • Online (Zoom)' },
  { date: '25', month: 'Mar', title: 'Speaking Practice Session', meta: '14:00 – 15:30 • Classroom B' },
  { date: '05', month: 'Apr', title: 'Final Project Briefing', meta: '10:00 – 11:00 • Online (Zoom)' },
];

const getCategoryStyle = (cat: string) => {
  const lower = cat.toLowerCase();
  if (lower.includes('assessment') || lower.includes('deadline') || lower.includes('academic')) {
    return { badge: 'bg-rose-50 text-rose-700', iconBg: 'bg-rose-50 text-rose-500', icon: <Star className="w-4 h-4" /> };
  }
  if (lower.includes('event')) {
    return { badge: 'bg-blue-50 text-blue-700', iconBg: 'bg-blue-50 text-blue-600', icon: <Calendar className="w-4 h-4" /> };
  }
  if (lower.includes('resource') || lower.includes('learning content')) {
    return { badge: 'bg-purple-50 text-purple-700', iconBg: 'bg-purple-50 text-purple-600', icon: <BookOpen className="w-4 h-4" /> };
  }
  if (lower.includes('schedule')) {
    return { badge: 'bg-emerald-50 text-emerald-700', iconBg: 'bg-emerald-50 text-emerald-600', icon: <Users className="w-4 h-4" /> };
  }
  if (lower.includes('tip')) {
    return { badge: 'bg-amber-50 text-amber-700', iconBg: 'bg-amber-50 text-amber-600', icon: <Lightbulb className="w-4 h-4" /> };
  }
  return { badge: 'bg-slate-100 text-slate-700', iconBg: 'bg-slate-100 text-slate-600', icon: <Megaphone className="w-4 h-4" /> };
};

export const StudentAnnouncementsView: React.FC = () => {
  const [items, setItems] = useState<StudentAnnouncementItem[]>(FALLBACK_ANNOUNCEMENTS);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(['sa-4', 'sa-5', 'sa-6']));
  const [activeTab, setActiveTab] = useState<'all' | 'important' | 'unread'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedItem, setSelectedItem] = useState<StudentAnnouncementItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    studentApi
      .getAnnouncements()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setItems(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (selectedItem) {
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setModalVisible(true)));
      return () => cancelAnimationFrame(raf);
    }
    setModalVisible(false);
  }, [selectedItem]);

  const openDetail = (item: StudentAnnouncementItem) => {
    setSelectedItem(item);
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });
  };

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((it) => counts.set(it.category, (counts.get(it.category) || 0) + 1));
    return Array.from(counts.entries());
  }, [items]);

  const importantItems = useMemo(() => items.filter((i) => i.important), [items]);
  const unreadItems = useMemo(() => items.filter((i) => !readIds.has(i.id)), [items, readIds]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab === 'important' && !item.important) return false;
      if (activeTab === 'unread' && readIds.has(item.id)) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, readIds, categoryFilter, searchQuery]);

  const spotlight = importantItems[0] ?? items[0];

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Column */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#E0F2FE] border border-indigo-100/80 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200 shrink-0">
                  <Megaphone className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight">
                    Announcements
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-lg">
                    Stay informed with the latest updates, important notices, exam schedules, and reminders from your program, tutors, and the Elingway team.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReadIds(new Set(items.map((i) => i.id)))}
                    className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-indigo-200 text-indigo-700 text-xs font-bold shadow-xs cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark All Read</span>
                  </button>
                </div>
              </div>
              <img
                src="/image/hero-alya-clean.webp"
                alt="Announcements"
                className="hidden sm:block h-28 w-auto object-contain rounded-xl shrink-0 relative z-10"
              />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'New Announcements', value: items.length, sub: 'Active updates', icon: <Bell className="w-4 h-4" />, tone: 'bg-emerald-50 text-emerald-600' },
              { label: 'Important', value: importantItems.length, sub: 'Priority notices', icon: <Star className="w-4 h-4" />, tone: 'bg-rose-50 text-rose-500' },
              { label: 'Unread', value: unreadItems.length, sub: 'Needs attention', icon: <MailOpen className="w-4 h-4" />, tone: 'bg-blue-50 text-blue-600' },
              { label: 'Upcoming Events', value: UPCOMING_EVENTS.length, sub: 'Scheduled sessions', icon: <Calendar className="w-4 h-4" />, tone: 'bg-amber-50 text-amber-600' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.tone}`}>
                  {stat.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 truncate">{stat.label}</p>
                  <p className="text-lg font-extrabold text-slate-800 leading-tight">{stat.value}</p>
                  <p className="text-[10px] font-semibold text-emerald-600">{stat.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* List Panel */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
            {/* Tabs & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { key: 'all' as const, label: `All Announcements (${items.length})` },
                  { key: 'important' as const, label: `Important (${importantItems.length})` },
                  { key: 'unread' as const, label: `Unread (${unreadItems.length})` },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === t.key
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'text-slate-500 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search announcements..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                {categoryFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('All')}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer hover:bg-slate-200"
                  >
                    Reset: {categoryFilter}
                  </button>
                )}
              </div>
            </div>

            {/* Announcement Rows */}
            <div className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No announcements match your filters.
                </div>
              ) : (
                filteredItems.map((item) => {
                  const style = getCategoryStyle(item.category);
                  const isUnread = !readIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openDetail(item)}
                      className={`w-full text-left py-3.5 px-2.5 rounded-xl hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                        isUnread ? 'bg-indigo-50/25' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0 mt-0.5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${style.iconBg}`}>
                            {style.icon}
                          </div>
                          {isUnread && (
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white absolute -top-0.5 -right-0.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className={`text-xs sm:text-sm leading-snug ${isUnread ? 'font-extrabold text-slate-900' : 'font-bold text-slate-800'}`}>
                              {item.title}
                            </h3>
                            {item.important && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[9.5px] font-extrabold">
                                Important
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{item.content}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-13 sm:pl-0">
                        <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold ${style.badge}`}>
                          {item.category}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
                          {item.publishDate}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="xl:col-span-3 space-y-4">
          {/* Important Announcement Spotlight */}
          {spotlight && (
            <div className="bg-white rounded-2xl border border-rose-100 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                  <span>Important Announcement</span>
                </h3>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 space-y-1.5">
                <p className="text-xs font-extrabold text-slate-800">{spotlight.title}</p>
                <p className="text-[10.5px] text-slate-500">{spotlight.publishDate}</p>
                <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                  {spotlight.content}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDetail(spotlight)}
                className="w-full py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                View Full Notice
              </button>
            </div>
          )}

          {/* Upcoming Events */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold text-slate-800">Upcoming Events</h3>
            <div className="space-y-2.5">
              {UPCOMING_EVENTS.map((ev) => (
                <div key={ev.title} className="flex items-start gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex flex-col items-center justify-center shrink-0">
                    <span className="text-xs font-extrabold leading-none">{ev.date}</span>
                    <span className="text-[9px] font-bold uppercase">{ev.month}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 leading-snug">{ev.title}</p>
                    <p className="text-[10.5px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ev.meta}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Announcement Categories */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-800">Announcement Categories</h3>
            <div className="space-y-1">
              {categories.map(([cat, count]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === cat ? 'All' : cat)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-emerald-50 text-emerald-700 font-bold'
                      : 'text-slate-600 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  <span className="text-[11px] font-bold text-slate-500">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Smooth Transparent-Blur Announcement Detail Modal */}
      {selectedItem && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ease-out ${
            modalVisible ? 'bg-white/40 backdrop-blur-md opacity-100' : 'bg-transparent backdrop-blur-none opacity-0'
          }`}
          onClick={() => setSelectedItem(null)}
        >
          <div
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            className={`bg-white rounded-2xl border border-slate-200/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] w-full max-w-lg overflow-hidden transition-all duration-300 ${
              modalVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/60">
              <div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${getCategoryStyle(selectedItem.category).badge}`}>
                  {selectedItem.category}
                </span>
                <h3 className="text-sm font-extrabold text-slate-800">{selectedItem.title}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selectedItem.publishDate} • Audience: {selectedItem.audience}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {selectedItem.content}
            </div>
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
