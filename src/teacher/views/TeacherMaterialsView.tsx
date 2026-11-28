import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Upload,
  Download,
  Headphones,
  Search,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { TeacherProposalSection } from './components/TeacherProposalSection';
import { teacherApi } from '../services/teacherApi';
import { uploadBinaryFile, downloadAuthenticatedFile } from '../../lib/apiClient';

interface MaterialItem {
  id: string;
  title: string;
  program: string;
  classCode: string;
  type: string;
  size: string;
  updatedAt: string;
  iconType: 'pdf' | 'audio' | 'worksheet' | 'rubric';
  downloads: number;
  fileId?: string;
}

function renderMaterialIcon(iconType: MaterialItem['iconType']) {
  if (iconType === 'audio') return <Headphones className="w-5 h-5 text-teal-500" />;
  if (iconType === 'worksheet') return <FileText className="w-5 h-5 text-emerald-500" />;
  if (iconType === 'rubric') return <FileText className="w-5 h-5 text-amber-500" />;
  return <FileText className="w-5 h-5 text-indigo-500" />;
}

export const TeacherMaterialsView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [materials, setMaterials] = useState<MaterialItem[]>([
    {
      id: 'm-1',
      title: 'Slide Deck: Advanced Subject-Verb Inversion & Conditionals',
      program: 'TOEFL ITP Preparation',
      classCode: 'TOEFL-01',
      type: 'Presentation Slides (PDF)',
      size: '6.4 MB',
      updatedAt: 'March 18, 2025',
      iconType: 'pdf',
      downloads: 48,
    },
    {
      id: 'm-2',
      title: 'Audio Package: TOEFL Listening Part A & B Practice Tests 1-10',
      program: 'TOEFL ITP Preparation',
      classCode: 'TOEFL-01',
      type: 'Audio Archive (ZIP)',
      size: '54.2 MB',
      updatedAt: 'March 12, 2025',
      iconType: 'audio',
      downloads: 64,
    },
    {
      id: 'm-3',
      title: 'Worksheet: Academic Synthesis & Paraphrasing Drill',
      program: 'Academic English Readiness',
      classCode: 'AER-02',
      type: 'Student Worksheet (PDF)',
      size: '2.1 MB',
      updatedAt: 'March 15, 2025',
      iconType: 'worksheet',
      downloads: 32,
    },
    {
      id: 'm-4',
      title: 'Diagnostic Placement Test Answer Keys & Scoring Rubrics',
      program: 'General English (USH)',
      classCode: 'GE-03',
      type: 'Rubric Guide (PDF)',
      size: '1.4 MB',
      updatedAt: 'March 10, 2025',
      iconType: 'rubric',
      downloads: 85,
    },
  ]);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newClass, setNewClass] = useState('TOEFL-01');
  const [selectedRawFile, setSelectedRawFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getMaterials()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setMaterials(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = materials.filter(
    (m) =>
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.classCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDownload = async (item: MaterialItem) => {
    try {
      const res = await teacherApi.trackDownload(item.id);
      if (res.success && res.data) {
        setMaterials((prev) =>
          prev.map((m) => (m.id === item.id ? { ...m, downloads: res.data.downloads } : m))
        );
      }
    } catch {
      setMaterials((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, downloads: m.downloads + 1 } : m))
      );
    }
    if (item.fileId) {
      try {
        await downloadAuthenticatedFile(item.fileId, item.title);
      } catch {
        setToastMessage(`Failed to download attachment: ${item.title}`);
        setTimeout(() => setToastMessage(null), 3000);
        return;
      }
    }
    setToastMessage(`Downloading material file: ${item.title}`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || isUploading) return;

    const programName =
      newClass === 'TOEFL-01'
        ? 'TOEFL ITP Preparation'
        : newClass === 'GE-03'
        ? 'General English (USH)'
        : 'Academic English Readiness';

    setIsUploading(true);
    try {
      let uploadedFileId: string | undefined;
      let uploadedSize = '3.2 MB';
      let uploadedType = 'Supplementary Material (PDF)';
      let iconType: MaterialItem['iconType'] = 'pdf';

      if (selectedRawFile) {
        const uploaded = await uploadBinaryFile(selectedRawFile, 'materials');
        uploadedFileId = uploaded.id;
        uploadedSize = uploaded.sizeLabel;
        const lower = selectedRawFile.name.toLowerCase();
        if (lower.endsWith('.mp3') || lower.endsWith('.wav') || lower.endsWith('.m4a') || lower.endsWith('.zip')) {
          iconType = 'audio';
          uploadedType = 'Audio Package';
        } else if (lower.endsWith('.doc') || lower.endsWith('.docx')) {
          iconType = 'worksheet';
          uploadedType = 'Student Worksheet';
        }
      }

      const res = await teacherApi.createMaterial({
        title: newTitle.trim(),
        classCode: newClass,
        program: programName,
        type: uploadedType,
        size: uploadedSize,
        iconType,
        fileId: uploadedFileId,
      });
      if (res.data) {
        setMaterials([res.data, ...materials]);
      }
      setIsUploadModalOpen(false);
      setNewTitle('');
      setSelectedRawFile(null);
      setToastMessage(`Material "${newTitle.trim()}" saved to server & database.`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      setToastMessage(err?.message || 'Failed to upload material file. Please check the file format.');
      setTimeout(() => setToastMessage(null), 3500);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner with Illustration */}
      <TeacherHeroBanner
        icon={<FileText className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="Teaching Materials & Resource Bank"
        description="Manage lecture slides, PDF student worksheets, structured curriculum modules, and standardized listening audio banks."
        image="/image/smartbook-hero-art.png"
        imageAlt="SmartBook & Learning Materials"
        imageStyle="contain"
      />

      {/* Teacher Proposal Section */}
      <TeacherProposalSection
        onNotify={(msg) => {
          setToastMessage(msg);
          setTimeout(() => setToastMessage(null), 3500);
        }}
      />

      {/* Action & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search materials by title or class..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Upload New Material</span>
          </button>
        </div>
      </div>

      {/* Materials List */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-2xs hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                {renderMaterialIcon(item.iconType)}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    {item.classCode}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">{item.program}</span>
                  <span className="text-xs text-slate-400">• Updated: {item.updatedAt}</span>
                </div>

                <h3 className="text-sm font-bold text-slate-800">{item.title}</h3>
                <p className="text-xs text-slate-400">
                  {item.type} • Size: {item.size} • Downloaded {item.downloads} times by students
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
              <button
                onClick={() => handleDownload(item)}
                className="px-3.5 py-2 bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 text-slate-700 font-semibold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Download</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleUploadSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">Upload New Teaching Material</h3>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Material Title:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TOEFL Section 2 Week 4 Slides..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Class:</label>
                <select
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                >
                  <option value="TOEFL-01">TOEFL-01 - TOEFL ITP Preparation</option>
                  <option value="AER-02">AER-02 - Academic English Readiness</option>
                  <option value="GE-03">GE-03 - General English USH</option>
                </select>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center space-y-2 hover:border-teal-400 transition-colors cursor-pointer bg-slate-50"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,.mp3,.wav,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setSelectedRawFile(file);
                    if (file && !newTitle.trim()) {
                      setNewTitle(file.name.replace(/\.[^/.]+$/, ''));
                    }
                  }}
                />
                <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {selectedRawFile
                    ? `Selected: ${selectedRawFile.name} (${Math.max(1, Math.round(selectedRawFile.size / 1024))} KB)`
                    : 'Click here to select a material file from your device'}
                </p>
                <p className="text-[10px] text-slate-400">Supported formats: PDF, PPTX, DOCX, ZIP, MP3 (max 25 MB)</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setSelectedRawFile(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs cursor-pointer disabled:opacity-60"
              >
                {isUploading ? 'Uploading...' : 'Upload File'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
