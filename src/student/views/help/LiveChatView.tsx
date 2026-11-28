import React, { useState } from 'react';
import {
  Send,
  Paperclip,
  Headphones,
  FileQuestion,
  HelpCircle,
  PlayCircle,
  Bot,
} from 'lucide-react';
import { ChatMessage } from '../../models/helpSupportModel';

interface LiveChatViewProps {
  chatMessages: ChatMessage[];
  newMessageText: string;
  setNewMessageText: (text: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  onNavigateToRequest?: () => void;
  onNavigateToFaqs?: () => void;
  onNavigateToTutorials?: () => void;
}

export const LiveChatView: React.FC<LiveChatViewProps> = ({
  chatMessages,
  newMessageText,
  setNewMessageText,
  onSendMessage,
  onNavigateToRequest,
  onNavigateToFaqs,
  onNavigateToTutorials,
}) => {
  const [attachNote, setAttachNote] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-3">
        <h2 className="text-lg font-bold text-gray-900">Live Chat</h2>
        <p className="text-xs text-gray-500 mt-0.5">Chat with our support team in real time.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Chat Window (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-[520px] overflow-hidden">
          {/* Agent Header */}
          <div className="p-4 border-b border-gray-100 bg-gray-50/70 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  <Bot className="w-5 h-5" />
                </div>
                <span className="w-3 h-3 bg-emerald-500 border-2 border-white rounded-full absolute -bottom-0.5 -right-0.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-900">Elingway Support</h3>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Online &bull; Usually replies in a few minutes</span>
                </div>
              </div>
            </div>

            <span className="text-[11px] font-semibold text-gray-400 bg-white px-2.5 py-1 rounded-lg border border-gray-200">
              Live Session
            </span>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/30">
            {chatMessages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center text-xs shrink-0 mb-1">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[75%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? 'bg-teal-600 text-white rounded-br-xs shadow-xs'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-bl-xs shadow-2xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <div
                      className={`text-[10px] text-gray-400 px-1 ${
                        isUser ? 'text-right' : 'text-left'
                      }`}
                    >
                      {msg.time}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={onSendMessage}
            className="p-3 border-t border-gray-100 bg-white flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setAttachNote('File attachment is not installed for live chat.')}
              className="p-2.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
              title="Attach File"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <input
              type="text"
              placeholder="Type your message here..."
              value={newMessageText}
              onChange={(e) => setNewMessageText(e.target.value)}
              className="flex-1 text-xs px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 outline-none focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
            />

            <button
              type="submit"
              disabled={!newMessageText.trim()}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white transition-colors flex items-center justify-center cursor-pointer shadow-xs shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          {attachNote ? <p className="px-3 pb-2 text-[11px] text-slate-500">{attachNote}</p> : null}
        </div>

        {/* Right Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Support Hours Card */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">Support Hours</h4>
                <p className="text-[11px] text-gray-500">Monday – Friday</p>
                <p className="text-[11px] font-bold text-gray-800">08:00 – 17:00 WIB</p>
              </div>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed border-t border-gray-100 pt-2.5">
              Outside these hours, leave a message and we will respond early the next working morning.
            </p>
          </div>

          {/* Quick Options */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-gray-900">You can also:</h4>
            <div className="space-y-2">
              <button
                onClick={onNavigateToRequest}
                className="w-full p-2.5 rounded-xl border border-gray-100 hover:border-teal-300 hover:bg-teal-50/30 text-left text-xs font-semibold text-gray-700 flex items-center gap-2.5 transition-all cursor-pointer"
              >
                <FileQuestion className="w-4 h-4 text-purple-600" />
                <span>Submit a Request</span>
              </button>

              <button
                onClick={onNavigateToFaqs}
                className="w-full p-2.5 rounded-xl border border-gray-100 hover:border-teal-300 hover:bg-teal-50/30 text-left text-xs font-semibold text-gray-700 flex items-center gap-2.5 transition-all cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>Check FAQs</span>
              </button>

              <button
                onClick={onNavigateToTutorials}
                className="w-full p-2.5 rounded-xl border border-gray-100 hover:border-teal-300 hover:bg-teal-50/30 text-left text-xs font-semibold text-gray-700 flex items-center gap-2.5 transition-all cursor-pointer"
              >
                <PlayCircle className="w-4 h-4 text-amber-600" />
                <span>Browse Tutorials</span>
              </button>
            </div>
          </div>

          {/* Illustration */}
          <div className="p-4 bg-teal-50/50 rounded-2xl border border-teal-100/60 flex items-center justify-center">
            <img
              src="/image/girl.png"
              alt="Live Chat Agent"
              className="w-24 h-24 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
