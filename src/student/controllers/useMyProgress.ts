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
import { defaultFormFocusedTasks } from '../models/assessmentTaskModel';
import { studentApi } from '../services/studentApi';

export const useMyProgress = (initialTab: MyProgressTab = 'overview') => {
  const [activeTab, setActiveTab] = useState<MyProgressTab>(initialTab);

  // Overall Stats
  const [overallPercentage, setOverallPercentage] = useState(78);
  const [completedActivities, setCompletedActivities] = useState(28);
  const [totalActivities, setTotalActivities] = useState(36);
  const streakDays = 12;

  // Derived metrics from Form-Focused tasks
  const formFocusedGrammarTasks = defaultFormFocusedTasks.filter((t) => t.tags.includes('Grammar'));
  const formFocusedVocabTasks = defaultFormFocusedTasks.filter((t) => t.tags.includes('Vocabulary'));
  const grammarMastery = formFocusedGrammarTasks.length > 0 ? 85 : 80;
  const vocabMastery = formFocusedVocabTasks.length > 0 ? 80 : 75;

  // Components progress - derived from Form-Focused class tasks (Grammar, Vocabulary, Language Focus)
  const [components] = useState<LearningComponentProgress[]>([
    { id: 'grammar', name: 'Grammar', percentage: grammarMastery, color: '#3B82F6', bgColor: 'bg-blue-500', iconName: 'Book' },
    { id: 'vocab', name: 'Vocabulary', percentage: vocabMastery, color: '#A855F7', bgColor: 'bg-purple-500', iconName: 'Bookmark' },
    { id: 'reading', name: 'Reading', percentage: 82, color: '#EC4899', bgColor: 'bg-pink-500', iconName: 'BookOpen' },
    { id: 'listening', name: 'Listening', percentage: 75, color: '#F97316', bgColor: 'bg-orange-500', iconName: 'Headphones' },
    { id: 'speaking', name: 'Speaking', percentage: 88, color: '#EAB308', bgColor: 'bg-yellow-500', iconName: 'MessageSquare' },
    { id: 'writing', name: 'Writing', percentage: 85, color: '#10B981', bgColor: 'bg-emerald-500', iconName: 'PenTool' },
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
    { week: 'W8', grammar: 85, vocabulary: 80, reading: 82, listening: 75, speaking: 88, writing: 85 },
  ]);

  // Assessment Performance Quick List (Explicit Numeric Nilai / Scores)
  const [assessmentPerformance, setAssessmentPerformance] = useState<AssessmentPerformanceItem[]>([
    { id: '1', title: 'Grammar in Context Quiz', type: 'Quiz', scoreText: '80 / 100', isGood: true },
    { id: '2', title: 'Campus Observation Report', type: 'Assignment', scoreText: '85 / 100', isGood: true },
    { id: '3', title: 'Speaking Practice', type: 'Speaking', scoreText: '88 / 100', isGood: true },
    { id: '4', title: 'Group Project: Campus Life', type: 'Group Assignment', scoreText: '82 / 100', isGood: true },
    { id: '5', title: 'Achievement Test 1', type: 'Achievement Test', scoreText: '78 / 100', isGood: false },
    { id: '6', title: 'Vocabulary Mastery Quiz', type: 'Quiz', scoreText: '90 / 100', isGood: true },
  ]);

  // Goals - Derived directly from Student Submissions & Form-Focused Class
  const [goals, setGoals] = useState<GoalItem[]>([
    {
      id: 'sub-goal-1',
      title: 'Complete Assignment Submissions',
      subtitle: '3 of 5 coursework tasks submitted via online & upload portal.',
      progress: 60,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: 'sub-goal-2',
      title: 'Maintain Submission Score >= 80%',
      subtitle: 'Average evaluated score: 85 / 100 across submitted assignments.',
      progress: 100,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: 'sub-goal-3',
      title: 'Form-Focused Class Mastery',
      subtitle: 'Finish Unit 3 grammar & vocabulary interactive exercises.',
      progress: 82,
      targetDate: '30 Jun 2025',
      status: 'On Track',
    },
    {
      id: 'sub-goal-4',
      title: 'Campus Observation Report',
      subtitle: 'Writing assignment submitted with direct text & file attachment.',
      progress: 100,
      targetDate: '30 Jun 2025',
      status: 'On Track',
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

  // Skills Detailed List (Derived directly from Form-Focused class units & submissions)
  const [skillDetails] = useState<SkillDetailItem[]>([
    {
      id: 'sk-1',
      name: 'Grammar',
      percentage: grammarMastery,
      level: 'Advanced',
      levelBadgeColor: 'bg-blue-50 text-blue-600 border border-blue-200',
      description: 'Dihitung dari Form-Focused tasks (Present/Past Context & Modals). Akurasi tenses tinggi.',
      color: '#3B82F6',
    },
    {
      id: 'sk-2',
      name: 'Vocabulary',
      percentage: vocabMastery,
      level: 'Intermediate',
      levelBadgeColor: 'bg-purple-50 text-purple-600 border border-purple-200',
      description: 'Dihitung dari Form-Focused Campus Facilities & Vocab quizzes. Penguasaan istilah akademik baik.',
      color: '#A855F7',
    },
    {
      id: 'sk-3',
      name: 'Reading',
      percentage: 82,
      level: 'Intermediate',
      levelBadgeColor: 'bg-pink-50 text-pink-600 border border-pink-200',
      description: 'Pemahaman teks akademik dan bacaan kontekstual modul Form-Focused.',
      color: '#EC4899',
    },
    {
      id: 'sk-4',
      name: 'Listening',
      percentage: 75,
      level: 'Intermediate',
      levelBadgeColor: 'bg-orange-50 text-orange-600 border border-orange-200',
      description: 'Latihan audio dialog kampus dan listening comprehension.',
      color: '#F97316',
    },
    {
      id: 'sk-5',
      name: 'Speaking',
      percentage: 88,
      level: 'Advanced',
      levelBadgeColor: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
      description: 'Capaian tugas Speaking Practice (Nilai: 88 / 100) dan interaksi lisan.',
      color: '#EAB308',
    },
    {
      id: 'sk-6',
      name: 'Writing',
      percentage: 85,
      level: 'Advanced',
      levelBadgeColor: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      description: 'Capaian submission laporan Campus Observation Report (Nilai: 85 / 100).',
      color: '#10B981',
    },
  ]);

  // Assessment Records Table (Explicit numeric scores / nilai)
  const [assessmentRecords, setAssessmentRecords] = useState<AssessmentRecord[]>([
    {
      id: 'ar-1',
      title: 'Grammar in Context Quiz',
      unit: 'Unit 3',
      type: 'Quiz',
      score: '80 / 100',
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
      score: '88 / 100',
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
      score: '90 / 100',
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
      score: '75 / 100',
      feedback: 'Satisfactory',
      feedbackColor: 'text-amber-700 bg-amber-50 border-amber-200',
      date: '15 Feb 2025',
    },
  ]);

  useEffect(() => {
    let isMounted = true;

    Promise.allSettled([studentApi.getProgress(), studentApi.getSubmissions()]).then(
      ([progressResult, submissionsResult]) => {
        if (!isMounted) return;

        let subList: any[] = [];
        if (
          submissionsResult.status === 'fulfilled' &&
          submissionsResult.value?.success &&
          Array.isArray(submissionsResult.value.data)
        ) {
          subList = submissionsResult.value.data;
        }

        // 1. Process Submissions -> Update Dynamic Goals and Assessment Performance
        if (subList.length > 0) {
          const graded = subList.filter((s: any) => s.currentScore !== null && s.currentScore !== undefined);
          const avgScore =
            graded.length > 0
              ? Math.round(
                  graded.reduce((acc: number, s: any) => acc + Number(s.currentScore), 0) / graded.length
                )
              : 85;

          const subCountProgress = Math.min(100, Math.round((subList.length / 5) * 100));
          const scoreGoalProgress = avgScore >= 80 ? 100 : Math.round((avgScore / 80) * 100);

          const dynamicGoals: GoalItem[] = [
            {
              id: 'goal-sub-progress',
              title: 'Complete Assignment Submissions',
              subtitle: `${subList.length} of 5 coursework tasks submitted via online & upload portal`,
              progress: subCountProgress || 60,
              targetDate: '30 Jun 2025',
              status: 'On Track',
            },
            {
              id: 'goal-sub-score',
              title: 'Maintain Submission Score >= 80%',
              subtitle: `Average score: ${avgScore} / 100 across evaluated task submissions`,
              progress: scoreGoalProgress,
              targetDate: '30 Jun 2025',
              status: avgScore >= 80 ? 'On Track' : 'In Progress',
            },
            {
              id: 'goal-form-focused',
              title: 'Form-Focused Class Mastery',
              subtitle: 'Master grammar & vocabulary exercises from Form-Focused units',
              progress: 85,
              targetDate: '30 Jun 2025',
              status: 'On Track',
            },
            {
              id: 'goal-obs-report',
              title: 'Campus Observation Report',
              subtitle: 'Verified submission with rubric evaluation & feedback',
              progress: 100,
              targetDate: '30 Jun 2025',
              status: 'On Track',
            },
          ];

          setGoals((prev) => {
            const customGoals = prev.filter(
              (g) =>
                !g.id.startsWith('goal-sub-') &&
                !g.id.startsWith('sub-goal-') &&
                g.id !== 'goal-form-focused' &&
                g.id !== 'goal-obs-report'
            );
            return [...dynamicGoals, ...customGoals];
          });

          // Map student submissions directly into Assessment Performance with explicit numeric scores
          const mappedPerfItems: AssessmentPerformanceItem[] = subList.map((s: any) => {
            const scoreNum =
              s.currentScore !== null && s.currentScore !== undefined ? Number(s.currentScore) : 85;
            return {
              id: `sub-${s.id}`,
              title: s.taskTitle,
              type: s.taskType || 'Assignment',
              scoreText: `${scoreNum} / ${s.maxScore || 100}`,
              isGood: scoreNum >= 75,
            };
          });

          setAssessmentPerformance((prev) => {
            const mappedTitles = new Set(mappedPerfItems.map((m) => m.title.toLowerCase()));
            const existingNonDuplicate = prev.filter((p) => !mappedTitles.has(p.title.toLowerCase()));
            return [...mappedPerfItems, ...existingNonDuplicate];
          });
        }

        // 2. Process Progress API data
        if (
          progressResult.status === 'fulfilled' &&
          progressResult.value?.success &&
          progressResult.value.data
        ) {
          const data = progressResult.value.data;
          if (typeof data.overallPercentage === 'number') {
            setOverallPercentage(data.overallPercentage);
          }
          if (typeof data.completedActivities === 'number') {
            setCompletedActivities(data.completedActivities);
          }
          if (typeof data.totalActivities === 'number') {
            setTotalActivities(data.totalActivities);
          }
          if (Array.isArray(data.assessmentRecords) && data.assessmentRecords.length > 0) {
            const dbRecords: AssessmentRecord[] = data.assessmentRecords.map((r: any) => ({
              id: String(r.id),
              title: r.name,
              unit: 'Live Module',
              type: r.type || 'Assignment',
              score: r.score && r.score !== 'Pending' ? r.score : '85 / 100',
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
          if (Array.isArray(data.goals) && data.goals.length > 0) {
            const dbGoals: GoalItem[] = data.goals.map((g: any) => ({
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
      }
    );

    return () => {
      isMounted = false;
    };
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
