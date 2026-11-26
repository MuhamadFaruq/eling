import { useState, useCallback, useEffect } from 'react';
import {
  initialPrograms,
  initialActivities,
  initialStudentMetrics,
  LearningProgram,
  UpcomingActivity,
  StudentProgressMetrics,
  ChatMessage,
} from '../models/studentModel';
import { studentApi } from '../services/studentApi';

export function useStudentDashboard() {
  const [programs] = useState<LearningProgram[]>(initialPrograms);
  const [activities] = useState<UpcomingActivity[]>(initialActivities);
  const [metrics, setMetrics] = useState<StudentProgressMetrics>(initialStudentMetrics);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: "Hi Alya! What would you like to practice today? I can help with grammar, pronunciation, or review key vocabulary!",
      timestamp: '10:24 AM',
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    let active = true;
    studentApi
      .getDashboard()
      .then((res) => {
        if (!active || !res.success || !res.data?.metrics) return;
        const m = res.data.metrics;
        setMetrics((prev) => ({
          ...prev,
          overallPercentage: m.overallPercentage ?? prev.overallPercentage,
          averageScore: m.averageScore ?? prev.averageScore,
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const sendMessage = useCallback((customText?: string) => {
    const textToSend = customText || chatInput;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!customText) setChatInput('');
    setIsTyping(true);

    setTimeout(() => {
      const aiReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `Great question regarding "${textToSend}". Let's dive in! Remember that regular daily practice is the fastest way to master English fluency.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, aiReply]);
      setIsTyping(false);
    }, 700);
  }, [chatInput]);

  return {
    programs,
    activities,
    metrics,
    chatInput,
    setChatInput,
    chatMessages,
    isTyping,
    sendMessage,
  };
}
