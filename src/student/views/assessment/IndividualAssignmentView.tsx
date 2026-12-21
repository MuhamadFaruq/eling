import React, { useRef, useState, useMemo } from 'react';
import {
  FileText,
  ChevronRight,
  Calendar,
  UploadCloud,
  FileCode,
  CheckCircle2,
  Download,
  AlertCircle,
  Award,
  PenTool,
  Paperclip,
  Copy,
  Check,
  Trash2,
  Edit3,
  Bold,
  Italic,
  List,
  ListOrdered,
  Sparkles,
  Info,
  Clock,
  Layers,
} from 'lucide-react';
import type { SavedSubmissionRecord } from '../../controllers/useAssessmentTask';

interface IndividualAssignmentViewProps {
  assignmentTab: 'instructions' | 'rubric' | 'submission' | 'feedback';
  setAssignmentTab: (tab: 'instructions' | 'rubric' | 'submission' | 'feedback') => void;
  selectedFile: string | null;
  setSelectedFile: (file: string | null) => void;
  onSelectRawFile?: (file: File | null) => void;
  isSubmitted: boolean;
  setIsSubmitted: (val: boolean) => void;
  assignmentSubmission?: SavedSubmissionRecord | null;
  onSubmitAssignment?: (customPayload?: {
    directAnswer?: string;
    file?: File | null;
    fileName?: string;
    notes?: string;
  }) => Promise<void> | void;
  directAnswer?: string;
  setDirectAnswer?: (val: string) => void;
  submissionMethod?: 'direct' | 'upload' | 'both';
  setSubmissionMethod?: (method: 'direct' | 'upload' | 'both') => void;
  submissionNotes?: string;
  setSubmissionNotes?: (val: string) => void;
}

