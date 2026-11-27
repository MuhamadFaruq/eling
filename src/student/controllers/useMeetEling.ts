import { useState, useEffect } from 'react';
import {
  MeetElingTab,
  ChatMessage,
  defaultChatMessages,
  PracticeScenarioItem,
  defaultScenarios,
} from '../models/meetElingModel';
import { studentApi } from '../services/studentApi';

export function useMeetEling(initialTab: MeetElingTab = 'chat') {
  const [activeTab, setActiveTab] = useState<MeetElingTab>(initialTab);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>(defaultChatMessages);
  const [chatInput, setChatInput] = useState<string>('');

  // Practice Scenarios state
  const [scenarios] = useState<PracticeScenarioItem[]>(defaultScenarios);
  const [scenarioFilter, setScenarioFilter] = useState<string>('All Scenarios');

  // Speaking Practice state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Writing Assistant state
  const [writingTab, setWritingTab] = useState<'essay' | 'paragraph' | 'email' | 'report' | 'summary' | 'custom'>('essay');
  const [writingText, setWritingText] = useState<string>(
    'Write an essay about the importance of learning English in the digital era...'
  );
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [writingFeedback, setWritingFeedback] = useState<string>(
    'Your writing shows clear ideas and good organization. You can improve the use of linking words and vary your vocabulary for a more academic tone.'
  );

  // Learning Support state
  const [supportQuestion, setSupportQuestion] = useState<string>('');
  const [supportAnswer, setSupportAnswer] = useState<string | null>(null);

  // Conversation history selection
  const [selectedConvId, setSelectedConvId] = useState<string>('c1');

  useEffect(() => {
    let active = true;
    studentApi
      .getAiChats('meet-eling')
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data) || res.data.length === 0) return;
        const dbMessages: ChatMessage[] = [];
        res.data.forEach((row: any) => {
          dbMessages.push({
            id: `u-${row.id}`,
            sender: 'user',
            text: row.userMessage,
            time: row.time || 'Saved',
          });
          dbMessages.push({
            id: `a-${row.id}`,
            sender: 'eling',
            text: row.aiReply,
            time: row.time || 'Saved',
          });
        });
        setMessages((prev) => [...prev, ...dbMessages]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.trim();
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      time: 'Just now',
    };

    setMessages((prev) => [...prev, newMsg]);
    setChatInput('');

    studentApi
      .sendAiChat({
        message: userText,
        contextModule: 'meet-eling',
      })
      .then((res) => {
        const replyText =
          res?.data?.aiReply ||
          `Sure! I'd love to help you with that. In this context, remember to use polite phrases such as "Could you please tell me..." and verify with "Is that correct?".`;
        setMessages((prev) => [
          ...prev,
          {
            id: String(res?.data?.id || Date.now() + 1),
            sender: 'eling',
            text: replyText,
            time: 'Just now',
          },
        ]);
      })
      .catch(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'eling',
            text: `Sure! I'd love to help you with that. In this context, remember to use polite phrases such as "Could you please tell me..." and verify with "Is that correct?".`,
            time: 'Just now',
          },
        ]);
      });
  };

  const handleQuickPrompt = (promptText: string) => {
    setChatInput(promptText);
  };

  const handleStartScenario = (scenario: PracticeScenarioItem) => {
    setActiveTab('chat');
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        sender: 'eling',
        text: `Let's begin the scenario: "${scenario.title}" (${scenario.level} level). ${scenario.description}`,
        time: 'Just now',
        scenario: {
          title: scenario.title,
          description: scenario.description,
        },
      },
    ]);
  };

  const toggleRecording = () => {
    const nextState = !isRecording;
    setIsRecording(nextState);
    if (nextState) {
      setRecordingSeconds(0);
    } else {
      studentApi
        .sendAiChat({
          message: `Completed a speaking practice recording session (${recordingSeconds || 15}s). Please give pronunciation and fluency tips.`,
          contextModule: 'meet-eling',
        })
        .then((res) => {
          if (res?.data?.aiReply) {
            setMessages((prev) => [
              ...prev,
              {
                id: String(res.data.id || Date.now()),
                sender: 'eling',
                text: res.data.aiReply,
                time: 'Just now',
              },
            ]);
          }
        })
        .catch(() => {});
    }
  };

  const handleAnalyzeWriting = () => {
    if (!writingText.trim()) return;
    setIsAnalyzing(true);
    studentApi
      .sendAiChat({
        message: `Please analyze my ${writingTab}: "${writingText.trim()}"`,
        contextModule: 'meet-eling',
        unitTitle: `Writing Assistant (${writingTab})`,
      })
      .then((res) => {
        if (res?.data?.aiReply) {
          setWritingFeedback(res.data.aiReply);
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsAnalyzing(false);
      });
  };

  const handleAskSupport = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supportQuestion.trim()) return;
    const q = supportQuestion.trim();
    setSupportQuestion('');

    studentApi
      .sendAiChat({
        message: q,
        contextModule: 'support',
      })
      .then((res) => {
        setSupportAnswer(
          res?.data?.aiReply ||
            `Great inquiry about "${q}"! In English grammar, passive voice focuses on the action receiver rather than the actor: "The library was designed by famous architects."`
        );
      })
      .catch(() => {
        setSupportAnswer(
          `Great inquiry about "${q}"! In English grammar, passive voice focuses on the action receiver rather than the actor: "The library was designed by famous architects."`
        );
      });
  };

  return {
    activeTab,
    setActiveTab,
    messages,
    chatInput,
    setChatInput,
    handleSendMessage,
    handleQuickPrompt,
    scenarios,
    scenarioFilter,
    setScenarioFilter,
    handleStartScenario,
    isRecording,
    recordingSeconds,
    setRecordingSeconds,
    isPaused,
    setIsPaused,
    toggleRecording,
    writingTab,
    setWritingTab,
    writingText,
    setWritingText,
    isAnalyzing,
    setIsAnalyzing,
    writingFeedback,
    handleAnalyzeWriting,
    supportQuestion,
    setSupportQuestion,
    supportAnswer,
    handleAskSupport,
    selectedConvId,
    setSelectedConvId,
  };
}
