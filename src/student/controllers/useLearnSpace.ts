import { useState } from 'react';
import {
  defaultUnitInfo,
  defaultAboutVideo,
  defaultMoreVideos,
  LearnSpaceTab,
  UnitInfo,
  AboutVideoDetails,
  VideoItem,
} from '../models/learnSpaceModel';

export function useLearnSpace(initialTab: LearnSpaceTab = 'watch-explore') {
  const [activeTab, setActiveTab] = useState<LearnSpaceTab>(initialTab);
  const [unitInfo, setUnitInfo] = useState<UnitInfo>(defaultUnitInfo);
  const [aboutVideo] = useState<AboutVideoDetails>(defaultAboutVideo);
  const [moreVideos] = useState<VideoItem[]>(defaultMoreVideos);
  const [selectedVideoId, setSelectedVideoId] = useState<number>(2); // Campus Facilities playing
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'takeaways' | 'transcript'>('overview');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);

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
    setChatReplies((prev) => [
      ...prev,
      `Great question about "${query}"! In Unit 3 "${unitInfo.unitName}", remember to practice expressions like "Could you tell me where..." and "What time does class start?".`,
    ]);
  };

  return {
    activeTab,
    setActiveTab,
    unitInfo,
    aboutVideo,
    moreVideos,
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
