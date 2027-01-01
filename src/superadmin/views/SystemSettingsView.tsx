import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Database,
  Download,
  Globe,
  Link,
  MessagesSquare,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Settings,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';
import {
  FeatureSettingItem,
  GeneralSettingsForm,
  initialFeatureSettings,
  initialGeneralSettings,
} from '../models/superadminModel';
import {
  Badge,
  PageHero,
  Panel,
  QuickActionList,
  SelectField,
  SuperadminPage,
  TabBar,
  Toggle,
  toneClasses,
  useToast,
} from './ui';

type SettingsTab =
  | 'general'
  | 'platform'
  | 'learning'
  | 'notifications'
  | 'integration'
  | 'security'
  | 'backup';

const DEFAULT_SECTION_POLICIES = {
  maintenanceMode: false,
  selfRegistration: true,
  tenantSubdomains: true,
  adaptivePlacement: true,
  speakingAiRubric: true,
  cefrAutoIssue: true,
  emailAlerts: true,
  whatsappReminders: true,
  slaEscalationAlerts: true,
  zoomLtiConnected: true,
  googleWorkspaceSso: true,
  webhookEvents: false,
  enforceAdmin2FA: true,
  sessionTimeoutMinutes: '30 Minutes',
  ipAllowlistStrict: false,
  autoDailyBackup: true,
  backupRetention: '90 Days',
};

const FEATURE_ICONS = new Set(['globe', 'video', 'forum', 'sparkles', 'award', 'smartphone']);

const GENERAL_FIELDS = [
  'platformName',
  'platformUrl',
  'platformTagline',
  'supportEmail',
  'defaultLanguage',
  'contactNumber',
  'defaultTimezone',
  'address',
] as const;

function isFeatureList(value: unknown): value is FeatureSettingItem[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.description === 'string' &&
        typeof item.enabled === 'boolean' &&
        FEATURE_ICONS.has(item.icon),
    )
  );
}

