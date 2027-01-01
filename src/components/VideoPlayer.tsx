import React, { useEffect, useState } from 'react';
import { apiFetch, getDirectMediaApiBaseUrl } from '../lib/apiClient';

const UPLOADED_FILE = /^\/api\/files\/([^/?]+)\/download$/;

/** <video> that can also play uploaded files, which need a signed playback URL. */
export const VideoPlayer: React.FC<React.VideoHTMLAttributes<HTMLVideoElement>> = ({
  src,
  className,
  onError,
  ...props
}) => {
  const fileId = typeof src === 'string' ? src.match(UPLOADED_FILE)?.[1] : undefined;
  const [signed, setSigned] = useState<{ fileId: string; url: string }>();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!fileId) {
      setErrorMsg(null);
      return;
    }
    let cancelled = false;
    setErrorMsg(null);

    apiFetch(`/api/files/${fileId}/stream-url`)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.data?.url) {
          throw new Error(json?.message || 'Video tidak tersedia atau sesi berakhir.');
        }
        if (!cancelled) {
          const base = getDirectMediaApiBaseUrl();
          const url = String(json.data.url).startsWith('http')
            ? String(json.data.url)
            : `${base}${json.data.url}`;
          setSigned({ fileId, url });
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Gagal memuat tautan video.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fileId, retryKey]);

  const resolved = fileId ? (signed?.fileId === fileId ? signed.url : undefined) : src;

  if (fileId && errorMsg) {
    return (
      <div
        className={`${className || 'w-full aspect-video rounded-xl'} bg-slate-900 text-slate-200 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs`}
      >
        <p className="font-bold text-rose-300">{errorMsg}</p>
        <button
          type="button"
          onClick={() => setRetryKey((k) => k + 1)}
          className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
        >
          Muat Ulang Video
        </button>
      </div>
    );
  }

  if (fileId && !resolved) {
    return (
      <div
        className={`${className || 'w-full aspect-video rounded-xl'} bg-slate-900 text-slate-300 flex items-center justify-center p-4 text-xs font-semibold`}
      >
        Memuat video...
      </div>
    );
  }

  return (
    <video
      {...props}
      className={className}
      src={resolved}
      onError={(e) => {
        if (fileId) {
          setErrorMsg('File video gagal diputar atau tidak ditemukan di server.');
        }
        onError?.(e);
      }}
    />
  );
};
