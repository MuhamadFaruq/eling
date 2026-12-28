import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { studentApi } from '../services/studentApi';
import {
  Radio,
  Calendar,
  Clock,
  Users,
  Video,
  Play,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Download,
  Search,
  MessageSquare,
  ThumbsUp,
  X,
  Send,
  Award,
  Globe,
} from 'lucide-react';
import {
  ETalksCategory,
  ETalksSessionItem,
  TopicVoteItem,
  initialETalksSessions,
  initialTopicVotes,
} from '../models/etalksModel';

export const StudentETalksView: React.FC = () => {
  const [sessions, setSessions] = useState<ETalksSessionItem[]>(initialETalksSessions);
  const [activeCategory, setActiveCategory] = useState<ETalksCategory>('all');
  const [programFilter, setProgramFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicVotes, setTopicVotes] = useState<TopicVoteItem[]>(initialTopicVotes);
  const [activeModalSession, setActiveModalSession] = useState<ETalksSessionItem | null>(null);
  const currentStudentName = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('elingway_auth_user') : null;
      const parsed = raw ? JSON.parse(raw) : null;
      return String(parsed?.name || '').trim() || 'Student';
    } catch {
      return 'Student';
    }
  })();
  const [chatMessages, setChatMessages] = useState<
    { sender: string; text: string; time: string; isMe?: boolean }[]
  >([
    { sender: 'ETalks Host (Tutor)', text: 'Welcome everyone to today’s ETalks session! Feel free to ask questions anytime.', time: '19:02' },
  ]);
  const [inputChat, setInputChat] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [etalksCount, setEtalksCount] = useState<number>(0);
  const [oselScore, setOselScore] = useState<number | null>(null);

  useEffect(() => {
    studentApi
      .getEtalksActivity()
      .then((res) => {
        if (res?.success && res.data) {
          setEtalksCount(Number(res.data.etalksCount || 0));
          if (res.data.profile && typeof res.data.profile.oselScore === 'number') {
            setOselScore(res.data.profile.oselScore);
          }
        }
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const trackEtalksActivity = useCallback(
    async (
      sessionId: string,
      sessionTitle: string,
      actionType: 'join' | 'register' | 'chat' | 'vote' | 'attend',
      note?: string,
      successPrefix?: string
    ) => {
      try {
        const res = await studentApi.recordEtalksActivity({
          sessionId,
          sessionTitle,
          actionType,
          note,
        });
        if (res?.success && res.data) {
          const nextCount = Number(res.data.etalksCount || 0);
          const nextOsel =
            res.data.profile && typeof res.data.profile.oselScore === 'number'
              ? res.data.profile.oselScore
              : null;
          setEtalksCount(nextCount);
          if (nextOsel !== null) setOselScore(nextOsel);
          if (successPrefix) {
            showToast(
              nextOsel !== null
                ? `${successPrefix} • OSEL-OSE Score: ${nextOsel.toFixed(1)}/5.0`
                : successPrefix
            );
          }
        }
      } catch {
        // Non-blocking fallback
      }
    },
    [showToast]
  );

  const handleOpenSession = (session: ETalksSessionItem) => {
    setActiveModalSession(session);
    void trackEtalksActivity(session.id, session.title, 'join', `Joined ${session.status} session`);
  };

  const handleToggleRegister = (id: string) => {
    const target = sessions.find((s) => s.id === id);
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextReg = !s.isRegistered;
        showToast(
          nextReg
            ? `✓ Successfully registered for session: "${s.title}"`
            : `Registration for "${s.title}" cancelled.`
        );
        return {
          ...s,
          isRegistered: nextReg,
          enrolledSeats: nextReg ? s.enrolledSeats + 1 : Math.max(0, s.enrolledSeats - 1),
        };
      })
    );
    if (target && !target.isRegistered) {
      void trackEtalksActivity(
        target.id,
        target.title,
        'register',
        'Registered for E-Talks session',
        `✓ Registered for "${target.title}"`
      );
    }
  };

  const handleVote = (voteId: string) => {
    const targetVote = topicVotes.find((v) => v.id === voteId);
    setTopicVotes((prev) => {
      const alreadyVoted = prev.find((v) => v.id === voteId)?.hasVoted;
      if (alreadyVoted) return prev;

      const updated = prev.map((v) =>
        v.id === voteId
          ? { ...v, votes: v.votes + 1, hasVoted: true }
          : { ...v, hasVoted: false }
      );
      const total = updated.reduce((acc, curr) => acc + curr.votes, 0);
      showToast('✓ Thank you! Your vote has been recorded for the next E-Talks topic.');
      return updated.map((v) => ({
        ...v,
        percentage: Math.round((v.votes / total) * 100),
      }));
    });
    if (targetVote && !targetVote.hasVoted) {
      void trackEtalksActivity(
        `vote-${voteId}`,
        targetVote.title,
        'vote',
        'Voted for next E-Talks topic'
      );
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputChat.trim()) return;
    const textSent = inputChat.trim();
    const newMsg = {
      sender: `${currentStudentName} (You)`,
      text: textSent,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      isMe: true,
    };
    setChatMessages((prev) => [...prev, newMsg]);
    setInputChat('');

    if (activeModalSession) {
      void trackEtalksActivity(
        activeModalSession.id,
        activeModalSession.title,
        'chat',
        textSent.slice(0, 200)
      );
    }

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'Sarah Jenkins (Coach)',
          text: `Thanks for the input! That is a brilliant question. We will address it right now on stream.`,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 1500);
  };

  const handleClaimXp = () => {
    const s = activeModalSession || featuredSession;
    void trackEtalksActivity(
      s.id,
      s.title,
      'attend',
      'Confirmed E-Talks session attendance',
      '✓ E-Talks attendance recorded in SMF'
    );
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (activeCategory === 'upcoming' && s.status !== 'Upcoming' && s.status !== 'Live Now')
        return false;
      if (activeCategory === 'conversation-club' && s.category !== 'conversation-club')
        return false;
      if (activeCategory === 'academic-career' && s.category !== 'academic-career')
        return false;
      if (activeCategory === 'recorded' && s.status !== 'Completed / Recorded')
        return false;

      if (programFilter !== 'All' && s.programTrack !== programFilter && s.programTrack !== 'ALL')
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = s.title.toLowerCase().includes(q);
        const matchTopic = s.topic.toLowerCase().includes(q);
        const matchSpeaker = s.speakers.some((sp) => sp.name.toLowerCase().includes(q));
        if (!matchTitle && !matchTopic && !matchSpeaker) return false;
      }
      return true;
    });
  }, [sessions, activeCategory, programFilter, searchQuery]);

  const featuredSession = sessions.find((s) => s.status === 'Live Now') || sessions[0]!;

  return (
    <div className="space-y-6 pb-14">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slide-up border border-slate-700">
          <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#2E1065] via-[#3B0764] to-[#4C1D95] rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl text-center md:text-left">
            <div className="inline-flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-400/20 border border-purple-300/30 text-purple-200 text-xs font-extrabold backdrop-blur-md">
                <Radio className="w-3.5 h-3.5 animate-pulse text-rose-400" />
                <span>Digital English Village • Interactive Talkshows</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-xs font-bold tabular-nums">
                <Award className="w-3.5 h-3.5 text-emerald-300" />
                <span>
                  E-Talks: {etalksCount}x
                  {oselScore !== null ? ` • OSEL-OSE ${oselScore.toFixed(1)}/5.0` : ''}
                </span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              E-Talks
            </h1>
            <p className="text-xs sm:text-sm text-purple-200 leading-relaxed">
              Boost your English speaking fluency through weekly live broadcast sessions, interactive discussion rooms, and cultural exchange with international coaches and campus peers.
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-1 text-xs">
              <div className="flex items-center gap-1.5 text-purple-200 font-semibold">
                <Calendar className="w-4 h-4 text-purple-400" />
                <span>Sessions follow saved schedule</span>
              </div>
              <div className="flex items-center gap-1.5 text-purple-200 font-semibold">
                <Users className="w-4 h-4 text-purple-400" />
                <span>Participant count tracked per session</span>
              </div>
              <div className="flex items-center gap-1.5 text-purple-200 font-semibold">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Attendance XP not recorded yet</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-center">
            <div className="relative w-44 sm:w-56 h-36 sm:h-44 rounded-2xl overflow-hidden border-2 border-purple-300/30 shadow-2xl bg-purple-900/40">
              <img
                src="/image/video-campus-life.webp"
                alt="ETalks Live Stage"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black self-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  Live Talkshow
                </span>
                <p className="text-xs font-bold text-white truncate mt-1">
                  Fluency &amp; Spontaneity
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Spotlight: Featured / Live Session Banner */}
      {featuredSession && (
        <div className="bg-white rounded-3xl border border-purple-200 p-5 sm:p-6 shadow-sm space-y-4 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                {featuredSession.status}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                {featuredSession.programTrack} Track
              </span>
              <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                {featuredSession.meetingPlatform}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <Clock className="w-4 h-4 text-purple-600" />
              <span>{featuredSession.timeLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-8 space-y-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                {featuredSession.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {featuredSession.summary}
              </p>

              {/* Speakers list */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {featuredSession.speakers.map((sp, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5">
                    <img
                      src={sp.avatar}
                      alt={sp.name}
                      className="w-7 h-7 rounded-full object-cover border border-purple-300"
                    />
                    <div className="text-[11px] leading-tight">
                      <p className="font-extrabold text-slate-800">{sp.name}</p>
                      <p className="text-slate-500 text-[10px]">{sp.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenSession(featuredSession)}
                className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition-all shadow-md shadow-purple-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Join Live Room</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleRegister(featuredSession.id)}
                className={`w-full py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                  featuredSession.isRegistered
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-extrabold'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {featuredSession.isRegistered ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Registered • Ready to Attend</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4 text-purple-600" />
                    <span>Register Session ({featuredSession.enrolledSeats}/{featuredSession.maxCapacity})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold pb-1 sm:pb-0">
          {[
            { id: 'all' as const, label: 'All Sessions' },
            { id: 'upcoming' as const, label: 'Live / Upcoming' },
            { id: 'conversation-club' as const, label: 'Conversation Club' },
            { id: 'academic-career' as const, label: 'Academic & Career' },
            { id: 'recorded' as const, label: 'Recorded (Replay)' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-colors cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-purple-600 text-white font-extrabold shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Program Filter & Search */}
        <div className="flex items-center gap-2">
          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 focus:outline-none focus:border-purple-500"
          >
            <option value="All">All Programs</option>
            <option value="SHINE">SHINE Track</option>
            <option value="GLORY">GLORY Track</option>
            <option value="TRIUMPH">TRIUMPH Track</option>
            <option value="EXCLUSIVE">EXCLUSIVE Track</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics or tutors..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500 w-44 sm:w-52"
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Sessions List (8 cols) & Student Voice / Community Vote (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: ETalks Sessions Grid (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-800">
              Discussion &amp; Webinar Sessions ({filteredSessions.length})
            </h3>
            <span className="text-[11px] font-bold text-purple-700">
              Speaking Community Hub
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredSessions.map((session) => {
              const isLive = session.status === 'Live Now';
              const isRecorded = session.status === 'Completed / Recorded';

              return (
                <div
                  key={session.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
                >
                  {/* Card Thumbnail */}
                  <div className="relative h-36 bg-slate-100 overflow-hidden">
                    <img
                      src={session.thumbnail}
                      alt={session.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          isLive
                            ? 'bg-rose-600 text-white animate-pulse'
                            : isRecorded
                            ? 'bg-blue-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {session.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/90 text-purple-900 backdrop-blur-xs">
                        {session.programTrack}
                      </span>
                    </div>

                    <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
                      <p className="text-[10px] text-purple-200 font-bold uppercase tracking-wider">
                        {session.topic}
                      </p>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-black text-slate-900 leading-snug line-clamp-2">
                        {session.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {session.summary}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                      {/* Date & Time */}
                      <div className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-purple-600" />
                          {session.dateLabel}
                        </span>
                        <span className="font-semibold">{session.timeLabel}</span>
                      </div>

                      {/* Speaker avatar info */}
                      <div className="flex items-center gap-2">
                        <img
                          src={session.speakers[0]?.avatar}
                          alt={session.speakers[0]?.name}
                          className="w-6 h-6 rounded-full object-cover border border-purple-200"
                        />
                        <div className="truncate text-[11px] leading-tight">
                          <p className="font-bold text-slate-800 truncate">
                            {session.speakers[0]?.name}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {session.speakers[0]?.role}
                          </p>
                        </div>
                      </div>

                      {/* Enrolled capacity bar (for live/upcoming) */}
                      {!isRecorded && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                            <span>Participant Quota</span>
                            <span>{session.enrolledSeats} / {session.maxCapacity}</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-purple-600 rounded-full"
                              style={{
                                width: `${Math.min(100, (session.enrolledSeats / session.maxCapacity) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenSession(session)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      {isRecorded ? <Play className="w-3.5 h-3.5 fill-current text-blue-600" /> : <Video className="w-3.5 h-3.5 text-purple-600" />}
                      <span>{isRecorded ? 'Watch Replay' : 'Session Details'}</span>
                    </button>

                    {!isRecorded ? (
                      <button
                        type="button"
                        onClick={() => handleToggleRegister(session.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          session.isRegistered
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-purple-600 hover:bg-purple-700 text-white shadow-2xs'
                        }`}
                      >
                        {session.isRegistered ? '✓ Registered' : '+ Register'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-blue-600">
                        {session.materialsCount} Materials Available
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Student Voice Poll & Speaking Tips (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Student Voice: Topic Voting Poll */}
          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <ThumbsUp className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-slate-800">
                  Student Voice • Topic Poll
                </h4>
                <p className="text-[11px] text-slate-500">
                  Vote for the topic you want to discuss in next week&apos;s E-Talks:
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {topicVotes.map((vote) => (
                <div
                  key={vote.id}
                  onClick={() => handleVote(vote.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    vote.hasVoted
                      ? 'bg-purple-50 border-purple-400 ring-2 ring-purple-200'
                      : 'bg-slate-50/70 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 leading-snug">
                      {vote.title}
                    </span>
                    <span className="font-extrabold text-purple-700 shrink-0 ml-2">
                      {vote.percentage}%
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-600 rounded-full transition-all duration-500"
                      style={{ width: `${vote.percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                    <span>{vote.votes} Votes</span>
                    <span className="font-bold text-purple-700">
                      {vote.hasVoted ? '✓ Your Vote' : 'Click to Vote'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Speaking Club Guidelines Card */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-3xl border border-indigo-100 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-indigo-900 font-extrabold text-xs">
              <Globe className="w-4 h-4 text-indigo-600" />
              <span>E-Talks Discussion Guidelines</span>
            </div>

            <ul className="space-y-2 text-[11px] text-slate-600 leading-relaxed list-disc list-inside">
              <li>
                <strong className="text-slate-800">No Judgment Zone:</strong> All accents and fluency levels are warmly welcomed.
              </li>
              <li>
                <strong className="text-slate-800">Enable Camera &amp; Mic:</strong> Join breakout rooms for live interactive practice.
              </li>
              <li>
                <strong className="text-slate-800">Earn a Certificate:</strong> Attend 4 sessions per semester to earn a speaking participation certificate.
              </li>
            </ul>

            <div className="pt-2 border-t border-indigo-200/60 flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-800">Questions about E-Talks?</span>
              <a
                href="mailto:etalks@elingway.id"
                className="font-extrabold text-purple-700 hover:underline inline-flex items-center gap-1"
              >
                <span>Contact Admin</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive ETalks Live Room & Replay Modal */}
      {activeModalSession && (
        <div
          className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={() => setActiveModalSession(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">
                      {activeModalSession.programTrack} Track
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {activeModalSession.meetingPlatform}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 line-clamp-1">
                    {activeModalSession.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModalSession(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content: Video Stage (7 cols) & Live Chat (5 cols) */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0">
              {/* Left Column: Simulated Stage & Materials (7 cols) */}
              <div className="lg:col-span-7 p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-100 overflow-y-auto">
                {/* Video Stage Preview */}
                <div className="relative aspect-video rounded-2xl bg-slate-950 overflow-hidden shadow-inner flex items-center justify-center group">
                  <img
                    src={activeModalSession.thumbnail}
                    alt={activeModalSession.title}
                    className="w-full h-full object-cover opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 text-white space-y-3">
                    <button
                      type="button"
                      onClick={() => showToast('This session does not have a video file yet.')}
                      className="w-14 h-14 rounded-full bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    </button>
                    <p className="text-xs font-bold">
                      {activeModalSession.status === 'Live Now'
                        ? 'Live Broadcast in Progress'
                        : 'Click to play session recording'}
                    </p>
                  </div>

                  {/* Top indicators */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      Live Stage
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white backdrop-blur-xs">
                      1080p HD
                    </span>
                  </div>
                </div>

                {/* Session Description */}
                <div className="space-y-2 text-xs">
                  <h4 className="font-extrabold text-slate-800">About This Session</h4>
                  <p className="text-slate-600 leading-relaxed">
                    {activeModalSession.summary}
                  </p>
                </div>

                {/* Key Takeaways */}
                <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-100 space-y-2 text-xs">
                  <h5 className="font-extrabold text-purple-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <span>Key Takeaways &amp; Learning Outcomes:</span>
                  </h5>
                  <ul className="space-y-1.5 pl-1">
                    {activeModalSession.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-purple-950">
                        <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Materials & Handouts */}
                <div className="space-y-2 text-xs">
                  <h5 className="font-extrabold text-slate-800">Handouts &amp; Presentation Slide</h5>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                        PDF
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">
                          {activeModalSession.title.slice(0, 35)}...slide.pdf
                        </p>
                        <p className="text-[10px] text-slate-400">No file stored</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => showToast('This session does not have a handout file.')}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Chat & Interaction (5 cols) */}
              <div className="lg:col-span-5 p-5 flex flex-col justify-between h-full bg-slate-50/50">
                <div className="space-y-3 flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                      <MessageSquare className="w-4 h-4 text-purple-600" />
                      <span>Live Q&amp;A / Room Chat</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      48 Online
                    </span>
                  </div>

                  {/* Chat Stream Messages */}
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-72 text-xs">
                    {chatMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl ${
                          msg.isMe
                            ? 'bg-purple-600 text-white ml-6'
                            : 'bg-white border border-slate-200 text-slate-800 mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] opacity-75 mb-1">
                          <span className="font-bold">{msg.sender}</span>
                          <span>{msg.time}</span>
                        </div>
                        <p className="leading-relaxed">{msg.text}</p>
                      </div>
                    ))}
                  </div>

                  {/* Chat Input */}
                  <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2">
                    <input
                      type="text"
                      value={inputChat}
                      onChange={(e) => setInputChat(e.target.value)}
                      placeholder="Type a question for the Coach..."
                      className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-sans"
                    />
                    <button
                      type="submit"
                      className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white cursor-pointer transition-colors"
                      title="Send message"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                {/* Session Attendance XP Claim */}
                <div className="mt-4 pt-3 border-t border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>Session Attendance</span>
                    </span>
                    <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      XP not recorded
                    </span>
                  </div>

                  <button
                      type="button"
                      onClick={handleClaimXp}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-extrabold cursor-pointer transition-all shadow-xs"
                    >
                      Confirm Attendance &amp; Claim XP
                    </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
