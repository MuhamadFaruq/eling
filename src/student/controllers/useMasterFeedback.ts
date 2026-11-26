import { useState } from 'react';
import {
  MasterFeedbackTab,
  RecentFeedbackCard,
  SkillScore,
  DetailedFeedbackData,
  TutorItem,
  defaultRecentFeedback,
  defaultSkillScores,
  defaultDetailedFeedback,
  defaultTutors,
} from '../models/masterFeedbackModel';

export function useMasterFeedback(initialTab: MasterFeedbackTab = 'overview') {
  const [activeTab, setActiveTab] = useState<MasterFeedbackTab>(initialTab);
  const [selectedDetailTab, setSelectedDetailTab] = useState<'ai' | 'tutor' | 'response' | 'resources'>('ai');
  const [selectedSkill, setSelectedSkill] = useState<string>('Grammar');
  const [recentFeedbacks] = useState<RecentFeedbackCard[]>(defaultRecentFeedback);
  const [skillScores] = useState<SkillScore[]>(defaultSkillScores);
  const [detailedFeedback] = useState<DetailedFeedbackData>(defaultDetailedFeedback);
  const [tutors] = useState<TutorItem[]>(defaultTutors);
  const [selectedTutorId, setSelectedTutorId] = useState<string>('tutor-1');
  const [isAlertDismissed, setIsAlertDismissed] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false);

  // Eling AI chat
  const [chatInput, setChatInput] = useState<string>('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);

  // Tutor chat
  const [tutorChatInput, setTutorChatInput] = useState<string>('');
  const [tutorMessages, setTutorMessages] = useState<{ sender: 'tutor' | 'user'; text: string; time: string }[]>([
    {
      sender: 'tutor',
      text: 'You have made good progress in your speaking. Keep practicing with real-life campus topics and try to use more complex vocabulary. Looking forward to our next practice!',
      time: '12 Mar 2025, 16:35',
    },
  ]);

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setChatInput('');
    setChatReplies((prev) => [
      ...prev,
      `Feedback insight for "${query}": Keep practicing with targeted exercises. In Unit 3, your vocabulary mastery reached 80% while grammar accuracy is at 80%.`,
    ]);
  };

  const handleSendTutorChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tutorChatInput.trim()) return;
    const text = tutorChatInput.trim();
    setTutorChatInput('');
    setTutorMessages((prev) => [
      ...prev,
      { sender: 'user', text, time: 'Just now' },
      {
        sender: 'tutor',
        text: 'Thank you for following up! Review the notes in your assignment and let me know if you would like to schedule a 1-on-1 session.',
        time: 'Just now',
      },
    ]);
  };

  return {
    activeTab,
    setActiveTab,
    selectedDetailTab,
    setSelectedDetailTab,
    selectedSkill,
    setSelectedSkill,
    recentFeedbacks,
    skillScores,
    detailedFeedback,
    tutors,
    selectedTutorId,
    setSelectedTutorId,
    isAlertDismissed,
    setIsAlertDismissed,
    audioPlaying,
    toggleAudio: () => setAudioPlaying((prev) => !prev),
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
    tutorChatInput,
    setTutorChatInput,
    tutorMessages,
    handleSendTutorChat,
  };
}
