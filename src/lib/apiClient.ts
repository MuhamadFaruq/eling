export const TOKEN_KEY = 'elingway_auth_token';
export const REFRESH_TOKEN_KEY = 'elingway_refresh_token';

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (typeof localStorage === 'undefined') return null;
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = await res.json();
        if (json.success && json.data?.token) {
          localStorage.setItem(TOKEN_KEY, json.data.token);
          if (json.data?.refreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, json.data.refreshToken);
          }
          return json.data.token as string;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return await refreshPromise;
}

let lastSessionExpiredAt = 0;

function notifySessionExpired() {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
  const now = Date.now();
  if (typeof window !== 'undefined' && now - lastSessionExpiredAt > 1500) {
    lastSessionExpiredAt = now;
    window.dispatchEvent(new CustomEvent('elingway:session-expired'));
  }
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const hadAuthToken =
    typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(TOKEN_KEY));
  const mergedHeaders: Record<string, string> = {
    ...getAuthHeaders(),
    ...(init.headers as Record<string, string> | undefined),
  };

  let res = await fetch(input, { ...init, headers: mergedHeaders });

  if (res.status === 401) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      res = await fetch(input, {
        ...init,
        headers: {
          ...mergedHeaders,
          Authorization: `Bearer ${nextToken}`,
        },
      });
    } else if (hadAuthToken) {
      notifySessionExpired();
    }
  }

  return res;
}

export interface UploadedFileMeta {
  id: string;
  originalName: string;
  sizeBytes: number;
  sizeLabel: string;
  mimeType: string;
  downloadUrl: string;
}

/**
 * Optional direct backend URL (e.g. https://eling-production.up.railway.app) used for
 * large file uploads and Range video streaming so requests bypass Vercel's ~4.5 MB proxy limit.
 */
export function getDirectMediaApiBaseUrl(): string {
  const raw = (import.meta as any)?.env?.VITE_API_BASE_URL;
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\/+$/, '');
}

function sendBinaryUploadXhr(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (percent: number) => void
): Promise<{ status: number; bodyText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      };
    }
    xhr.onload = () => {
      resolve({ status: xhr.status, bodyText: xhr.responseText || '' });
    };
    xhr.onerror = () => {
      reject(new Error('Koneksi terputus saat mengunggah file. Periksa jaringan atau konfigurasi server.'));
    };
    xhr.onabort = () => {
      reject(new Error('Proses unggah dibatalkan.'));
    };
    xhr.send(file);
  });
}

export async function uploadBinaryFile(
  file: File,
  category: 'materials' | 'submissions' | 'avatars',
  onProgress?: (percent: number) => void
): Promise<UploadedFileMeta> {
  // Check here so an oversized file fails right away instead of after uploading.
  const isVideo = /\.mp4$/i.test(file.name);
  const maxMb = category === 'avatars' ? 2 : category === 'submissions' ? 10 : isVideo ? 100 : 25;
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`File "${file.name}" melebihi batas maksimal ${maxMb} MB.`);
  }
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  const headers: Record<string, string> = {
    'Content-Type': file.type || 'application/octet-stream',
    'X-File-Name': encodeURIComponent(file.name),
    'X-File-Category': category,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const uploadUrl = `${getDirectMediaApiBaseUrl()}/api/files/upload`;
  let res = await sendBinaryUploadXhr(uploadUrl, file, headers, onProgress);

  if (res.status === 401) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      res = await sendBinaryUploadXhr(
        uploadUrl,
        file,
        {
          ...headers,
          Authorization: `Bearer ${nextToken}`,
        },
        onProgress
      );
    }
  }

  let json: any = null;
  try {
    json = res.bodyText ? JSON.parse(res.bodyText) : null;
  } catch {
    json = null;
  }

  if (res.status === 413) {
    throw new Error(
      'Ukuran file ditolak oleh proxy (413 Payload Too Large). Pastikan VITE_API_BASE_URL mengarah langsung ke backend Railway.'
    );
  }
  if (res.status < 200 || res.status >= 300 || !json?.success) {
    throw new Error(json?.message || `Gagal mengunggah file (HTTP ${res.status}).`);
  }
  return json.data as UploadedFileMeta;
}

export async function downloadAuthenticatedFile(
  fileId: string,
  fallbackFilename = 'download'
): Promise<void> {
  const res = await apiFetch(`/api/files/${fileId}/download`, {
    headers: {},
  });
  if (!res.ok) {
    throw new Error('Failed to download attachment file');
  }

  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blob = await res.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(objectUrl);
}