export const SystemSettingsView: React.FC = () => {
  const notify = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const {
    generalSettings: form,
    setGeneralSettings: setForm,
    featureSettings: features,
    setFeatureSettings: setFeatures,
  } = useSuperadminStore();

  const [sectionPolicies, setSectionPolicies] = useState(DEFAULT_SECTION_POLICIES);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [healthMetrics, setHealthMetrics] = useState<{
    uptimeSeconds: number;
    memoryRssMb: number;
    users: number;
    programs: number;
    teacherClasses: number;
    studentSubmissions: number;
    teacherFeedbacks: number;
    auditLogs: number;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!resetModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setResetModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetModalOpen]);

  const togglePolicy = (key: keyof typeof sectionPolicies, value: boolean | string) => {
    setSectionPolicies((prev) => {
      const next = { ...prev, [key]: value };
      setForm((prevForm) => ({ ...prevForm, policies: next } as GeneralSettingsForm));
      return next;
    });
  };

  useEffect(() => {
    const savedPolicies = (form as any)?.policies;
    if (savedPolicies && typeof savedPolicies === 'object') {
      setSectionPolicies((prev) => ({ ...prev, ...savedPolicies }));
    }
  }, [form]);

  const updateField = <K extends keyof GeneralSettingsForm>(
    key: K,
    value: GeneralSettingsForm[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleFeature = (id: string, enabled: boolean) => {
    setFeatures((prev) => prev.map((f) => (f.id === id ? { ...f, enabled } : f)));
  };

  const runAction = async (key: string, task: () => Promise<string>) => {
    if (actionBusy) return;
    setActionBusy(key);
    try {
      notify(await task(), 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'The action did not finish.', 'error');
    } finally {
      setActionBusy(null);
    }
  };

  const resetDefaultSettings = () => {
    if (actionBusy) return;
    setResetModalOpen(true);
  };

  const confirmResetDefaultSettings = () => {
    const policies = { ...DEFAULT_SECTION_POLICIES };
    setSectionPolicies(policies);
    setForm({ ...initialGeneralSettings, policies } as GeneralSettingsForm);
    setFeatures(initialFeatureSettings.map((item) => ({ ...item })));
    setResetModalOpen(false);
    notify('Settings restored to the platform defaults.', 'success');
  };

  const exportConfiguration = () => {
    const payload = {
      kind: 'elingway-system-config',
      exportedAt: new Date().toISOString(),
      generalSettings: form,
      featureSettings: features,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'elingway-system-config.json';
    link.click();
    URL.revokeObjectURL(url);
    notify('Downloaded elingway-system-config.json.', 'success');
  };

  const importConfiguration = async (file: File) => {
    const parsed = JSON.parse(await file.text()) as {
      kind?: string;
      generalSettings?: Record<string, unknown>;
      featureSettings?: unknown;
    };
    if (parsed.kind !== 'elingway-system-config' || !parsed.generalSettings) {
      throw new Error('This file is not an Elingway system configuration.');
    }
    const settings = parsed.generalSettings;
    const missing = GENERAL_FIELDS.filter((field) => typeof settings[field] !== 'string');
    if (missing.length > 0 || !isFeatureList(parsed.featureSettings)) {
      throw new Error('The configuration file is missing settings or feature toggles.');
    }
    const policies =
      settings.policies && typeof settings.policies === 'object'
        ? { ...DEFAULT_SECTION_POLICIES, ...settings.policies }
        : { ...DEFAULT_SECTION_POLICIES };
    setSectionPolicies(policies);
    setForm({ ...(settings as unknown as GeneralSettingsForm), policies } as GeneralSettingsForm);
    setFeatures(parsed.featureSettings);
  };

  const saveDisplayedSettings = () => {
    const trimmedName = form.platformName.trim();
    const trimmedUrl = form.platformUrl.trim();
    const trimmedEmail = form.supportEmail.trim();
    if (trimmedName.length < 2) {
      notify('Platform Name must be at least 2 characters.', 'error');
      return;
    }
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      notify('Platform URL must start with http:// or https://.', 'error');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      notify('Please enter a valid Support Email address.', 'error');
      return;
    }
    setForm({
      ...form,
      platformName: trimmedName,
      platformUrl: trimmedUrl,
      supportEmail: trimmedEmail,
      policies: sectionPolicies,
    } as GeneralSettingsForm);
    setFeatures(features.map((item) => ({ ...item })));
    notify('The settings on this page were saved.', 'success');
  };

  const loadSystemHealth = async () => {
    if (healthLoading) return;
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await superadminApi.getHealthMetrics();
      const tables = res?.data?.tables;
      const runtime = res?.data?.runtime;
      if (!tables) {
        const msg = 'System health metrics could not be read.';
        setHealthError(msg);
        notify(msg, 'error');
        return;
      }
      setHealthMetrics({
        uptimeSeconds: Number(runtime?.uptimeSeconds ?? 0),
        memoryRssMb: Number(runtime?.memoryRssMb ?? 0),
        users: Number(tables.users ?? 0),
        programs: Number(tables.programs ?? 0),
        teacherClasses: Number(tables.teacherClasses ?? 0),
        studentSubmissions: Number(tables.studentSubmissions ?? 0),
        teacherFeedbacks: Number(tables.teacherFeedbacks ?? 0),
        auditLogs: Number(tables.auditLogs ?? 0),
      });
      notify('Live system health metrics refreshed.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'System health could not be read.';
      setHealthError(msg);
      notify(msg, 'error');
    } finally {
      setHealthLoading(false);
    }
  };

  const featureIcon = (icon: FeatureSettingItem['icon']) => {
    switch (icon) {
      case 'globe':
        return <Globe className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'forum':
        return <MessagesSquare className="w-4 h-4" />;
      case 'sparkles':
        return <Sparkles className="w-4 h-4" />;
      case 'award':
        return <Award className="w-4 h-4" />;
      case 'smartphone':
        return <Smartphone className="w-4 h-4" />;
    }
  };

  return (
    <SuperadminPage
      aside={
        <>
          {/* Platform Identity */}
          <Panel
            title="Platform Identity"
            headerRight={
              <button
                type="button"
                onClick={() => {
                  setActiveTab('general');
                  window.setTimeout(() => document.getElementById('platformName')?.focus(), 0);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
            }
          >
            <div className="py-3 px-2.5 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center justify-center gap-2.5">
              <img
                src="/image/brand/logo-icon.png"
                alt={`${form.platformName || 'Elingway'} Logo`}
                className="w-11 h-11 object-contain shrink-0"
              />
              <div className="min-w-0">
                <p className="text-lg font-black tracking-tight bg-gradient-to-r from-amber-500 via-amber-600 to-emerald-600 bg-clip-text text-transparent truncate">
                  {(form.platformName || 'ELINGWAY').toUpperCase()}
                </p>
                <p className="text-[8px] font-bold tracking-wider text-emerald-700 uppercase -mt-0.5 line-clamp-2">
                  {form.platformTagline || 'LEARNING ANY LANGUAGE DIFFERENTLY'}
                </p>
              </div>
            </div>
            <p className="text-[10.5px] text-slate-500 text-center mt-2">
              Live preview synced with General Settings.
            </p>
          </Panel>

          {/* System Status */}
          <Panel title="System Status">
            <div
              className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                healthError
                  ? 'bg-rose-50/80 border-rose-200'
                  : 'bg-emerald-50/80 border-emerald-100'
              }`}
            >
              <span className="relative flex h-3 w-3 shrink-0 mt-1" aria-hidden>
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    healthError ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    healthError ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold ${
                    healthError ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {healthError ? 'Health check failed' : 'API is responding'}
                </p>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  {healthError
                    ? healthError
                    : healthMetrics
                      ? `Uptime ${healthMetrics.uptimeSeconds}s · Memory ${healthMetrics.memoryRssMb} MB`
                      : 'Click below to load live server & database counts.'}
                </p>
              </div>
            </div>

            {healthMetrics ? (
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
                {[
                  { label: 'Users', value: healthMetrics.users },
                  { label: 'Programs', value: healthMetrics.programs },
                  { label: 'Classes', value: healthMetrics.teacherClasses },
                  { label: 'Submissions', value: healthMetrics.studentSubmissions },
                  { label: 'Feedback', value: healthMetrics.teacherFeedbacks },
                  { label: 'Audit Logs', value: healthMetrics.auditLogs },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between"
                  >
                    <span className="text-slate-500">{stat.label}</span>
                    <span className="font-extrabold text-[#111C4E]">{stat.value}</span>
                  </div>
                ))}
              </div>
            ) : null}

            <button
              type="button"
              disabled={healthLoading}
              onClick={() => void loadSystemHealth()}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-100 text-xs font-bold text-blue-700 disabled:opacity-60 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              {healthLoading
                ? 'Checking health…'
                : healthMetrics
                  ? 'Refresh System Health'
                  : 'View System Health'}
            </button>
          </Panel>

          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                void runAction('import', () => importConfiguration(file).then(() => 'Configuration imported and saved.'));
              }}
            />
            <QuickActionList
              actions={[
                {
                  label: actionBusy === 'cache' ? 'Clearing cache…' : 'Clear System Cache',
                  icon: <Trash2 />,
                  tone: 'red',
                  onClick: () =>
                    void runAction('cache', async () => {
                      const res = await superadminApi.clearSystemCache();
                      return res?.message || 'Cache cleared.';
                    }),
                },
                {
                  label: actionBusy === 'search' ? 'Rebuilding index…' : 'Rebuild Search Index',
                  icon: <Search />,
                  tone: 'blue',
                  onClick: () =>
                    void runAction('search', async () => {
                      const res = await superadminApi.rebuildSearchIndex();
                      const documents = Number(res?.data?.documents || 0);
                      return `Search index rebuilt with ${documents} records. Use Ctrl+K or Cmd+K to search them.`;
                    }),
                },
                {
                  label: 'Reset Default Settings',
                  icon: <RotateCcw />,
                  tone: 'amber',
                  onClick: resetDefaultSettings,
                },
                {
                  label: 'Export System Configuration',
                  icon: <Download />,
                  tone: 'green',
                  onClick: exportConfiguration,
                },
                {
                  label: 'Import System Configuration',
                  icon: <Upload />,
                  tone: 'purple',
                  onClick: () => importInputRef.current?.click(),
                },
              ]}
            />
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<Settings />}
        iconTone="blue"
        title="System Settings"
        description="Configure platform settings, customize features, and manage system preferences for the Elingway platform."
        image="/image/superadmin/hero-settings.png"
        imageAlt="A Flexible System for A Better Learning Experience"
      />

      {/* Settings Sub-Navigation Tabs */}
      <div className="bg-white border border-slate-200/70 rounded-2xl px-4 pt-1">
        <TabBar
          ariaLabel="System settings sections"
          accent="blue"
          tabs={[
            { key: 'general', label: 'General', icon: <Settings /> },
            { key: 'platform', label: 'Platform Settings', icon: <Settings2 /> },
            { key: 'learning', label: 'Learning Settings', icon: <BookOpen /> },
            { key: 'notifications', label: 'Notification Settings', icon: <Bell /> },
            { key: 'integration', label: 'Integration', icon: <Link /> },
            { key: 'security', label: 'Security', icon: <ShieldCheck /> },
            { key: 'backup', label: 'Backup & Maintenance', icon: <Database /> },
          ]}
          active={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'general' && (
        <>
          {/* General Settings Form */}
          <Panel>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Settings className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#111C4E]">General Settings</h2>
                  <p className="text-[11px] text-slate-500">
                    Basic information and global configuration for the Elingway platform.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={saveDisplayedSettings}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Changes
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveDisplayedSettings();
              }}
              className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-xs"
            >
              {/* Platform Name */}
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-start gap-2">
                <label htmlFor="platformName" className="font-semibold text-slate-700 sm:pt-2">
                  Platform Name
                </label>
                <div>
                  <input
                    id="platformName"
                    type="text"
                    required
                    maxLength={80}
                    value={form.platformName}
                    onChange={(e) => updateField('platformName', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    This name will be displayed across the platform.
                  </p>
                </div>
              </div>

              {/* Platform URL */}
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] items-start gap-2">
                <label htmlFor="platformUrl" className="font-semibold text-slate-700 sm:pt-2">
                  Platform URL
                </label>
                <div>
                  <input
                    id="platformUrl"
                    type="url"
                    maxLength={160}
                    value={form.platformUrl}
                    onChange={(e) => updateField('platformUrl', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Main access URL for the platform.
                  </p>
                </div>
              </div>

              {/* Platform Tagline */}
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-start gap-2">
                <label htmlFor="platformTagline" className="font-semibold text-slate-700 sm:pt-2">
                  Platform Tagline
                </label>
                <div>
                  <input
                    id="platformTagline"
                    type="text"
                    maxLength={120}
                    value={form.platformTagline}
                    onChange={(e) => updateField('platformTagline', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Short tagline for the platform.
                  </p>
                </div>
              </div>

              {/* Support Email */}
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] items-start gap-2">
                <label htmlFor="supportEmail" className="font-semibold text-slate-700 sm:pt-2">
                  Support Email
                </label>
                <div>
                  <input
                    id="supportEmail"
                    type="email"
                    maxLength={120}
                    value={form.supportEmail}
                    onChange={(e) => updateField('supportEmail', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Email for system notifications and user support.
                  </p>
                </div>
              </div>

              {/* Default Language */}
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-start gap-2">
                <span className="font-semibold text-slate-700 sm:pt-2">Default Language</span>
                <div>
                  <SelectField
                    label="Default Language"
                    hideLabel
                    value={form.defaultLanguage}
                    options={[
                      { value: 'English', label: 'English' },
                      { value: 'Bahasa Indonesia', label: 'Bahasa Indonesia' },
                      { value: 'Mandarin', label: 'Mandarin' },
                    ]}
                    onChange={(v) => updateField('defaultLanguage', v)}
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Default language for system interface.
                  </p>
                </div>
              </div>

              {/* Contact Number */}
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] items-start gap-2">
                <label htmlFor="contactNumber" className="font-semibold text-slate-700 sm:pt-2">
                  Contact Number
                </label>
                <div>
                  <input
                    id="contactNumber"
                    type="text"
                    maxLength={40}
                    value={form.contactNumber}
                    onChange={(e) => updateField('contactNumber', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">Main contact number.</p>
                </div>
              </div>

              {/* Default Timezone */}
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-start gap-2">
                <span className="font-semibold text-slate-700 sm:pt-2">Default Timezone</span>
                <div>
                  <SelectField
                    label="Default Timezone"
                    hideLabel
                    value={form.defaultTimezone}
                    options={[
                      { value: '(GMT+7) Asia/Jakarta', label: '(GMT+7) Asia/Jakarta' },
                      { value: '(GMT+8) Asia/Makassar', label: '(GMT+8) Asia/Makassar' },
                      { value: '(GMT+9) Asia/Jayapura', label: '(GMT+9) Asia/Jayapura' },
                    ]}
                    onChange={(v) => updateField('defaultTimezone', v)}
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Used for dates, schedules, and notifications.
                  </p>
                </div>
              </div>

              {/* Address */}
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] items-start gap-2">
                <label htmlFor="platformAddress" className="font-semibold text-slate-700 sm:pt-2">
                  Address
                </label>
                <div>
                  <textarea
                    id="platformAddress"
                    rows={2}
                    maxLength={280}
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 resize-none"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    Institution address displayed in footer and official documents.
                  </p>
                </div>
              </div>
            </form>
          </Panel>

          {/* Feature Settings */}
          <Panel>
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Settings className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Feature Settings</h2>
                <p className="text-[11px] text-slate-500">
                  Enable or disable platform features based on your organization&apos;s needs.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {features.map((feat) => (
                <div
                  key={feat.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toneClasses[feat.tone].tile}`}
                      aria-hidden
                    >
                      {featureIcon(feat.icon)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-[#111C4E]">{feat.title}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {feat.description}
                      </p>
                    </div>
                  </div>
                  <Toggle
                    checked={feat.enabled}
                    onChange={(next) => toggleFeature(feat.id, next)}
                    label={feat.title}
                  />
                </div>
              ))}
            </div>
          </Panel>
        </>
      )}

      {activeTab === 'platform' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Settings2 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Platform Settings</h2>
                <p className="text-[11px] text-slate-500">
                  Multi-tenant provisioning, maintenance windows, and institutional routing.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={saveDisplayedSettings}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                key: 'tenantSubdomains' as const,
                title: 'Custom Institutional Subdomains',
                desc: 'Allow partner institutions to use dedicated subdomains (e.g., ush.elingway.com)',
              },
              {
                key: 'selfRegistration' as const,
                title: 'Verified Domain Self-Registration',
                desc: 'Allow learners with institutional email domains to register automatically',
              },
              {
                key: 'maintenanceMode' as const,
                title: 'Scheduled Maintenance Mode',
                desc: 'Restrict non-superadmin access during platform database upgrades',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-extrabold text-[#111C4E]">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <Toggle
                  label={item.title}
                  checked={Boolean(sectionPolicies[item.key])}
                  onChange={(v) => {
                    togglePolicy(item.key, v);
                    notify(`Updated ${item.title}.`, 'success');
                  }}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'learning' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Learning &amp; Pedagogy Settings</h2>
                <p className="text-[11px] text-slate-500">
                  CEFR grading scales, adaptive placement rules, and certificate issuance.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={saveDisplayedSettings}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                key: 'adaptivePlacement' as const,
                title: 'Adaptive CEFR Placement Engine',
                desc: 'Automatically calibrate initial learner track (A1-C2) from diagnostic test',
              },
              {
                key: 'speakingAiRubric' as const,
                title: 'AI Pronunciation & Fluency Co-Grader',
                desc: 'Provide instant acoustic feedback alongside tutor rubric scoring',
              },
              {
                key: 'cefrAutoIssue' as const,
                title: 'Automated Digital Certificate Issuance',
                desc: 'Issue verifiable QR certificates upon reaching >= 75% mastery threshold',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-extrabold text-[#111C4E]">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <Toggle
                  label={item.title}
                  checked={Boolean(sectionPolicies[item.key])}
                  onChange={(v) => {
                    togglePolicy(item.key, v);
                    notify(`Updated ${item.title}.`, 'success');
                  }}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'notifications' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bell className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Notification Settings</h2>
                <p className="text-[11px] text-slate-500">
                  Configure email, WhatsApp, and helpdesk SLA escalation channels.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={saveDisplayedSettings}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                key: 'emailAlerts' as const,
                title: 'Transactional Email Dispatch (SMTP / SES)',
                desc: 'Send enrollment confirmations, password resets, and weekly digests',
              },
              {
                key: 'whatsappReminders' as const,
                title: 'Live Session Reminder Alerts',
                desc: 'Notify learners and tutors 30 minutes prior to scheduled speaking classes',
              },
              {
                key: 'slaEscalationAlerts' as const,
                title: 'High-Priority Helpdesk Escalation',
                desc: 'Page on-call system administrators when High priority tickets exceed 2h SLA',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-extrabold text-[#111C4E]">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <Toggle
                  label={item.title}
                  checked={Boolean(sectionPolicies[item.key])}
                  onChange={(v) => {
                    togglePolicy(item.key, v);
                    notify(`Updated ${item.title}.`, 'success');
                  }}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'integration' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Link className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">External Integrations &amp; LTI</h2>
                <p className="text-[11px] text-slate-500">
                  Manage connected video conferencing, SSO identity providers, and webhooks.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={saveDisplayedSettings}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                key: 'zoomLtiConnected' as const,
                title: 'Zoom & Google Meet LTI 1.3 Bridge',
                desc: 'Auto-provision live classroom links and sync attendance records',
                status: 'Connected',
              },
              {
                key: 'googleWorkspaceSso' as const,
                title: 'Google Workspace & Microsoft Entra SSO',
                desc: 'Federated OAuth 2.0 / OIDC login for partner universities and schools',
                status: 'Connected',
              },
              {
                key: 'webhookEvents' as const,
                title: 'SIS / Academic ERP Webhook Stream',
                desc: 'Push real-time gradebook & completion events to institutional endpoints',
                status: 'Optional',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-[#111C4E]">{item.title}</p>
                    <Badge tone={sectionPolicies[item.key] ? 'green' : 'slate'}>
                      {sectionPolicies[item.key] ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <Toggle
                  label={item.title}
                  checked={Boolean(sectionPolicies[item.key])}
                  onChange={(v) => {
                    togglePolicy(item.key, v);
                    notify(`Updated ${item.title}.`, 'success');
                  }}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'security' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Security &amp; Access Control</h2>
                <p className="text-[11px] text-slate-500">
                  Multi-factor authentication, session policies, and IP restrictions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={saveDisplayedSettings}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Security Policy
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-[#111C4E]">
                  Mandatory 2FA for System &amp; Institution Admins
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Require TOTP authenticator verification for all privileged accounts
                </p>
              </div>
              <Toggle
                label="Mandatory 2FA"
                checked={sectionPolicies.enforceAdmin2FA}
                onChange={(v) => {
                  togglePolicy('enforceAdmin2FA', v);
                  notify('Updated Mandatory 2FA policy.', 'success');
                }}
              />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-[#111C4E]">Strict Admin IP Allowlist</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Restrict Superadmin console access to verified institutional CIDR ranges
                </p>
              </div>
              <Toggle
                label="Strict Admin IP Allowlist"
                checked={sectionPolicies.ipAllowlistStrict}
                onChange={(v) => {
                  togglePolicy('ipAllowlistStrict', v);
                  notify('Updated IP Allowlist policy.', 'success');
                }}
              />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-[#111C4E]">Idle Session Timeout</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Automatically lock inactive administrative sessions
                </p>
              </div>
              <SelectField
                label="Idle Session Timeout"
                hideLabel
                value={sectionPolicies.sessionTimeoutMinutes}
                options={[
                  { value: '15 Minutes', label: '15 Minutes' },
                  { value: '30 Minutes', label: '30 Minutes' },
                  { value: '60 Minutes', label: '60 Minutes' },
                ]}
                onChange={(v) => {
                  togglePolicy('sessionTimeoutMinutes', v);
                  notify(`Session timeout set to ${v}.`, 'success');
                }}
                className="w-36"
              />
            </div>
          </div>
        </Panel>
      )}

      {activeTab === 'backup' && (
        <Panel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Database className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#111C4E]">Backup &amp; Maintenance</h2>
                <p className="text-[11px] text-slate-500">
                  Export a JSON snapshot of platform configuration or store automated backup preferences.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={exportConfiguration}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Config Snapshot
            </button>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="font-extrabold text-amber-950">
                    Automated server-side DB snapshots not scheduled
                  </p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Use &ldquo;Export Config Snapshot&rdquo; above to download a JSON backup of your settings, or run MySQL dumps on the host server.
                  </p>
                </div>
              </div>
              <Badge tone="amber">Manual Export</Badge>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-[#111C4E]">Daily Backup Preference</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Stores your preferred automated backup policy for infrastructure orchestration.
                </p>
              </div>
              <Toggle
                label="Daily Automated Snapshots"
                checked={sectionPolicies.autoDailyBackup}
                onChange={(v) => {
                  togglePolicy('autoDailyBackup', v);
                  notify('Daily backup preference saved.', 'success');
                }}
              />
            </div>
          </div>
        </Panel>
      )}

      {/* Confirm Reset Default Settings Modal */}
      {resetModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-defaults-title"
          onClick={() => setResetModalOpen(false)}
          className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </span>
                <div>
                  <h3
                    id="reset-defaults-title"
                    className="text-sm font-extrabold text-[#111C4E]"
                  >
                    Reset to Default Settings?
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    This will overwrite your saved General Settings, Feature Toggles, and Section Policies with the platform defaults.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close confirmation"
                onClick={() => setResetModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmResetDefaultSettings}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </SuperadminPage>
  );
};
