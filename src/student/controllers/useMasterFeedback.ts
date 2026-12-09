import { useState, useEffect } from 'react';
import {
  MasterFeedbackTab,
  RecentFeedbackCard,
  SkillScore,
  DetailedFeedbackData,
  TutorItem,
  defaultDetailedFeedback,
  defaultTutors,
} from '../models/masterFeedbackModel';
import { studentApi } from '../services/studentApi';

const SKILL_COLOR_MAP: Record<string, string> = {
  Grammar: 'bg-teal-500',
  Vocabulary: 'bg-blue-500',
  Reading: 'bg-purple-500',
  Listening: 'bg-amber-500',
  Speaking: 'bg-rose-500',
  Writing: 'bg-pink-500',
};

const EMPTY_SKILL_SCORES: SkillScore[] = [
  { name: 'Grammar', score: 0, color: 'bg-teal-500' },
  { name: 'Vocabulary', score: 0, color: 'bg-blue-500' },
  { name: 'Reading', score: 0, color: 'bg-purple-500' },
  { name: 'Listening', score: 0, color: 'bg-amber-500' },
  { name: 'Speaking', score: 0, color: 'bg-rose-500' },
  { name: 'Writing', score: 0, color: 'bg-pink-500' },
];

export function useMasterFeedback(initialTab: MasterFeedbackTab = 'overview') {
  const [activeTab, setActiveTab] = useState<MasterFeedbackTab>(initialTab);
  const [selectedDetailTab, setSelectedDetailTab] = useState<'ai' | 'tutor' | 'response' | 'resources'>('ai');
  const [selectedSkill, setSelectedSkill] = useState<string>('Grammar');
  const [recentFeedbacks, setRecentFeedbacks] = useState<RecentFeedbackCard[]>([]);
  const [skillScores, setSkillScores] = useState<SkillScore[]>(EMPTY_SKILL_SCORES);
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
  const [tutorMessages, setTutorMessages] = useState<{ sender: 'tutor' | 'user'; text: string; time: string }[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([studentApi.getFeedbacks(), studentApi.getSkillProgress()]).then(
      ([fbResult, skillResult]) => {
        if (!active) return;

        if (fbResult.status === 'fulfilled' && fbResult.value?.success && fbResult.value.data) {
          const data = fbResult.value.data;
          const dbTutorCards: RecentFeedbackCard[] = (data.tutorFeedbacks || []).map(
            (f: any, idx: number) => ({
              id: 1000 + Number(f.id || idx),
              category: (f.category || 'Form-focused Task') as RecentFeedbackCard['category'],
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

          const dbGradedCards: RecentFeedbackCard[] = (data.gradedSubmissions || []).map(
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
              isAI: Boolean(s.aiFeedbackStatus && s.aiFeedbackStatus !== 'none'),
            })
          );

          setRecentFeedbacks([...dbGradedCards, ...dbTutorCards]);
        }

        if (skillResult.status === 'fulfilled' && skillResult.value?.success && skillResult.value.data) {
          const skills = Array.isArray(skillResult.value.data.skills)
            ? skillResult.value.data.skills
            : [];
          if (skills.length > 0) {
            setSkillScores(
              skills.map((s: any) => ({
                name: String(s.skill),
                score: Number(s.percentage ?? 0),
                color: SKILL_COLOR_MAP[String(s.skill)] || 'bg-blue-500',
              }))
            );
          }
        }
      }
    );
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
