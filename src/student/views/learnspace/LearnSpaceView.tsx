import React, { useEffect } from 'react';
import { Lock } from 'lucide-react';
import { useLearnSpace } from '../../controllers/useLearnSpace';
import { LearnSpaceHero } from './LearnSpaceHero';
import { LearnSpaceTabs } from './LearnSpaceTabs';
import { LearnSpaceRightSidebar } from './LearnSpaceRightSidebar';
import { UnitContentSection } from './UnitContentSection';
import { LearnSpaceTab } from '../../models/learnSpaceModel';

interface LearnSpaceViewProps {
  currentSubTab?: LearnSpaceTab;
  onSubTabChange?: (tab: LearnSpaceTab) => void;
}

export const LearnSpaceView: React.FC<LearnSpaceViewProps> = ({
  currentSubTab = 'watch-explore',
  onSubTabChange,
}) => {
  const {
    activeTab,
    setActiveTab,
    unitContents,
    approvedPrograms,
    pendingPayments,
    markContentProgress,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  } = useLearnSpace(currentSubTab);

  // Sync external tab if parent changes it
  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: LearnSpaceTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  const lanes = [
    { id: 'watch-explore' as const, label: 'Watch & Explore', type: 'watch_explore' as const },
    { id: 'gamified' as const, label: 'Gamified Comprehension', type: 'gamified' as const },
    { id: 'smartbook' as const, label: 'SmartBook', type: 'smartbook' as const },
  ].map((lane) => {
    const items = unitContents.filter((item) => item.contentType === lane.type);
    return {
      id: lane.id,
      label: lane.label,
      done: items.filter((item) => item.progressStatus === 'completed').length,
      total: items.length,
    };
  });
  const completed = unitContents.filter((item) => item.progressStatus === 'completed').length;
  const inProgress = unitContents.filter((item) => item.progressStatus === 'in-progress').length;
  const nextItem = unitContents.find((item) => item.progressStatus !== 'completed');

  return (
    <div className="space-y-4 pb-12">
      {/* Tab Switcher Bar - Available across all sub-views */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <LearnSpaceTabs activeTab={activeTab} onSelect={handleTabChange} />
      </div>

      {/* Payment Lock / Pending ACC Banner */}
      {(pendingPayments.length > 0 || (approvedPrograms !== null && approvedPrograms.length === 0)) && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-extrabold">
              {pendingPayments.length > 0
                ? 'Akses Kelas Menunggu ACC Pembayaran'
                : 'Akses Program LearnSpace Belum Aktif'}
            </p>
            <p className="text-amber-800/90 leading-relaxed">
              {pendingPayments.length > 0
                ? `Pembayaran untuk program ${pendingPayments.map((p) => p.programName || p.programCode).join(', ')} sedang dalam proses verifikasi oleh Superadmin. Materi unit dan kelas akan otomatis terbuka setelah pembayaran di-ACC.`
                : 'Akun Anda belum memiliki akses program aktif. Hubungi Admin kampus atau selesaikan pembayaran program untuk membuka materi LearnSpace.'}
            </p>
          </div>
        </div>
      )}

      {/* 1. Watch & Explore Tab Content */}
      {activeTab === 'watch-explore' && (
        <div className="space-y-4">
          {/* Main LearnSpace Hero Banner */}
          <LearnSpaceHero />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8 space-y-4">
              <UnitContentSection
                contentType="watch_explore"
                items={unitContents}
                onMarkProgress={markContentProgress}
              />
            </div>

            <div className="xl:col-span-4">
              <LearnSpaceRightSidebar
                onSwitchTab={handleTabChange}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatReplies={chatReplies}
                handleSendChat={handleSendChat}
                completed={completed}
                inProgress={inProgress}
                total={unitContents.length}
                lanes={lanes}
                nextTitle={nextItem ? nextItem.title : ''}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. Gamified Comprehension Tab Content */}
      {activeTab === 'gamified' && (
        <UnitContentSection
          contentType="gamified"
          items={unitContents}
          onMarkProgress={markContentProgress}
        />
      )}

      {activeTab === 'smartbook' && (
        <UnitContentSection
          contentType="smartbook"
          items={unitContents}
          onMarkProgress={markContentProgress}
        />
      )}
    </div>
  );
};
