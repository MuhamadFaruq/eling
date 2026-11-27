import React, { useState } from 'react';
import { Upload, CheckCircle2, Check, HelpCircle, Ticket, X } from 'lucide-react';
import type { StudentSupportTicket } from '../../controllers/useHelpSupport';
import { uploadBinaryFile, UploadedFileMeta } from '../../../lib/apiClient';

interface SubmitRequestViewProps {
  requestCategory: string;
  setRequestCategory: (cat: string) => void;
  requestSubject: string;
  setRequestSubject: (subj: string) => void;
  requestDescription: string;
  setRequestDescription: (desc: string) => void;
  requestSuccess: boolean;
  onSubmit: (e: React.FormEvent) => void;
  tickets?: StudentSupportTicket[];
  onNavigateToFaqs?: () => void;
  onNavigateToHelpCenter?: () => void;
}

export const SubmitRequestView: React.FC<SubmitRequestViewProps> = ({
  requestCategory,
  setRequestCategory,
  requestSubject,
  setRequestSubject,
  requestDescription,
  setRequestDescription,
  requestSuccess,
  onSubmit,
  tickets = [],
  onNavigateToFaqs,
  onNavigateToHelpCenter,
}) => {
  const categories = [
    'Account & Login',
    'Learning Content',
    'Assessment & Grading',
    'Technical Issue',
    'Feature Request',
    'Other',
  ];

  const [attachedFile, setAttachedFile] = useState<UploadedFileMeta | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const latestTicketId = tickets[0]?.ticketId;

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const meta = await uploadBinaryFile(file, 'submissions');
      setAttachedFile(meta);
      if (!requestDescription.includes(meta.downloadUrl)) {
        const note = `\n[Attachment: ${meta.originalName} (${meta.downloadUrl})]`;
        setRequestDescription(`${requestDescription}${note}`.trim());
      }
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload attachment.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-3">
        <h2 className="text-lg font-bold text-gray-900">Submit a Request</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Let us know how we can help. Our support team will get back to you as soon as possible.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Request Form & Submitted Tickets (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            {requestSuccess && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Your request has been submitted successfully!{' '}
                  {latestTicketId ? `Ticket ${latestTicketId} created.` : 'Support ticket created.'} We will reply within 24 hours.
                </span>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-5">
              {/* Request Category Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-2">
                  Request Type: <span className="text-gray-400 font-normal">Select a category</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const isSelected = requestCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setRequestCategory(cat)}
                        className={`p-2.5 rounded-xl text-xs font-semibold border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-teal-500 bg-teal-50/50 text-teal-800 font-bold shadow-2xs'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate">{cat}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">Subject</label>
                <input
                  type="text"
                  placeholder="Brief summary of your issue or inquiry"
                  value={requestSubject}
                  onChange={(e) => setRequestSubject(e.target.value)}
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">Description</label>
                <textarea
                  rows={5}
                  placeholder="Please provide detailed information about your issue, steps to reproduce, or any relevant error messages..."
                  value={requestDescription}
                  onChange={(e) => setRequestDescription(e.target.value)}
                  required
                  className="w-full text-xs p-3.5 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all resize-none"
                />
              </div>

              {/* Attachments */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Attachments <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <label className="block border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-teal-400 transition-colors cursor-pointer bg-gray-50/50">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
                    onChange={handleAttachmentChange}
                    className="sr-only"
                  />
                  <Upload className="w-5 h-5 text-gray-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-gray-700">
                    {isUploading
                      ? 'Uploading attachment...'
                      : attachedFile
                      ? `${attachedFile.originalName} (${attachedFile.sizeLabel})`
                      : 'Choose File to Attach'}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    PDF, PNG, JPG, WEBP, DOC/DOCX &lt; 10 MB
                  </p>
                </label>
                {attachedFile && (
                  <div className="mt-2 flex items-center justify-between text-[11px] bg-teal-50 text-teal-800 px-3 py-1.5 rounded-lg border border-teal-200">
                    <span className="truncate font-semibold">Attached: {attachedFile.originalName}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      className="text-teal-700 hover:text-teal-900 ml-2 cursor-pointer"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {uploadError && (
                  <p className="mt-2 text-[11px] font-semibold text-rose-600">{uploadError}</p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm shadow-teal-600/20 transition-colors cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>

          {/* My Submitted Tickets History (persisted in MySQL) */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-gray-900">My Submitted Tickets</h3>
              </div>
              <span className="text-[11px] text-gray-400 font-semibold">
                {tickets.length} ticket{tickets.length === 1 ? '' : 's'}
              </span>
            </div>

            {tickets.length === 0 ? (
              <p className="text-xs text-gray-500 py-3">
                You have not submitted any support tickets yet.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {tickets.map((tk) => (
                  <div key={tk.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                          {tk.ticketId}
                        </span>
                        <span className="text-[11px] font-medium text-gray-500">{tk.category}</span>
                      </div>
                      <p className="text-xs font-bold text-gray-800 mt-1">{tk.subject}</p>
                      {tk.description && (
                        <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{tk.description}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          tk.status === 'Resolved' || tk.status === 'Closed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tk.status === 'In Progress'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {tk.status}
                      </span>
                      <p className="text-[10px] text-gray-400 mt-1">{tk.lastUpdated}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Before You Submit Guidelines (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-gray-900">Before you submit</h3>
            </div>

            <div className="space-y-3.5 text-xs text-gray-600">
              <div
                onClick={onNavigateToFaqs}
                className="p-3 rounded-xl border border-gray-100 hover:border-teal-200 hover:bg-teal-50/20 transition-all cursor-pointer group"
              >
                <h4 className="font-bold text-gray-800 group-hover:text-teal-700">
                  1. Check our FAQs &rarr;
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Most common issues with logins and scoring are answered instantly.
                </p>
              </div>

              <div
                onClick={onNavigateToHelpCenter}
                className="p-3 rounded-xl border border-gray-100 hover:border-teal-200 hover:bg-teal-50/20 transition-all cursor-pointer group"
              >
                <h4 className="font-bold text-gray-800 group-hover:text-teal-700">
                  2. Search the Help Center &rarr;
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Read step-by-step documentation on assignments and quizzes.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-gray-50/70 border border-gray-100">
                <h4 className="font-bold text-gray-800">3. Describe your issue clearly</h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Mention the specific unit, task title, and date the problem occurred.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-gray-50/70 border border-gray-100">
                <h4 className="font-bold text-gray-800">4. Attach screenshots</h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Visual proof of the error speeds up our resolution time by 3x!
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 flex justify-center">
            <img
              src="/image/girl.png"
              alt="Help Guidelines"
              className="w-28 h-28 object-contain"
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
