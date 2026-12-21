import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  Star,
  Gamepad2,
  Trophy,
  CheckCircle2,
  X,
  RotateCcw,
  Play,
  Sparkles,
} from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface GameQuestion {
  prompt: string;
  context?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface GameDefinition {
  key: string;
  number: number;
  title: string;
  shortDesc: string;
  thumbnail: string;
  skill: string;
  questions: GameQuestion[];
}

interface SavedGameScore {
  gameKey: string;
  bestScore: number;
  stars: number;
  attempts: number;
}

interface LeaderboardEntry {
  rank: number;
  studentName: string;
  isCurrentUser: boolean;
  totalPoints: number;
  avgScore: number;
  totalStars: number;
  gamesCompleted: number;
}

const UNIT3_GAMES: GameDefinition[] = [
  {
    key: 'unit3-listening-quest',
    number: 1,
    title: '1. Listening Quest',
    shortDesc: 'Understand key details from realistic campus facility dialogues.',
    thumbnail: '/image/game-listening.png',
    skill: 'Listening',
    questions: [
      {
        context: 'Audio Transcript: "Excuse me, does the digital language lab stay open after 5 PM?" — "Yes, on Tuesdays and Thursdays it closes at 8 PM, but on Fridays we close at 4:30 PM."',
        prompt: 'Until what time is the digital language lab open on Thursday?',
        options: ['4:30 PM', '5:00 PM', '8:00 PM', '9:00 PM'],
        correctIndex: 2,
        explanation: 'The staff member states it closes at 8 PM on Tuesdays and Thursdays.',
      },
      {
        context: 'Audio Transcript: "Before borrowing a quiet study room, please scan your student ID at the second-floor desk."',
        prompt: 'Where must students scan their ID card?',
        options: ['At the main gate', 'At the second-floor desk', 'Inside the cafeteria', 'Online only'],
        correctIndex: 1,
        explanation: 'The announcement specifically directs students to the second-floor desk.',
      },
      {
        context: 'Audio Transcript: "Our E-Talks speaking club meets every Wednesday in Room B-204 instead of the auditorium this week."',
        prompt: 'Where will E-Talks be held this Wednesday?',
        options: ['Main Auditorium', 'Room B-204', 'Library Basement', 'Online Zoom'],
        correctIndex: 1,
        explanation: 'The venue moved to Room B-204 for this week.',
      },
    ],
  },
  {
    key: 'unit3-reading-challenge',
    number: 2,
    title: '2. Reading Challenge',
    shortDesc: 'Read short campus passages and identify main ideas & inferences.',
    thumbnail: '/image/game-reading.png',
    skill: 'Reading',
    questions: [
      {
        context: 'Passage: "The University Learning Commons combines quiet research zones with collaborative booths so students can transition seamlessly from solo reading to group rehearsal."',
        prompt: 'What is the primary benefit of the Learning Commons?',
        options: [
          'It replaces all classroom lectures',
          'It supports both individual study and group teamwork',
          'It is reserved exclusively for faculty',
          'It only offers printed textbooks',
        ],
        correctIndex: 1,
        explanation: 'The passage highlights both quiet research zones and collaborative booths.',
      },
      {
        context: 'Passage: "Although attendance in peer-mentoring workshops is optional, learners who joined at least three sessions raised their speaking scores by an average of 18%."',
        prompt: 'What can be inferred about the peer-mentoring workshops?',
        options: [
          'They are mandatory for graduation',
          'They significantly help improve speaking performance',
          'They only focus on grammar worksheets',
          'Students must pay an extra fee to join',
        ],
        correctIndex: 1,
        explanation: 'Optional participants gained an average 18% improvement in speaking scores.',
      },
      {
        context: 'Passage: "To maintain a sustainable campus, single-use plastics have been phased out across all student lounges."',
        prompt: 'What does "phased out" most nearly mean here?',
        options: ['Gradually removed', 'Painted green', 'Increased in price', 'Moved upstairs'],
        correctIndex: 0,
        explanation: '"Phased out" means gradually discontinued or removed.',
      },
    ],
  },
  {
    key: 'unit3-grammar-match',
    number: 3,
    title: '3. Grammar Match',
    shortDesc: 'Select accurate sentence structures, tenses, and academic connectors.',
    thumbnail: '/image/game-grammar.png',
    skill: 'Grammar',
    questions: [
      {
        prompt: 'Choose the grammatically correct sentence:',
        options: [
          'The library is near to the student center.',
          'The library is near the student center.',
          'The library near is the student center.',
          'The library is nearly the student center.',
        ],
        correctIndex: 1,
        explanation: '"Near" is used directly as a preposition without "to".',
      },
      {
        prompt: 'By the end of this semester, Maria _____ twelve academic speaking sessions.',
        options: ['completes', 'completed', 'will have completed', 'is completing'],
        correctIndex: 2,
        explanation: '"By the end of + future time" pairs with Future Perfect ("will have completed").',
      },
      {
        prompt: 'Neither the coordinator nor the tutors _____ aware of the room change yet.',
        options: ['is', 'was', 'were', 'has been'],
        correctIndex: 2,
        explanation: 'With "neither...nor", the verb agrees with the closer subject ("tutors" → plural "were").',
      },
    ],
  },
  {
    key: 'unit3-vocabulary-game',
    number: 4,
    title: '4. Vocabulary Game',
    shortDesc: 'Match high-frequency campus and academic words with exact meanings.',
    thumbnail: '/image/game-vocab.png',
    skill: 'Vocabulary',
    questions: [
      {
        prompt: 'Which word best defines "a structured outline of course topics and deadlines"?',
        options: ['Transcript', 'Syllabus', 'Tuition', 'Dormitory'],
        correctIndex: 1,
        explanation: 'A syllabus outlines course topics, grading criteria, and schedules.',
      },
      {
        prompt: 'Choose the best synonym for "collaborate" in group assignments:',
        options: ['Compete', 'Work together', 'Postpone', 'Evaluate'],
        correctIndex: 1,
        explanation: '"Collaborate" means to work jointly with others toward a shared goal.',
      },
      {
        prompt: 'The professor gave _____ feedback that helped me fix my thesis immediately.',
        options: ['constructive', 'accidental', 'fragile', 'crowded'],
        correctIndex: 0,
        explanation: '"Constructive feedback" is helpful, specific, and actionable.',
      },
    ],
  },
  {
    key: 'unit3-real-life-scenario',
    number: 5,
    title: '5. Real-Life Scenario',
    shortDesc: 'Choose the most polite and effective English response on campus.',
    thumbnail: '/image/game-scenario.png',
    skill: 'Communication',
    questions: [
      {
        context: 'Scenario: You need to ask your lecturer for a brief meeting during office hours.',
        prompt: 'Which response is most polite and professional?',
        options: [
          'Hey, I need to talk to you right now.',
          'Excuse me, Dr. Lin, would you have ten minutes during office hours to review my draft?',
          'Can you fix my paper today?',
          'Tell me when you are free.',
        ],
        correctIndex: 1,
        explanation: 'Using "Excuse me", a formal title, and "would you have..." shows academic politeness.',
      },
      {
        context: 'Scenario: A teammate missed a deadline for your group presentation slides.',
        prompt: 'How should you address it constructively?',
        options: [
          'You ruined our entire grade!',
          'I noticed your section is still pending—how can we divide the remaining slides so we submit on time?',
          'Forget it, I will remove your name.',
          'Do not come to class tomorrow.',
        ],
        correctIndex: 1,
        explanation: 'Solution-oriented communication keeps teamwork productive and respectful.',
      },
      {
        context: 'Scenario: You did not catch a technical term during an English seminar.',
        prompt: 'What is the clearest way to ask for clarification?',
        options: [
          'What?',
          'I do not understand anything.',
          'Could you please clarify what you meant by "formative rubric"?',
          'Speak slower please!',
        ],
        correctIndex: 2,
        explanation: '"Could you please clarify..." is polite and pinpoints the exact term.',
      },
    ],
  },
];

export const GamifiedComprehensionView: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'todo' | 'completed'>('all');
  const [scoresMap, setScoresMap] = useState<Record<string, SavedGameScore>>({});
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  // Active playable game state
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [savingScore, setSavingScore] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await studentApi.getGamifiedStats();
      if (res?.success && res.data) {
        const nextMap: Record<string, SavedGameScore> = {};
        for (const s of res.data.scores || []) {
          nextMap[s.gameKey] = s;
        }
        setScoresMap(nextMap);
        setLeaderboard(Array.isArray(res.data.leaderboard) ? res.data.leaderboard : []);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const startGame = (game: GameDefinition) => {
    setActiveGame(game);
    setQIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setFinishedScore(null);
    setSaveNotice(null);
  };

  const handleNextOrFinish = async () => {
    if (!activeGame || selectedOpt === null) return;
    const isCorrect = selectedOpt === activeGame.questions[qIndex]!.correctIndex;
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);

    if (qIndex + 1 < activeGame.questions.length) {
      setCorrectCount(nextCorrect);
      setQIndex((prev) => prev + 1);
      setSelectedOpt(null);
      return;
    }

    const finalPct = Math.round((nextCorrect / activeGame.questions.length) * 100);
    setCorrectCount(nextCorrect);
    setFinishedScore(finalPct);
    setSavingScore(true);
    try {
      await studentApi.saveGamifiedScore({
        gameKey: activeGame.key,
        unitTitle: 'Unit 3: Campus Life',
        score: finalPct,
      });
      setSaveNotice('Score saved to your profile & leaderboard!');
      await loadStats();
    } catch {
      setSaveNotice('Score calculated locally (could not sync right now).');
    } finally {
      setSavingScore(false);
    }
  };

  const completedCount = UNIT3_GAMES.filter((g) => (scoresMap[g.key]?.bestScore ?? 0) > 0).length;
  const todoCount = UNIT3_GAMES.length - completedCount;

  const filteredGames = UNIT3_GAMES.filter((g) => {
    const done = (scoresMap[g.key]?.bestScore ?? 0) > 0;
    if (filter === 'completed') return done;
    if (filter === 'todo') return !done;
    return true;
  });

  const totalStars = Object.values(scoresMap).reduce((sum, s) => sum + (s.stars || 0), 0);

  return (
    <div className="space-y-4">
      {/* Gamified Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF4FF] via-[#E8F0FE] to-[#F3E8FF] rounded-2xl border border-indigo-100/70 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Gamified Comprehension
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Turn what you learn into real understanding through interactive challenges with live scores &amp; leaderboard.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/gamified-hero-art.png"
              alt="Gamified Comprehension"
              className="h-full object-contain drop-shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Academic English Readiness</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-indigo-600 font-bold">Gamified Comprehension</span>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: 5 Interactive Game Cards */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Unit 3
                </span>
                <h3 className="text-base font-extrabold text-slate-800">Campus Life</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete all 5 interactive challenges to earn up to 15 stars and climb the campus leaderboard.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-100 self-start sm:self-auto shrink-0">
              {([
                { key: 'all', label: `All (${UNIT3_GAMES.length})` },
                { key: 'todo', label: `To Do (${todoCount})` },
                { key: 'completed', label: `Completed (${completedCount})` },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    filter === tab.key
                      ? 'bg-white text-indigo-700 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGames.map((game) => {
              const saved = scoresMap[game.key];
              const isDone = (saved?.bestScore ?? 0) > 0;
              const stars = saved?.stars ?? 0;
              return (
                <div
                  key={game.key}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="h-32 bg-slate-100 relative overflow-hidden">
                      <img
                        src={game.thumbnail}
                        alt={game.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/90 text-indigo-700 shadow-2xs">
                        {game.skill}
                      </span>
                      {isDone && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {saved.bestScore}%
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <h4 className="text-sm font-extrabold text-slate-900">{game.title}</h4>
                      <p className="text-[11.5px] text-slate-500 leading-relaxed">{game.shortDesc}</p>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => startGame(game)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      <span>{isDone ? 'Replay' : 'Play Now'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 4 cols: Progress + Live Campus Leaderboard */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800">Your Progress in This Unit</h4>
              <span className="text-xs font-extrabold text-indigo-600">
                {completedCount}/{UNIT3_GAMES.length} Done
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${Math.round((completedCount / UNIT3_GAMES.length) * 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {totalStars} / 15 Stars Earned
              </span>
              <span>{todoCount} remaining</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Live Campus Leaderboard</span>
              </h4>
              <span className="text-[10px] font-bold text-slate-400">Unit 3</span>
            </div>

            {loadingStats ? (
              <p className="text-xs text-slate-400 py-4 text-center">Loading leaderboard...</p>
            ) : leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 text-center">
                No scores recorded yet. Complete your first challenge to appear on the leaderboard!
              </p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((row) => (
                  <div
                    key={`${row.rank}-${row.studentName}`}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${
                      row.isCurrentUser
                        ? 'bg-indigo-50/70 border-indigo-200 font-bold'
                        : 'bg-slate-50/70 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                          row.rank === 1
                            ? 'bg-amber-400 text-slate-900'
                            : row.rank === 2
                              ? 'bg-slate-300 text-slate-800'
                              : row.rank === 3
                                ? 'bg-amber-700/80 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {row.rank}
                      </span>
                      <div className="truncate">
                        <p className="text-slate-800 truncate">
                          {row.studentName} {row.isCurrentUser ? '(You)' : ''}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {row.gamesCompleted} game(s) · {row.totalStars} ★
                        </p>
                      </div>
                    </div>
                    <span className="font-black text-indigo-700 shrink-0">
                      {row.totalPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Playable Interactive Mini-Game Modal */}
      {activeGame && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveGame(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-indigo-50/60">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-extrabold text-slate-900">{activeGame.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                aria-label="Close game"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {finishedScore !== null ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                  <Trophy className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Challenge Complete
                  </p>
                  <p className="text-3xl font-black text-slate-900 mt-1">{finishedScore} / 100</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {correctCount} of {activeGame.questions.length} correct answers
                  </p>
                </div>
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3].map((n) => {
                    const earned = finishedScore >= 90 ? 3 : finishedScore >= 70 ? 2 : finishedScore >= 40 ? 1 : 0;
                    return (
                      <Star
                        key={n}
                        className={`w-6 h-6 ${n <= earned ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                      />
                    );
                  })}
                </div>
                {saveNotice && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {savingScore ? 'Saving score...' : saveNotice}
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => startGame(activeGame)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGame(null)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                  <span>
                    Question {qIndex + 1} of {activeGame.questions.length}
                  </span>
                  <span className="text-indigo-600">{activeGame.skill}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{ width: `${((qIndex + 1) / activeGame.questions.length) * 100}%` }}
                  />
                </div>

                {activeGame.questions[qIndex]!.context && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 italic leading-relaxed">
                    {activeGame.questions[qIndex]!.context}
                  </div>
                )}

                <p className="text-sm font-bold text-slate-900">
                  {activeGame.questions[qIndex]!.prompt}
                </p>

                <div className="space-y-2">
                  {activeGame.questions[qIndex]!.options.map((opt, idx) => {
                    const chosen = selectedOpt === idx;
                    const isRight = idx === activeGame.questions[qIndex]!.correctIndex;
                    const reveal = selectedOpt !== null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={reveal}
                        onClick={() => setSelectedOpt(idx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          reveal
                            ? isRight
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : chosen
                                ? 'bg-rose-50 border-rose-400 text-rose-900'
                                : 'bg-white border-slate-200 text-slate-400'
                            : 'bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOpt !== null && (
                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
                    <strong>Explanation:</strong> {activeGame.questions[qIndex]!.explanation}
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={selectedOpt === null}
                    onClick={() => void handleNextOrFinish()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    {qIndex + 1 < activeGame.questions.length ? 'Next Question →' : 'Finish & Save Score'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
