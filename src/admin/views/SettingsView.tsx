import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAdminSettings } from '../controllers/useAdminSettings';
import { adminApi } from '../services/adminApi';
import { SettingsHero } from './components/settings/SettingsHero';
import { SettingsTabs } from './components/settings/SettingsTabs';
import { InstitutionProfileSection } from './components/settings/InstitutionProfileSection';
import { SettingsRightSidebar } from './components/settings/SettingsRightSidebar';
import {
  AuditLogTabView,
  IntegrationTabView,
  NotificationSettingsTabView,
  ProgramSettingsTabView,
  RolesPermissionsTabView,
  SystemPreferencesTabView,
  UserManagementTabView,
} from './components/settings/SettingsSubTabs';
import { DeactivateInstitutionModal } from './components/settings/DeactivateInstitutionModal';

export const SettingsView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    formProfile,
    updateField,
    handleSaveChanges,
    handleCancelChanges,
    storageBreakdown,
    adminUsers,
    auditLogs,
    isDeactivateModalOpen,
    setIsDeactivateModalOpen,
    toastMessage,
    showToast,
    inviteAdminUser,
    portalPreferences,
    updatePortalPreference,
    savePortalPreferences,
  } = useAdminSettings();

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <SettingsHero />

          {/* 2. 8 Navigation Sub-Tabs */}
          <SettingsTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 3. Tab Content */}
          {activeTab === 'institution-profile' && (
            <InstitutionProfileSection
              profile={formProfile}
              onUpdateField={updateField}
              onSave={handleSaveChanges}
              onCancel={handleCancelChanges}
              onOpenDeactivate={() => setIsDeactivateModalOpen(true)}
              onToast={showToast}
            />
          )}

          {activeTab === 'program-settings' && (
            <ProgramSettingsTabView
              autoEnroll={portalPreferences.autoEnroll}
              elingCompanion={portalPreferences.elingCompanion}
              onChange={updatePortalPreference}
              onSave={savePortalPreferences}
            />
          )}

          {activeTab === 'user-management' && (
            <UserManagementTabView
              users={adminUsers}
              onInvite={inviteAdminUser}
            />
          )}

          {activeTab === 'roles-permissions' && (
            <RolesPermissionsTabView
              onSave={() =>
                showToast('These role descriptions are fixed. Change a person in User Management.')
              }
            />
          )}

          {activeTab === 'notification-settings' && (
            <NotificationSettingsTabView
              emailAlerts={portalPreferences.emailAlerts}
              weeklyDigest={portalPreferences.weeklyDigest}
              onChange={updatePortalPreference}
              onSave={savePortalPreferences}
            />
          )}

          {activeTab === 'integration' && (
            <IntegrationTabView
              onToggle={(name) => showToast(`${name} is not installed.`)}
            />
          )}

          {activeTab === 'system-preferences' && (
            <SystemPreferencesTabView
              sessionTimeout={portalPreferences.sessionTimeout}
              backupSchedule={portalPreferences.backupSchedule}
              onChange={updatePortalPreference}
              onSave={savePortalPreferences}
            />
          )}

          {activeTab === 'audit-log' && <AuditLogTabView logs={auditLogs} />}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <SettingsRightSidebar
            storageBreakdown={storageBreakdown}
            onSwitchTab={setActiveTab}
            onContactSupport={() => {
              const subject = window.prompt('What do you need help with?');
              if (!subject || subject.trim().length < 3) return;
              adminApi
                .createSupportTicket({
                  subject: subject.trim(),
                  category: 'Technical Issue',
                  description: subject.trim(),
                })
                .then((res) => {
                  showToast(
                    res?.success
                      ? `${res.data?.ticketId || 'Ticket'} was saved.`
                      : res?.message || 'The ticket was not saved.'
                  );
                })
                .catch(() => showToast('The ticket was not saved.'));
            }}
          />
        </div>
      </div>

      {/* Danger Zone Modal */}
      <DeactivateInstitutionModal
        isOpen={isDeactivateModalOpen}
        institutionName={formProfile.name}
        onClose={() => setIsDeactivateModalOpen(false)}
        onConfirm={() => {
          setIsDeactivateModalOpen(false);
          showToast('Deactivation request requires Superadmin approval.');
        }}
      />
    </div>
  );
};
