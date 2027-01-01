import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/apiClient';

const UPLOADED_FILE = /^\/api\/files\/([^/?]+)\/download$/;

/** <video> that can also play uploaded files, which need a signed playback URL. */
export const VideoPlayer: React.FC<React.VideoHTMLAttributes<HTMLVideoElement>> = ({ src, ...props }) => {
  const fileId = typeof src === 'string' ? src.match(UPLOADED_FILE)?.[1] : undefined;
  const [signed, setSigned] = useState<{ fileId: string; url: string }>();

  useEffect(() => {
    if (!fileId) return;
    let cancelled = false;
    apiFetch(`/api/files/${fileId}/stream-url`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json?.data?.url) setSigned({ fileId, url: json.data.url });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fileId]);

  const resolved = fileId ? (signed?.fileId === fileId ? signed.url : undefined) : src;
  return <video {...props} src={resolved} />;
};
