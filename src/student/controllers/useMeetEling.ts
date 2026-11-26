import { useState } from 'react';
import {
  MeetElingTab,
  ChatMessage,
  defaultChatMessages,
  PracticeScenarioItem,
  defaultScenarios,
} from '../models/meetElingModel';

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

  // Learning Support state
  const [supportQuestion, setSupportQuestion] = useState<string>('');
  const [supportAnswer, setSupportAnswer] = useState<string | null>(null);

  // Conversation history selection
  const [selectedConvId, setSelectedConvId] = useState<string>('c1');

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

    // Simulated intelligent response from Eling AI
    setTimeout(() => {
      let replyText = `Sure! I'd love to help you with that. In this context, remember to use polite phrases such as "Could you please tell me..." and verify with "Is that correct?".`;
      if (userText.toLowerCase().includes('mistake') || userText.toLowerCase().includes('grammar')) {
        replyText = `Looking at your previous practice: your verb agreement is solid! Just watch out for irregular past tenses like "went" instead of "goed".`;
      } else if (userText.toLowerCase().includes('example')) {
        replyText = `Here is a practical example for campus situations: "Excuse me, Dr. Smith, do you have a few minutes during office hours to discuss the essay draft?"`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'eling',
          text: replyText,
          time: 'Just now',
        },
      ]);
    }, 600);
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
    setIsRecording((prev) => !prev);
    if (!isRecording) {
      setRecordingSeconds(0);
    }
  };

  const handleAskSupport = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supportQuestion.trim()) return;
    setSupportAnswer(
      `Great inquiry about "${supportQuestion}"! In English grammar, passive voice focuses on the action receiver rather than the actor: "The library was designed by famous architects."`
    );
    setSupportQuestion('');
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
    supportQuestion,
    setSupportQuestion,
    supportAnswer,
    handleAskSupport,
    selectedConvId,
    setSelectedConvId,
  };
}
