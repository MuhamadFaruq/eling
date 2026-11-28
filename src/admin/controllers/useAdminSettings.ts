import { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  AdminSettingsTab,
  AdminUserAccount,
  AuditLogEntry,
  InstitutionProfileData,
  StorageBreakdownItem,
  initialAdminUsers,
  initialAuditLogs,
  initialInstitutionProfile,
  initialStorageBreakdown,
} from '../models/settingsModel';

export type PortalPreferences = {
  autoEnroll: boolean;
  elingCompanion: boolean;
  emailAlerts: boolean;
  weeklyDigest: boolean;
  sessionTimeout: string;
  backupSchedule: string;
};

function emptyPortalPreferences(): PortalPreferences {
  return {
    autoEnroll: false,
    elingCompanion: false,
    emailAlerts: false,
    weeklyDigest: false,
    sessionTimeout: '60 minutes',
    backupSchedule: 'Not configured',
  };
}

export function useAdminSettings() {
  const [activeTab, setActiveTab] =
    useState<AdminSettingsTab>('institution-profile');
  const [savedProfile, setSavedProfile] = useState<InstitutionProfileData>(
    initialInstitutionProfile
  );
  const [formProfile, setFormProfile] = useState<InstitutionProfileData>(
    initialInstitutionProfile
  );
  const [storageBreakdown] = useState<StorageBreakdownItem[]>(
    initialStorageBreakdown
  );
  const [adminUsers, setAdminUsers] =
    useState<AdminUserAccount[]>(initialAdminUsers);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);

  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [serverSettings, setServerSettings] = useState<Record<string, unknown> | null>(null);
  const [portalPreferences, setPortalPreferences] = useState<PortalPreferences>(emptyPortalPreferences);

  useEffect(() => {
    adminApi.getSettings()
      .then((res) => {
        if (res?.success && res.data) {
          const s = res.data;
          const mapped: InstitutionProfileData = {
            name: s.institutionName || s.name || initialInstitutionProfile.name,
            type: s.institutionType || s.type || initialInstitutionProfile.type,
            address: s.address ?? initialInstitutionProfile.address,
            website: s.website ?? initialInstitutionProfile.website,
            contactEmail: s.contactEmail || initialInstitutionProfile.contactEmail,
            phone: s.contactPhone || s.phone || initialInstitutionProfile.phone,
            description: s.description ?? initialInstitutionProfile.description,
            platformName: s.platformName || initialInstitutionProfile.platformName,
            primaryColor: s.primaryColor || initialInstitutionProfile.primaryColor,
            secondaryColor: s.secondaryColor || initialInstitutionProfile.secondaryColor,
            accentColor: s.accentColor || initialInstitutionProfile.accentColor,
            contactPersonName: s.contactPersonName ?? initialInstitutionProfile.contactPersonName,
            contactPersonEmail: s.contactPersonEmail ?? initialInstitutionProfile.contactPersonEmail,
            contactPersonPosition: s.contactPersonPosition ?? initialInstitutionProfile.contactPersonPosition,
            contactPersonPhone: s.contactPersonPhone ?? initialInstitutionProfile.contactPersonPhone,
            language: s.language || initialInstitutionProfile.language,
            timezone: s.timezone || initialInstitutionProfile.timezone,
            dateFormat: s.dateFormat || initialInstitutionProfile.dateFormat,
            timeFormat: s.timeFormat || initialInstitutionProfile.timeFormat,
          };
          setSavedProfile(mapped);
          setFormProfile(mapped);
          setServerSettings(s);
          setPortalPreferences({
            ...emptyPortalPreferences(),
            ...(s.portalPreferences && typeof s.portalPreferences === 'object' ? s.portalPreferences : {}),
          });
        }
      })
      .catch(() => {
        // Offline fallback
      });

    adminApi.getAuditLogs()
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAuditLogs(
            res.data.map((row: any) => ({
              id: String(row.id),
              actor: row.user_name ? `${row.user_name} (${row.user_role || 'Admin'})` : 'Admin',
              action: row.details || `${row.action} on ${row.resource}`,
              module: row.resource || 'SYSTEM',
              timestamp: row.created_at
                ? new Date(row.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                : 'Just now',
            }))
          );
        }
      })
      .catch(() => {
        // Offline fallback
      });

    adminApi.getAdminUsers()
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAdminUsers(res.data);
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const updateField = <K extends keyof InstitutionProfileData>(
    key: K,
    value: InstitutionProfileData[K]
  ) => {
    setFormProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveChanges = async () => {
    try {
      const res = await adminApi.updateSettings(formProfile);
      if (res?.success) {
        setSavedProfile(formProfile);
        setIsEditingHeader(false);
        showToast('Institution settings saved successfully.');
      } else {
        showToast(res?.message || 'Failed to save institution settings.');
      }
    } catch {
      showToast('Failed to reach server. Settings were not saved.');
    }
  };

  const handleCancelChanges = () => {
    setFormProfile(savedProfile);
    setIsEditingHeader(false);
    showToast('Unsaved changes reverted.');
  };

  const inviteAdminUser = (
    name: string,
    email: string,
    role: AdminUserAccount['role'],
    password: string
  ) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const optimisticId = `usr-${Date.now()}`;
    const newUser: AdminUserAccount = {
      id: optimisticId,
      name: cleanName,
      email: cleanEmail,
      role,
      status: 'Invited',
      lastLogin: 'Pending invite',
    };
    setAdminUsers((prev) => [newUser, ...prev]);

    adminApi
      .inviteAdminUser({ name: cleanName, email: cleanEmail, role, password })
      .then((res) => {
        if (res?.success && res.data?.id) {
          setAdminUsers((prev) =>
            prev.map((u) => (u.id === optimisticId ? { ...u, id: String(res.data.id) } : u))
          );
        }
        showToast(`Account request saved for ${cleanEmail}. No email was sent.`);
      })
      .catch(() => {
        setAdminUsers((prev) => prev.filter((u) => u.id !== optimisticId));
        showToast(`The invitation for ${cleanEmail} was not saved.`);
      });
  };

  const updatePortalPreference = <K extends keyof PortalPreferences>(
    key: K,
    value: PortalPreferences[K]
  ) => {
    setPortalPreferences((prev) => ({ ...prev, [key]: value }));
  };

  const savePortalPreferences = async () => {
    if (!serverSettings) {
      showToast('Settings have not loaded yet.');
      return;
    }
    try {
      const res = await adminApi.updateSettings({
        ...serverSettings,
        portalPreferences,
      });
      if (res?.success) {
        setServerSettings((prev) => ({ ...(prev || {}), portalPreferences }));
        showToast('Those preferences were saved.');
      } else {
        showToast(res?.message || 'Those preferences were not saved.');
      }
    } catch {
      showToast('Failed to reach server. Preferences were not saved.');
    }
  };

  return {
    activeTab,
    setActiveTab,
    savedProfile,
    formProfile,
    updateField,
    handleSaveChanges,
    handleCancelChanges,
    storageBreakdown,
    adminUsers,
    auditLogs,
    isEditingHeader,
    setIsEditingHeader,
    isDeactivateModalOpen,
    setIsDeactivateModalOpen,
    toastMessage,
    showToast,
    inviteAdminUser,
    portalPreferences,
    updatePortalPreference,
    savePortalPreferences,
  };
}

