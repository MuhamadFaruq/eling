import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  ClipboardList,
  FileText,
  Headset,
  Home,
  Landmark,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { SuperadminNavKey } from '../../../types';
import { useSuperadminStore } from '../../controllers/SuperadminContext';
import { superadminApi } from '../../services/superadminApi';
import { Badge } from './Badge';

interface CommandPaletteProps {
  onNavigate: (nav: SuperadminNavKey) => void;
}

interface CommandItem {
  id: string;
  group: 'Modules' | 'Institutions' | 'Users' | 'Support Tickets' | 'Indexed records';
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ onNavigate }) => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    institutions,
    setSelectedInstitutionId,
    users,
    setSelectedUserId,
    tickets,
  } = useSuperadminStore();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [indexHits, setIndexHits] = useState<CommandItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (!commandPaletteOpen || q.length < 2) {
      setIndexHits([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      superadminApi
        .searchIndex(q)
        .then((res) => {
          if (cancelled || !Array.isArray(res?.data)) return;
          const close = () => setCommandPaletteOpen(false);
          const allowed = new Set<SuperadminNavKey>([
            'user-management',
            'program-catalogue',
            'content-management',
            'assessment-library',
            'support-helpdesk',
          ]);
          const hits: CommandItem[] = res.data.flatMap((row: {
            source?: string;
            sourceKey?: string;
            title?: string;
            body?: string;
            navTarget?: string;
          }) => {
            const nav = row.navTarget as SuperadminNavKey;
            if (!row.title || !allowed.has(nav)) return [];
            return [
              {
                id: `index-${row.source}-${row.sourceKey}`,
                group: 'Indexed records' as const,
                title: row.title,
                subtitle: row.body || row.source || 'Indexed record',
                badge: row.source,
                icon: <Search className="w-4 h-4 text-blue-600" />,
                onSelect: () => {
                  onNavigate(nav);
                  close();
                },
              },
            ];
          });
          setIndexHits(hits);
        })
        .catch(() => {
          if (!cancelled) setIndexHits([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [commandPaletteOpen, onNavigate, query, setCommandPaletteOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        e.preventDefault();
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [commandPaletteOpen]);

  const allItems = useMemo<CommandItem[]>(() => {
    const close = () => setCommandPaletteOpen(false);
    const go = (nav: SuperadminNavKey) => {
      onNavigate(nav);
      close();
    };

    const moduleItems: CommandItem[] = [
      {
        id: 'mod-dashboard',
        group: 'Modules',
        title: 'Dashboard',
        subtitle: 'System Administration overview, KPIs, and recent activity',
        icon: <Home className="w-4 h-4 text-purple-600" />,
        onSelect: () => go('dashboard'),
      },
      {
        id: 'mod-institutions',
        group: 'Modules',
        title: 'Institutions',
        subtitle: 'Manage partner universities, schools, and language centers',
        icon: <Landmark className="w-4 h-4 text-blue-600" />,
        onSelect: () => go('institutions'),
      },
      {
        id: 'mod-users',
        group: 'Modules',
        title: 'User Management',
        subtitle: 'Manage learners, tutors, program managers, and admins',
        icon: <Users className="w-4 h-4 text-purple-600" />,
        onSelect: () => go('user-management'),
      },
      {
        id: 'mod-programs',
        group: 'Modules',
        title: 'Program Catalogue',
        subtitle: 'Configure learning programs, levels, and categories',
        icon: <BookOpen className="w-4 h-4 text-emerald-600" />,
        onSelect: () => go('program-catalogue'),
      },
      {
        id: 'mod-content',
        group: 'Modules',
        title: 'Content Management',
        subtitle: 'Video lessons, PDFs, interactive modules, and resources',
        icon: <FileText className="w-4 h-4 text-blue-600" />,
        onSelect: () => go('content-management'),
      },
      {
        id: 'mod-assessments',
        group: 'Modules',
        title: 'Assessment Library',
        subtitle: 'Question banks, test packages, rubrics, and item analysis',
        icon: <ClipboardList className="w-4 h-4 text-amber-600" />,
        onSelect: () => go('assessment-library'),
      },
      {
        id: 'mod-settings',
        group: 'Modules',
        title: 'System Settings',
        subtitle: 'General settings, feature toggles, integrations, and backups',
        icon: <Settings className="w-4 h-4 text-slate-600" />,
        onSelect: () => go('system-settings'),
      },
      {
        id: 'mod-analytics',
        group: 'Modules',
        title: 'Analytics',
        subtitle: 'Platform-wide trends, enrollment metrics, and system performance',
        icon: <ChartColumn className="w-4 h-4 text-purple-600" />,
        onSelect: () => go('analytics'),
      },
      {
        id: 'mod-support',
        group: 'Modules',
        title: 'Support & Helpdesk',
        subtitle: 'Triage support tickets and browse knowledge base articles',
        icon: <Headset className="w-4 h-4 text-blue-600" />,
        onSelect: () => go('support-helpdesk'),
      },
      {
        id: 'mod-logs',
        group: 'Modules',
        title: 'Logs & Security',
        subtitle: 'Audit trails, login history, firewall status, and security alerts',
        icon: <ShieldCheck className="w-4 h-4 text-rose-600" />,
        onSelect: () => go('logs-security'),
      },
    ];

    const instItems: CommandItem[] = institutions.map((inst) => ({
      id: `inst-${inst.id}`,
      group: 'Institutions',
      title: `${inst.name} ${inst.shortName ?? ''}`.trim(),
      subtitle: `${inst.type} • ${inst.location} • ${inst.contactName}`,
      badge: inst.status,
      icon: <Landmark className="w-4 h-4 text-blue-600" />,
      onSelect: () => {
        setSelectedInstitutionId(inst.id);
        go('institutions');
      },
    }));

    const userItems: CommandItem[] = users.map((u) => ({
      id: `user-${u.id}`,
      group: 'Users',
      title: u.name,
      subtitle: `${u.role} • ${u.email} • ${u.institutionName}`,
      badge: u.code,
      icon: <Users className="w-4 h-4 text-purple-600" />,
      onSelect: () => {
        setSelectedUserId(u.id);
        go('user-management');
      },
    }));

    const ticketItems: CommandItem[] = tickets.map((t) => ({
      id: `ticket-${t.id}`,
      group: 'Support Tickets',
      title: `${t.ticketCode} — ${t.subject}`,
      subtitle: `${t.userName} (${t.userInstitution}) • ${t.category}`,
      badge: t.status,
      icon: <Headset className="w-4 h-4 text-amber-600" />,
      onSelect: () => go('support-helpdesk'),
    }));

    return [...moduleItems, ...instItems, ...userItems, ...ticketItems];
  }, [
    institutions,
    onNavigate,
    setCommandPaletteOpen,
    setSelectedInstitutionId,
    setSelectedUserId,
    tickets,
    users,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.badge?.toLowerCase().includes(q) ?? false),
    );
  }, [allItems, query]);

  const visibleItems = useMemo(() => {
    const seen = new Set(filteredItems.map((item) => item.title.toLowerCase()));
    const extra = indexHits.filter((item) => !seen.has(item.title.toLowerCase()));
    return [...filteredItems, ...extra].slice(0, 24);
  }, [filteredItems, indexHits]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleItems.length - 1));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (visibleItems.length ? (i + 1) % visibleItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) =>
        visibleItems.length ? (i - 1 + visibleItems.length) % visibleItems.length : 0,
      );
    } else if (e.key === 'Enter' && visibleItems[safeIndex]) {
      e.preventDefault();
      visibleItems[safeIndex].onSelect();
    }
  };

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
      onMouseDown={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick search and navigation"
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-card-enter"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to module, institution, user, or ticket (e.g. USH, Andi, #TKT)..."
            aria-label="Quick search platform"
            className="flex-1 min-w-0 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-500 border border-slate-200">
            ESC
          </kbd>
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close quick search"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No modules, institutions, users, or tickets match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-1">
              {visibleItems.map((item, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-blue-50/90 text-blue-950' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {item.title}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
                              {item.group}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge && <Badge tone="slate">{item.badge}</Badge>}
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-transform ${
                            isActive ? 'text-blue-600 translate-x-0.5' : 'text-slate-300'
                          }`}
                          aria-hidden
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-500">
          <span>Use ↑↓ arrows to navigate, Enter to open</span>
          <span>Shortcut: Cmd/Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};

