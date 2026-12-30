import { useState, useEffect, type FormEvent } from 'react';
import { LearnSpaceTab } from '../models/learnSpaceModel';
import { studentApi } from '../services/studentApi';
import { StudentUnitContentItem } from '../views/learnspace/UnitContentSection';

export function useLearnSpace(initialTab: LearnSpaceTab = 'watch-explore') {
  const [activeTab, setActiveTab] = useState<LearnSpaceTab>(initialTab);
  const [chatInput, setChatInput] = useState('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);
  const [unitContents, setUnitContents] = useState<StudentUnitContentItem[]>([]);
  const [approvedPrograms, setApprovedPrograms] = useState<string[] | null>(null);
  const [pendingPayments, setPendingPayments] = useState<
    Array<{ programCode: string; programName: string; amount: number; currency: string; status: string }>
  >([]);

  useEffect(() => {
    let active = true;
    studentApi
      .getLearnSpace()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        if (Array.isArray(res.data.unitContents)) {
          setUnitContents(res.data.unitContents);
        }
        if (Array.isArray(res.data.approvedPrograms)) {
          setApprovedPrograms(res.data.approvedPrograms);
        }
        if (Array.isArray(res.data.pendingPayments)) {
          setPendingPayments(res.data.pendingPayments);
        }
      })
      .catch(() => {});

    studentApi
      .getAiChats('learnspace')
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data) || res.data.length === 0) return;
        setChatReplies(res.data.map((item: { aiReply: string }) => item.aiReply));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSendChat = (e?: FormEvent, overrideUnitTitle?: string) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setChatInput('');
    const unitTitle = overrideUnitTitle || unitContents[0]?.title || 'LearnSpace';

    studentApi
      .sendAiChat({
        message: query,
        contextModule: 'learnspace',
        unitTitle,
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

  const askDirectPrompt = async (promptText: string, overrideUnitTitle?: string): Promise<string> => {
    const query = promptText.trim();
    if (!query) return '';
    const unitTitle = overrideUnitTitle || unitContents[0]?.title || 'LearnSpace';
    try {
      const res = await studentApi.sendAiChat({
        message: query,
        contextModule: 'learnspace',
        unitTitle,
      });
      if (res?.success && res.data?.aiReply) {
        setChatReplies((prev) => [...prev, res.data.aiReply]);
        return res.data.aiReply;
      }
      const fallback = 'Eling belum dapat menjawab saat ini. Silakan coba sesaat lagi.';
      setChatReplies((prev) => [...prev, fallback]);
      return fallback;
    } catch {
      const fallback = 'Eling belum dapat menjawab saat ini. Silakan coba sesaat lagi.';
      setChatReplies((prev) => [...prev, fallback]);
      return fallback;
    }
  };

  return {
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
  };
}
