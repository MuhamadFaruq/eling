import React, { useState } from 'react';
import {
  FolderOpen,
  FileText,
  Download,
  Headphones,
  CheckCircle2,
  FileCheck,
} from 'lucide-react';

export const ProgramResourcesTab: React.FC = () => {
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const resources = [
    {
      id: 'res-1',
      title: 'TOEFL ITP High-Yield Grammar & Inversion Cheat Sheet',
      type: 'PDF Document',
      size: '2.4 MB',
      updated: 'Diperbarui 10 Feb 2025',
      icon: <FileText className="w-5 h-5 text-red-500" />,
      downloads: 1420,
    },
    {
      id: 'res-2',
      title: '500 Essential Academic Words (AWL) with Audio Sentences',
      type: 'PDF Vocabulary Guide',
      size: '4.8 MB',
      updated: 'Diperbarui 18 Feb 2025',
      icon: <FileText className="w-5 h-5 text-indigo-500" />,
      downloads: 980,
    },
    {
      id: 'res-3',
      title: 'Listening Section 1 MP3 Audio Exercises (Pack 1-5)',
      type: 'Audio ZIP Archive',
      size: '42.1 MB',
      updated: 'Diperbarui 1 Mar 2025',
      icon: <Headphones className="w-5 h-5 text-teal-500" />,
      downloads: 750,
    },
    {
      id: 'res-4',
      title: 'Official Raw-to-Scaled Score Conversion Matrix (ETS Standard)',
      type: 'PDF Reference',
      size: '850 KB',
      updated: 'Diperbarui 15 Jan 2025',
      icon: <FileCheck className="w-5 h-5 text-emerald-500" />,
      downloads: 2150,
    },
  ];

  const handleDownload = (name: string) => {
    setDownloadMsg(`Mengunduh berkas: ${name}...`);
    setTimeout(() => setDownloadMsg(null), 3000);
  };

  return (
    <div className="space-y-4">
      {downloadMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadMsg}</span>
        </div>
      )}

      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <FolderOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Additional Materials &amp; Resources</h3>
            <p className="text-xs text-slate-400">Download reading materials, vocabulary lists, grammar summaries, and audio files</p>
          </div>
        </div>

        <div className="space-y-3">
          {resources.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-slate-50 hover:border-slate-200 transition-all gap-3"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="p-2.5 rounded-xl bg-white shadow-2xs border border-slate-100 shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 leading-snug truncate sm:whitespace-normal">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400 flex-wrap">
                    <span>{item.type}</span>
                    <span>•</span>
                    <span>{item.size}</span>
                    <span>•</span>
                    <span>{item.updated}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDownload(item.title)}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 text-slate-700 font-semibold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-end sm:self-center"
              >
                <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                <span>Download</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
