import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Users,
  ChevronRight,
  Calendar,
  Presentation,
  Crown,
  MessageSquare,
  PenTool,
  UploadCloud,
  FileCode,
  CheckCircle2,
  Trash2,
  Edit3,
  Copy,
  Check,
  Sparkles,
  Paperclip,
  Clock,
  Layers,
  Star,
} from 'lucide-react';
import { GroupMember } from '../../models/assessmentTaskModel';
import { studentApi } from '../../services/studentApi';

interface GroupAssignmentViewProps {
  members: GroupMember[];
  onSubmitAssignment?: (customPayload?: {
    directAnswer?: string;
    file?: File | null;
    fileName?: string;
    notes?: string;
    taskTitle?: string;
    taskType?: 'Group Assignment';
  }) => Promise<void> | void;
}

export const GroupAssignmentView: React.FC<GroupAssignmentViewProps> = ({
  members,
  onSubmitAssignment,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'members' | 'discussion' | 'submission' | 'peer'>('details');
  const [peerTarget, setPeerTarget] = useState<string>(() => members[0]?.name || 'Team Member');
  const [peerCollab, setPeerCollab] = useState<number>(5);
  const [peerQuality, setPeerQuality] = useState<number>(5);
  const [peerTimeliness, setPeerTimeliness] = useState<number>(5);
  const [peerComment, setPeerComment] = useState<string>('');
  const [peerSaving, setPeerSaving] = useState<boolean>(false);
  const [peerNotice, setPeerNotice] = useState<string | null>(null);
  const [savedPeers, setSavedPeers] = useState<
    { id: string; peerName: string; collaborationScore: number; qualityScore: number; timelinessScore: number; comment: string }[]
  >([]);

  useEffect(() => {
    let active = true;
    studentApi
      .getPeerEvaluations('group-unit3')
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setSavedPeers(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmitPeerEval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!peerTarget || peerSaving) return;
    setPeerSaving(true);
    setPeerNotice(null);
    try {
      await studentApi.submitPeerEvaluation({
        peerName: peerTarget,
        assignmentKey: 'group-unit3',
        collaborationScore: peerCollab,
        qualityScore: peerQuality,
        timelinessScore: peerTimeliness,
        comment: peerComment.trim(),
      });
      setPeerNotice(`Peer evaluation for ${peerTarget} saved.`);
      setPeerComment('');
      const refreshed = await studentApi.getPeerEvaluations('group-unit3');
      if (refreshed?.success && Array.isArray(refreshed.data)) {
        setSavedPeers(refreshed.data);
      }
    } catch (err: unknown) {
      setPeerNotice(err instanceof Error ? err.message : 'Failed to save peer evaluation.');
    } finally {
      setPeerSaving(false);
    }
  };

  // Submission interactive states
  const [submissionMethod, setSubmissionMethod] = useState<'direct' | 'upload' | 'both'>('both');
  const [directAnswer, setDirectAnswer] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const textStats = useMemo(() => {
    const trimmed = directAnswer.trim();
    if (!trimmed) return { words: 0, chars: 0 };
    return {
      words: trimmed.split(/\s+/).filter(Boolean).length,
      chars: trimmed.length,
    };
  }, [directAnswer]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setRawFile(file);
      setSelectedFile(file.name);
    }
  };

  const handleRemoveFile = () => {
    setRawFile(null);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const canSubmit = useMemo(() => {
    if (submissionMethod === 'direct') return textStats.words > 0;
    if (submissionMethod === 'upload') return Boolean(selectedFile);
    return textStats.words > 0 || Boolean(selectedFile);
  }, [submissionMethod, textStats.words, selectedFile]);

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (onSubmitAssignment) {
        await onSubmitAssignment({
          taskTitle: 'Group Project: Campus Life Presentation',
          taskType: 'Group Assignment',
          directAnswer: submissionMethod !== 'upload' ? directAnswer : undefined,
          file: rawFile,
          fileName: selectedFile || undefined,
          notes: notes.trim() || undefined,
        });
      }
      setIsSubmitted(true);
      setIsEditMode(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyText = () => {
    if (directAnswer) {
      navigator.clipboard.writeText(directAnswer);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#FFF1F2] via-[#FFE4E6] to-[#FFF1F2] rounded-2xl border border-rose-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Group Assignment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Collaborate with your peers to complete meaningful tasks via online project notes or presentation upload.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-campus-life.webp"
              alt="Group Collaboration"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-medium">
        <div className="flex items-center gap-1.5">
          <span>Assessment Tasks</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>Group Assignment</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>Unit 3: Campus Life</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-rose-600 font-extrabold">Group Project: Campus Life Presentation</span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
            <Calendar className="w-3.5 h-3.5 text-rose-600" />
            Due: End of Current Module • 23:59 WIB
          </span>
          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold border border-rose-200">
            Group 3 • 4 Members
          </span>
        </div>
      </div>

      {/* Header Info Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Project Task: 5–7 Minute Campus Life Presentation
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Submit your group slide deck, script summary, or video recording link for team evaluation.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('submission')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>Buka Submission</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid: Left Task Details (8 cols) & Right Group Members (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Instructions & Submission Tabs */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold overflow-x-auto">
            {(['details', 'members', 'discussion', 'submission', 'peer'] as const).map((tab) => {
              const labels = {
                details: 'Task Details',
                members: 'Group Members',
                discussion: 'Discussion Room',
                submission: 'Submission',
                peer: 'Peer Evaluation',
              };
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-rose-50 text-rose-700 border-b-2 border-rose-600 font-extrabold'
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

          {/* Details Content */}
          {activeTab === 'details' && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <h4 className="font-extrabold text-slate-800 text-sm">Task Instructions</h4>
              <ol className="list-decimal list-inside space-y-2 pl-1">
                <li>Work collaboratively in your designated group of 4 members.</li>
                <li>
                  Create a 5–7 minute presentation about campus life and facilities at Universitas Sugeng Hartono.
                </li>
                <li>
                  Include the following key elements:
                  <ul className="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-600">
                    <li>Key facilities (Labs, Library, Language Center),</li>
                    <li>Student organizations and academic support services,</li>
                    <li>Team reflection and personal impressions.</li>
                  </ul>
                </li>
                <li>Ketik naskah presentasi atau executive summary langsung, lalu unggah file presentasi (PPT / PDF).</li>
              </ol>

              <div className="pt-2 border-t border-slate-100">
                <h5 className="font-extrabold text-slate-800 mb-2">Submission Requirements</h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                    <Presentation className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Presentation File</p>
                      <p className="text-[10.5px] text-slate-500">PPT / PDF (Maks. 25 MB)</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                    <PenTool className="w-5 h-5 text-purple-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Executive Summary</p>
                      <p className="text-[10.5px] text-slate-500">Ketik ringkasan langsung di LMS</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Discussion Content */}
          {activeTab === 'discussion' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 flex items-center gap-2 text-xs text-rose-900">
                <MessageSquare className="w-4 h-4 text-rose-600" />
                <span>Group Chat space for Group 3 is active!</span>
              </div>
              <p className="text-xs text-slate-500 text-center py-6">
                Use this board to coordinate roles: slide deck, script drafting, and speaking order.
              </p>
            </div>
          )}

          {/* Group Submission Content */}
          {activeTab === 'submission' && (
            <div className="space-y-4">
              {isSubmitted && !isEditMode ? (
                /* Submitted Success Summary */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-emerald-950">
                            Tugas Kelompok Telah Dikirim!
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-200 text-emerald-800">
                            Awaiting Evaluation
                          </span>
                        </div>
                        <p className="text-xs text-emerald-700 mt-0.5 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pengumpulan oleh Group 3 • Menunggu penilaian tutor</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsEditMode(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Pengumpulan</span>
                    </button>
                  </div>

                  <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-rose-600" />
                      <h5 className="font-extrabold text-slate-800">Rincian Pengumpulan Kelompok</h5>
                    </div>

                    {directAnswer && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700 flex items-center gap-1.5">
                            <PenTool className="w-3.5 h-3.5 text-rose-600" />
                            Ringkasan Naskah Presentasi ({textStats.words} kata)
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyText}
                            className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedText ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedText ? 'Disalin!' : 'Salin Teks'}</span>
                          </button>
                        </div>
                        <div className="p-3 rounded-xl bg-white border border-slate-200 whitespace-pre-wrap leading-relaxed text-slate-800 max-h-56 overflow-y-auto">
                          {directAnswer}
                        </div>
                      </div>
                    )}

                    {selectedFile && (
                      <div className="p-3 rounded-xl bg-white border border-rose-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 truncate">
                          <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                            <FileCode className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <p className="font-bold text-slate-800 truncate">{selectedFile}</p>
                            <p className="text-[10px] text-slate-400">Berkas Slide Kelompok</p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-100">
                          Attached
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Submission Input Form */
                <div className="space-y-4">
                  {/* Selector Tabs */}
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-slate-700 block">
                      Pilih Metode Pengumpulan Kelompok:
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSubmissionMethod('direct')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          submissionMethod === 'direct'
                            ? 'bg-white text-rose-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <PenTool className="w-3.5 h-3.5 text-rose-600" />
                        <span>Ketik Langsung</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubmissionMethod('upload')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          submissionMethod === 'upload'
                            ? 'bg-white text-rose-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <UploadCloud className="w-3.5 h-3.5 text-rose-600" />
                        <span>Upload Berkas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubmissionMethod('both')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          submissionMethod === 'both'
                            ? 'bg-white text-rose-700 shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-rose-600" />
                        <span>Ketik &amp; Upload</span>
                      </button>
                    </div>
                  </div>

                  {/* Direct Text Editor */}
                  {(submissionMethod === 'direct' || submissionMethod === 'both') && (
                    <div className="space-y-2 rounded-2xl border border-rose-200/80 p-4 bg-rose-50/15">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <PenTool className="w-4 h-4 text-rose-600" />
                          Ringkasan Eksekutif / Naskah Presentasi Kelompok:
                        </label>
                        <span className="text-[11px] text-slate-500">
                          {textStats.words} kata • {textStats.chars} karakter
                        </span>
                      </div>

                      <textarea
                        rows={7}
                        value={directAnswer}
                        onChange={(e) => setDirectAnswer(e.target.value)}
                        placeholder="Tuliskan ringkasan presentasi kelompok, pembagian peran anggota, dan poin-poin utama presentasi di sini..."
                        className="w-full text-xs p-3.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white font-sans text-slate-800 leading-relaxed placeholder:text-slate-400 min-h-[160px]"
                      />
                    </div>
                  )}

                  {/* File Upload */}
                  {(submissionMethod === 'upload' || submissionMethod === 'both') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-rose-600" />
                          Berkas Presentasi (PPT / PDF / Dokumen):
                        </label>
                        {selectedFile && (
                          <button
                            type="button"
                            onClick={handleRemoveFile}
                            className="text-[11px] text-red-600 hover:text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".ppt,.pptx,.pdf,.doc,.docx,.zip"
                        className="hidden"
                        onChange={handleFileChange}
                      />

                      {!selectedFile ? (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-rose-200 rounded-2xl p-6 text-center bg-rose-50/20 hover:bg-rose-50/40 transition-colors cursor-pointer group"
                        >
                          <UploadCloud className="w-10 h-10 text-rose-500 group-hover:scale-110 transition-transform mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-800">
                            Tarik dan letakkan slide presentasi kelompok di sini
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Mendukung PPT, PPTX, PDF, DOC, DOCX, ZIP hingga 10 MB
                          </p>
                          <span className="mt-3 px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-2xs inline-block">
                            Pilih Berkas Kelompok
                          </span>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5 truncate">
                            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                              <FileCode className="w-4 h-4" />
                            </div>
                            <div className="truncate">
                              <p className="text-xs font-bold text-rose-950 truncate">
                                {selectedFile}
                              </p>
                              <p className="text-[10px] text-rose-600">
                                {rawFile ? `${(rawFile.size / 1024 / 1024).toFixed(2)} MB • Berkas Terpilih` : 'Berkas Siap Dikirim'}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1 rounded-lg bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs cursor-pointer"
                          >
                            Ganti Berkas
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Catatan Tambahan untuk Tutor (Opsional):
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Slide nomor 4 dan 5 dibawakan oleh Citra dan Bima."
                      className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {isEditMode ? (
                      <button
                        type="button"
                        onClick={() => setIsEditMode(false)}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Batal
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Pengiriman tugas ini mewakili Group 3.
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!canSubmit || isSubmitting}
                      onClick={handleSubmit}
                      className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                        canSubmit && !isSubmitting
                          ? 'bg-rose-600 hover:bg-rose-700 text-white hover:shadow-rose-200'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Mengirim Tugas Kelompok...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isEditMode ? 'Simpan Perubahan' : 'Kirim Tugas Kelompok'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Peer Evaluation Content */}
          {activeTab === 'peer' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-extrabold text-slate-800 text-sm">Peer Evaluation Rubric</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rate each group member&apos;s collaboration, work quality, and timeliness (1–5 stars). Saved securely to your academic record.
                </p>
              </div>

              <form onSubmit={handleSubmitPeerEval} className="space-y-3.5 rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Select Group Member</label>
                  <select
                    value={peerTarget}
                    onChange={(e) => setPeerTarget(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  >
                    {members.map((m, i) => (
                      <option key={i} value={m.name}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Collaboration', val: peerCollab, set: setPeerCollab },
                    { label: 'Work Quality', val: peerQuality, set: setPeerQuality },
                    { label: 'Timeliness', val: peerTimeliness, set: setPeerTimeliness },
                  ].map((criterion) => (
                    <div key={criterion.label} className="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-700">{criterion.label}</p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => criterion.set(n)}
                            aria-label={`${criterion.label} ${n} stars`}
                            className="cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= criterion.val ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Constructive Feedback (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={peerComment}
                    onChange={(e) => setPeerComment(e.target.value)}
                    placeholder="Share one strength and one suggestion for your teammate..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  />
                </div>

                {peerNotice && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {peerNotice}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={peerSaving}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {peerSaving ? 'Saving...' : 'Save Peer Evaluation'}
                  </button>
                </div>
              </form>

              {savedPeers.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Submitted Evaluations ({savedPeers.length})
                  </p>
                  {savedPeers.map((ev) => (
                    <div key={ev.id} className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800">{ev.peerName}</p>
                        {ev.comment && <p className="text-slate-500 mt-0.5">{ev.comment}</p>}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                        <span>Collab {ev.collaborationScore}/5</span>
                        <span>·</span>
                        <span>Quality {ev.qualityScore}/5</span>
                        <span>·</span>
                        <span>Time {ev.timelinessScore}/5</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Group Members (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-800">
              Group Members ({members.length})
            </h4>
            <span className="text-[11px] font-bold text-rose-600">Group 3</span>
          </div>

          <div className="space-y-2.5">
            {members.map((member, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <div className="truncate">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-slate-400">Student</p>
                  </div>
                </div>

                {member.role === 'Leader' ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 flex items-center gap-1 shrink-0">
                    <Crown className="w-3 h-3 text-amber-600" />
                    Leader
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-600 shrink-0">
                    Member
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
