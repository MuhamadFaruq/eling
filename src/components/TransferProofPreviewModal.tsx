import React, { useEffect, useState } from 'react';
import { Download, Eye, Loader2, X } from 'lucide-react';
import { TOKEN_KEY } from '../lib/apiClient';

interface TransferProofPreviewModalProps {
  fileId: string | null;
  title?: string;
  onClose: () => void;
}

export const TransferProofPreviewModal: React.FC<TransferProofPreviewModalProps> = ({
  fileId,
  title = 'Preview Bukti Transfer',
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) {
      setBlobUrl(null);
      setMimeType('');
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    const token =
      typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch(`/api/files/${encodeURIComponent(fileId)}/download`, { headers })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contentType = res.headers.get('content-type') || '';
        const blob = await res.blob();
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setMimeType(contentType || blob.type || '');
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setError('Gagal memuat preview bukti transfer.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [fileId]);

  useEffect(() => {
    if (!fileId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fileId, onClose]);

  if (!fileId) return null;

  const isPdf = mimeType.toLowerCase().includes('pdf');

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            {blobUrl && (
              <a
                href={blobUrl}
                download={`bukti-transfer-${fileId}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 flex items-center justify-center bg-slate-50/60 min-h-[300px]">
          {loading ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memuat preview...</span>
            </div>
          ) : error ? (
            <p className="text-xs font-semibold text-rose-600">{error}</p>
          ) : blobUrl ? (
            isPdf ? (
              <iframe
                src={blobUrl}
                title={title}
                className="w-full h-[65vh] rounded-xl border border-slate-200 bg-white"
              />
            ) : (
              <img
                src={blobUrl}
                alt={title}
                className="max-h-[68vh] w-auto max-w-full rounded-xl border border-slate-200 shadow-xs object-contain bg-white"
              />
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};
