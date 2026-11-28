import React, { useRef } from 'react';
import {
  PenTool,
  Bold,
  Italic,
  Underline,
  List,
  Link,
  CheckCircle2,
  UploadCloud,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface WritingAssistantViewProps {
  writingTab: 'essay' | 'paragraph' | 'email' | 'report' | 'summary' | 'custom';
  setWritingTab: (tab: 'essay' | 'paragraph' | 'email' | 'report' | 'summary' | 'custom') => void;
  text: string;
  setText: (val: string) => void;
  isAnalyzing: boolean;
  setIsAnalyzing: (val: boolean) => void;
  feedbackText?: string;
  onAnalyze?: () => void;
}

export const WritingAssistantView: React.FC<WritingAssistantViewProps> = ({
  writingTab,
  setWritingTab,
  text,
  setText,
  isAnalyzing,
  setIsAnalyzing,
  feedbackText,
  onAnalyze,
}) => {
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [editorNote, setEditorNote] = React.useState<string | null>(null);

  const wrapSelection = (before: string, after = before) => {
    const node = editorRef.current;
    if (!node) return;
    const start = node.selectionStart;
    const end = node.selectionEnd;
    const selected = text.slice(start, end) || 'text';
    const next = `${text.slice(0, start)}${before}${selected}${after}${text.slice(end)}`;
    setText(next);
  };

  const handleAnalyze = () => {
    if (onAnalyze) {
      onAnalyze();
      return;
    }
    setIsAnalyzing(true);
    setTimeout(() => setIsAnalyzing(false), 800);
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#9333EA] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <PenTool className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Writing Assistant
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Get feedback on your writing, improve your structure, grammar, and vocabulary.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/girl.png"
              alt="Writing Assistant"
              className="h-full object-contain drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2 text-xs font-bold">
        {(['essay', 'paragraph', 'email', 'report', 'summary', 'custom'] as const).map((tab) => {
          const isActive = writingTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setWritingTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 capitalize ${
                isActive
                  ? 'bg-purple-600 text-white font-extrabold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Main Grid: Editor & Guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 cols): Editor & Feedback Result */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            {/* Toolbar */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => wrapSelection('**')} className="p-1.5 hover:bg-slate-100 rounded cursor-pointer"><Bold className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => wrapSelection('*')} className="p-1.5 hover:bg-slate-100 rounded cursor-pointer"><Italic className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => wrapSelection('__')} className="p-1.5 hover:bg-slate-100 rounded cursor-pointer"><Underline className="w-3.5 h-3.5" /></button>
                <span className="w-px h-4 bg-slate-200 mx-1" />
                <button type="button" onClick={() => wrapSelection('\n- ', '')} className="p-1.5 hover:bg-slate-100 rounded cursor-pointer"><List className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => wrapSelection('[', '](https://)')} className="p-1.5 hover:bg-slate-100 rounded cursor-pointer"><Link className="w-3.5 h-3.5" /></button>
              </div>

              <span className="text-[11px] font-bold text-slate-400">
                Words: {wordCount} / 500
              </span>
            </div>

            {/* Textarea */}
            <textarea
              ref={editorRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              className="w-full text-xs text-slate-700 leading-relaxed border-none focus:outline-none resize-none p-1 placeholder-slate-400"
              placeholder="Write or paste your text here..."
            />

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Writing'}</span>
              </button>
            </div>
          </div>

          {/* Feedback Result Card matching slide 10 */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs space-y-3.5">
            <h4 className="text-xs font-black text-slate-800">
              Feedback Result
            </h4>

            {/* Sub-tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-[11px] font-bold text-slate-600 overflow-x-auto">
              <span className="text-purple-700 border-b-2 border-purple-600 pb-1 cursor-pointer">Overall Feedback</span>
              <span className="hover:text-slate-900 pb-1 cursor-pointer">Grammar</span>
              <span className="hover:text-slate-900 pb-1 cursor-pointer">Vocabulary</span>
              <span className="hover:text-slate-900 pb-1 cursor-pointer">Structure</span>
              <span className="hover:text-slate-900 pb-1 cursor-pointer">Cohesion</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
              {/* Donut chart 76/100 */}
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="38" className="text-slate-100" strokeWidth="10" stroke="currentColor" fill="transparent" />
                  <circle cx="50" cy="50" r="38" stroke="#10B981" strokeWidth="10" strokeDasharray={2 * Math.PI * 38} strokeDashoffset={2 * Math.PI * 38 * (feedbackText ? 0.25 : 1)} strokeLinecap="round" fill="transparent" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-sm font-black text-slate-800 leading-none">{feedbackText ? 'Noted' : '—'}</span>
                  <span className="text-[8.5px] text-slate-500 font-semibold mt-0.5">{feedbackText ? 'Suggestion stored' : 'Not scored'}</span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {feedbackText || 'No suggestion is stored yet. Analyze the text first.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!feedbackText) {
                      setEditorNote('No suggestion is stored yet.');
                      return;
                    }
                    setText(text ? `${text}\n\n${feedbackText}` : feedbackText);
                    setEditorNote('The stored suggestion was added to the text.');
                  }}
                  className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Apply Suggestions</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {editorNote ? <p className="text-[11px] text-slate-500">{editorNote}</p> : null}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Writing Guidelines */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3.5">
          <h4 className="text-xs font-black text-slate-800">
            Writing Guidelines
          </h4>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Clear and focused ideas</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Good/accurate grammar</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Appropriate vocabulary</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Cohesive devices</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-bold text-slate-400">Reference (optional)</p>
            <input
              ref={uploadRef}
              type="file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const note = `\n\nAttached file: ${file.name}`;
                setText(text ? `${text}${note}` : note.trim());
                setEditorNote(`${file.name} was attached as a note. The file text was not extracted.`);
              }}
            />
            <button type="button" onClick={() => uploadRef.current?.click()} className="w-full py-2.5 px-3 rounded-xl border border-dashed border-purple-200 bg-purple-50/30 hover:bg-purple-50 text-purple-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
              <UploadCloud className="w-4 h-4" />
              <span>Upload a file (PDF, DOCX)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
