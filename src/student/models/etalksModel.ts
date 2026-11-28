export type ETalksCategory =
  | 'all'
  | 'upcoming'
  | 'conversation-club'
  | 'academic-career'
  | 'recorded';

export interface ETalksSpeaker {
  name: string;
  role: string;
  avatar: string;
  affiliation: string;
}

export interface ETalksSessionItem {
  id: string;
  title: string;
  topic: string;
  category: 'conversation-club' | 'academic-career' | 'masterclass' | 'cultural-exchange';
  programTrack: 'SHINE' | 'GLORY' | 'TRIUMPH' | 'EXCLUSIVE' | 'ALL';
  dateLabel: string;
  timeLabel: string;
  durationMinutes: number;
  status: 'Live Now' | 'Upcoming' | 'Completed / Recorded';
  speakers: ETalksSpeaker[];
  thumbnail: string;
  enrolledSeats: number;
  maxCapacity: number;
  isRegistered?: boolean;
  meetingPlatform: string;
  meetingUrl?: string;
  recordingUrl?: string;
  summary: string;
  keyTakeaways: string[];
  materialsCount: number;
}

export interface TopicVoteItem {
  id: string;
  title: string;
  votes: number;
  percentage: number;
  hasVoted?: boolean;
}

export const initialETalksSessions: ETalksSessionItem[] = [
  {
    id: 'et-1',
    title: 'Breaking Speaking Anxiety: Natural Fluency & Conversation Tactics',
    topic: 'Everyday Fluency & Idiomatic English',
    category: 'conversation-club',
    programTrack: 'SHINE',
    dateLabel: 'Wednesday, Mar 26, 2025',
    timeLabel: '19:00 – 20:30 WIB',
    durationMinutes: 90,
    status: 'Live Now',
    speakers: [
      {
        name: 'Sarah Jenkins, M.Ed.',
        role: 'Native Speaking Coach',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        affiliation: 'Melbourne Language Hub',
      },
      {
        name: 'Bima Santoso, M.Pd.',
        role: 'Lead General English Tutor',
        avatar: '/image/avatar-tutor-1.png',
        affiliation: 'Universitas Sugeng Hartono',
      },
    ],
    thumbnail: '/image/video-campus-life.webp',
    enrolledSeats: 48,
    maxCapacity: 60,
    isRegistered: true,
    meetingPlatform: 'Zoom Meeting Room A',
    meetingUrl: 'https://zoom.us/j/elingway-etalks-01',
    summary:
      'Interactive spoken session focusing on spontaneous thought formulation, filler elimination, and engaging peer conversation practices.',
    keyTakeaways: [
      'Master 5 natural conversation starters for academic & social contexts.',
      'Techniques to overcome mid-sentence pauses without anxiety.',
      'Live breakout room pairing with feedback from coaches.',
    ],
    materialsCount: 2,
  },
  {
    id: 'et-2',
    title: 'Scholarship Interview Secrets: How to Stand Out for AAS & LPDP',
    topic: 'Academic Writing & Interview Oratory',
    category: 'academic-career',
    programTrack: 'GLORY',
    dateLabel: 'Friday, Mar 28, 2025',
    timeLabel: '15:30 – 17:00 WIB',
    durationMinutes: 90,
    status: 'Upcoming',
    speakers: [
      {
        name: 'Dr. Maya Lin, M.Hum.',
        role: 'Academic English Specialist',
        avatar: '/image/avatar-tutor-2.png',
        affiliation: 'Universitas Sugeng Hartono',
      },
      {
        name: 'David Reynolds, Ph.D.',
        role: 'AAS Alumnus & Research Reviewer',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        affiliation: 'Australian National University',
      },
    ],
    thumbnail: '/image/hero_laptop.webp',
    enrolledSeats: 35,
    maxCapacity: 50,
    isRegistered: false,
    meetingPlatform: 'Google Meet Eling Studio',
    meetingUrl: 'https://meet.google.com/elingway-glory-scholarship',
    summary:
      'Learn how to articulate your personal motivation letter, research trajectory, and oral interview answers with clarity and persuasive poise.',
    keyTakeaways: [
      'Structuring STAR method responses for behavioral interview questions.',
      'Common pitfalls Indonesian scholars make during oral defense.',
      'Sample transcript breakdown of successful LPDP candidates.',
    ],
    materialsCount: 3,
  },
  {
    id: 'et-3',
    title: 'TOEFL ITP Listening Speed Drills & Trap Identification',
    topic: 'Structure & Listening Diagnostic Tactics',
    category: 'masterclass',
    programTrack: 'TRIUMPH',
    dateLabel: 'Monday, Mar 31, 2025',
    timeLabel: '13:00 – 14:30 WIB',
    durationMinutes: 90,
    status: 'Upcoming',
    speakers: [
      {
        name: 'Alya Rahma, M.Hum.',
        role: 'Test Prep Strategist',
        avatar: '/image/avatar-alya.png',
        affiliation: 'Elingway Test Center',
      },
    ],
    thumbnail: '/image/toefl-campus.webp',
    enrolledSeats: 22,
    maxCapacity: 45,
    isRegistered: false,
    meetingPlatform: 'Zoom Meeting Room B',
    summary:
      'Intensive diagnostic audio drills to crack Part A short dialogs and identify distractor choices with 90%+ confidence.',
    keyTakeaways: [
      'Recognizing negative expressions and passive voice in spoken idioms.',
      'Sound-alike words traps and how to avoid them.',
      'Live speed test with real-time poll results.',
    ],
    materialsCount: 1,
  },
  {
    id: 'et-4',
    title: 'Global Career Pitching: Crafting an Impactful 60-Second Elevator Pitch',
    topic: 'Executive Communication & Cross-Cultural Fluency',
    category: 'academic-career',
    programTrack: 'EXCLUSIVE',
    dateLabel: 'Saturday, Apr 5, 2025',
    timeLabel: '10:00 – 11:30 WIB',
    durationMinutes: 90,
    status: 'Upcoming',
    speakers: [
      {
        name: 'Fajar Nugroho, M.A.',
        role: 'Corporate Communications Mentor',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        affiliation: 'Digital English Village Hub',
      },
    ],
    thumbnail: '/image/video-classes.png',
    enrolledSeats: 18,
    maxCapacity: 40,
    isRegistered: false,
    meetingPlatform: 'Village Live Stage',
    summary:
      'Formulate, practice, and refine your executive professional self-introduction for global networking, conference symposiums, and LinkedIn outreach.',
    keyTakeaways: [
      'The 3-act structure of a memorable professional elevator pitch.',
      'Body language and vocal projection on virtual webcam calls.',
      'Live pitch review with instant peer and coach feedback.',
    ],
    materialsCount: 2,
  },
  {
    id: 'et-5',
    title: 'Cultural Exchange: Surviving Your First Semester in the UK/Australia',
    topic: 'Campus Idioms, Slang & Student Life Survival',
    category: 'cultural-exchange',
    programTrack: 'ALL',
    dateLabel: 'Mar 18, 2025 (Recorded)',
    timeLabel: 'Stream On-Demand',
    durationMinutes: 75,
    status: 'Completed / Recorded',
    speakers: [
      {
        name: 'Emma Watson-Smith',
        role: 'International Student Advisor',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        affiliation: 'University of Leeds UK',
      },
    ],
    thumbnail: '/image/video-facilities.png',
    enrolledSeats: 92,
    maxCapacity: 100,
    isRegistered: true,
    meetingPlatform: 'Recorded Web Player',
    recordingUrl: 'https://cdn.elingway.id/etalks-replay-05.mp4',
    summary:
      'A candid, enjoyable walkthrough of everyday cultural nuances, supermarket survival, flat-sharing etiquette, and academic integrity abroad.',
    keyTakeaways: [
      'Understanding British and Australian casual slang vs classroom speech.',
      'How to email international professors respectfully and effectively.',
      'Navigating part-time student visa regulations.',
    ],
    materialsCount: 4,
  },
];

export const initialTopicVotes: TopicVoteItem[] = [
  {
    id: 'tv-1',
    title: 'Debating Skills & Rebuttal Techniques in English',
    votes: 142,
    percentage: 42,
    hasVoted: false,
  },
  {
    id: 'tv-2',
    title: 'How to Write Impactful Academic Abstracts in 200 Words',
    votes: 98,
    percentage: 29,
    hasVoted: false,
  },
  {
    id: 'tv-3',
    title: 'Idioms and Slang used in Modern Tech Companies & Startups',
    votes: 65,
    percentage: 19,
    hasVoted: false,
  },
  {
    id: 'tv-4',
    title: 'Mastering the British Accent: Received Pronunciation Basics',
    votes: 34,
    percentage: 10,
    hasVoted: false,
  },
];
