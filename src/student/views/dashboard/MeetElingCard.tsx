import React, { useState } from 'react';
import { BookOpen, RotateCcw, ArrowRight } from 'lucide-react';

interface MeetElingCardProps {
  studentName?: string;
}

export const MeetElingCard: React.FC<MeetElingCardProps> = ({ studentName = 'Student' }) => {
  const [inputVal, setInputVal] = useState('');
  const [messages, setMessages] = useState<string[]>([]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputVal.trim()) return;
    const text = inputVal;
    setInputVal('');
    setMessages((prev) => [...prev, text]);
  };

  const handleQuickPrompt = (promptText: string) => {
    setInputVal(promptText);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between h-full">
      <div>
        {/* Header with Robot Avatar */}
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100/80">
          <img
            src="/image/brand/mascot-pose-01.webp"
            alt="Eling Robot"
            className="w-10 h-10 object-cover rounded-xl shrink-0"
          />
          <div>
            <h3 className="font-extrabold text-xs text-slate-800">Meet Eling</h3>
            <p className="text-[10px] text-slate-400 font-medium">Your AI Co-Facilitator</p>
          </div>
        </div>

        {/* Friendly greeting */}
        <p className="text-xs font-semibold text-slate-700 mt-3 mb-2.5">
          Hi {studentName}! What would you like to do today?
        </p>

        {/* Dynamic chat responses if any */}
        {messages.length > 0 && (
          <div className="mb-2 space-y-1.5 max-h-24 overflow-y-auto pr-1">
            {messages.map((m, i) => (
              <div key={i} className="text-[11px] p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100/60 font-medium">
                {m}
              </div>
            ))}
          </div>
        )}

        {/* Two Options */}
        <div className="space-y-2">
          {/* Practice */}
          <button
            type="button"
            onClick={() => handleQuickPrompt("Let's practice English speaking")}
            className="w-full flex items-center gap-3 p-2 rounded-xl bg-slate-50/80 hover:bg-emerald-50/60 hover:border-emerald-200 border border-slate-100 transition-all text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                Practice
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                Let&apos;s practice your English.
              </p>
            </div>
          </button>

          {/* Reflect and Review */}
          <button
            type="button"
            onClick={() => handleQuickPrompt("Show me my recent progress review")}
            className="w-full flex items-center gap-3 p-2 rounded-xl bg-slate-50/80 hover:bg-purple-50/60 hover:border-purple-200 border border-slate-100 transition-all text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 group-hover:text-purple-700 transition-colors">
                Reflect and Review
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                Look back and see your progress.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Input box */}
      <form onSubmit={handleSend} className="mt-3 relative flex items-center">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Ask Eling anything..."
          className="w-full pl-3 pr-10 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500/30 focus:border-blue-500 transition-all text-slate-700 placeholder:text-slate-400"
        />
        <button
          type="submit"
          className="absolute right-1 top-1 bottom-1 px-2.5 bg-[#2F80ED] hover:bg-[#256ecf] text-white rounded-lg transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
