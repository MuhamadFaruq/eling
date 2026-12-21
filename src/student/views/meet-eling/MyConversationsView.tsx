import React, { useState } from 'react';
import {
  History,
  Search,
  Trash2,
  ChevronRight,
  Send,
  Sparkles,
  BookMarked,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';

import { ChatMessage } from '../../models/meetElingModel';

interface MyConversationsViewProps {
  selectedId: string;
  onSelectId: (id: string) => void;
  messages?: ChatMessage[];
}

export const MyConversationsView: React.FC<MyConversationsViewProps> = ({
  selectedId,
  onSelectId,
  messages = [],
}) => {
  const recentMessages = messages.slice(-6);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState('');
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const historyItems = [
    {
      id: 'c1',
      title: 'Present Perfect vs Past Simple',
      type: 'Chat with Eling',
      time: '18 Mar 2025, 10:25 AM',
      color: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'c2',
      title: 'Asking for Directions',
      type: 'Practice Scenario',
      time: '17 Mar 2025, 14:10 PM',
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'c3',
      title: 'Writing Feedback: My Travel...',
      type: 'Writing Assistant',
      time: '15 Mar 2025, 09:30 PM',
      color: 'bg-purple-50 text-purple-700',
    },
    {
      id: 'c4',
      title: 'Grammar Quiz Help',
      type: 'Learning Support',
      time: '12 Mar 2025, 16:45 PM',
      color: 'bg-amber-50 text-amber-700',
    },
    {
      id: 'c5',
      title: 'Job Interview Practice',
      type: 'Speaking Practice',
      time: '10 Mar 2025, 11:20 AM',
      color: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F0FDF4] via-[#DCFCE7] to-[#F0FDF4] rounded-2xl border border-emerald-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                My Conversation
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                View and manage your past conversations with Eling.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-classes.png"
              alt="Review & Reflect"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* 2-Column Split: History List & Active Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 4 Cols: History Items */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search conversation..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="space-y-2">
            {historyItems.filter((item) => !hiddenIds.includes(item.id)).map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectId(item.id)}
                  className={`w-full p-2.5 rounded-xl border transition-all text-left cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/70 shadow-2xs'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${item.color}`}>
                      {item.type}
                    </span>
                    <h5 className="text-xs font-bold text-slate-800 truncate mt-1">
                      {item.title}
                    </h5>
                    <p className="text-[10px] text-slate-400 mt-0.5">{item.time}</p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 8 Cols: Active Conversation Transcript */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-extrabold text-slate-800">
                Present Perfect vs Past Simple
              </h4>
              <p className="text-[10.5px] text-slate-400">18 Mar 2025, 10:25 AM</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHiddenIds((prev) => [...prev, selectedId]);
                setActionNote('This conversation was hidden on this page. It was not deleted from the server.');
              }}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>

          {/* Transcript Dialogue */}
          <div className="space-y-3 text-xs leading-relaxed">
            {recentMessages.length > 0 ? (
              recentMessages.map((msg) =>
                msg.sender === 'user' ? (
                  <div
                    key={msg.id}
                    className="p-3 rounded-xl bg-blue-50/70 border border-blue-100/80 text-blue-950 ml-auto max-w-[85%]"
                  >
                    {msg.text}
                  </div>
                ) : (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 space-y-1.5 max-w-[90%]"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src="/image/logo-icon-ai.jpeg"
                        alt="Eling AI"
                        className="w-5 h-5 rounded-md object-cover"
                      />
                      <span className="font-bold text-slate-800">Eling AI</span>
                      <span className="text-[10px] text-slate-400">{msg.time}</span>
                    </div>
                    <p>{msg.text}</p>
                  </div>
                )
              )
            ) : (
              <>
                {/* User prompt */}
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100/80 text-blue-950 ml-auto max-w-[85%]">
                  Can you explain the difference between present perfect and past simple with examples?
                </div>

                {/* Eling explanation */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 space-y-2 max-w-[90%]">
                  <div className="flex items-center gap-2">
                    <img
                      src="/image/logo-icon-ai.jpeg"
                      alt="Eling AI"
                      className="w-5 h-5 rounded-md object-cover"
                    />
                    <span className="font-bold text-slate-800">Eling AI</span>
                  </div>
                  <p>Sure! Here&apos;s a simple explanation:</p>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-[11.5px]">
                    <li>
                      <strong className="text-slate-800">Present Perfect</strong> → used for experiences or actions with a connection to the present. Example: <em>I have visited Cirebon.</em>
                    </li>
                    <li>
                      <strong className="text-slate-800">Past Simple</strong> → used for completed actions in the past. Example: <em>I visited Cirebon last year.</em>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>

          {/* Action pills row */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => navigateTo('meet-eling')} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1.5 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Continue this topic</span>
            </button>
            <button type="button" onClick={() => setActionNote('Practice question generation is not installed.')} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer">
              Generate practice questions
            </button>
            <button
              type="button"
              onClick={() => {
                const note = recentMessages.map((m) => m.text).join('\n') || 'No messages to save.';
                try {
                  localStorage.setItem(`eling-note-${selectedId}`, note);
                  setActionNote('Note saved in this browser only.');
                } catch {
                  setActionNote('Could not save a note in this browser.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>Save as note</span>
            </button>
          </div>
          {actionNote ? <p className="text-[11px] text-slate-500">{actionNote}</p> : null}

          {/* Follow-up input */}
          <form
            className="relative pt-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (!followUp.trim()) return;
              setActionNote('Open Chat with Eling to send a follow-up. This list view does not post messages.');
              setFollowUp('');
              navigateTo('meet-eling');
            }}
          >
            <input
              type="text"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              placeholder="Ask a follow-up question..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
            />
            <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center cursor-pointer">
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
