import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  CornerDownRight,
  Search,
  Filter,
} from 'lucide-react';
import { teacherApi } from '../services/teacherApi';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';

interface DiscussionPost {
  id: string;
  program: string;
  classCode: string;
  unitTitle: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  parentId: string | null;
  createdAt: string;
}

export const TeacherDiscussionsView: React.FC = () => {
  const [classes, setClasses] = useState<{ classCode: string; className: string }[]>([]);
  const [classFilter, setClassFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<DiscussionPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Create thread form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [threadClassCode, setThreadClassCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reply state
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Load classes
  useEffect(() => {
    teacherApi
      .getClasses()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          const cls = res.data.map((c: any) => ({ classCode: c.classCode, className: c.className }));
          setClasses(cls);
          if (cls.length > 0) setThreadClassCode(cls[0].classCode);
        }
      })
      .catch(() => {});
  }, []);

  const loadDiscussions = () => {
    setLoading(true);
    teacherApi
      .getDiscussions(classFilter || undefined)
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setPosts(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDiscussions();
  }, [classFilter]);

  const threads = useMemo(() => posts.filter((p) => !p.parentId), [posts]);
  const repliesByParent = useMemo(() => {
    const map = new Map<string, DiscussionPost[]>();
    posts
      .filter((p) => p.parentId)
      .forEach((r) => {
        const list = map.get(r.parentId!) || [];
        list.push(r);
        map.set(r.parentId!, list);
      });
    return map;
  }, [posts]);

  const filteredThreads = useMemo(() => {
    if (!searchQuery) return threads;
    const q = searchQuery.toLowerCase();
    return threads.filter(
      (t) =>
        t.title?.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q) ||
        t.authorName.toLowerCase().includes(q)
    );
  }, [threads, searchQuery]);

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      await teacherApi.createDiscussion({
        classCode: threadClassCode || undefined,
        title: title.trim() || 'Teacher Discussion',
        content: content.trim(),
      });
      setTitle('');
      setContent('');
      loadDiscussions();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (parentId: string) => {
    if (!replyText.trim() || submitting) return;
    setSubmitting(true);
    try {
      await teacherApi.createDiscussion({
        content: replyText.trim(),
        parentId,
      });
      setReplyText('');
      setReplyTarget(null);
      loadDiscussions();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <TeacherHeroBanner
        icon={<MessageSquare className="w-6 h-6 stroke-[2.2]" />}
        badge="Course Discussions"
        title="Class Discussions Forum"
        description="Engage with students, answer questions, and facilitate discussions across your classes."
        image="/image/video-classes.png"
        imageAlt="Discussions"
        imageStyle="contain"
      />

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.classCode} value={c.classCode}>
                {c.classCode} — {c.className}
              </option>
            ))}
          </select>
        </div>

        <div className="relative ml-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search discussions..."
            className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 w-56"
          />
        </div>
      </div>

      {/* New Thread Form */}
      <form
        onSubmit={handleCreateThread}
        className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Start a Discussion</h3>
            <p className="text-[11px] text-slate-400">Post a topic or announcement for your students</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Topic title"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
          <select
            value={threadClassCode}
            onChange={(e) => setThreadClassCode(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="">General</option>
            {classes.map((c) => (
              <option key={c.classCode} value={c.classCode}>
                {c.classCode} — {c.className}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={2}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your discussion message..."
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Post Discussion
          </button>
        </div>
      </form>

      {/* Threads */}
      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-400 py-10 text-center">Loading discussions...</p>
        ) : filteredThreads.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-xs font-bold text-slate-600">No discussions yet</p>
            <p className="text-[11px] text-slate-400 mt-1">Start a conversation with your students above.</p>
          </div>
        ) : (
          filteredThreads.map((t) => {
            const replies = repliesByParent.get(t.id) || [];
            return (
              <div key={t.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-800">{t.authorName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          t.authorRole === 'tutor'
                            ? 'bg-purple-50 text-purple-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {t.authorRole === 'tutor' ? 'Teacher' : 'Student'}
                      </span>
                      {t.classCode && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                          {t.classCode}
                        </span>
                      )}
                    </div>
                    {t.title && <h4 className="text-sm font-bold text-slate-800 mt-1">{t.title}</h4>}
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {new Date(t.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{t.content}</p>

                {replies.length > 0 && (
                  <div className="pl-4 border-l-2 border-slate-100 space-y-2.5 pt-1">
                    {replies.map((r) => (
                      <div key={r.id} className="bg-slate-50/80 rounded-xl p-3 space-y-1">
                        <div className="flex items-center gap-2">
                          <CornerDownRight className="w-3 h-3 text-slate-400" />
                          <span className="text-[11px] font-bold text-slate-800">{r.authorName}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                              r.authorRole === 'tutor'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-white text-slate-500 border border-slate-200'
                            }`}
                          >
                            {r.authorRole === 'tutor' ? 'Teacher' : 'Student'}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-600 pl-5">{r.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {replyTarget === t.id ? (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/30"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(t.id)}
                      disabled={submitting}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyTarget(null)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget(t.id);
                      setReplyText('');
                    }}
                    className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                  >
                    Reply ({replies.length})
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
