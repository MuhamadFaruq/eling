import React, { useState } from 'react';
import {
  Send,
  Paperclip,
  RotateCcw,
  MoreVertical,
  HelpCircle,
  MessageSquare,
  PenTool,
  BookOpen,
  MapPin,
  ArrowRight,
  CheckCheck,
} from 'lucide-react';
import { ChatMessage } from '../../models/meetElingModel';

interface ElingChatViewProps {
  messages: ChatMessage[];
  chatInput: string;
  setChatInput: (val: string) => void;
  onSendMessage: (e?: React.FormEvent) => void;
  onQuickPrompt: (prompt: string) => void;
  onOpenScenario?: (title: string) => void;
}

export const ElingChatView: React.FC<ElingChatViewProps> = ({
  messages,
  chatInput,
  setChatInput,
  onSendMessage,
  onQuickPrompt,
  onOpenScenario,
}) => {
  const [chatMenuNote, setChatMenuNote] = useState<string | null>(null);
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs flex flex-col justify-between overflow-hidden min-h-[580px]">
      {/* 1. Chat Header */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-500 p-0.5 shadow-2xs flex items-center justify-center shrink-0">
            <img
              src="/image/logo-icon-ai.jpeg"
              alt="Eling AI"
              className="w-full h-full object-cover bg-white rounded-[10px]"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-extrabold text-slate-800">
                Eling AI
              </h4>
              <span className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Your AI English Learning Companion
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onQuickPrompt('New conversation started!')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>New Chat</span>
          </button>
          <button type="button" onClick={() => setChatMenuNote('Chat options are not installed. Use New Chat to start again.')} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer" aria-label="More options">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>
      {chatMenuNote ? <p className="px-4 pt-2 text-[11px] text-slate-500">{chatMenuNote}</p> : null}

      {/* 2. Messages Stream */}
      <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 max-h-[480px]">
        {messages.map((msg, index) => {
          const isEling = msg.sender === 'eling';

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                isEling ? '' : 'flex-row-reverse'
              }`}
            >
              {/* Avatar */}
              {isEling ? (
                <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 shadow-2xs overflow-hidden shrink-0 mt-0.5">
                  <img
                    src="/image/logo-icon-ai.jpeg"
                    alt="Eling AI"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <img
                  src="/image/avatar-alya.png"
                  alt="Alya"
                  className="w-8 h-8 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0 mt-0.5"
                />
              )}

              {/* Bubble & Inner Content */}
              <div
                className={`max-w-[85%] sm:max-w-[78%] space-y-3 ${
                  isEling ? 'text-slate-800' : 'text-right'
                }`}
              >
                {/* Text Card */}
                <div
                  className={`p-3.5 rounded-2xl text-xs sm:text-[12.5px] leading-relaxed inline-block text-left ${
                    isEling
                      ? 'bg-slate-50/90 border border-slate-100 text-slate-700 shadow-2xs'
                      : 'bg-blue-600 text-white shadow-2xs'
                  }`}
                >
                  <p>{msg.text}</p>
                </div>

                <div
                  className={`flex items-center gap-1.5 text-[10px] text-slate-400 font-medium px-1 ${
                    isEling ? '' : 'justify-end'
                  }`}
                >
                  <span>{msg.time}</span>
                  {!isEling && <CheckCheck className="w-3.5 h-3.5 text-blue-500" />}
                </div>

                {/* Initial suggestion cards on first message */}
                {isEling && index === 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      onClick={() => onQuickPrompt('Explain a concept: present perfect vs past simple')}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-left flex items-start gap-2.5 cursor-pointer shadow-2xs group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <HelpCircle className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                          Explain a concept
                        </h5>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          Get clear explanations with examples
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onQuickPrompt('Can you help me practice a conversation for asking directions at a tourist attraction?')}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-left flex items-start gap-2.5 cursor-pointer shadow-2xs group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                          Practice a conversation
                        </h5>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          Try real-life scenarios
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onQuickPrompt('Check my writing: Here is my short paragraph about my campus life...')}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-left flex items-start gap-2.5 cursor-pointer shadow-2xs group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <PenTool className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-800 group-hover:text-purple-700">
                          Check my writing
                        </h5>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          Get feedback on your paragraph
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onQuickPrompt('Prepare for a quiz: Unit 3 campus life vocabulary quiz')}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-left flex items-start gap-2.5 cursor-pointer shadow-2xs group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                        <BookOpen className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-800 group-hover:text-cyan-700">
                          Prepare for a quiz
                        </h5>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          Review key points and practice questions
                        </p>
                      </div>
                    </button>
                  </div>
                )}

                {/* Scenario card inside conversation */}
                {msg.scenario && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2 text-left shadow-2xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <h5 className="text-xs font-extrabold text-emerald-900">
                        {msg.scenario.title}
                      </h5>
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-relaxed">
                      {msg.scenario.description}
                    </p>
                    <button
                      onClick={() => onOpenScenario?.(msg.scenario?.title || '')}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Start Practice</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Input & Quick Prompts Bar */}
      <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-white space-y-2.5">
        <form onSubmit={onSendMessage} className="relative flex items-center">
          <button
            type="button"
            onClick={() => setChatMenuNote('File attachment is not installed in Chat with Eling.')}
            className="absolute left-3 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            aria-label="Attach file"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask Eling AI anything..."
            className="w-full rounded-2xl bg-slate-50 border border-slate-200 pl-10 pr-12 py-3 text-xs sm:text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 shadow-2xs"
          />
          <button
            type="submit"
            className="absolute right-2 w-8 h-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center transition-colors cursor-pointer shadow-xs"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* 4 Quick prompt pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-bold text-slate-600 pt-0.5">
          <button
            onClick={() => onQuickPrompt('Explain my mistakes in my last assignment')}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer shrink-0"
          >
            Explain my mistakes
          </button>
          <button
            onClick={() => onQuickPrompt('Give me more examples of campus idioms')}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer shrink-0"
          >
            Give me more examples
          </button>
          <button
            onClick={() => onQuickPrompt('Create practice questions for Unit 3')}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer shrink-0"
          >
            Create practice questions
          </button>
          <button
            onClick={() => onQuickPrompt('Suggest study plan for this week')}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer shrink-0"
          >
            Suggest study plan
          </button>
        </div>
      </div>
    </div>
  );
};
