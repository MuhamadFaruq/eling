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
  const [overallPercentage, setOverallPercentage] = useState(0);
  const [completedActivities, setCompletedActivities] = useState(0);
  const [totalActivities, setTotalActivities] = useState(0);
  const [streakDays, setStreakDays] = useState(0);

  const [components, setComponents] = useState<LearningComponentProgress[]>([
    { id: 'grammar', name: 'Grammar', percentage: 0, color: '#3B82F6', bgColor: 'bg-blue-500', iconName: 'Book' },
    { id: 'vocab', name: 'Vocabulary', percentage: 0, color: '#A855F7', bgColor: 'bg-purple-500', iconName: 'Bookmark' },
    { id: 'reading', name: 'Reading', percentage: 0, color: '#EC4899', bgColor: 'bg-pink-500', iconName: 'BookOpen' },
    { id: 'listening', name: 'Listening', percentage: 0, color: '#F97316', bgColor: 'bg-orange-500', iconName: 'Headphones' },
    { id: 'speaking', name: 'Speaking', percentage: 0, color: '#EAB308', bgColor: 'bg-yellow-500', iconName: 'MessageSquare' },
    { id: 'writing', name: 'Writing', percentage: 0, color: '#10B981', bgColor: 'bg-emerald-500', iconName: 'PenTool' },
  ]);

  // Recent Activity Timeline
  const [activities, setActivities] = useState<ActivityTimelineItem[]>([]);

  const emptyTrend = (): SkillTrendPoint[] =>
    Array.from({ length: 8 }, (_, index) => ({
      week: `W${index + 1}`,
      grammar: 0,
      vocabulary: 0,
      reading: 0,
      listening: 0,
      speaking: 0,
      writing: 0,
    }));
  const [trendPoints, setTrendPoints] = useState<SkillTrendPoint[]>(emptyTrend);

  // Assessment Performance Quick List (Explicit Numeric Nilai / Scores)
  const [assessmentPerformance, setAssessmentPerformance] = useState<AssessmentPerformanceItem[]>([]);

  // Goals - Derived directly from Student Submissions & Form-Focused Class
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [recommendations] = useState<AIRecommendationItem[]>([]);
  const [badges] = useState<BadgeItem[]>([]);

  // Skills Detailed List (Derived directly from Form-Focused class units & submissions)
  const [classSkillFocus, setClassSkillFocus] = useState('');
  const [skillDetails, setSkillDetails] = useState<SkillDetailItem[]>([
    {
      id: 'sk-1',
      name: 'Grammar',
      percentage: 0,
      level: 'Advanced',
      levelBadgeColor: 'bg-blue-50 text-blue-600 border border-blue-200',
      description: 'Dihitung dari Form-Focused tasks (Present/Past Context & Modals). Akurasi tenses tinggi.',
      color: '#3B82F6',
    },
    {
      id: 'sk-2',
      name: 'Vocabulary',
      percentage: 0,
      level: 'Intermediate',
      levelBadgeColor: 'bg-purple-50 text-purple-600 border border-purple-200',
      description: 'Dihitung dari Form-Focused Campus Facilities & Vocab quizzes. Penguasaan istilah akademik baik.',
      color: '#A855F7',
    },
    {
      id: 'sk-3',
      name: 'Reading',
      percentage: 0,
      level: 'Intermediate',
      levelBadgeColor: 'bg-pink-50 text-pink-600 border border-pink-200',
      description: 'Pemahaman teks akademik dan bacaan kontekstual modul Form-Focused.',
      color: '#EC4899',
    },
    {
      id: 'sk-4',
      name: 'Listening',
      percentage: 0,
      level: 'Intermediate',
      levelBadgeColor: 'bg-orange-50 text-orange-600 border border-orange-200',
      description: 'Latihan audio dialog kampus dan listening comprehension.',
      color: '#F97316',
    },
    {
      id: 'sk-5',
      name: 'Speaking',
      percentage: 0,
      level: 'Advanced',
      levelBadgeColor: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
      description: 'Capaian tugas Speaking Practice (Nilai: 88 / 100) dan interaksi lisan.',
      color: '#EAB308',
    },
    {
      id: 'sk-6',
      name: 'Writing',
      percentage: 0,
      level: 'Advanced',
      levelBadgeColor: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      description: 'Capaian submission laporan Campus Observation Report (Nilai: 85 / 100).',
      color: '#10B981',
    },
  ]);

  // Assessment Records Table (Explicit numeric scores / nilai)
  const [assessmentRecords, setAssessmentRecords] = useState<AssessmentRecord[]>([]);

  useEffect(() => {
    let isMounted = true;

    Promise.allSettled([
      studentApi.getProgress(),
      studentApi.getSubmissions(),
      studentApi.getSkillProgress(),
    ]).then(
      ([progressResult, submissionsResult, skillResult]) => {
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
        const mappedPerfItems: AssessmentPerformanceItem[] = subList.map((s: any) => {
          const hasScore = s.currentScore !== null && s.currentScore !== undefined;
          const scoreNum = hasScore ? Number(s.currentScore) : null;
          return {
            id: `sub-${s.id}`,
            title: s.taskTitle,
            type: s.taskType || 'Assignment',
            scoreText: scoreNum === null ? 'Pending' : `${scoreNum} / ${s.maxScore || 100}`,
            isGood: scoreNum !== null && scoreNum >= 75,
          };
        });
        setAssessmentPerformance(mappedPerfItems);

        if (
          skillResult.status === 'fulfilled' &&
          skillResult.value?.success &&
          Array.isArray(skillResult.value.data) &&
          skillResult.value.data.length > 0
        ) {
          const liveSkills = skillResult.value.data as {
            skill: string;
            percentage: number;
            possible: number;
            isClassFocus?: boolean;
            classSkillFocus?: string;
          }[];
          const focus = liveSkills.find((s) => s.isClassFocus)?.skill || liveSkills[0]?.classSkillFocus || '';
          setClassSkillFocus(focus);
          const meta: Record<string, { id: string; color: string; bgColor: string; iconName: string }> = {
            Grammar: { id: 'sk-1', color: '#3B82F6', bgColor: 'bg-blue-500', iconName: 'Book' },
            Vocabulary: { id: 'sk-2', color: '#A855F7', bgColor: 'bg-purple-500', iconName: 'Bookmark' },
            Reading: { id: 'sk-3', color: '#EC4899', bgColor: 'bg-pink-500', iconName: 'BookOpen' },
            Listening: { id: 'sk-4', color: '#F97316', bgColor: 'bg-orange-500', iconName: 'Headphones' },
            Speaking: { id: 'sk-5', color: '#EAB308', bgColor: 'bg-yellow-500', iconName: 'MessageSquare' },
            Writing: { id: 'sk-6', color: '#10B981', bgColor: 'bg-emerald-500', iconName: 'PenTool' },
          };
          setComponents(
            liveSkills.map((skill) => {
              const look = meta[skill.skill] || meta.Grammar;
              return {
                id: look.id,
                name: skill.skill,
                percentage: skill.percentage,
                color: look.color,
                bgColor: look.bgColor,
                iconName: look.iconName,
              };
            })
          );
          setSkillDetails(
            liveSkills.map((skill) => {
              const look = meta[skill.skill] || meta.Grammar;
              const measured = skill.possible > 0;
              return {
                id: look.id,
                name: skill.skill,
                percentage: skill.percentage,
                level: skill.percentage >= 85 ? 'Advanced' : skill.percentage >= 70 ? 'Intermediate' : 'Developing',
                levelBadgeColor: skill.isClassFocus
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border border-slate-200',
                description: measured
                  ? `From submitted exams${skill.isClassFocus ? '. This is the class skill focus.' : '.'}`
                  : 'No scored exam yet for this skill.',
                color: look.color,
              };
            })
          );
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
          if (Array.isArray(data.assessmentRecords)) {
            setAssessmentRecords(
              data.assessmentRecords.map((r: any) => ({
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
              }))
            );
          }
          if (Array.isArray(data.goals)) {
            setGoals(
              data.goals.map((g: any) => ({
                id: String(g.id),
                title: g.title,
                subtitle: g.subtitle || 'Custom Goal',
                progress: Number(g.progress || 0),
                targetDate: g.targetDate || 'End of Semester',
                status: (g.status as GoalItem['status']) || 'In Progress',
              }))
            );
          }
          if (Array.isArray(data.activities)) setActivities(data.activities);
          if (Array.isArray(data.trendPoints) && data.trendPoints.length > 0) setTrendPoints(data.trendPoints);
          if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);
        }
      }
    );

    return () => {
      isMounted = false;
    };
  }, []);

  // Analytics Time Spent
  const [timeSpentData] = useState<TimeSpentWeek[]>(
    Array.from({ length: 8 }, (_, index) => ({
      week: `W${index + 1}`,
      learnSpace: 0,
      assessment: 0,
      meetEling: 0,
      others: 0,
    }))
  );

  // Learning Plan Tasks
  const [learningPlanTasks, setLearningPlanTasks] = useState<LearningPlanTask[]>([]);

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
    classSkillFocus,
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
