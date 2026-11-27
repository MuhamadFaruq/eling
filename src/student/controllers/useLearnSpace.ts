import { useState, useEffect } from 'react';
import {
  defaultUnitInfo,
  defaultAboutVideo,
  defaultMoreVideos,
  LearnSpaceTab,
  UnitInfo,
  AboutVideoDetails,
  VideoItem,
} from '../models/learnSpaceModel';
import { studentApi } from '../services/studentApi';
import { StudentUnitContentItem } from '../views/learnspace/UnitContentSection';

export function useLearnSpace(initialTab: LearnSpaceTab = 'watch-explore') {
  const [activeTab, setActiveTab] = useState<LearnSpaceTab>(initialTab);
  const [unitInfo, setUnitInfo] = useState<UnitInfo>(defaultUnitInfo);
  const [aboutVideo] = useState<AboutVideoDetails>(defaultAboutVideo);
  const [moreVideos, setMoreVideos] = useState<VideoItem[]>(defaultMoreVideos);
  const [selectedVideoId, setSelectedVideoId] = useState<number>(2); // Campus Facilities playing
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'takeaways' | 'transcript'>('overview');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);
  const [unitContents, setUnitContents] = useState<StudentUnitContentItem[]>([]);

  useEffect(() => {
    let active = true;
    studentApi
      .getLearnSpace()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        if (Array.isArray(res.data.videos) && res.data.videos.length > 0) {
          setMoreVideos((prev) => {
            const existingTitles = new Set(prev.map((v) => v.title.toLowerCase()));
            const extra = res.data.videos.filter(
              (v: VideoItem) => !existingTitles.has(String(v.title).toLowerCase())
            );
            return [...prev, ...extra];
          });
        }
        if (Array.isArray(res.data.unitContents)) {
          setUnitContents(res.data.unitContents);
        }
      })
      .catch(() => {});

    studentApi
      .getAiChats('learnspace')
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data) || res.data.length === 0) return;
        setChatReplies(res.data.map((item: any) => item.aiReply));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const togglePlay = () => setIsPlaying((prev) => !prev);

  const prevUnit = () => {
    setUnitInfo((prev) => ({
      ...prev,
      unitNumber: Math.max(1, prev.unitNumber - 1),
    }));
  };

  const nextUnit = () => {
    setUnitInfo((prev) => ({
      ...prev,
      unitNumber: prev.unitNumber + 1,
    }));
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setChatInput('');

    studentApi
      .sendAiChat({
        message: query,
        contextModule: 'learnspace',
        unitTitle: unitInfo.unitName,
      })
      .then((res) => {
        if (res?.success && res.data?.aiReply) {
          setChatReplies((prev) => [...prev, res.data.aiReply]);
        } else {
          setChatReplies((prev) => [
            ...prev,
            `Great question about "${query}"! In Unit 3 "${unitInfo.unitName}", remember to practice expressions like "Could you tell me where..." and "What time does class start?".`,
          ]);
        }
      })
      .catch(() => {
        setChatReplies((prev) => [
          ...prev,
          `Great question about "${query}"! In Unit 3 "${unitInfo.unitName}", remember to practice expressions like "Could you tell me where..." and "What time does class start?".`,
        ]);
      });
  };

  const markContentProgress = (
    contentId: string,
    status: 'in-progress' | 'completed',
    quizScore?: number
  ) => {
    setUnitContents((prev) =>
      prev.map((item) =>
        item.id === contentId
          ? { ...item, progressStatus: status, quizScore: quizScore ?? item.quizScore }
          : item
      )
    );
    studentApi
      .updateUnitContentProgress(contentId, { status, quizScore: quizScore ?? null })
      .catch(() => {});
  };

  return {
    activeTab,
    setActiveTab,
    unitInfo,
    aboutVideo,
    moreVideos,
    unitContents,
    markContentProgress,
    selectedVideoId,
    setSelectedVideoId,
    activeInfoTab,
    setActiveInfoTab,
    isPlaying,
    togglePlay,
    prevUnit,
    nextUnit,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  };
}
