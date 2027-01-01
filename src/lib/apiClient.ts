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

export async function uploadBinaryFile(
  file: File,
  category: 'materials' | 'submissions' | 'avatars'
): Promise<UploadedFileMeta> {
  // Check here so an oversized file fails right away instead of after uploading.
  const isVideo = /\.mp4$/i.test(file.name);
  const maxMb = category === 'avatars' ? 2 : category === 'submissions' ? 10 : isVideo ? 100 : 25;
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`File "${file.name}" exceeds the ${maxMb} MB limit.`);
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

  let res = await fetch('/api/files/upload', {
    method: 'POST',
    headers,
    body: file,
  });

  if (res.status === 401) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${nextToken}`,
        },
        body: file,
      });
    }
  }

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to upload file');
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
