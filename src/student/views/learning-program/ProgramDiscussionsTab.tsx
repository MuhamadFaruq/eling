import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send, CornerDownRight } from 'lucide-react';
import { studentApi } from '../../services/studentApi';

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

export const ProgramDiscussionsTab: React.FC = () => {
  const [posts, setPosts] = useState<DiscussionPost[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDiscussions = () => {
    studentApi
      .getDiscussions()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setPosts(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadDiscussions();
  }, []);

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

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      await studentApi.createDiscussion({
        program: 'General English (USH)',
        title: title.trim() || 'Question / Discussion',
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
      await studentApi.createDiscussion({
        program: 'General English (USH)',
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
    <div className="space-y-4">
      {/* Start New Discussion */}
      <form
        onSubmit={handleCreateThread}
        className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Course Discussions Forum</h3>
            <p className="text-[11px] text-slate-400">Ask questions or share insights with classmates and teachers</p>
          </div>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Topic title (e.g. Question about Unit 3 Grammar)"
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
        <textarea
          rows={2}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your question or discussion message..."
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Post Discussion</span>
          </button>
        </div>
      </form>

      {/* Threads List */}
      <div className="space-y-3">
        {threads.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-xs font-bold text-slate-600">No discussions yet</p>
            <p className="text-[11px] text-slate-400 mt-1">Be the first to start a topic with your class!</p>
          </div>
        ) : (
          threads.map((t) => {
            const replies = repliesByParent.get(t.id) || [];
            return (
              <div key={t.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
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
                    </div>
                    {t.title && <h4 className="text-sm font-bold text-slate-800 mt-1">{t.title}</h4>}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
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
                      className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(t.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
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
                    onClick={() => setReplyTarget(t.id)}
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
