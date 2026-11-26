export type LearnSpaceTab = 'watch-explore' | 'gamified' | 'smartbook';

export interface VideoItem {
  id: number;
  title: string;
  description: string;
  duration: string;
  status: 'completed' | 'playing' | 'locked';
  thumbnail: string;
}

export interface UnitInfo {
  unitNumber: number;
  unitName: string;
  courseName: string;
  programBadge: string;
}

export interface AboutVideoDetails {
  title: string;
  description: string;
  duration: string;
  level: string;
  learningGoals: string[];
  keyTakeaways: string[];
  transcriptLines: { speaker: string; text: string; time: string }[];
}

export const defaultUnitInfo: UnitInfo = {
  unitNumber: 3,
  unitName: 'Campus Life',
  courseName: 'Academic English Readiness',
  programBadge: 'USH Program',
};

export const defaultAboutVideo: AboutVideoDetails = {
  title: 'About This Video',
  description:
    'In this video, you will learn useful vocabulary, expressions, and conversations related to campus life. You will see how students talk about their classes, extracurricular activities, facilities, and daily routines.',
  duration: '12:34',
  level: 'Elementary - Pre-Intermediate',
  learningGoals: [
    'Understand common expressions about campus life',
    'Identify key vocabulary in context',
    'Use expressions in simple conversations',
  ],
  keyTakeaways: [
    'Common greetings and small talk used between college students',
    'Vocabulary for university facilities (registrar, library, lecture halls)',
    'Polite asking for directions and schedule verification',
  ],
  transcriptLines: [
    { speaker: 'Alya', text: 'Hi! Excuse me, could you tell me where the Central Library is located?', time: '01:15' },
    { speaker: 'Budi', text: 'Sure! Just walk past the main lawn, it will be the tall brick building on your left.', time: '01:28' },
    { speaker: 'Alya', text: 'Thank you so much! Are you also heading to the English readiness class?', time: '01:45' },
    { speaker: 'Budi', text: 'Yes, that starts at 10:00 in Auditorium B!', time: '02:00' },
  ],
};

export const defaultMoreVideos: VideoItem[] = [
  {
    id: 1,
    title: 'Talking about Classes',
    description: 'Useful expressions for discussing your classes and schedule.',
    duration: '10:18',
    status: 'completed',
    thumbnail: '/image/video-classes.png',
  },
  {
    id: 2,
    title: 'Campus Facilities',
    description: 'Explore common facilities on campus and how to talk about them.',
    duration: '08:45',
    status: 'playing',
    thumbnail: '/image/video-facilities.png',
  },
  {
    id: 3,
    title: 'Extracurricular Activities',
    description: 'Learn vocabulary and expressions for campus activities.',
    duration: '11:20',
    status: 'locked',
    thumbnail: '/image/video-extra.png',
  },
  {
    id: 4,
    title: 'Daily Life on Campus',
    description: 'Understand and use expressions for daily routines and social life.',
    duration: '09:32',
    status: 'locked',
    thumbnail: '/image/video-daily.png',
  },
];
