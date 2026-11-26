import { useEffect, useState } from 'react';
import {
  HelpSupportTab,
  HelpCategory,
  ChatMessage,
  TutorialGuideItem,
  FaqItem,
} from '../models/helpSupportModel';
import { studentApi } from '../services/studentApi';

export interface StudentSupportTicket {
  id: string;
  ticketId: string;
  subject: string;
  status: string;
  lastUpdated: string;
  category: string;
  description?: string;
}

export const useHelpSupport = (initialTab: HelpSupportTab = 'help-center') => {
  const [activeTab, setActiveTab] = useState<HelpSupportTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [tickets, setTickets] = useState<StudentSupportTicket[]>([]);

  // 4 Main Categories for Help Center (Slide 16)
  const [categories] = useState<HelpCategory[]>([
    {
      id: 'cat-1',
      title: 'Getting Started',
      description: 'Learn how to set up your account and start using Elingway.',
      iconName: 'BookOpen',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      articlesCount: 8,
    },
    {
      id: 'cat-2',
      title: 'Using the Platform',
      description: 'Guides on features like LearnSpace, E-Talks, Meet Eling, and more.',
      iconName: 'Monitor',
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      articlesCount: 14,
    },
    {
      id: 'cat-3',
      title: 'Assessment & Grading',
      description: 'Information about quizzes, assignments, exams, and scores.',
      iconName: 'FileCheck',
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
      articlesCount: 10,
    },
    {
      id: 'cat-4',
      title: 'Technical Support',
      description: 'Troubleshoot common technical issues.',
      iconName: 'Settings',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      articlesCount: 6,
    },
  ]);

  // Submit Request Form State
  const [requestCategory, setRequestCategory] = useState('Account & Login');
  const [requestSubject, setRequestSubject] = useState('');
  const [requestDescription, setRequestDescription] = useState('');
  const [requestSuccess, setRequestSuccess] = useState(false);

  // Live Chat Messages (Slide 16)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'm-1',
      sender: 'support',
      senderName: 'Elingway Support',
      text: 'Hi! 👋 Welcome to Elingway Support. How can we help you today?',
      time: '10:20 AM',
    },
    {
      id: 'm-2',
      sender: 'user',
      senderName: 'Alya Santosa',
      text: 'Hi, I have a question about my quiz score.',
      time: '10:22 AM',
    },
    {
      id: 'm-3',
      sender: 'support',
      senderName: 'Elingway Support',
      text: "Sure! I'd be happy to help. Could you please let me know which quiz and when you took it?",
      time: '10:24 AM',
    },
  ]);
  const [newMessageText, setNewMessageText] = useState('');

  // Tutorials & Guides (Slide 16)
  const [tutorialCategoryFilter, setTutorialCategoryFilter] = useState('All');
  const [tutorials] = useState<TutorialGuideItem[]>([
    {
      id: 'tut-1',
      title: '1. Getting Started with Elingway',
      description: 'A quick introduction to the platform and key features.',
      duration: '0:28',
      category: 'Getting Started',
    },
    {
      id: 'tut-2',
      title: '2. How to Access LearnSpace',
      description: 'Learn how to navigate and use LearnSpace effectively.',
      duration: '0:12',
      category: 'Platform Features',
    },
    {
      id: 'tut-3',
      title: '3. Submitting an Assignment',
      description: 'Step-by-step guide to format and submit your assignment on time.',
      duration: '0:36',
      category: 'Assessment',
    },
    {
      id: 'tut-4',
      title: '4. Joining E-Talks Session',
      description: 'How to join live webinars and participate in interactive Q&A.',
      duration: '0:20',
      category: 'Platform Features',
    },
    {
      id: 'tut-5',
      title: '5. Troubleshooting Login Issues',
      description: 'Common login errors and troubleshooting steps to restore access.',
      duration: '0:50',
      category: 'Technical',
    },
  ]);

  // FAQs (Slide 16)
  const [faqCategoryFilter, setFaqCategoryFilter] = useState('All Categories');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>('faq-1');
  const [faqs] = useState<FaqItem[]>([
    {
      id: 'faq-1',
      question: 'How do I reset my password?',
      answer:
        'To change your password, click on your profile picture at the top right and select "Ganti Password". Enter your current password and a new password (at least 8 characters).',
      category: 'Account & Login',
    },
    {
      id: 'faq-2',
      question: 'How can I access my quiz results?',
      answer:
        'You can view your detailed quiz scores and question breakdowns by navigating to My Progress > Assessment Results or MasterFeedback.',
      category: 'Assessment & Grading',
    },
    {
      id: 'faq-3',
      question: 'What is Meet Eling?',
      answer:
        'Meet Eling is your 24/7 AI learning companion designed to help you practice English speaking, polish essays with the Writing Assistant, and simulate real-life conversations.',
      category: 'Meet Eling',
    },
    {
      id: 'faq-4',
      question: 'How do I join an E-Talks session?',
      answer:
        'Scheduled E-Talks sessions appear on your Calendar. Click the event link or join directly from the notification prompt 10 minutes before the session starts.',
      category: 'Learning Content',
    },
    {
      id: 'faq-5',
      question: 'Can I download my certificate?',
      answer:
        'Yes, once you finish all units with a passing mark of at least 70%, your certificate will become available under My Learning Program > Certificates.',
      category: 'Certificates & Achievements',
    },
    {
      id: 'faq-6',
      question: "What should I do if a video doesn't play?",
      answer:
        'Check your internet connection, ensure browser hardware acceleration is enabled, and clear your cache. If issues persist, try switching video quality to 720p or 480p.',
      category: 'Technical Issues',
    },
    {
      id: 'faq-7',
      question: 'Who can I contact for further support?',
      answer:
        'You can reach our live support team via Live Chat (Mon–Fri, 08:00–17:00 WIB) or email us directly at support@elingway.id. We reply within 24 hours.',
      category: 'Other',
    },
  ]);

  useEffect(() => {
    let active = true;
    studentApi
      .getSupportTickets()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        setTickets(res.data);
      })
      .catch(() => {
        // Ignore gracefully when offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Handlers
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      senderName: 'Student',
      text: newMessageText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setNewMessageText('');

    // Simulate Agent reply
    setTimeout(() => {
      const replyMsg: ChatMessage = {
        id: `reply-${Date.now()}`,
        sender: 'support',
        senderName: 'Elingway Support',
        text: 'Thank you for your message! Our team is reviewing your request right now. Please hold on a moment.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, replyMsg]);
    }, 1200);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestSubject.trim() || !requestDescription.trim()) return;
    try {
      const res = await studentApi.createSupportTicket({
        subject: requestSubject.trim(),
        category: requestCategory,
        description: requestDescription.trim(),
      });
      if (res.success && res.data) {
        setTickets((prev) => [res.data, ...prev]);
      }
    } catch {
      // Fallback gracefully if offline
    }
    setRequestSuccess(true);
    setTimeout(() => {
      setRequestSubject('');
      setRequestDescription('');
      setRequestSuccess(false);
    }, 3000);
  };

  const toggleFaq = (id: string) => {
    setExpandedFaqId((prev) => (prev === id ? null : id));
  };

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    categories,
    tickets,
    // Request form
    requestCategory,
    setRequestCategory,
    requestSubject,
    setRequestSubject,
    requestDescription,
    setRequestDescription,
    requestSuccess,
    handleSubmitRequest,
    // Live chat
    chatMessages,
    newMessageText,
    setNewMessageText,
    handleSendMessage,
    // Tutorials
    tutorialCategoryFilter,
    setTutorialCategoryFilter,
    tutorials,
    // FAQs
    faqCategoryFilter,
    setFaqCategoryFilter,
    faqs,
    expandedFaqId,
    toggleFaq,
  };
};
