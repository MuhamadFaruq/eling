import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export type UnlockRuleType = 'complete_prev' | 'min_score_70' | 'min_2_stars' | 'unlocked';

export type GamifiedTemplateKey =
  | 'listening_quest'
  | 'reading_challenge'
  | 'grammar_match'
  | 'vocabulary_game'
  | 'real_life_scenario'
  | 'quick_quiz';

export type SmartBookTabKey = 'content' | 'key_points' | 'examples' | 'practice' | 'reflection';

export type SmartBookBlockType =
  | 'text'
  | 'callout'
  | 'flashcards'
  | 'accordion'
  | 'table'
  | 'image'
  | 'video'
  | 'audio'
  | 'vocab_popup'
  | 'inline_quiz';

export type GamifiedQuestionType =
  | 'multiple_choice'
  | 'matching'
  | 'word_order'
  | 'fill_blank';

export interface StudentBookAnnotation {
  id: string;
  chapterId: string;
  tab: SmartBookTabKey;
  blockId?: string;
  quote: string;
  note: string;
  color: 'yellow' | 'green' | 'sky' | 'pink';
  createdAt: string;
}

export interface UnitVocabItem {
  id: string;
  word: string;
  definition: string;
  example: string;
}

export interface WatchVideoItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnail: string;
  duration: string;
  isMain: boolean;
  subtitleLang: 'en' | 'en_id' | 'none';
  overview: string;
  keyTakeaways: string[];
  transcript: string;
}

export interface GamifiedQuestionItem {
  id: string;
  questionType?: GamifiedQuestionType;
  prompt: string;
  options: string[];
  answerIndex: number;
  feedback: string;
  pairs?: Array<{ left: string; right: string }>;
  sentence?: string;
  acceptedAnswers?: string[];
}

export interface GamifiedActivityItem {
  id: string;
  template: GamifiedTemplateKey;
  title: string;
  instruction: string;
  context?: string;
  audioUrl?: string;
  audioScript?: string;
  maxScore: number;
  star3MinScore: number;
  questions: GamifiedQuestionItem[];
}

export interface SmartBookBlock {
  id: string;
  type: SmartBookBlockType;
  format?: 'paragraph' | 'bullets' | 'numbered' | 'dialogue' | 'quote';
  calloutVariant?: 'tip' | 'grammar' | 'important' | 'culture';
  heading?: string;
  text?: string;
  mediaUrl?: string;
  caption?: string;
  vocabWord?: string;
  question?: string;
  options?: string[];
  answerIndex?: number;
  feedback?: string;
  cards?: Array<{ id: string; front: string; back: string; example?: string }>;
  items?: Array<{ id: string; title: string; content: string }>;
  headers?: string[];
  rows?: string[][];
}

export interface SmartBookChapter {
  id: string;
  number: string;
  title: string;
  tabs: Record<SmartBookTabKey, SmartBookBlock[]>;
}

export interface UnitAccessConfig {
  allowPdfExport: boolean;
  allowedClasses: string[];
}

export interface LearnSpaceUnitDto {
  id: string;
  institutionId: number;
  programCode: string;
  courseTitle: string;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: string;
  status: 'Draft' | 'In Review' | 'Published';
  unlockRule: UnlockRuleType;
  reviewNote?: string;
  accessConfig?: UnitAccessConfig;
  objectives: string[];
  vocabulary: UnitVocabItem[];
  watchVideos: WatchVideoItem[];
  gamifiedActivities: GamifiedActivityItem[];
  smartbookChapters: SmartBookChapter[];
  version: number;
  updatedBy: string;
  updatedAt: string;
}

export interface ChecklistCheckItem {
  key: string;
  mode: 'unit' | 'watch' | 'gamified' | 'smartbook';
  label: string;
  passed: boolean;
  detail: string;
}