export const IndividualAssignmentView: React.FC<IndividualAssignmentViewProps> = ({
  assignmentTab,
  setAssignmentTab,
  selectedFile,
  setSelectedFile,
  onSelectRawFile,
  isSubmitted,
  setIsSubmitted,
  assignmentSubmission,
  onSubmitAssignment,
  directAnswer = '',
  setDirectAnswer,
  submissionMethod = 'direct',
  setSubmissionMethod,
  submissionNotes = '',
  setSubmissionNotes,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Local fallbacks if parent does not provide setters
  const [localMethod, setLocalMethod] = useState<'direct' | 'upload' | 'both'>(submissionMethod);
  const activeMethod = submissionMethod ?? localMethod;
  const setActiveMethod = setSubmissionMethod ?? setLocalMethod;

  const [localText, setLocalText] = useState(directAnswer);
  const activeText = directAnswer !== undefined ? directAnswer : localText;
  const setActiveText = setDirectAnswer ?? setLocalText;

  const [localNotes, setLocalNotes] = useState(submissionNotes);
  const activeNotes = submissionNotes !== undefined ? submissionNotes : localNotes;
  const setActiveNotes = setSubmissionNotes ?? setLocalNotes;

  const [rawFile, setRawFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDirectAnswerView, setShowDirectAnswerView] = useState(true);

  // Word & character stats for direct text
  const textStats = useMemo(() => {
    const trimmed = (activeText || '').trim();
    if (!trimmed) return { words: 0, chars: 0 };
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    return { words, chars: trimmed.length };
  }, [activeText]);

  // Insert markdown helpers into text area
  const insertFormatting = (prefix: string, suffix: string = '') => {
    const el = textAreaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = activeText.substring(start, end) || 'text';
    const replacement = `${prefix}${selected}${suffix}`;
    const newText = activeText.substring(0, start) + replacement + activeText.substring(end);
    setActiveText(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 10);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setRawFile(file);
      onSelectRawFile?.(file);
      setSelectedFile(file.name);
    }
  };

  const handleRemoveFile = () => {
    setRawFile(null);
    onSelectRawFile?.(null);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const canSubmit = useMemo(() => {
    if (activeMethod === 'direct') {
      return textStats.words > 0;
    }
    if (activeMethod === 'upload') {
      return Boolean(selectedFile);
    }
    // both
    return textStats.words > 0 || Boolean(selectedFile);
  }, [activeMethod, textStats.words, selectedFile]);

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (onSubmitAssignment) {
        await onSubmitAssignment({
          directAnswer: activeMethod !== 'upload' ? activeText : undefined,
          file: rawFile,
          fileName: selectedFile || undefined,
          notes: activeNotes || undefined,
        });
      } else {
        setIsSubmitted(true);
      }
      setIsEditMode(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySubmittedText = () => {
    const textToCopy = assignmentSubmission?.directAnswer || activeText;
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Individual Assignment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Complete and submit your work via direct text entry or document upload to demonstrate your learning.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/girl.png"
              alt="Individual Work"
              className="h-full object-contain drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb & Quick Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-medium">
        <div className="flex items-center gap-1.5">
          <span>Assessment Tasks</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>Individual Assignment</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-extrabold text-purple-700">Unit 3: Campus Observation Report</span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
            <Calendar className="w-3.5 h-3.5 text-purple-600" />
            Due: End of Current Module • 23:59 WIB
          </span>
          <span className="flex items-center gap-1 text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-md font-bold">
            <Award className="w-3.5 h-3.5" />
            Max 100 Pts
          </span>
        </div>
      </div>

      {/* Main Grid: Left Workspace (8 cols) & Right Resources (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Instructions & Submission Tabs */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold overflow-x-auto">
              {(['instructions', 'rubric', 'submission', 'feedback'] as const).map((tab) => {
                const labels = {
                  instructions: 'Instructions',
                  rubric: 'Scoring Rubric',
                  submission: 'Submission',
                  feedback: 'Feedback & Grade',
                };
                const isActive = assignmentTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setAssignmentTab(tab)}
                    className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-purple-50 text-purple-700 border-b-2 border-purple-600 font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {labels[tab]}
                    {tab === 'submission' && isSubmitted && (
                      <span className="ml-1.5 px-1.5 py-0.2 text-[9.5px] rounded-full bg-emerald-100 text-emerald-700 font-black">
                        Submitted
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {assignmentTab !== 'submission' && (
              <button
                type="button"
                onClick={() => setAssignmentTab('submission')}
                className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer transition-all shrink-0 flex items-center gap-1 shadow-2xs"
              >
                <span>Go to Submission</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Instructions Content */}
          {assignmentTab === 'instructions' && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-100 text-purple-900 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Task Overview: Campus Observation Report</p>
                  <p className="text-[11px] text-purple-800 mt-0.5">
                    Write a structured 300–350 word observation report detailing campus facilities, academic support centers, and student interactions at Universitas Sugeng Hartono.
                  </p>
                </div>
              </div>

              <h4 className="font-extrabold text-slate-800 text-sm">Step-by-step Guidelines:</h4>
              <ol className="list-decimal list-inside space-y-2 pl-1">
                <li>
                  <strong className="text-slate-800">Introduction:</strong> State the purpose of your observation, the date, and the specific campus locations visited.
                </li>
                <li>
                  <strong className="text-slate-800">Body Paragraphs:</strong>
                  <ul className="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-600">
                    <li>Describe physical facilities (e.g. Language Labs, Library, Eling Studio).</li>
                    <li>Detail the learning atmosphere and academic resources observed.</li>
                    <li>Use appropriate descriptive adjectives and connector transitions (Furthermore, In addition, However).</li>
                  </ul>
                </li>
                <li>
                  <strong className="text-slate-800">Conclusion & Reflection:</strong> Provide your key takeaways and two actionable recommendations for prospective international exchange learners.
                </li>
              </ol>

              <div className="pt-2 border-t border-slate-100">
                <h5 className="font-extrabold text-slate-800 mb-2">Metode Pengumpulan (Submission Options):</h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-purple-50/40 border border-purple-100 flex items-center gap-2.5">
                    <PenTool className="w-5 h-5 text-purple-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Ketik Langsung (Online Text)</p>
                      <p className="text-[10.5px] text-slate-500">Ketik jawaban esai langsung di portal LMS</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-50/40 border border-purple-100 flex items-center gap-2.5">
                    <UploadCloud className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Upload Berkas Dokumen</p>
                      <p className="text-[10.5px] text-slate-500">PDF, DOCX, TXT (Maks. 15 MB)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rubric Content */}
          {assignmentTab === 'rubric' && (
            <div className="space-y-3 text-xs">
              <h4 className="font-extrabold text-slate-800">Assessment Criteria (Total: 100 Points)</h4>
              <div className="space-y-2">
                {[
                  { criterion: 'Content & Depth of Observation', pts: '30 pts', desc: 'Thorough coverage of facilities, activities, and reflection.' },
                  { criterion: 'Organization & Coherence', pts: '25 pts', desc: 'Clear paragraph structure, logical flow, and transition signals.' },
                  { criterion: 'Grammar, Syntax & Vocabulary Range', pts: '25 pts', desc: 'Accurate past simple vs present perfect usage and academic lexicon.' },
                  { criterion: 'Formatting & Submission Guidelines', pts: '20 pts', desc: 'Word count (300-350 words), timely delivery, and professional tone.' },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-slate-800">{item.criterion}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-black shrink-0 text-[11px]">
                      {item.pts}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submission Workspace Content */}
          {assignmentTab === 'submission' && (
            <div className="space-y-5">
              {/* If already submitted and NOT in edit mode: Show Submitted Review Card */}
              {isSubmitted && !isEditMode ? (
                <div className="space-y-4">
                  {/* Status Banner */}
                  <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-emerald-950">
                            Tugas Anda Telah Dikirim!
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-200 text-emerald-800">
                            {assignmentSubmission?.status || 'Submitted'}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-700 mt-0.5 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            Dikirim pada: {assignmentSubmission?.submittedAt || 'Hari ini'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditMode(true)}
                        className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit / Kirim Ulang</span>
                      </button>
                    </div>
                  </div>

                  {/* Submitted Content Display */}
                  <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-purple-600" />
                        <h5 className="text-xs font-extrabold text-slate-800">
                          Rincian Pengumpulan Tugas
                        </h5>
                      </div>
                      {assignmentSubmission?.currentScore !== undefined && assignmentSubmission?.currentScore !== null && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-black">
                          Nilai: {assignmentSubmission.currentScore} / {assignmentSubmission.maxScore}
                        </span>
                      )}
                    </div>

                    {/* Direct Text Preview if available */}
                    {(assignmentSubmission?.directAnswer || activeText) && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                            <PenTool className="w-3.5 h-3.5 text-purple-600" />
                            Teks Jawaban Langsung
                            <span className="text-slate-400 font-normal">
                              ({textStats.words} kata)
                            </span>
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleCopySubmittedText}
                              className="text-[11px] font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
                            >
                              {copiedText ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-600">Disalin!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Salin Teks</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowDirectAnswerView((prev) => !prev)}
                              className="text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                            >
                              {showDirectAnswerView ? 'Sembunyikan' : 'Tampilkan'}
                            </button>
                          </div>
                        </div>

                        {showDirectAnswerView && (
                          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap font-sans">
                            {assignmentSubmission?.directAnswer || activeText}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Attached File Preview if available */}
                    {selectedFile && selectedFile !== 'direct-answer.txt' && (
                      <div className="p-3 rounded-xl bg-white border border-purple-200 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5 truncate">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                            <FileCode className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <p className="font-bold text-slate-800 truncate">{selectedFile}</p>
                            <p className="text-[10px] text-slate-400">Berkas Terlampir</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 font-bold text-[11px] border border-purple-100">
                          Attached
                        </span>
                      </div>
                    )}

                    {/* Notes Preview if available */}
                    {(assignmentSubmission?.notes || activeNotes) && (
                      <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                        <span className="font-bold text-slate-700">Catatan Mahasiswa: </span>
                        <span>{assignmentSubmission?.notes || activeNotes}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Submission Creation / Editing Form */
                <div className="space-y-4">
                  {/* Selector: Submission Mode Tabs */}
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-slate-700 block">
                      Pilih Metode Pengumpulan Tugas:
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setActiveMethod('direct')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          activeMethod === 'direct'
                            ? 'bg-white text-purple-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <PenTool className="w-3.5 h-3.5 text-purple-600" />
                        <span>Ketik Langsung</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMethod('upload')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          activeMethod === 'upload'
                            ? 'bg-white text-purple-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <UploadCloud className="w-3.5 h-3.5 text-purple-600" />
                        <span>Upload Berkas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMethod('both')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          activeMethod === 'both'
                            ? 'bg-white text-purple-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>Ketik &amp; Upload</span>
                      </button>
                    </div>
                  </div>

                  {/* Section A: Direct Text Editor (Visible in 'direct' or 'both') */}
                  {(activeMethod === 'direct' || activeMethod === 'both') && (
                    <div className="space-y-2 rounded-2xl border border-purple-200/80 p-4 bg-purple-50/15">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PenTool className="w-4 h-4 text-purple-600" />
                          <label className="text-xs font-extrabold text-slate-800">
                            Lembar Jawaban Online (Ketik Langsung)
                          </label>
                        </div>

                        {/* Formatting Helper Bar */}
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => insertFormatting('**', '**')}
                            title="Bold"
                            className="p-1 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertFormatting('*', '*')}
                            title="Italic"
                            className="p-1 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertFormatting('### ')}
                            title="Heading"
                            className="px-1.5 py-0.5 rounded text-[10px] font-black hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            H3
                          </button>
                          <button
                            type="button"
                            onClick={() => insertFormatting('\n• ')}
                            title="Bullet List"
                            className="p-1 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <List className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertFormatting('\n1. ')}
                            title="Numbered List"
                            className="p-1 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <ListOrdered className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        ref={textAreaRef}
                        rows={9}
                        value={activeText}
                        onChange={(e) => setActiveText(e.target.value)}
                        placeholder="Tuliskan jawaban esai, laporan observasi, atau ringkasan tugas Anda secara langsung di sini...

Contoh Struktur:
1. Campus Facility Overview:
During my observation at Universitas Sugeng Hartono, the modern language laboratory and digital library stood out as key learning hubs...

2. Reflection & Key Takeaways:
..."
                        className="w-full text-xs p-3.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white font-sans text-slate-800 leading-relaxed placeholder:text-slate-400 min-h-[190px]"
                      />

                      {/* Word Count & Status Footer */}
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <div className="flex items-center gap-3 text-slate-500">
                          <span>
                            Jumlah Kata: <strong className="text-slate-800">{textStats.words}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Karakter: <strong className="text-slate-800">{textStats.chars}</strong>
                          </span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10.5px] ${
                            textStats.words >= 300 && textStats.words <= 350
                              ? 'bg-emerald-100 text-emerald-800'
                              : textStats.words > 0
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          Target: 300–350 kata
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Section B: Document File Uploader (Visible in 'upload' or 'both') */}
                  {(activeMethod === 'upload' || activeMethod === 'both') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-purple-600" />
                          Lampiran Berkas Dokumen:
                        </label>
                        {selectedFile && (
                          <button
                            type="button"
                            onClick={handleRemoveFile}
                            className="text-[11px] text-red-600 hover:text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus Berkas</span>
                          </button>
                        )}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.ppt,.pptx"
                        className="hidden"
                        onChange={handleFileChange}
                      />

                      {!selectedFile ? (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-purple-200 rounded-2xl p-6 text-center bg-purple-50/20 hover:bg-purple-50/40 transition-colors cursor-pointer group"
                        >
                          <UploadCloud className="w-10 h-10 text-purple-500 group-hover:scale-110 transition-transform mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-800">
                            Tarik dan letakkan berkas di sini, atau klik untuk memilih
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Mendukung PDF, DOC, DOCX, TXT hingga 10 MB
                          </p>
                          <span className="mt-3 px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-2xs inline-block">
                            Pilih Berkas
                          </span>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5 truncate">
                            <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0">
                              <FileCode className="w-4 h-4" />
                            </div>
                            <div className="truncate">
                              <p className="text-xs font-bold text-purple-950 truncate">
                                {selectedFile}
                              </p>
                              <p className="text-[10px] text-purple-600">
                                {rawFile ? `${(rawFile.size / 1024 / 1024).toFixed(2)} MB • Berkas Terpilih` : 'Berkas Siap Dikirim'}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1 rounded-lg bg-white hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs cursor-pointer"
                          >
                            Ganti Berkas
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Section C: Optional Notes for Tutor */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Catatan Tambahan untuk Tutor / Dosen (Opsional):
                    </label>
                    <input
                      type="text"
                      value={activeNotes}
                      onChange={(e) => setActiveNotes(e.target.value)}
                      placeholder="Contoh: Mohon masukan khusus pada bagian rekomendasi paragraf 3."
                      className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                    />
                  </div>

                  {/* Submit Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {isEditMode ? (
                      <button
                        type="button"
                        onClick={() => setIsEditMode(false)}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Batal Edit
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Pastikan data tugas sudah lengkap sebelum mengirim.
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!canSubmit || isSubmitting}
                      onClick={handleSubmit}
                      className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                        canSubmit && !isSubmitting
                          ? 'bg-purple-600 hover:bg-purple-700 text-white hover:shadow-purple-200'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Mengirim Tugas...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isEditMode ? 'Simpan Perubahan Tugas' : 'Kirim Tugas (Submit)'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Feedback Content */}
          {assignmentTab === 'feedback' && (
            assignmentSubmission?.status === 'Graded' ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                    <Award className="w-4 h-4 text-emerald-600" />
                    <span>Tutor Evaluation ({assignmentSubmission.gradedBy || 'Dr. Maya Lin, M.Hum.'})</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black">
                    {assignmentSubmission.currentScore} / {assignmentSubmission.maxScore}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-emerald-100">
                  {assignmentSubmission.notes || 'Great effort! Your report meets the rubric expectations.'}
                </p>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                <p className="font-semibold text-slate-600">
                  {isSubmitted ? 'Submission received — awaiting tutor evaluation.' : 'No feedback available yet.'}
                </p>
                <p>Feedback and grades will appear here once your submission is evaluated.</p>
              </div>
            )
          )}
        </div>

        {/* Right 4 Cols: Resources & Submission Format */}
        <div className="lg:col-span-4 space-y-4">
          {/* Key Resources */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-slate-800">
              Key Resources
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-100 text-red-600 text-[10px] font-black flex items-center justify-center">
                    PDF
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Sample Report</p>
                    <p className="text-[10px] text-slate-400">PDF • 1.2 MB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 text-[10px] font-black flex items-center justify-center">
                    DOC
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Useful Expressions</p>
                    <p className="text-[10px] text-slate-400">DOCX • 340 KB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-100 text-red-600 text-[10px] font-black flex items-center justify-center">
                    PDF
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Vocabulary List</p>
                    <p className="text-[10px] text-slate-400">PDF • 850 KB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Submission Format Info */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2.5">
            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              Format Pengumpulan
            </h4>
            <div className="space-y-2 text-[11.5px] text-slate-600 leading-relaxed">
              <div className="p-2 rounded-lg bg-purple-50/50 border border-purple-100/80">
                <span className="font-bold text-purple-900 block">1. Ketik Langsung (Online Text):</span>
                <span>Tulis jawaban langsung di editor teks LMS (Rekomendasi 300–350 kata).</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="font-bold text-slate-800 block">2. Upload Dokumen:</span>
                <span>Format: PDF, DOCX, TXT (Maks. 15 MB).</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="font-bold text-slate-800 block">3. Kombinasi Keduanya:</span>
                <span>Ketik ringkasan / eksekutif summary + lampirkan dokumen lengkap.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
