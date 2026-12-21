import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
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

  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const handleSubmitSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = supportSubject.trim();
    if (trimmed.length < 3 || submittingTicket) return;
    setSubmittingTicket(true);
    try {
      const res = await adminApi.createSupportTicket({
        subject: trimmed,
        category: 'Technical Issue',
        description: trimmed,
      });
      showToast(
        res?.success
          ? `${res.data?.ticketId || 'Ticket'} was saved.`
          : res?.message || 'The ticket was not saved.'
      );
      if (res?.success) {
        setSupportSubject('');
        setIsSupportModalOpen(false);
      }
    } catch {
      showToast('The ticket was not saved.');
    } finally {
      setSubmittingTicket(false);
    }
  };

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
            onContactSupport={() => setIsSupportModalOpen(true)}
          />
        </div>
      </div>

      {/* Contact Support Modal */}
      {isSupportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-support-title"
        >
          <form
            onSubmit={handleSubmitSupportTicket}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="settings-support-title" className="text-sm font-extrabold text-slate-900">
                Contact Support
              </h3>
              <button
                type="button"
                onClick={() => setIsSupportModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="settings-support-subject" className="block text-xs font-bold text-slate-700 mb-1.5">
                What do you need help with?
              </label>
              <textarea
                id="settings-support-subject"
                rows={3}
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Describe your technical issue or request (min. 3 characters)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                required
                minLength={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsSupportModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingTicket || supportSubject.trim().length < 3}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submittingTicket ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}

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
