import React, { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useLearnSpace } from '../../controllers/useLearnSpace';
import { LearnSpaceHero } from './LearnSpaceHero';
import { LearnSpaceTabs } from './LearnSpaceTabs';
import { LearnSpaceRightSidebar } from './LearnSpaceRightSidebar';
import { UnitContentSection } from './UnitContentSection';
import { DynamicUnitPlayer } from './DynamicUnitPlayer';
import { LearnSpaceTab } from '../../models/learnSpaceModel';
import { navigateTo } from '../../../lib/navigate';
import {
  StudentLearnSpaceUnit,
  StudentProgressPatch,
  learnspaceUnitApi,
} from '../../../lib/learnspaceUnitApi';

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
    askDirectPrompt,
  } = useLearnSpace(currentSubTab);

  const [studioUnits, setStudioUnits] = useState<StudentLearnSpaceUnit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [isReaderFocusMode, setIsReaderFocusMode] = useState<boolean>(false);

  const fetchStudioUnits = useCallback(async () => {
    try {
      const res = await learnspaceUnitApi.getStudentUnits();
      if (res?.success && Array.isArray(res.data)) {
        setStudioUnits(res.data);
        setSelectedUnitId((prev) =>
          prev && res.data.some((u: StudentLearnSpaceUnit) => u.id === prev)
            ? prev
            : res.data[0]?.id || ''
        );
      }
    } catch {
      // Fallback to legacy unitContents if offline
    }
  }, []);

  useEffect(() => {
    void fetchStudioUnits();
  }, [fetchStudioUnits]);

  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: LearnSpaceTab) => {
    setActiveTab(tab);
    if (tab !== 'smartbook') setIsReaderFocusMode(false);
    onSubTabChange?.(tab);
  };

  const handleSaveStudioProgress = async (
    unitId: string,
    patch: StudentProgressPatch
  ) => {
    const res = await learnspaceUnitApi.saveStudentProgress(unitId, patch);
    if (res?.success && res.data) {
      setStudioUnits((prev) =>
        prev.map((u) =>
          u.id === unitId
            ? { ...u, progress: res.data.progress, locks: res.data.locks }
            : u
        )
      );
    }
  };

  const activeStudioUnit =
    studioUnits.find((u) => u.id === selectedUnitId) || studioUnits[0] || null;

  const lanes = activeStudioUnit
    ? [
        {
          id: 'watch-explore' as const,
          label: 'Watch & Explore',
          done: activeStudioUnit.progress.watchCompleted
            ? activeStudioUnit.watchVideos.length
            : activeStudioUnit.progress.watchedVideoIds.length,
          total: Math.max(1, activeStudioUnit.watchVideos.length),
        },
        {
          id: 'gamified' as const,
          label: 'Gamified Comprehension',
          done: Object.keys(activeStudioUnit.progress.activityScores || {}).length,
          total: Math.max(1, activeStudioUnit.gamifiedActivities.length),
        },
        {
          id: 'smartbook' as const,
          label: 'SmartBook',
          done: activeStudioUnit.progress.smartbookCompleted
            ? activeStudioUnit.smartbookChapters.length
            : (activeStudioUnit.progress.readChapterIds?.length || 0),
          total: Math.max(1, activeStudioUnit.smartbookChapters.length),
        },
      ]
    : [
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

  const totalSteps = lanes.reduce((acc, l) => acc + l.total, 0);
  const completedSteps = lanes.reduce((acc, l) => acc + l.done, 0);
  const inProgressSteps = Math.max(0, totalSteps - completedSteps > 0 ? 1 : 0);
  const nextTitle = activeStudioUnit
    ? !activeStudioUnit.progress.watchCompleted
      ? activeStudioUnit.watchVideos[0]?.title || 'Watch & Explore'
      : !activeStudioUnit.progress.gamifiedCompleted
        ? activeStudioUnit.gamifiedActivities[0]?.title || 'Gamified Comprehension'
        : !activeStudioUnit.progress.smartbookCompleted
          ? activeStudioUnit.smartbookChapters[0]?.title || 'SmartBook'
          : 'Assessment Tasks'
    : unitContents.find((item) => item.progressStatus !== 'completed')?.title || '';

  return (
    <div className="space-y-4 pb-12">
      {/* Legacy Tab Switcher Bar (shown only when unified 3-mode studio units are empty) */}
      {studioUnits.length === 0 && (
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <LearnSpaceTabs activeTab={activeTab} onSelect={handleTabChange} />
        </div>
      )}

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

      {studioUnits.length > 0 ? (
        <div className="space-y-4">
          {activeTab === 'watch-explore' && <LearnSpaceHero />}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div
              className={
                activeTab === 'smartbook' && isReaderFocusMode
                  ? 'xl:col-span-12 space-y-4'
                  : 'xl:col-span-8 space-y-4'
              }
            >
              <DynamicUnitPlayer
                units={studioUnits}
                selectedUnitId={selectedUnitId}
                onSelectUnit={setSelectedUnitId}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                onSaveProgress={handleSaveStudioProgress}
                isFocusMode={isReaderFocusMode}
                onToggleFocusMode={() => setIsReaderFocusMode((f) => !f)}
                onAskEling={(prompt) =>
                  askDirectPrompt(
                    prompt,
                    activeStudioUnit
                      ? `Unit ${activeStudioUnit.unitNumber}: ${activeStudioUnit.unitTitle}`
                      : undefined
                  )
                }
              />
            </div>

            {!(activeTab === 'smartbook' && isReaderFocusMode) && (
              <div className="xl:col-span-4">
                <LearnSpaceRightSidebar
                  onSwitchTab={handleTabChange}
                  onNextAction={() => {
                    if (!activeStudioUnit) return;
                    if (!activeStudioUnit.progress.watchCompleted) {
                      handleTabChange('watch-explore');
                    } else if (!activeStudioUnit.progress.gamifiedCompleted) {
                      handleTabChange('gamified');
                    } else if (!activeStudioUnit.progress.smartbookCompleted) {
                      handleTabChange('smartbook');
                    } else {
                      navigateTo('assessment');
                    }
                  }}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  chatReplies={chatReplies}
                  handleSendChat={(e) =>
                    handleSendChat(
                      e,
                      activeStudioUnit
                        ? `Unit ${activeStudioUnit.unitNumber}: ${activeStudioUnit.unitTitle}`
                        : undefined
                    )
                  }
                  completed={completedSteps}
                  inProgress={inProgressSteps}
                  total={totalSteps}
                  lanes={lanes}
                  nextTitle={nextTitle}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'watch-explore' && (
            <div className="space-y-4">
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
                    completed={completedSteps}
                    inProgress={inProgressSteps}
                    total={unitContents.length}
                    lanes={lanes}
                    nextTitle={nextTitle}
                  />
                </div>
              </div>
            </div>
          )}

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
        </>
      )}
    </div>
  );
};
