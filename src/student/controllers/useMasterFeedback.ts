import { useState, useEffect } from 'react';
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
import { studentApi } from '../services/studentApi';

export function useMasterFeedback(initialTab: MasterFeedbackTab = 'overview') {
  const [activeTab, setActiveTab] = useState<MasterFeedbackTab>(initialTab);
  const [selectedDetailTab, setSelectedDetailTab] = useState<'ai' | 'tutor' | 'response' | 'resources'>('ai');
  const [selectedSkill, setSelectedSkill] = useState<string>('Grammar');
  const [recentFeedbacks, setRecentFeedbacks] = useState<RecentFeedbackCard[]>(defaultRecentFeedback);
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

  useEffect(() => {
    let active = true;
    studentApi
      .getFeedbacks()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const dbTutorCards: RecentFeedbackCard[] = (res.data.tutorFeedbacks || []).map(
          (f: any, idx: number) => ({
            id: 1000 + Number(f.id || idx),
            category: 'Form-focused Task' as const,
            categoryColor: 'bg-teal-50 text-teal-700 border-teal-200',
            date: f.date || 'Baru saja',
            title: f.title || 'Tutor MasterFeedback',
            summary: f.summary,
            authorName: f.authorName || 'Dr. Maya Lin, M.Hum.',
            authorRole: f.authorRole || 'English Tutor',
            authorAvatar: f.authorAvatar || '/image/avatar-tutor-1.png',
            isAI: false,
          })
        );

        const dbGradedCards: RecentFeedbackCard[] = (res.data.gradedSubmissions || []).map(
          (s: any, idx: number) => ({
            id: 2000 + Number(s.id || idx),
            category: 'Individual Assignment' as const,
            categoryColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            date: s.date || 'Baru saja',
            title: `${s.taskTitle} (Score: ${s.currentScore}/${s.maxScore})`,
            summary: s.notes || 'Penilaian selesai diberikan oleh pengajar.',
            authorName: s.gradedBy || 'Dr. Maya Lin, M.Hum.',
            authorRole: 'English Tutor',
            authorAvatar: '/image/avatar-tutor-1.png',
            isAI: false,
          })
        );

        const liveCards = [...dbGradedCards, ...dbTutorCards];
        if (liveCards.length > 0) {
          const seenTitles = new Set(liveCards.map((c) => c.title.toLowerCase()));
          const remainingDefaults = defaultRecentFeedback.filter(
            (d) => !seenTitles.has(d.title.toLowerCase())
          );
          setRecentFeedbacks([...liveCards, ...remainingDefaults]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setChatInput('');
    studentApi
      .sendAiChat({
        message: query,
        contextModule: 'masterfeedback',
        unitTitle: 'MasterFeedback',
      })
      .then((res) => {
        if (res?.success && res.data?.aiReply) {
          setChatReplies((prev) => [...prev, res.data.aiReply]);
          return;
        }
        setChatReplies((prev) => [...prev, 'Eling could not answer just now. Try again in a moment.']);
      })
      .catch(() => {
        setChatReplies((prev) => [...prev, 'Eling could not answer just now. Try again in a moment.']);
      });
  };

  const handleSendTutorChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tutorChatInput.trim()) return;
    const text = tutorChatInput.trim();
    setTutorChatInput('');
    setTutorMessages((prev) => [
      ...prev,
      { sender: 'user', text, time: 'Just now' },
    ]);
    studentApi
      .sendAiChat({
        message: text,
        contextModule: 'support',
        unitTitle: 'Tutor Feedback Follow-Up',
      })
      .then((res) => {
        setTutorMessages((prev) => [
          ...prev,
          {
            sender: 'tutor',
            text:
              res?.data?.aiReply ||
              'Thank you for following up! Review the notes in your assignment and let me know if you would like to schedule a 1-on-1 session.',
            time: 'Just now',
          },
        ]);
      })
      .catch(() => {
        setTutorMessages((prev) => [
          ...prev,
          {
            sender: 'tutor',
            text: 'Thank you for following up! Review the notes in your assignment and let me know if you would like to schedule a 1-on-1 session.',
            time: 'Just now',
          },
        ]);
      });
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
