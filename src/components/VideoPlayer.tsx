import React, { useEffect, useState } from 'react';
import { apiFetch, getDirectMediaApiBaseUrl } from '../lib/apiClient';

const UPLOADED_FILE = /^\/api\/files\/([^/?]+)\/download$/;
const signedUrlCache = new Map<string, string>();

export function useSignedMediaUrl(src?: string, retryKey = 0) {
  const fileId = typeof src === 'string' ? src.match(UPLOADED_FILE)?.[1] : undefined;
  const cached = fileId ? signedUrlCache.get(fileId) : undefined;
  const [signed, setSigned] = useState<{ fileId: string; url: string } | undefined>(
    fileId && cached ? { fileId, url: cached } : undefined
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) {
      setErrorMsg(null);
      return;
    }
    if (retryKey === 0 && signedUrlCache.has(fileId)) {
      setSigned({ fileId, url: signedUrlCache.get(fileId)! });
      setErrorMsg(null);
      return;
    }
    let cancelled = false;
    setErrorMsg(null);

    apiFetch(`/api/files/${fileId}/stream-url`)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.data?.url) {
          throw new Error(json?.message || 'Media tidak tersedia atau sesi berakhir.');
        }
        if (!cancelled) {
          const base = getDirectMediaApiBaseUrl();
          const url = String(json.data.url).startsWith('http')
            ? String(json.data.url)
            : `${base}${json.data.url}`;
          signedUrlCache.set(fileId, url);
          setSigned({ fileId, url });
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Gagal memuat tautan media.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fileId, retryKey]);

  const resolved = fileId ? (signed?.fileId === fileId ? signed.url : undefined) : src;
  return { fileId, resolved, errorMsg, setErrorMsg };
}

/** <video> that plays both external URLs and authenticated uploaded files via signed URLs. */
export const VideoPlayer: React.FC<React.VideoHTMLAttributes<HTMLVideoElement>> = ({
  src,
  poster,
  className,
  onError,
  ...props
}) => {
  const [retryKey, setRetryKey] = useState(0);
  const { fileId, resolved, errorMsg, setErrorMsg } = useSignedMediaUrl(
    typeof src === 'string' ? src : undefined,
    retryKey
  );
  const { resolved: resolvedPoster } = useSignedMediaUrl(
    typeof poster === 'string' ? poster : undefined
  );

  if (fileId && errorMsg) {
    return (
      <div
        className={`${className || 'w-full aspect-video rounded-xl'} bg-slate-900 text-slate-200 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs`}
      >
        <p className="font-bold text-rose-300">{errorMsg}</p>
        <button
          type="button"
          onClick={() => {
            signedUrlCache.delete(fileId);
            setRetryKey((k) => k + 1);
          }}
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
      poster={resolvedPoster}
      onError={(e) => {
        if (fileId) {
          signedUrlCache.delete(fileId);
          setErrorMsg('File video gagal diputar atau tidak ditemukan di server.');
        }
        onError?.(e);
      }}
    />
  );
};

/** <img> that also supports authenticated uploaded files via signed URLs. */
export const SignedImage: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = ({
  src,
  alt,
  className,
  ...props
}) => {
  const { fileId, resolved, errorMsg } = useSignedMediaUrl(
    typeof src === 'string' ? src : undefined
  );
  if (fileId && (errorMsg || !resolved)) {
    return (
      <div
        className={`${className || 'w-full h-32 rounded-lg'} bg-slate-100 text-slate-500 flex items-center justify-center text-xs p-3`}
      >
        {errorMsg || 'Memuat gambar...'}
      </div>
    );
  }
  return <img {...props} src={resolved} alt={alt || ''} className={className} />;
};

/** <audio> that also supports authenticated uploaded files via signed URLs. */
export const SignedAudio: React.FC<React.AudioHTMLAttributes<HTMLAudioElement>> = ({
  src,
  className,
  ...props
}) => {
  const { fileId, resolved, errorMsg } = useSignedMediaUrl(
    typeof src === 'string' ? src : undefined
  );
  if (fileId && errorMsg) {
    return <p className="text-xs text-rose-600 font-semibold">{errorMsg}</p>;
  }
  if (fileId && !resolved) {
    return <p className="text-xs text-slate-500">Memuat audio...</p>;
  }
  return <audio {...props} src={resolved} className={className} />;
};
