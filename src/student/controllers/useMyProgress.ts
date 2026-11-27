import { useState, useEffect } from 'react';
import {
  MyProgressTab,
  LearningComponentProgress,
  ActivityTimelineItem,
  SkillTrendPoint,
  AssessmentPerformanceItem,
  GoalItem,
  AIRecommendationItem,
  BadgeItem,
  SkillDetailItem,
  AssessmentRecord,
  TimeSpentWeek,
  LearningPlanTask,
} from '../models/myProgressModel';
import { studentApi } from '../services/studentApi';

export const useMyProgress = (initialTab: MyProgressTab = 'overview') => {
  const [activeTab, setActiveTab] = useState<MyProgressTab>(initialTab);

  // Overall Stats
  const [overallPercentage, setOverallPercentage] = useState(78);
  const [completedActivities, setCompletedActivities] = useState(28);
  const [totalActivities, setTotalActivities] = useState(36);
  const streakDays = 12;

  // Components progress
  const [components] = useState<LearningComponentProgress[]>([
    { id: 'grammar', name: 'Grammar', percentage: 82, color: '#3B82F6', bgColor: 'bg-blue-500', iconName: 'Book' },
    { id: 'vocab', name: 'Vocabulary', percentage: 75, color: '#A855F7', bgColor: 'bg-purple-500', iconName: 'Bookmark' },
    { id: 'reading', name: 'Reading', percentage: 80, color: '#EC4899', bgColor: 'bg-pink-500', iconName: 'BookOpen' },
    { id: 'listening', name: 'Listening', percentage: 72, color: '#F97316', bgColor: 'bg-orange-500', iconName: 'Headphones' },
    { id: 'speaking', name: 'Speaking', percentage: 68, color: '#EAB308', bgColor: 'bg-yellow-500', iconName: 'MessageSquare' },
    { id: 'writing', name: 'Writing', percentage: 78, color: '#10B981', bgColor: 'bg-emerald-500', iconName: 'PenTool' },
  ]);

  // Recent Activity Timeline
  const [activities] = useState<ActivityTimelineItem[]>([
    {
      id: '1',
      title: 'Completed Writing Assignment',
      subtitle: 'Unit 4: My Travel Experience',
      timestamp: 'Today, 10:24 AM',
      type: 'assignment',
    },
    {
      id: '2',
      title: 'Joined E-Talks Session',
      subtitle: 'Topic: Studying Abroad',
      timestamp: 'Yesterday, 04:15 PM',
      type: 'etalks',
    },
    {
      id: '3',
      title: 'Submitted Quiz',
      subtitle: 'Unit 3: Grammar in Context',
      timestamp: '10 Mar 2025',
      type: 'quiz',
    },
    {
      id: '4',
      title: 'Received Feedback',
      subtitle: 'From Eling AI',
      timestamp: '9 Mar 2025',
      type: 'feedback',
    },
    {
      id: '5',
      title: 'Completed SmartBook',
      subtitle: 'Unit 2: Campus Facilities',
      timestamp: '8 Mar 2025',
      type: 'smartbook',
    },
  ]);

  // Skill Trend 8 Weeks
  const [trendPoints] = useState<SkillTrendPoint[]>([
    { week: 'W1', grammar: 35, vocabulary: 30, reading: 40, listening: 25, speaking: 20, writing: 30 },
    { week: 'W2', grammar: 42, vocabulary: 38, reading: 48, listening: 32, speaking: 28, writing: 38 },
    { week: 'W3', grammar: 50, vocabulary: 45, reading: 55, listening: 40, speaking: 35, writing: 45 },
    { week: 'W4', grammar: 58, vocabulary: 52, reading: 62, listening: 48, speaking: 42, writing: 52 },
    { week: 'W5', grammar: 65, vocabulary: 58, reading: 68, listening: 55, speaking: 49, writing: 60 },
    { week: 'W6', grammar: 72, vocabulary: 65, reading: 74, listening: 62, speaking: 56, writing: 68 },
    { week: 'W7', grammar: 78, vocabulary: 70, reading: 78, listening: 68, speaking: 62, writing: 74 },
    { week: 'W8', grammar: 82, vocabulary: 75, reading: 80, listening: 72, speaking: 68, writing: 78 },
  ]);

  // Assessment Performance Quick List
  const [assessmentPerformance] = useState<AssessmentPerformanceItem[]>([
    { id: '1', title: 'Grammar in Context Quiz', type: 'Quiz', scoreText: '8 / 10', isGood: true },
    { id: '2', title: 'Campus Observation Report', type: 'Assignment', scoreText: '85 / 100', isGood: true },
    { id: '3', title: 'Speaking Practice', type: 'Speaking', scoreText: 'Good', isGood: true },
    { id: '4', title: 'Group Project: Campus Life', type: 'Group Assignment', scoreText: '82 / 100', isGood: true },
    { id: '5', title: 'Achievement Test 1', type: 'Achievement Test', scoreText: '78 / 100', isGood: false },
  ]);

  // Goals
  const [goals, setGoals] = useState<GoalItem[]>([
    {
      id: '1',
      title: 'Improve my speaking fluency',
      subtitle: 'Reach intermediate level by the end of this semester.',
      progress: 60,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: '2',
      title: 'Expand my academic vocabulary',
      subtitle: 'Learn 100 new academic words.',
      progress: 75,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: '3',
      title: 'Complete all course units',
      subtitle: 'Finish 36 learning activities.',
      progress: 78,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: '4',
      title: 'Achieve a score of 550 on TOEFL ITP',
      subtitle: 'Prepare for TOEFL ITP test.',
      progress: 40,
      targetDate: '31 Aug 2025',
      status: 'In Progress',
    },
  ]);

  // AI Recommendations
  const [recommendations] = useState<AIRecommendationItem[]>([
    {
      id: 'rec-1',
      title: 'Practice more speaking',
      description: 'Your speaking progress is slightly lower. Try joining more speaking practice scenarios.',
      actionText: 'Practice Now',
    },
    {
      id: 'rec-2',
      title: 'Review time expressions',
      description: 'You had some mistakes in using past and present perfect. Try the recommended SmartBook section.',
      actionText: 'Review Section',
    },
    {
      id: 'rec-3',
      title: 'Try a new vocabulary list',
      description: 'Learn words related to campus and academic life to support your upcoming assignment.',
      actionText: 'Explore Vocab',
    },
  ]);

  // Badges
  const [badges] = useState<BadgeItem[]>([
    { id: 'b1', title: 'Consistent Learner', icon: 'Target', color: 'text-teal-600', bgColor: 'bg-teal-50', isUnlocked: true },
    { id: 'b2', title: 'Vocabulary Explorer', icon: 'BookOpen', color: 'text-purple-600', bgColor: 'bg-purple-50', isUnlocked: true },
    { id: 'b3', title: 'Active Communicator', icon: 'MessageCircle', color: 'text-amber-600', bgColor: 'bg-amber-50', isUnlocked: true },
    { id: 'b4', title: 'Task Completer', icon: 'CheckCircle', color: 'text-blue-600', bgColor: 'bg-blue-50', isUnlocked: true },
    { id: 'b5', title: 'Collaborative Learner', icon: 'Users', color: 'text-rose-600', bgColor: 'bg-rose-50', isUnlocked: true },
    { id: 'b6', title: 'Achievement Challenger', icon: 'Lock', color: 'text-gray-400', bgColor: 'bg-gray-100', isUnlocked: false },
  ]);

  // Skills Detailed List
  const [skillDetails] = useState<SkillDetailItem[]>([
    {
      id: 'sk-1',
      name: 'Grammar',
      percentage: 82,
      level: 'Intermediate',
      levelBadgeColor: 'bg-blue-50 text-blue-600 border border-blue-200',
      description: 'You can use basic and intermediate structures accurately.',
      color: '#3B82F6',
    },
    {
      id: 'sk-2',
      name: 'Vocabulary',
      percentage: 75,
      level: 'Intermediate',
      levelBadgeColor: 'bg-purple-50 text-purple-600 border border-purple-200',
      description: 'You are expanding your academic and everyday vocabulary.',
      color: '#A855F7',
    },
    {
      id: 'sk-3',
      name: 'Reading',
      percentage: 80,
      level: 'Intermediate',
      levelBadgeColor: 'bg-pink-50 text-pink-600 border border-pink-200',
      description: 'You can understand main ideas and supporting details in academic texts.',
      color: '#EC4899',
    },
    {
      id: 'sk-4',
      name: 'Listening',
      percentage: 72,
      level: 'Intermediate',
      levelBadgeColor: 'bg-orange-50 text-orange-600 border border-orange-200',
      description: 'You can understand clear conversations and lectures on familiar topics.',
      color: '#F97316',
    },
    {
      id: 'sk-5',
      name: 'Speaking',
      percentage: 68,
      level: 'Developing',
      levelBadgeColor: 'bg-amber-50 text-amber-600 border border-amber-200',
      description: 'You can communicate in familiar contexts, but still need more practice in fluency and accuracy.',
      color: '#EAB308',
    },
    {
      id: 'sk-6',
      name: 'Writing',
      percentage: 78,
      level: 'Intermediate',
      levelBadgeColor: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      description: 'You can write organized paragraphs with clear main ideas.',
      color: '#10B981',
    },
  ]);

  // Assessment Records Table
  const [assessmentRecords, setAssessmentRecords] = useState<AssessmentRecord[]>([
    {
      id: 'ar-1',
      title: 'Grammar in Context Quiz',
      unit: 'Unit 3',
      type: 'Quiz',
      score: '8 / 10',
      feedback: 'Good',
      feedbackColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      date: '10 Mar 2025',
    },
    {
      id: 'ar-2',
      title: 'Campus Observation Report',
      unit: 'Unit 3',
      type: 'Assignment',
      score: '85 / 100',
      feedback: 'Well Done',
      feedbackColor: 'text-blue-700 bg-blue-50 border-blue-200',
      date: '15 Mar 2025',
    },
    {
      id: 'ar-3',
      title: 'Speaking Practice',
      unit: 'Unit 2',
      type: 'Speaking',
      score: 'Good',
      feedback: 'Good',
      feedbackColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      date: '12 Mar 2025',
    },
    {
      id: 'ar-4',
      title: 'Group Project: Campus Life',
      unit: 'Unit 2',
      type: 'Group Assignment',
      score: '82 / 100',
      feedback: 'Good',
      feedbackColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      date: '5 Mar 2025',
    },
    {
      id: 'ar-5',
      title: 'Achievement Test 1',
      unit: 'Unit 1-3',
      type: 'Achievement Test',
      score: '78 / 100',
      feedback: 'Satisfactory',
      feedbackColor: 'text-amber-700 bg-amber-50 border-amber-200',
      date: '1 Mar 2025',
    },
    {
      id: 'ar-6',
      title: 'Vocabulary Quiz',
      unit: 'Unit 2',
      type: 'Quiz',
      score: '9 / 10',
      feedback: 'Excellent',
      feedbackColor: 'text-teal-700 bg-teal-50 border-teal-200',
      date: '25 Feb 2025',
    },
    {
      id: 'ar-7',
      title: 'Writing Assignment',
      unit: 'Unit 1',
      type: 'Assignment',
      score: '80 / 100',
      feedback: 'Good',
      feedbackColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      date: '20 Feb 2025',
    },
    {
      id: 'ar-8',
      title: 'Listening Practice',
      unit: 'Unit 1',
      type: 'Quiz',
      score: '7 / 10',
      feedback: 'Satisfactory',
      feedbackColor: 'text-amber-700 bg-amber-50 border-amber-200',
      date: '15 Feb 2025',
    },
  ]);

  useEffect(() => {
    studentApi
      .getProgress()
      .then((res) => {
        if (res?.success && res.data) {
          if (typeof res.data.overallPercentage === 'number') {
            setOverallPercentage(res.data.overallPercentage);
          }
          if (typeof res.data.completedActivities === 'number') {
            setCompletedActivities(res.data.completedActivities);
          }
          if (typeof res.data.totalActivities === 'number') {
            setTotalActivities(res.data.totalActivities);
          }
          if (Array.isArray(res.data.assessmentRecords) && res.data.assessmentRecords.length > 0) {
            const dbRecords: AssessmentRecord[] = res.data.assessmentRecords.map((r: any) => ({
              id: String(r.id),
              title: r.name,
              unit: 'Live Module',
              type: r.type || 'Assignment',
              score: r.score || 'Pending',
              feedback: r.status === 'Passed' ? 'Good' : 'In Review',
              feedbackColor:
                r.status === 'Passed'
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-amber-700 bg-amber-50 border-amber-200',
              date: r.date || 'Just now',
            }));
            setAssessmentRecords((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              return [...dbRecords.filter((r) => !existingIds.has(r.id)), ...prev];
            });
          }
          if (Array.isArray(res.data.goals) && res.data.goals.length > 0) {
            const dbGoals: GoalItem[] = res.data.goals.map((g: any) => ({
              id: String(g.id),
              title: g.title,
              subtitle: g.subtitle || 'Custom Goal',
              progress: Number(g.progress || 0),
              targetDate: g.targetDate || 'End of Semester',
              status: (g.status as GoalItem['status']) || 'In Progress',
            }));
            setGoals((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              return [...dbGoals.filter((g) => !existingIds.has(g.id)), ...prev];
            });
          }
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  // Analytics Time Spent
  const [timeSpentData] = useState<TimeSpentWeek[]>([
    { week: 'W1', learnSpace: 1.8, assessment: 1.0, meetEling: 0.8, others: 0.4 },
    { week: 'W2', learnSpace: 2.2, assessment: 1.2, meetEling: 0.9, others: 0.5 },
    { week: 'W3', learnSpace: 2.0, assessment: 1.5, meetEling: 1.1, others: 0.4 },
    { week: 'W4', learnSpace: 2.5, assessment: 1.6, meetEling: 1.2, others: 0.6 },
    { week: 'W5', learnSpace: 2.1, assessment: 1.4, meetEling: 1.3, others: 0.5 },
    { week: 'W6', learnSpace: 2.8, assessment: 1.8, meetEling: 1.4, others: 0.5 },
    { week: 'W7', learnSpace: 2.4, assessment: 1.7, meetEling: 1.5, others: 0.6 },
    { week: 'W8', learnSpace: 3.0, assessment: 1.9, meetEling: 1.6, others: 0.7 },
  ]);

  // Learning Plan Tasks
  const [learningPlanTasks, setLearningPlanTasks] = useState<LearningPlanTask[]>([
    {
      id: 'lp-1',
      title: 'Study Unit 5: Education',
      subtitle: 'Learn new vocabulary and complete SmartBook',
      date: '14 Mar',
      completed: true,
    },
    {
      id: 'lp-2',
      title: 'Take Vocabulary Quiz',
      subtitle: 'Unit 5',
      date: '15 Mar',
      completed: false,
    },
    {
      id: 'lp-3',
      title: 'Complete Speaking Practice with Eling AI',
      subtitle: 'Scenario: Job Interview Practice',
      date: '16 Mar',
      completed: false,
    },
    {
      id: 'lp-4',
      title: 'Review Grammar Feedback',
      subtitle: 'From Unit 4 Assignment',
      date: '17 Mar',
      completed: false,
    },
  ]);

  // Filters state
  const [assessmentTypeFilter, setAssessmentTypeFilter] = useState('All');
  const [assessmentUnitFilter, setAssessmentUnitFilter] = useState('All');
  const [learningPlanPeriod, setLearningPlanPeriod] = useState<'week' | 'month' | 'custom'>('week');

  const toggleTaskCompleted = (id: string) => {
    setLearningPlanTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    const numericStep = Number(id.replace(/\D+/g, '')) || 1;
    studentApi
      .updateStepProgress(numericStep, { status: 'Completed', progress: 100 })
      .catch(() => {});
  };

  const addNewGoal = (title: string, subtitle: string, targetDate: string) => {
    const optimisticId = `goal-${Date.now()}`;
    const newG: GoalItem = {
      id: optimisticId,
      title,
      subtitle,
      progress: 0,
      targetDate,
      status: 'In Progress',
    };
    setGoals((prev) => [newG, ...prev]);

    studentApi
      .createGoal({ title, subtitle, targetDate })
      .then((res) => {
        if (res?.success && res.data?.id) {
          setGoals((prev) =>
            prev.map((g) => (g.id === optimisticId ? { ...g, id: String(res.data.id) } : g))
          );
        }
      })
      .catch(() => {
        // Keep optimistic item
      });
  };

  return {
    activeTab,
    setActiveTab,
    overallPercentage,
    completedActivities,
    totalActivities,
    streakDays,
    components,
    activities,
    trendPoints,
    assessmentPerformance,
    goals,
    recommendations,
    badges,
    skillDetails,
    assessmentRecords,
    timeSpentData,
    learningPlanTasks,
    toggleTaskCompleted,
    addNewGoal,
    assessmentTypeFilter,
    setAssessmentTypeFilter,
    assessmentUnitFilter,
    setAssessmentUnitFilter,
    learningPlanPeriod,
    setLearningPlanPeriod,
  };
};