export interface UnitChecklistResult {
  readyToPublish: boolean;
  passedCount: number;
  totalCount: number;
  items: ChecklistCheckItem[];
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw as T;
  if (typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function computeUnitChecklist(unit: {
  objectives: string[];
  vocabulary: UnitVocabItem[];
  watchVideos: WatchVideoItem[];
  gamifiedActivities: GamifiedActivityItem[];
  smartbookChapters: SmartBookChapter[];
}): UnitChecklistResult {
  const items: ChecklistCheckItem[] = [];

  const validObjectives = (unit.objectives || []).filter((o) => String(o || '').trim().length > 3);
  items.push({
    key: 'objectives',
    mode: 'unit',
    label: 'Learning Objectives Unit terisi',
    passed: validObjectives.length >= 2,
    detail:
      validObjectives.length >= 2
        ? `${validObjectives.length} learning objectives siap dipakai bersama.`
        : 'Minimal 2 learning objectives harus diisi di level Unit.',
  });

  const validVocab = (unit.vocabulary || []).filter(
    (v) => String(v?.word || '').trim() && String(v?.definition || '').trim()
  );
  items.push({
    key: 'vocabulary',
    mode: 'unit',
    label: 'Bank Kosakata Unit terisi',
    passed: validVocab.length >= 3,
    detail:
      validVocab.length >= 3
        ? `${validVocab.length} kosakata aktif untuk Transcript, Vocab Game, & SmartBook.`
        : 'Minimal 3 kosakata beserta definisinya wajib diisi.',
  });

  const videos = unit.watchVideos || [];
  const mainVideo = videos.find((v) => v.isMain) || videos[0];
  const hasMainVideo = Boolean(mainVideo && String(mainVideo.title || '').trim());
  items.push({
    key: 'watch_main',
    mode: 'watch',
    label: 'Watch & Explore: Video utama tersedia',
    passed: hasMainVideo,
    detail: hasMainVideo
      ? `Video utama "${mainVideo!.title}" (${videos.length} video total).`
      : 'Tambahkan minimal 1 video utama pada tab Watch & Explore.',
  });

  const missingTranscript = videos.filter((v) => String(v.transcript || '').trim().length < 20);
  items.push({
    key: 'watch_transcript',
    mode: 'watch',
    label: 'Watch & Explore: Transcript semua video terisi',
    passed: videos.length > 0 && missingTranscript.length === 0,
    detail:
      videos.length > 0 && missingTranscript.length === 0
        ? 'Seluruh video memiliki transcript untuk highlight kosakata.'
        : missingTranscript.length > 0
          ? `Transcript belum lengkap pada: ${missingTranscript.map((v) => v.title || 'Tanpa judul').join(', ')}.`
          : 'Belum ada transcript video.',
  });

  const acts = unit.gamifiedActivities || [];
  const brokenActs = acts.filter((a) => {
    if (!Array.isArray(a.questions) || a.questions.length === 0) return true;
    return a.questions.some((q) => {
      if (!String(q.prompt || '').trim() || !String(q.feedback || '').trim()) return true;
      const qType = q.questionType || 'multiple_choice';
      if (qType === 'matching') {
        return (
          !Array.isArray(q.pairs) ||
          q.pairs.filter((p) => String(p?.left || '').trim() && String(p?.right || '').trim()).length < 2
        );
      }
      if (qType === 'word_order') {
        return String(q.sentence || '').trim().split(/\s+/).filter(Boolean).length < 3;
      }
      if (qType === 'fill_blank') {
        const hasAccepted =
          Array.isArray(q.acceptedAnswers) &&
          q.acceptedAnswers.some((ans) => String(ans || '').trim().length > 0);
        const hasOptionFallback =
          Array.isArray(q.options) && Boolean(String(q.options[q.answerIndex] || '').trim());
        return !hasAccepted && !hasOptionFallback;
      }
      return (
        !Array.isArray(q.options) ||
        q.options.filter((o) => String(o || '').trim()).length < 2 ||
        q.answerIndex < 0 ||
        q.answerIndex >= q.options.length
      );
    });
  });
  items.push({
    key: 'gamified_complete',
    mode: 'gamified',
    label: 'Gamified: Kunci jawaban & feedback tiap aktivitas lengkap',
    passed: acts.length >= 1 && brokenActs.length === 0,
    detail:
      acts.length >= 1 && brokenActs.length === 0
        ? `${acts.length} aktivitas memiliki soal, kunci jawaban, dan feedback lengkap.`
        : acts.length === 0
          ? 'Tambahkan minimal 1 aktivitas pada Gamified Comprehension.'
          : `Lengkapi soal/kunci/feedback pada: ${brokenActs.map((a) => a.title).join(', ')}.`,
  });

  const chapters = unit.smartbookChapters || [];
  const emptyChapters = chapters.filter((ch) => {
    const contentBlocks = ch.tabs?.content || [];
    const reflectionBlocks = ch.tabs?.reflection || [];
    return contentBlocks.length === 0 || reflectionBlocks.length === 0;
  });
  items.push({
    key: 'smartbook_complete',
    mode: 'smartbook',
    label: 'SmartBook: Bab memiliki isi Content & Reflection',
    passed: chapters.length >= 1 && emptyChapters.length === 0,
    detail:
      chapters.length >= 1 && emptyChapters.length === 0
        ? `${chapters.length} bab SmartBook lengkap beserta tab Reflection.`
        : chapters.length === 0
          ? 'Tambahkan minimal 1 bab SmartBook.'
          : `Tab Content atau Reflection masih kosong pada bab: ${emptyChapters.map((c) => `${c.number} ${c.title}`.trim()).join(', ')}.`,
  });

  const passedCount = items.filter((i) => i.passed).length;
  return {
    readyToPublish: passedCount === items.length,
    passedCount,
    totalCount: items.length,
    items,
  };
}

export function buildSeedCampusLifeUnit() {
  const objectives = [
    'Identify common places and facilities on campus.',
    'Understand and use key vocabulary related to campus life.',
    'Use expressions to talk about daily activities and academic routines.',
    'Apply functional campus language in natural conversations.',
  ];

  const vocabulary: UnitVocabItem[] = [
    {
      id: 'voc-1',
      word: 'facility',
      definition: 'A place, room, or equipment provided on campus for a specific purpose.',
      example: 'The digital language lab is my favorite campus facility.',
    },
    {
      id: 'voc-2',
      word: 'schedule',
      definition: 'A planned timetable of classes, study sessions, and daily activities.',
      example: 'What classes are on your schedule this Tuesday?',
    },
    {
      id: 'voc-3',
      word: 'dormitory',
      definition: 'A university residence building where students live on or near campus.',
      example: 'She walks from the student dormitory to the library every morning.',
    },
    {
      id: 'voc-4',
      word: 'extracurricular',
      definition: 'Student clubs or activities pursued alongside regular academic courses.',
      example: 'Joining an extracurricular English club builds speaking confidence.',
    },
    {
      id: 'voc-5',
      word: 'lecture',
      definition: 'An educational talk or formal class session delivered by a professor.',
      example: 'Our academic writing lecture starts at nine o’clock sharp.',
    },
    {
      id: 'voc-6',
      word: 'assignment',
      definition: 'A piece of academic work or project given to students as part of a course.',
      example: 'Let’s finish our group assignment in the Learning Commons.',
    },
  ];

  const watchVideos: WatchVideoItem[] = [
    {
      id: 'vid-main-1',
      title: 'Campus Life in English',
      videoUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      thumbnail: '/image/video-campus-life.webp',
      duration: '12:34',
      isMain: true,
      subtitleLang: 'en_id',
      overview:
        'Follow Alya and Dimas on their first week at university as they navigate key campus places, compare class timetables, and invite classmates to join study groups.',
      keyTakeaways: [
        'Use "What classes do you have today?" to ask naturally about a classmate’s schedule.',
        'Core campus facilities include the library, digital lab, Learning Commons, and student dormitory.',
        'Extracurricular clubs help you practice real-world English outside formal lectures.',
      ],
      transcript:
        '[00:12] Alya: Hi Dimas! I am still new here. Could you tell me where the main library facility is?\n[00:21] Dimas: Sure! It is right next to the Learning Commons. What does your schedule look like today?\n[00:32] Alya: I have an English lecture at nine, then a group assignment to finish before heading back to the dormitory.\n[00:46] Dimas: Nice! After class, let’s check out the extracurricular speaking club together.',
    },
    {
      id: 'vid-sup-2',
      title: 'Asking About Schedules & Routines',
      videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
      thumbnail: '/image/video-campus-life.webp',
      duration: '06:45',
      isMain: false,
      subtitleLang: 'en',
      overview:
        'Learn polite expressions for asking peers and academic staff about lecture times, room changes, and deadlines.',
      keyTakeaways: [
        'Use present simple ("starts at", "meets on") when describing recurring weekly schedules.',
        'Pair time prepositions accurately: at 9 AM, on Wednesday, in Room B-204.',
      ],
      transcript:
        '[00:08] Student: Excuse me, does the morning lecture start at 8:30 or 9:00 on Thursdays?\n[00:16] Tutor: According to the updated schedule, it starts at 9:00 AM, and your assignment is due on Friday.',
    },
  ];

  const gamifiedActivities: GamifiedActivityItem[] = [
    {
      id: 'act-1',
      template: 'listening_quest',
      title: 'Listening Quest: Campus Dialogue',
      instruction: 'Putar audio dialog kampus, lalu pilih detail informasi yang tepat.',
      context:
        'Listen carefully to the student and staff conversation at the Digital Language Lab desk.',
      audioScript:
        'Student: Excuse me, does the digital language facility stay open after five P M? Staff: Yes, on Tuesdays and Thursdays it closes at eight P M, and on Fridays at four thirty P M. Student: Great! After our morning lecture, my friend Dimas and I will also visit the extracurricular speaking club.',
      maxScore: 100,
      star3MinScore: 90,
      questions: [
        {
          id: 'q-1',
          questionType: 'multiple_choice',
          prompt: 'Until what time is the digital language facility open on Thursday?',
          options: ['4:30 PM', '5:00 PM', '8:00 PM', '9:00 PM'],
          answerIndex: 2,
          feedback: 'Correct! On Tuesdays and Thursdays the facility stays open until 8:00 PM.',
        },
        {
          id: 'q-2',
          questionType: 'fill_blank',
          prompt: 'Complete the expression from the audio: "After our morning ___, we will visit the speaking club."',
          options: ['lecture'],
          answerIndex: 0,
          acceptedAnswers: ['lecture'],
          feedback: 'Spot on! "Morning lecture" is the scheduled academic talk mentioned in the audio.',
        },
      ],
    },
    {
      id: 'act-2',
      template: 'reading_challenge',
      title: 'Reading Challenge: Learning Commons',
      instruction: 'Read the short campus notice and identify the main idea.',
      context:
        'Notice: "The University Learning Commons combines quiet research zones with collaborative booths so students can transition seamlessly from solo reading to group assignment work."',
      maxScore: 100,
      star3MinScore: 90,
      questions: [
        {
          id: 'q-3',
          prompt: 'What is the main advantage of the Learning Commons?',
          options: [
            'It replaces all university lectures',
            'It supports both quiet individual study and group collaboration',
            'It is open only to faculty members',
            'It serves cafeteria meals all night',
          ],
          answerIndex: 1,
          feedback: 'Great reading! It provides both quiet zones and collaborative booths.',
        },
      ],
    },
    {
      id: 'act-3',
      template: 'grammar_match',
      title: 'Grammar Match: Prepositions & Sentence Builder',
      instruction: 'Pasangkan preposisi waktu/tempat yang tepat dan susun kalimat bahasa Inggris kampus.',
      maxScore: 100,
      star3MinScore: 90,
      questions: [
        {
          id: 'q-4',
          questionType: 'matching',
          prompt: 'Match each campus phrase with its accurate preposition usage:',
          options: ['at 9:00 AM', 'on Wednesday'],
          answerIndex: 0,
          pairs: [
            { left: 'The lecture starts', right: 'at 9:00 AM' },
            { left: 'Our club meets', right: 'on Thursdays' },
            { left: 'Study booths are', right: 'in the Learning Commons' },
            { left: 'The library sits', right: 'next to the dormitory' },
          ],
          feedback: 'Use "at" for clock times, "on" for days, "in" for enclosed spaces, and "next to" for adjacency.',
        },
        {
          id: 'q-4b',
          questionType: 'word_order',
          prompt: 'Arrange the words into a polite campus direction question:',
          options: ['Could you tell me where the main library is?'],
          answerIndex: 0,
          sentence: 'Could you tell me where the main library is?',
          feedback: 'Indirect questions keep normal subject-verb order ("where the main library is").',
        },
      ],
    },
    {
      id: 'act-4',
      template: 'vocabulary_game',
      title: 'Vocabulary Game: Campus Keywords',
      instruction: 'Pasangkan kosakata dari Unit Vocabulary Bank dan lengkapi kalimat konteks.',
      maxScore: 100,
      star3MinScore: 90,
      questions: [
        {
          id: 'q-5',
          questionType: 'matching',
          prompt: 'Match each campus vocabulary word to its meaning:',
          options: ['dormitory', 'extracurricular'],
          answerIndex: 0,
          pairs: [
            { left: 'facility', right: 'Place or equipment for a purpose' },
            { left: 'dormitory', right: 'Student residence on campus' },
            { left: 'extracurricular', right: 'Clubs outside regular courses' },
            { left: 'schedule', right: 'Planned weekly class timetable' },
          ],
          feedback: 'Great work mastering all four core campus vocabulary items!',
        },
        {
          id: 'q-5b',
          questionType: 'fill_blank',
          prompt: 'Type the missing vocabulary word: "Let us finish our group ___ in the Learning Commons."',
          options: ['assignment'],
          answerIndex: 0,
          acceptedAnswers: ['assignment', 'assignments'],
          feedback: 'Yes! An assignment is an academic project or task given as part of a course.',
        },
      ],
    },
    {
      id: 'act-5',
      template: 'real_life_scenario',
      title: 'Real-Life Scenario: Booking a Study Room',
      instruction: 'Pick the most polite and natural English response on campus.',
      context: 'Scenario: You arrive at the library desk to reserve a collaborative booth for your group assignment.',
      maxScore: 100,
      star3MinScore: 90,
      questions: [
        {
          id: 'q-6',
          prompt: 'What is the best expression to say to the librarian?',
          options: [
            'Give me a room right now.',
            'Could we reserve a study booth for four students from 2 to 4 PM, please?',
            'Where room study group?',
            'I want table fast.',
          ],
          answerIndex: 1,
          feedback: 'Excellent polite request using "Could we reserve..." with clear time details.',
        },
      ],
    },
  ];

  const smartbookChapters: SmartBookChapter[] = [
    {
      id: 'ch-3-1',
      number: '3.1',
      title: 'Exploring Campus Life',
      tabs: {
        content: [
          {
            id: 'b-1',
            type: 'text',
            heading: 'Welcome to University Campus Life',
            text: 'Starting university opens an exciting routine filled with lectures, modern study spaces, and diverse student communities. Knowing how to describe places and ask for directions helps you settle in quickly.',
          },
          {
            id: 'b-2',
            type: 'image',
            mediaUrl: '/image/video-campus-life.webp',
            caption: 'Students collaborating in the campus Learning Commons between morning lectures.',
          },
          {
            id: 'b-3',
            type: 'callout',
            calloutVariant: 'grammar',
            heading: 'Grammar Focus: Prepositions of Place & Time on Campus',
            text: 'Use **at** for exact clock times (*at 9:00 AM*), **on** for days (*on Tuesday*), and **in** for rooms or buildings (*in the Learning Commons*). Avoid saying "near to", simply say **near the dormitory**.',
          },
          {
            id: 'b-3b',
            type: 'table',
            heading: 'Common Campus Zones & Functions',
            headers: ['Campus Place', 'Main Purpose', 'Useful Expression'],
            rows: [
              ['Learning Commons', 'Group assignments & quiet study', 'Could we book a booth for 2 PM?'],
              ['Registrar Office', 'Course schedule & transcripts', 'Where can I update my class schedule?'],
              ['Student Dormitory', 'On-campus student housing', 'I walk from the dormitory to my lecture.'],
            ],
          },
          {
            id: 'b-3c',
            type: 'vocab_popup',
            vocabWord: 'facility',
            text: 'Click the highlighted keyword to review its definition from the shared Unit Vocabulary Bank.',
          },
        ],
        key_points: [
          {
            id: 'b-4',
            type: 'text',
            format: 'bullets',
            heading: 'Essential Takeaways',
            text: 'Always mention landmarks ("next to the library", "across from the auditorium") when giving campus directions.\nCheck your weekly schedule every Sunday evening to plan study blocks.\nJoin at least one extracurricular club to practice spoken English naturally.',
          },
          {
            id: 'b-4b',
            type: 'flashcards',
            heading: 'Interactive Flip Cards: Campus Vocabulary',
            cards: [
              {
                id: 'fc-1',
                front: 'facility',
                back: 'A place, room, or equipment provided on campus for a specific purpose.',
                example: 'The digital language lab is my favorite campus facility.',
              },
              {
                id: 'fc-2',
                front: 'extracurricular',
                back: 'Student clubs or activities pursued alongside regular academic courses.',
                example: 'Joining an extracurricular speaking club builds fluency.',
              },
              {
                id: 'fc-3',
                front: 'dormitory',
                back: 'A university residence building where students live on or near campus.',
                example: 'The dormitory is a five-minute walk from the lecture hall.',
              },
            ],
          },
        ],
        examples: [
          {
            id: 'b-5',
            type: 'text',
            format: 'dialogue',
            heading: 'Model Campus Dialogue',
            text: 'Alya: Where do you usually work on your group assignment?\nDimas: We book a booth at the Learning Commons right after our morning lecture.\nAlya: Could I join your study group this Thursday?',
          },
          {
            id: 'b-5b',
            type: 'accordion',
            heading: 'Situational Q&A: Navigating Your First Week',
            items: [
              {
                id: 'acc-1',
                title: 'How do I ask a professor politely about an assignment deadline?',
                content: 'Say: "Excuse me, Professor. Could I confirm whether our written assignment is due this Friday at 5 PM?"',
              },
              {
                id: 'acc-2',
                title: 'How do I ask a stranger for directions to a lecture room?',
                content: 'Say: "Excuse me, could you tell me how to get to Room B-204 in the Science Building?"',
              },
            ],
          },
        ],
        practice: [
          {
            id: 'b-6',
            type: 'inline_quiz',
            question: 'Which campus place is a residence building where university students live?',
            options: ['Auditorium', 'Dormitory', 'Laboratory', 'Registrar'],
            answerIndex: 1,
            feedback: 'Correct! A dormitory is a student residence building on or near campus.',
          },
        ],
        reflection: [
          {
            id: 'b-7',
            type: 'text',
            heading: 'Self-Reflection Prompt',
            text: 'Think about your own campus or workplace: which 3 facilities do you visit most often, and how would you describe your Monday schedule in 3 English sentences?',
          },
        ],
      },
    },
    {
      id: 'ch-3-2',
      number: '3.2',
      title: 'Useful Expressions & Functional Language',
      tabs: {
        content: [
          {
            id: 'b-8',
            type: 'text',
            heading: 'Asking About Schedules & Joining Clubs',
            text: 'Polite openers such as "Excuse me, could you tell me..." and "What time does our lecture begin?" make everyday campus interactions smooth and confident.',
          },
          {
            id: 'b-9',
            type: 'vocab_popup',
            vocabWord: 'extracurricular',
            text: 'Tap this keyword to review how extracurricular clubs support English fluency.',
          },
        ],
        key_points: [
          {
            id: 'b-10',
            type: 'text',
            heading: 'Polite Openers',
            text: '• "Could you point me toward..."\n• "Do you happen to know when the lab closes?"\n• "Would you like to join our study group?"',
          },
        ],
        examples: [
          {
            id: 'b-11',
            type: 'text',
            heading: 'Inviting a Classmate',
            text: '"Hey Rina, I am heading to the extracurricular speaking club at 4 PM. Would you like to come along?"',
          },
        ],
        practice: [
          {
            id: 'b-12',
            type: 'inline_quiz',
            question: 'Choose the best question to ask a classmate about their timetable:',
            options: [
              'What classes are on your schedule today?',
              'How many schedule you are?',
              'Where your timetable go?',
              'Why class clock now?',
            ],
            answerIndex: 0,
            feedback: 'Well done! "What classes are on your schedule today?" is natural and accurate.',
          },
        ],
        reflection: [
          {
            id: 'b-13',
            type: 'text',
            heading: 'Speaking Check',
            text: 'Practice saying two polite questions aloud to invite a classmate to review an assignment together.',
          },
        ],
      },
    },
  ];

  return {
    objectives,
    vocabulary,
    watchVideos,
    gamifiedActivities,
    smartbookChapters,
  };
}

let initializedPromise: Promise<void> | null = null;

export async function ensureLearnSpaceUnitTables(): Promise<void> {
  if (initializedPromise) return initializedPromise;
  initializedPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS learnspace_units (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        program_code VARCHAR(50) NOT NULL DEFAULT 'SHINE',
        course_title VARCHAR(255) NOT NULL DEFAULT 'Academic English Readiness',
        unit_number INT NOT NULL DEFAULT 1,
        unit_title VARCHAR(255) NOT NULL,
        cefr_level VARCHAR(100) NOT NULL DEFAULT 'Elementary – Pre-Intermediate',
        status ENUM('Draft', 'In Review', 'Published') NOT NULL DEFAULT 'Draft',
        unlock_rule ENUM('complete_prev', 'min_score_70', 'min_2_stars', 'unlocked') NOT NULL DEFAULT 'complete_prev',
        review_note TEXT NULL,
        access_json TEXT NULL,
        objectives_json LONGTEXT,
        vocabulary_json LONGTEXT,
        watch_json LONGTEXT,
        gamified_json LONGTEXT,
        smartbook_json LONGTEXT,
        version INT NOT NULL DEFAULT 1,
        updated_by VARCHAR(150) DEFAULT 'Super Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_lsu_inst_prog (institution_id, program_code, status)
      ) ENGINE=InnoDB
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS learnspace_unit_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        unit_id INT NOT NULL,
        student_email VARCHAR(255) NOT NULL,
        watch_completed TINYINT(1) NOT NULL DEFAULT 0,
        watch_videos_json TEXT,
        gamified_completed TINYINT(1) NOT NULL DEFAULT 0,
        gamified_score INT NOT NULL DEFAULT 0,
        gamified_stars INT NOT NULL DEFAULT 0,
        activity_scores_json TEXT,
        smartbook_completed TINYINT(1) NOT NULL DEFAULT 0,
        bookmarks_json TEXT,
        vocab_clicks_json TEXT,
        annotations_json LONGTEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_lsu_prog (unit_id, student_email),
        INDEX idx_lsup_inst (institution_id, unit_id)
      ) ENGINE=InnoDB
    `);

    await pool
      .query(
        "ALTER TABLE learnspace_units MODIFY COLUMN status ENUM('Draft', 'In Review', 'Published') NOT NULL DEFAULT 'Draft'"
      )
      .catch(() => {});
    await pool
      .query('ALTER TABLE learnspace_units ADD COLUMN review_note TEXT NULL')
      .catch(() => {});
    await pool
      .query('ALTER TABLE learnspace_units ADD COLUMN access_json TEXT NULL')
      .catch(() => {});
    await pool
      .query('ALTER TABLE learnspace_unit_progress ADD COLUMN annotations_json LONGTEXT NULL')
      .catch(() => {});
    await pool
      .query('ALTER TABLE learnspace_unit_progress ADD COLUMN read_chapters_json TEXT NULL')
      .catch(() => {});
    await pool
      .query('ALTER TABLE learnspace_unit_progress ADD COLUMN reflections_json LONGTEXT NULL')
      .catch(() => {});

    const [cntRows]: any = await pool.query('SELECT COUNT(*) AS cnt FROM learnspace_units');
    if (Number(cntRows?.[0]?.cnt || 0) === 0) {
      const seed = buildSeedCampusLifeUnit();
      await pool.query(
        `INSERT INTO learnspace_units
          (institution_id, program_code, course_title, unit_number, unit_title, cefr_level, status, unlock_rule,
           objectives_json, vocabulary_json, watch_json, gamified_json, smartbook_json, version, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, 'Published', 'complete_prev', ?, ?, ?, ?, ?, 1, 'Super Admin')`,
        [
          1,
          'SHINE',
          'Academic English Readiness',
          3,
          'Campus Life',
          'Elementary – Pre-Intermediate',
          JSON.stringify(seed.objectives),
          JSON.stringify(seed.vocabulary),
          JSON.stringify(seed.watchVideos),
          JSON.stringify(seed.gamifiedActivities),
          JSON.stringify(seed.smartbookChapters),
        ]
      );
    } else {
      const [v1Rows]: any = await pool
        .query(
          `SELECT id, smartbook_json FROM learnspace_units
           WHERE unit_number = 3 AND unit_title = 'Campus Life' AND version = 1 AND updated_by = 'Super Admin'
           LIMIT 1`
        )
        .catch(() => [[]]);
      if (v1Rows?.[0] && !String(v1Rows[0].smartbook_json || '').includes('"flashcards"')) {
        const seed = buildSeedCampusLifeUnit();
        await pool
          .query(
            `UPDATE learnspace_units
             SET gamified_json = ?, smartbook_json = ?
             WHERE id = ?`,
            [
              JSON.stringify(seed.gamifiedActivities),
              JSON.stringify(seed.smartbookChapters),
              v1Rows[0].id,
            ]
          )
          .catch(() => {});
      }
    }
  })().catch((err) => {
    initializedPromise = null;
    throw err;
  });

  return initializedPromise;
}

function mapUnitRow(row: any): LearnSpaceUnitDto {
  const rawAccess = parseJson<Partial<UnitAccessConfig>>(row.access_json, {});
  const accessConfig: UnitAccessConfig = {
    allowPdfExport: rawAccess.allowPdfExport !== false,
    allowedClasses: Array.isArray(rawAccess.allowedClasses)
      ? rawAccess.allowedClasses.map((c) => String(c).trim()).filter(Boolean)
      : [],
  };
  const status: 'Draft' | 'In Review' | 'Published' =
    row.status === 'Published'
      ? 'Published'
      : row.status === 'In Review'
        ? 'In Review'
        : 'Draft';

  return {
    id: String(row.id),
    institutionId: Number(row.institution_id || 1),
    programCode: String(row.program_code || 'SHINE'),
    courseTitle: String(row.course_title || 'Academic English Readiness'),
    unitNumber: Number(row.unit_number || 1),
    unitTitle: String(row.unit_title || 'Untitled Unit'),
    cefrLevel: String(row.cefr_level || 'Elementary – Pre-Intermediate'),
    status,
    unlockRule: (['complete_prev', 'min_score_70', 'min_2_stars', 'unlocked'].includes(
      String(row.unlock_rule)
    )
      ? row.unlock_rule
      : 'complete_prev') as UnlockRuleType,
    reviewNote: row.review_note ? String(row.review_note) : undefined,
    accessConfig,
    objectives: parseJson<string[]>(row.objectives_json, []),
    vocabulary: parseJson<UnitVocabItem[]>(row.vocabulary_json, []),
    watchVideos: parseJson<WatchVideoItem[]>(row.watch_json, []),
    gamifiedActivities: parseJson<GamifiedActivityItem[]>(row.gamified_json, []),
    smartbookChapters: parseJson<SmartBookChapter[]>(row.smartbook_json, []),
    version: Number(row.version || 1),
    updatedBy: String(row.updated_by || 'Super Admin'),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function computeModeLocks(
  unlockRule: UnlockRuleType,
  progress: {
    watchCompleted: boolean;
    gamifiedCompleted: boolean;
    gamifiedScore: number;
    gamifiedStars: number;
    smartbookCompleted: boolean;
  }
) {
  if (unlockRule === 'unlocked') {
    return {
      watchLocked: false,
      gamifiedLocked: false,
      smartbookLocked: false,
      assessmentLocked: false,
      gamifiedLockReason: '',
      smartbookLockReason: '',
      assessmentLockReason: '',
    };
  }

  const gamifiedLocked = !progress.watchCompleted;
  const gamifiedLockReason = gamifiedLocked
    ? 'Selesaikan mode 1 (Watch & Explore) terlebih dahulu untuk membuka Gamified Comprehension.'
    : '';

  let smartbookLocked = false;
  let smartbookLockReason = '';
  if (!progress.gamifiedCompleted) {
    smartbookLocked = true;
    smartbookLockReason = 'Selesaikan aktivitas Gamified Comprehension terlebih dahulu untuk membuka SmartBook.';
  } else if (unlockRule === 'min_score_70' && progress.gamifiedScore < 70) {
    smartbookLocked = true;
    smartbookLockReason = `Skor rata-rata Gamified Anda (${progress.gamifiedScore}) belum mencapai syarat minimum 70.`;
  } else if (unlockRule === 'min_2_stars' && progress.gamifiedStars < 2) {
    smartbookLocked = true;
    smartbookLockReason = `Raih minimal 2 bintang di Gamified Comprehension untuk membuka SmartBook.`;
  }

  const assessmentLocked = smartbookLocked || !progress.smartbookCompleted;
  const assessmentLockReason = assessmentLocked
    ? 'Selesaikan bacaan & latihan SmartBook untuk membuka Assessment Tasks penutup unit.'
    : '';

  return {
    watchLocked: false,
    gamifiedLocked,
    smartbookLocked,
    assessmentLocked,
    gamifiedLockReason,
    smartbookLockReason,
    assessmentLockReason,
  };
}

export const learnspaceUnitService = {
  async getCatalogMeta(institutionId: number) {
    await ensureLearnSpaceUnitTables();
    const [[progRows], [courseRows], [instRows], [classRows]]: any = await Promise.all([
      pool
        .query(
          `SELECT code, name FROM programs
           WHERE COALESCE(institution_id, 1) = ? OR COALESCE(institution_id, 1) = 1
           ORDER BY id ASC`,
          [institutionId]
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT title, program FROM courses
           WHERE COALESCE(institution_id, 1) = ? OR COALESCE(institution_id, 1) = 1
           ORDER BY id DESC LIMIT 50`,
          [institutionId]
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, name, code FROM institutions
           ORDER BY id ASC LIMIT 100`
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT name, program FROM classes
           WHERE COALESCE(institution_id, 1) = ?
           ORDER BY name ASC LIMIT 100`,
          [institutionId]
        )
        .catch(() => [[]]),
    ]);

    const progMap = new Map<string, string>();
    for (const r of progRows || []) {
      const code = String(r.code || '').trim().toUpperCase();
      if (code && !progMap.has(code)) {
        progMap.set(code, String(r.name || code));
      }
    }
    if (progMap.size === 0) {
      for (const fallback of ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE']) {
        progMap.set(fallback, `${fallback} Program`);
      }
    }

    const courseSet = new Set<string>();
    const courses: Array<{ title: string; program: string }> = [];
    for (const c of courseRows || []) {
      const title = String(c.title || '').trim();
      if (title && !courseSet.has(title.toLowerCase())) {
        courseSet.add(title.toLowerCase());
        courses.push({ title, program: String(c.program || '') });
      }
    }

    const classSet = new Set<string>();
    const classes: Array<{ name: string; program: string }> = [];
    for (const cls of classRows || []) {
      const name = String(cls.name || '').trim();
      if (name && !classSet.has(name.toLowerCase())) {
        classSet.add(name.toLowerCase());
        classes.push({ name, program: String(cls.program || '') });
      }
    }

    return {
      programs: Array.from(progMap.entries()).map(([code, name]) => ({ code, name })),
      courses,
      institutions: (instRows || []).map((inst: any) => ({
        id: Number(inst.id),
        name: String(inst.name || `Institution #${inst.id}`),
        code: String(inst.code || ''),
      })),
      classes,
    };
  },

  async listUnits(filters: {
    institutionId: number;
    programCode?: string;
    status?: 'Draft' | 'In Review' | 'Published';
    includeGlobalFallback?: boolean;
  }): Promise<Array<LearnSpaceUnitDto & { checklist: UnitChecklistResult }>> {
    await ensureLearnSpaceUnitTables();
    const params: any[] = [];
    const where: string[] = [];

    if (filters.includeGlobalFallback) {
      where.push('(institution_id = ? OR institution_id = 1)');
      params.push(filters.institutionId);
    } else {
      where.push('institution_id = ?');
      params.push(filters.institutionId);
    }

    if (filters.programCode && filters.programCode !== 'ALL') {
      where.push('UPPER(program_code) = UPPER(?)');
      params.push(filters.programCode);
    }
    if (filters.status) {
      where.push('status = ?');
      params.push(filters.status);
    }

    const [rows]: any = await pool.query(
      `SELECT * FROM learnspace_units
       WHERE ${where.join(' AND ')}
       ORDER BY unit_number ASC, id DESC`,
      params
    );

    return (rows || []).map((r: any) => {
      const dto = mapUnitRow(r);
      return {
        ...dto,
        checklist: computeUnitChecklist(dto),
      };
    });
  },

  async getUnitById(id: number, institutionId: number) {
    await ensureLearnSpaceUnitTables();
    const [rows]: any = await pool.query(
      'SELECT * FROM learnspace_units WHERE id = ? AND (institution_id = ? OR institution_id = 1) LIMIT 1',
      [id, institutionId]
    );
    if (!rows || rows.length === 0) {
      throw ApiError.notFound('Unit LearnSpace tidak ditemukan.');
    }
    const dto = mapUnitRow(rows[0]);
    return { ...dto, checklist: computeUnitChecklist(dto) };
  },

  async createUnit(payload: any, institutionId: number, actorName: string) {
    await ensureLearnSpaceUnitTables();
    const seed = payload?.useTemplate ? buildSeedCampusLifeUnit() : null;
    const programCode = String(payload?.programCode || 'SHINE').trim().toUpperCase().slice(0, 50);
    const courseTitle = String(payload?.courseTitle || 'Academic English Readiness').trim().slice(0, 255);
    const unitNumber = Math.max(1, Math.min(50, Number(payload?.unitNumber) || 1));
    const unitTitle = String(payload?.unitTitle || 'New LearnSpace Unit').trim().slice(0, 255);
    const cefrLevel = String(payload?.cefrLevel || 'Elementary – Pre-Intermediate').trim().slice(0, 100);
    const unlockRule: UnlockRuleType = ['complete_prev', 'min_score_70', 'min_2_stars', 'unlocked'].includes(
      String(payload?.unlockRule)
    )
      ? payload.unlockRule
      : 'complete_prev';

    const objectives = Array.isArray(payload?.objectives)
      ? payload.objectives
      : seed?.objectives || ['Understand core unit concepts and expressions.'];
    const vocabulary = Array.isArray(payload?.vocabulary)
      ? payload.vocabulary
      : seed?.vocabulary || [];
    const watchVideos = Array.isArray(payload?.watchVideos)
      ? payload.watchVideos
      : seed?.watchVideos || [
          {
            id: `vid-${Date.now()}`,
            title: `${unitTitle} — Main Video`,
            videoUrl: '',
            thumbnail: '/image/video-campus-life.webp',
            duration: '08:00',
            isMain: true,
            subtitleLang: 'en',
            overview: '',
            keyTakeaways: [],
            transcript: '',
          },
        ];
    const gamifiedActivities = Array.isArray(payload?.gamifiedActivities)
      ? payload.gamifiedActivities
      : seed?.gamifiedActivities || [];
    const smartbookChapters = Array.isArray(payload?.smartbookChapters)
      ? payload.smartbookChapters
      : seed?.smartbookChapters || [
          {
            id: `ch-${Date.now()}`,
            number: `${unitNumber}.1`,
            title: `Introduction to ${unitTitle}`,
            tabs: {
              content: [],
              key_points: [],
              examples: [],
              practice: [],
              reflection: [],
            },
          },
        ];

    const accessConfig: UnitAccessConfig = {
      allowPdfExport: payload?.accessConfig?.allowPdfExport !== false,
      allowedClasses: Array.isArray(payload?.accessConfig?.allowedClasses)
        ? payload.accessConfig.allowedClasses.map((c: any) => String(c).trim()).filter(Boolean)
        : [],
    };

    const [ins]: any = await pool.query(
      `INSERT INTO learnspace_units
        (institution_id, program_code, course_title, unit_number, unit_title, cefr_level, status, unlock_rule,
         review_note, access_json, objectives_json, vocabulary_json, watch_json, gamified_json, smartbook_json, version, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, 'Draft', ?, NULL, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        institutionId,
        programCode,
        courseTitle,
        unitNumber,
        unitTitle,
        cefrLevel,
        unlockRule,
        JSON.stringify(accessConfig),
        JSON.stringify(objectives),
        JSON.stringify(vocabulary),
        JSON.stringify(watchVideos),
        JSON.stringify(gamifiedActivities),
        JSON.stringify(smartbookChapters),
        actorName,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'LEARNSPACE_UNIT',
      details: `Created LearnSpace Unit ${unitNumber}: ${unitTitle} (${programCode})`,
      userName: actorName,
      institutionId,
    });

    return this.getUnitById(Number(ins.insertId), institutionId);
  },

  async updateUnit(
    id: number,
    payload: any,
    institutionId: number,
    actorName: string,
    isSuperadmin = false
  ): Promise<LearnSpaceUnitDto & { checklist: UnitChecklistResult }> {
    await ensureLearnSpaceUnitTables();
    const existing = await this.getUnitById(id, institutionId);

    // Multi-tenant isolation: if a non-superadmin edits a global template unit from institution 1,
    // fork a campus-owned copy instead of overwriting institution 1's global unit.
    if (!isSuperadmin && existing.institutionId !== institutionId) {
      const forked = await this.createUnit(
        {
          programCode: payload?.programCode ?? existing.programCode,
          courseTitle: payload?.courseTitle ?? existing.courseTitle,
          unitNumber: payload?.unitNumber ?? existing.unitNumber,
          unitTitle: payload?.unitTitle ?? existing.unitTitle,
          cefrLevel: payload?.cefrLevel ?? existing.cefrLevel,
          unlockRule: payload?.unlockRule ?? existing.unlockRule,
          objectives: payload?.objectives ?? existing.objectives,
          vocabulary: payload?.vocabulary ?? existing.vocabulary,
          watchVideos: payload?.watchVideos ?? existing.watchVideos,
          gamifiedActivities: payload?.gamifiedActivities ?? existing.gamifiedActivities,
          smartbookChapters: payload?.smartbookChapters ?? existing.smartbookChapters,
        },
        institutionId,
        actorName
      );
      if (payload?.status === 'Published') {
        return this.updateUnit(Number(forked.id), { status: 'Published' }, institutionId, actorName, false);
      }
      return forked;
    }

    const nextProgram = payload?.programCode !== undefined
      ? String(payload.programCode).trim().toUpperCase().slice(0, 50)
      : existing.programCode;
    const nextCourse = payload?.courseTitle !== undefined
      ? String(payload.courseTitle).trim().slice(0, 255)
      : existing.courseTitle;
    const nextNum = payload?.unitNumber !== undefined
      ? Math.max(1, Math.min(50, Number(payload.unitNumber) || 1))
      : existing.unitNumber;
    const nextTitle = payload?.unitTitle !== undefined
      ? String(payload.unitTitle).trim().slice(0, 255)
      : existing.unitTitle;
    const nextLevel = payload?.cefrLevel !== undefined
      ? String(payload.cefrLevel).trim().slice(0, 100)
      : existing.cefrLevel;
    const nextUnlock: UnlockRuleType =
      payload?.unlockRule && ['complete_prev', 'min_score_70', 'min_2_stars', 'unlocked'].includes(payload.unlockRule)
        ? payload.unlockRule
        : existing.unlockRule;

    const nextObjectives = Array.isArray(payload?.objectives) ? payload.objectives : existing.objectives;
    const nextVocab = Array.isArray(payload?.vocabulary) ? payload.vocabulary : existing.vocabulary;
    const nextWatch = Array.isArray(payload?.watchVideos) ? payload.watchVideos : existing.watchVideos;
    const nextGamified = Array.isArray(payload?.gamifiedActivities)
      ? payload.gamifiedActivities
      : existing.gamifiedActivities;
    const nextSmartbook = Array.isArray(payload?.smartbookChapters)
      ? payload.smartbookChapters
      : existing.smartbookChapters;

    const nextAccessConfig: UnitAccessConfig = payload?.accessConfig
      ? {
          allowPdfExport: payload.accessConfig.allowPdfExport !== false,
          allowedClasses: Array.isArray(payload.accessConfig.allowedClasses)
            ? payload.accessConfig.allowedClasses.map((c: any) => String(c).trim()).filter(Boolean)
            : [],
        }
      : existing.accessConfig || { allowPdfExport: true, allowedClasses: [] };

    let nextStatus: 'Draft' | 'In Review' | 'Published' = existing.status;
    let nextReviewNote: string | null = existing.reviewNote || null;

    if (payload?.status === 'Draft') {
      nextStatus = 'Draft';
      if (payload?.reviewNote !== undefined) {
        nextReviewNote = String(payload.reviewNote || '').trim() || null;
      }
    } else if (payload?.status === 'In Review') {
      nextStatus = 'In Review';
      nextReviewNote = payload?.reviewNote !== undefined
        ? String(payload.reviewNote || '').trim() || null
        : null;
    } else if (payload?.status === 'Published') {
      const check = computeUnitChecklist({
        objectives: nextObjectives,
        vocabulary: nextVocab,
        watchVideos: nextWatch,
        gamifiedActivities: nextGamified,
        smartbookChapters: nextSmartbook,
      });
      if (!check.readyToPublish) {
        const missing = check.items
          .filter((i) => !i.passed)
          .map((i) => i.label)
          .join('; ');
        throw ApiError.badRequest(`Unit belum lolos checklist Publish: ${missing}`);
      }
      nextStatus = 'Published';
      nextReviewNote = null;
    } else if (payload?.reviewNote !== undefined) {
      nextReviewNote = String(payload.reviewNote || '').trim() || null;
    }

    await pool.query(
      `UPDATE learnspace_units
       SET program_code = ?, course_title = ?, unit_number = ?, unit_title = ?, cefr_level = ?,
           status = ?, unlock_rule = ?, review_note = ?, access_json = ?, objectives_json = ?, vocabulary_json = ?, watch_json = ?,
           gamified_json = ?, smartbook_json = ?, version = version + 1, updated_by = ?
       WHERE id = ?`,
      [
        nextProgram,
        nextCourse,
        nextNum,
        nextTitle,
        nextLevel,
        nextStatus,
        nextUnlock,
        nextReviewNote,
        JSON.stringify(nextAccessConfig),
        JSON.stringify(nextObjectives),
        JSON.stringify(nextVocab),
        JSON.stringify(nextWatch),
        JSON.stringify(nextGamified),
        JSON.stringify(nextSmartbook),
        actorName,
        id,
      ]
    );

    if (payload?.status === 'Published' && existing.status !== 'Published') {
      await auditService.record({
        action: 'UPDATE',
        resource: 'LEARNSPACE_UNIT',
        details: `Published LearnSpace Unit ${nextNum}: ${nextTitle} (${nextProgram})`,
        userName: actorName,
        institutionId,
      });
    }

    return this.getUnitById(id, institutionId);
  },

  async duplicateUnit(id: number, institutionId: number, actorName: string) {
    const src = await this.getUnitById(id, institutionId);
    return this.createUnit(
      {
        programCode: src.programCode,
        courseTitle: src.courseTitle,
        unitNumber: src.unitNumber + 1,
        unitTitle: `${src.unitTitle} (Copy)`,
        cefrLevel: src.cefrLevel,
        unlockRule: src.unlockRule,
        objectives: src.objectives,
        vocabulary: src.vocabulary,
        watchVideos: src.watchVideos,
        gamifiedActivities: src.gamifiedActivities,
        smartbookChapters: src.smartbookChapters,
      },
      institutionId,
      actorName
    );
  },

  async deleteUnit(id: number, institutionId: number, actorName: string, isSuperadmin = false) {
    await ensureLearnSpaceUnitTables();
    const existing = await this.getUnitById(id, institutionId);
    if (!isSuperadmin && existing.institutionId !== institutionId) {
      throw ApiError.forbidden('Unit global tidak dapat dihapus oleh Admin institusi lain.');
    }
    await pool.query('DELETE FROM learnspace_unit_progress WHERE unit_id = ?', [id]);
    await pool.query('DELETE FROM learnspace_units WHERE id = ?', [id]);
    await auditService.record({
      action: 'DELETE',
      resource: 'LEARNSPACE_UNIT',
      details: `Deleted LearnSpace Unit ${existing.unitNumber}: ${existing.unitTitle}`,
      userName: actorName,
      institutionId,
    });
    return { id: String(id) };
  },

  async getStudentUnits(
    studentEmail: string,
    institutionId: number,
    programCode?: string,
    callerRole = 'student'
  ) {
    let units = await this.listUnits({
      institutionId,
      programCode,
      status: 'Published',
      includeGlobalFallback: true,
    });

    // Dynamic program scoping for students based on their enrolled/approved programs
    if (callerRole === 'student' && !programCode && units.length > 0) {
      const [[learnerRows], [spRows], [payRows]]: any = await Promise.all([
        pool
          .query(
            'SELECT program FROM learners WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ?',
            [studentEmail, institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            'SELECT program_code FROM student_programs WHERE LOWER(student_email) = LOWER(?) AND COALESCE(institution_id, 1) = ?',
            [studentEmail, institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            "SELECT program_code FROM program_payments WHERE LOWER(student_email) = LOWER(?) AND COALESCE(institution_id, 1) = ? AND status = 'Approved'",
            [studentEmail, institutionId]
          )
          .catch(() => [[]]),
      ]);

      const enrolledCodes = new Set<string>();
      for (const r of learnerRows || []) {
        const token = String(r.program || '').trim().split(/\s+/)[0]?.toUpperCase();
        if (token) enrolledCodes.add(token);
      }
      for (const r of spRows || []) {
        const token = String(r.program_code || '').trim().toUpperCase();
        if (token) enrolledCodes.add(token);
      }
      for (const r of payRows || []) {
        const token = String(r.program_code || '').trim().toUpperCase();
        if (token) enrolledCodes.add(token);
      }

      if (enrolledCodes.size > 0) {
        const scoped = units.filter((u) => enrolledCodes.has(u.programCode.toUpperCase()));
        if (scoped.length > 0) {
          units = scoped;
        }
      }

      const studentClasses = new Set<string>();
      for (const r of learnerRows || []) {
        const cls = String(r.class_name || '').trim().toLowerCase();
        if (cls) studentClasses.add(cls);
      }
      units = units.filter((u) => {
        const allowed = u.accessConfig?.allowedClasses || [];
        if (allowed.length === 0) return true;
        if (studentClasses.size === 0) return false;
        return allowed.some((c) => studentClasses.has(c.trim().toLowerCase()));
      });
    }

    if (units.length === 0) return [];

    const unitIds = units.map((u) => Number(u.id));
    const [progRows]: any = await pool.query(
      `SELECT * FROM learnspace_unit_progress
       WHERE student_email = ? AND unit_id IN (?)`,
      [studentEmail, unitIds]
    );
    const progMap = new Map<number, any>();
    for (const r of progRows || []) {
      progMap.set(Number(r.unit_id), r);
    }

    return units.map((u) => {
      const p = progMap.get(Number(u.id));
      const activityScores = parseJson<Record<string, { score: number; stars: number; attempts: number }>>(
        p?.activity_scores_json,
        {}
      );
      const watchedIds = parseJson<string[]>(p?.watch_videos_json, []);
      const bookmarks = parseJson<string[]>(p?.bookmarks_json, []);
      const annotations = parseJson<StudentBookAnnotation[]>(p?.annotations_json, []);
      const readChapterIds = parseJson<string[]>(p?.read_chapters_json, []);
      const reflectionAnswers = parseJson<Record<string, string>>(p?.reflections_json, {});

      const progress = {
        watchCompleted: Boolean(p?.watch_completed),
        watchedVideoIds: watchedIds,
        gamifiedCompleted: Boolean(p?.gamified_completed),
        gamifiedScore: Number(p?.gamified_score || 0),
        gamifiedStars: Number(p?.gamified_stars || 0),
        activityScores,
        smartbookCompleted: Boolean(p?.smartbook_completed),
        bookmarkedChapterIds: bookmarks,
        readChapterIds,
        reflectionAnswers,
        annotations,
      };
      const locks = computeModeLocks(u.unlockRule, progress);
      return {
        ...u,
        progress,
        locks,
      };
    });
  },

  async saveStudentProgress(
    unitId: number,
    studentEmail: string,
    institutionId: number,
    patch: {
      watchCompleted?: boolean;
      watchedVideoId?: string;
      activityResult?: { activityId: string; score: number };
      smartbookCompleted?: boolean;
      toggleBookmarkChapterId?: string;
      vocabWordClicked?: string;
      addAnnotation?: {
        chapterId: string;
        tab: SmartBookTabKey;
        blockId?: string;
        quote: string;
        note: string;
        color: 'yellow' | 'green' | 'sky' | 'pink';
      };
      updateAnnotation?: {
        id: string;
        note: string;
        color?: 'yellow' | 'green' | 'sky' | 'pink';
      };
      deleteAnnotationId?: string;
      markChapterReadId?: string;
      saveReflection?: {
        chapterId: string;
        answer: string;
      };
    }
  ) {
    const unit = await this.getUnitById(unitId, institutionId);
    const [rows]: any = await pool.query(
      'SELECT * FROM learnspace_unit_progress WHERE unit_id = ? AND student_email = ? LIMIT 1',
      [unitId, studentEmail]
    );
    const cur = rows?.[0];

    const watchedSet = new Set<string>(parseJson<string[]>(cur?.watch_videos_json, []));
    if (patch.watchedVideoId) watchedSet.add(String(patch.watchedVideoId));

    let watchCompleted = Boolean(cur?.watch_completed) || Boolean(patch.watchCompleted);
    if (unit.watchVideos.length > 0 && watchedSet.size >= unit.watchVideos.length) {
      watchCompleted = true;
    }

    const activityScores = parseJson<Record<string, { score: number; stars: number; attempts: number }>>(
      cur?.activity_scores_json,
      {}
    );
    if (patch.activityResult?.activityId) {
      const actId = String(patch.activityResult.activityId);
      const rawScore = Math.max(0, Math.min(100, Math.round(Number(patch.activityResult.score) || 0)));
      const matchedAct = unit.gamifiedActivities.find((a) => a.id === actId);
      const star3Threshold = Number(matchedAct?.star3MinScore || 90);
      const stars = rawScore >= star3Threshold ? 3 : rawScore >= 70 ? 2 : rawScore >= 40 ? 1 : 0;
      const prev = activityScores[actId];
      activityScores[actId] = {
        score: Math.max(prev?.score || 0, rawScore),
        stars: Math.max(prev?.stars || 0, stars),
        attempts: (prev?.attempts || 0) + 1,
      };
    }

    const totalActs = Math.max(1, unit.gamifiedActivities.length);
    const completedActsCount = unit.gamifiedActivities.filter((a) => Boolean(activityScores[a.id])).length;
    const gamifiedCompleted =
      Boolean(cur?.gamified_completed) ||
      (unit.gamifiedActivities.length > 0 && completedActsCount >= unit.gamifiedActivities.length);

    const scoreValues = Object.values(activityScores);
    const gamifiedScore =
      scoreValues.length > 0
        ? Math.round(scoreValues.reduce((s, v) => s + v.score, 0) / totalActs)
        : Number(cur?.gamified_score || 0);
    const gamifiedStars =
      scoreValues.length > 0
        ? Math.round(scoreValues.reduce((s, v) => s + v.stars, 0) / totalActs)
        : Number(cur?.gamified_stars || 0);

    const smartbookReadSet = new Set<string>(parseJson<string[]>(cur?.read_chapters_json, []));
    if (patch.markChapterReadId) {
      smartbookReadSet.add(String(patch.markChapterReadId));
    }
    if (patch.smartbookCompleted) {
      for (const ch of unit.smartbookChapters) {
        smartbookReadSet.add(String(ch.id));
      }
    }
    const smartbookCompleted =
      Boolean(cur?.smartbook_completed) ||
      Boolean(patch.smartbookCompleted) ||
      (unit.smartbookChapters.length > 0 && smartbookReadSet.size >= unit.smartbookChapters.length);

    const reflectionAnswers = parseJson<Record<string, string>>(cur?.reflections_json, {});
    if (patch.saveReflection?.chapterId) {
      reflectionAnswers[String(patch.saveReflection.chapterId)] = String(
        patch.saveReflection.answer ?? ''
      )
        .trim()
        .slice(0, 3000);
    }

    const bookmarkSet = new Set<string>(parseJson<string[]>(cur?.bookmarks_json, []));
    if (patch.toggleBookmarkChapterId) {
      const chId = String(patch.toggleBookmarkChapterId);
      if (bookmarkSet.has(chId)) bookmarkSet.delete(chId);
      else bookmarkSet.add(chId);
    }

    const vocabClicks = parseJson<Record<string, number>>(cur?.vocab_clicks_json, {});
    if (patch.vocabWordClicked) {
      const w = String(patch.vocabWordClicked).toLowerCase();
      vocabClicks[w] = (vocabClicks[w] || 0) + 1;
    }

    let annotations = parseJson<StudentBookAnnotation[]>(cur?.annotations_json, []);
    if (patch.addAnnotation && String(patch.addAnnotation.quote || '').trim()) {
      const color = ['yellow', 'green', 'sky', 'pink'].includes(patch.addAnnotation.color)
        ? patch.addAnnotation.color
        : 'yellow';
      annotations = [
        {
          id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          chapterId: String(patch.addAnnotation.chapterId || ''),
          tab: patch.addAnnotation.tab || 'content',
          blockId: patch.addAnnotation.blockId ? String(patch.addAnnotation.blockId) : undefined,
          quote: String(patch.addAnnotation.quote).trim().slice(0, 600),
          note: String(patch.addAnnotation.note || '').trim().slice(0, 1000),
          color,
          createdAt: new Date().toISOString(),
        },
        ...annotations,
      ].slice(0, 200);
    }
    if (patch.updateAnnotation?.id) {
      annotations = annotations.map((a) =>
        a.id === patch.updateAnnotation!.id
          ? {
              ...a,
              note: String(patch.updateAnnotation!.note ?? a.note).trim().slice(0, 1000),
              color:
                patch.updateAnnotation!.color &&
                ['yellow', 'green', 'sky', 'pink'].includes(patch.updateAnnotation!.color)
                  ? patch.updateAnnotation!.color
                  : a.color,
            }
          : a
      );
    }
    if (patch.deleteAnnotationId) {
      annotations = annotations.filter((a) => a.id !== patch.deleteAnnotationId);
    }

    await pool.query(
      `INSERT INTO learnspace_unit_progress
        (institution_id, unit_id, student_email, watch_completed, watch_videos_json,
         gamified_completed, gamified_score, gamified_stars, activity_scores_json,
         smartbook_completed, bookmarks_json, vocab_clicks_json, annotations_json,
         read_chapters_json, reflections_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         watch_completed = VALUES(watch_completed),
         watch_videos_json = VALUES(watch_videos_json),
         gamified_completed = VALUES(gamified_completed),
         gamified_score = VALUES(gamified_score),
         gamified_stars = VALUES(gamified_stars),
         activity_scores_json = VALUES(activity_scores_json),
         smartbook_completed = VALUES(smartbook_completed),
         bookmarks_json = VALUES(bookmarks_json),
         vocab_clicks_json = VALUES(vocab_clicks_json),
         annotations_json = VALUES(annotations_json),
         read_chapters_json = VALUES(read_chapters_json),
         reflections_json = VALUES(reflections_json)`,
      [
        institutionId,
        unitId,
        studentEmail,
        watchCompleted ? 1 : 0,
        JSON.stringify(Array.from(watchedSet)),
        gamifiedCompleted ? 1 : 0,
        gamifiedScore,
        gamifiedStars,
        JSON.stringify(activityScores),
        smartbookCompleted ? 1 : 0,
        JSON.stringify(Array.from(bookmarkSet)),
        JSON.stringify(vocabClicks),
        JSON.stringify(annotations),
        JSON.stringify(Array.from(smartbookReadSet)),
        JSON.stringify(reflectionAnswers),
      ]
    );

    if (patch.activityResult?.activityId && gamifiedScore > 0) {
      const quizKey = `LearnSpace Unit ${unit.unitNumber}: ${unit.unitTitle}`.slice(0, 100);
      await pool
        .query(
          `INSERT INTO student_quiz_attempts (student_email, quiz_key, score, attempts_used, institution_id)
           VALUES (?, ?, ?, 1, ?)
           ON DUPLICATE KEY UPDATE
             score = GREATEST(COALESCE(score, 0), VALUES(score)),
             attempts_used = COALESCE(attempts_used, 0) + 1`,
          [studentEmail, quizKey, gamifiedScore, institutionId]
        )
        .catch(() => {});
    }

    const progress = {
      watchCompleted,
      watchedVideoIds: Array.from(watchedSet),
      gamifiedCompleted,
      gamifiedScore,
      gamifiedStars,
      activityScores,
      smartbookCompleted,
      bookmarkedChapterIds: Array.from(bookmarkSet),
      readChapterIds: Array.from(smartbookReadSet),
      reflectionAnswers,
      annotations,
    };
    return {
      progress,
      locks: computeModeLocks(unit.unlockRule, progress),
    };
  },

  async getAnalytics(institutionId: number, unitId?: number) {
    await ensureLearnSpaceUnitTables();
    const units = await this.listUnits({ institutionId, includeGlobalFallback: true });
    const targetUnit = (unitId ? units.find((u) => Number(u.id) === unitId) : null) || units[0] || null;
    if (!targetUnit) {
      return {
        unit: null,
        activeLearners: 0,
        watchCompletionPct: 0,
        gamifiedCompletionPct: 0,
        smartbookCompletionPct: 0,
        avgGamifiedScore: 0,
        activityBreakdown: [],
        topVocabLookups: [],
        adminReviewAlerts: [],
        leaderboard: [],
      };
    }

    const [rows]: any = await pool.query(
      'SELECT p.*, u.name AS student_name FROM learnspace_unit_progress p LEFT JOIN users u ON LOWER(u.email) = LOWER(p.student_email) WHERE p.unit_id = ?',
      [Number(targetUnit.id)]
    );

    const total = rows?.length || 0;
    const watchDone = (rows || []).filter((r: any) => Number(r.watch_completed) === 1).length;
    const gameDone = (rows || []).filter((r: any) => Number(r.gamified_completed) === 1).length;
    const bookDone = (rows || []).filter((r: any) => Number(r.smartbook_completed) === 1).length;

    const actTotals = new Map<string, { title: string; template: string; sum: number; count: number }>();
    for (const a of targetUnit.gamifiedActivities) {
      actTotals.set(a.id, { title: a.title, template: a.template, sum: 0, count: 0 });
    }

    const vocabTotals = new Map<string, number>();
    const chapterLabelMap = new Map<string, string>();
    for (const ch of targetUnit.smartbookChapters) {
      chapterLabelMap.set(ch.id, `${ch.number} ${ch.title}`.trim());
    }
    const reflections: Array<{
      studentName: string;
      studentEmail: string;
      chapterId: string;
      chapterLabel: string;
      answer: string;
      updatedAt: string;
    }> = [];

    for (const r of rows || []) {
      const scores = parseJson<Record<string, { score: number }>>(r.activity_scores_json, {});
      for (const [actId, val] of Object.entries(scores)) {
        const entry = actTotals.get(actId);
        if (entry && typeof val?.score === 'number') {
          entry.sum += val.score;
          entry.count += 1;
        }
      }
      const clicks = parseJson<Record<string, number>>(r.vocab_clicks_json, {});
      for (const [word, cnt] of Object.entries(clicks)) {
        vocabTotals.set(word, (vocabTotals.get(word) || 0) + Number(cnt || 0));
      }
      const refMap = parseJson<Record<string, string>>(r.reflections_json, {});
      for (const [chapterId, answer] of Object.entries(refMap)) {
        const text = String(answer || '').trim();
        if (text) {
          reflections.push({
            studentName: r.student_name || String(r.student_email || '').split('@')[0],
            studentEmail: String(r.student_email || ''),
            chapterId,
            chapterLabel: chapterLabelMap.get(chapterId) || chapterId,
            answer: text,
            updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
          });
        }
      }
    }

    const activityBreakdown = Array.from(actTotals.entries()).map(([id, info]) => ({
      id,
      title: info.title,
      template: info.template,
      attempts: info.count,
      avgScore: info.count > 0 ? Math.round(info.sum / info.count) : 0,
    }));

    const topVocabLookups = Array.from(vocabTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([word, clicks]) => ({ word, clicks }));

    const adminReviewAlerts: string[] = [];
    for (const act of activityBreakdown) {
      if (act.attempts > 0 && act.avgScore < 70) {
        adminReviewAlerts.push(
          `${act.title} memiliki rata-rata skor rendah (${act.avgScore}/100) — tinjau redaksi instruksi atau soal.`
        );
      }
    }
    if (topVocabLookups.length > 0) {
      adminReviewAlerts.push(
        `Kosakata paling sering dibuka mahasiswa: ${topVocabLookups.map((v) => `${v.word} (${v.clicks}x)`).join(', ')}.`
      );
    }
    if (total > 0 && bookDone < watchDone) {
      adminReviewAlerts.push(
        `Penyelesaian SmartBook (${Math.round((bookDone / total) * 100)}%) lebih rendah dibanding Watch & Explore (${Math.round((watchDone / total) * 100)}%).`
      );
    }

    const leaderboard = (rows || [])
      .map((r: any) => ({
        studentEmail: r.student_email,
        studentName: r.student_name || r.student_email.split('@')[0],
        score: Number(r.gamified_score || 0),
        stars: Number(r.gamified_stars || 0),
      }))
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 5);

    return {
      unit: {
        id: targetUnit.id,
        unitNumber: targetUnit.unitNumber,
        unitTitle: targetUnit.unitTitle,
        courseTitle: targetUnit.courseTitle,
        programCode: targetUnit.programCode,
      },
      activeLearners: total,
      watchCompletionPct: total > 0 ? Math.round((watchDone / total) * 100) : 0,
      gamifiedCompletionPct: total > 0 ? Math.round((gameDone / total) * 100) : 0,
      smartbookCompletionPct: total > 0 ? Math.round((bookDone / total) * 100) : 0,
      avgGamifiedScore:
        total > 0
          ? Math.round(
              (rows || []).reduce((acc: number, r: any) => acc + Number(r.gamified_score || 0), 0) / total
            )
          : 0,
      activityBreakdown,
      topVocabLookups,
      adminReviewAlerts,
      leaderboard,
      reflections,
    };
  },
};
