import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.zip',
  '.mp3',
  '.wav',
  '.m4a',
  '.mp4',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
]);

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};

function verifyMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) {
    return ext === '.txt' && !buf.includes(0x00);
  }
  switch (ext) {
    case '.pdf':
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    case '.docx':
    case '.pptx':
    case '.zip':
      return (
        (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) ||
        (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x05 && buf[3] === 0x06)
      );
    case '.doc':
    case '.ppt':
      return buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
    case '.png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case '.jpg':
    case '.jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case '.wav':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WAVE'
      );
    case '.mp3':
      return (
        buf.subarray(0, 3).toString('ascii') === 'ID3' ||
        (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
      );
    case '.m4a':
    case '.mp4':
      return buf.length >= 8 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
    case '.txt':
      return !buf.includes(0x00);
    default:
      return false;
  }
}

export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

// Separate signing key so a playback token can never be used as a login token.
const STREAM_SECRET = `${env.JWT_SECRET}:file-stream`;

async function findAccessibleFile(req: Request) {
  const { id } = req.params;
  const institutionId = req.user?.institutionId || 1;
  const isSuperadmin = req.user?.role === 'superadmin';

  // Avatars are shared profile photos (any authenticated user may fetch by id).
  // Other categories stay tenant-scoped; superadmin can read across tenants.
  const [rows]: any = await pool.query(
    `SELECT * FROM uploaded_files
     WHERE id = ?
       AND (
         category = 'avatars'
         OR institution_id = ?
         OR ? = 1
       )
     LIMIT 1`,
    [id, institutionId, isSuperadmin ? 1 : 0]
  );

  if (rows.length === 0) {
    throw ApiError.notFound('File not found');
  }

  const record = rows[0];

  // Intra-tenant IDOR protection: a student may only download their own submission files
  if (record.category === 'submissions' && req.user?.role === 'student') {
    const sameUserId =
      record.uploaded_by_user_id !== null &&
      record.uploaded_by_user_id !== undefined &&
      Number(record.uploaded_by_user_id) === Number(req.user.id);
    const sameEmail =
      record.uploaded_by_email &&
      String(record.uploaded_by_email).toLowerCase() === String(req.user.email).toLowerCase();
    if (!sameUserId && !sameEmail) {
      throw ApiError.forbidden('You are not authorized to download another student submission.');
    }
  }

  return record;
}

function formatSizeLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const fileController = {
  upload: asyncHandler(async (req: Request, res: Response) => {
    const buf = req.body as Buffer;
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      throw ApiError.badRequest('Uploaded file body is empty.');
    }

    const rawCategory = String(req.headers['x-file-category'] || 'materials').toLowerCase();
    if (rawCategory !== 'materials' && rawCategory !== 'submissions' && rawCategory !== 'avatars') {
      throw ApiError.badRequest(`Invalid file category '${rawCategory}'.`);
    }

    if (rawCategory === 'materials' && req.user?.role === 'student') {
      throw ApiError.forbidden('Students are not permitted to upload teaching materials.');
    }
    if (rawCategory === 'avatars' && req.user?.role === 'student') {
      throw ApiError.forbidden('Students cannot upload profile photos from this endpoint.');
    }

    const rawHeaderName = String(req.headers['x-file-name'] || 'upload.bin');
    let decodedName = rawHeaderName;
    try {
      decodedName = decodeURIComponent(rawHeaderName);
    } catch {
      decodedName = rawHeaderName;
    }
    const safeOriginalName = path.basename(decodedName).replace(/[^\w.\- ()]/g, '_') || 'upload.bin';
    const ext = path.extname(safeOriginalName).toLowerCase();

    if (rawCategory === 'avatars' && !['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      throw ApiError.badRequest('Profile photo must be PNG, JPG, or WebP.');
    }

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw ApiError.badRequest(`File extension '${ext || '(none)'}' is not permitted.`);
    }

    const isVideo = ext === '.mp4';
    if (isVideo && rawCategory !== 'materials') {
      throw ApiError.badRequest('Video uploads are only allowed for teaching materials.');
    }
    const maxBytes = isVideo
      ? MAX_VIDEO_BYTES
      : rawCategory === 'materials'
        ? 25 * 1024 * 1024
        : rawCategory === 'avatars'
          ? 2 * 1024 * 1024
          : 10 * 1024 * 1024;
    if (buf.length > maxBytes) {
      throw ApiError.badRequest(`File exceeds the ${maxBytes / (1024 * 1024)} MB limit.`);
    }

    if (!verifyMagicBytes(ext, buf)) {
      throw ApiError.badRequest('File content does not match its declared extension (invalid signature).');
    }

    const id = crypto.randomUUID();
    const storedName = `${id}${ext}`;
    const categoryDir = path.join(UPLOADS_ROOT, rawCategory);
    await fs.promises.mkdir(categoryDir, { recursive: true });
    await fs.promises.writeFile(path.join(categoryDir, storedName), buf);

    const mimeType = MIME_MAP[ext] || 'application/octet-stream';
    const institutionId = req.user?.institutionId || 1;
    const actor = req.user?.name || 'User';
    const actorId = req.user?.id || null;
    const actorEmail = req.user?.email || null;

    await pool.query(
      `INSERT INTO uploaded_files (id, stored_name, original_name, category, mime_type, size_bytes, institution_id, uploaded_by, uploaded_by_user_id, uploaded_by_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, storedName, safeOriginalName, rawCategory, mimeType, buf.length, institutionId, actor, actorId, actorEmail]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: actor,
      userRole: req.user?.role || 'student',
      action: 'CREATE',
      resource: 'FILE_UPLOAD',
      details: `Uploaded '${safeOriginalName}' (${buf.length} bytes) to ${rawCategory} [id=${id}]`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id,
          originalName: safeOriginalName,
          sizeBytes: buf.length,
          sizeLabel: formatSizeLabel(buf.length),
          mimeType,
          downloadUrl: `/api/files/${id}/download`,
        },
        'File uploaded securely'
      )
    );
  }),

  download: asyncHandler(async (req: Request, res: Response) => {
    const record = await findAccessibleFile(req);

    const filePath = path.join(UPLOADS_ROOT, record.category, record.stored_name);

    try {
      await fs.promises.access(filePath);
    } catch {
      throw ApiError.notFound('Stored file missing on disk');
    }

    const safeFilename = String(record.original_name || 'download').replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', record.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Failed to read stored file stream.' });
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  }),
  // <video> cannot send an Authorization header, so signed-in users trade theirs
  // for a short-lived URL that only plays this one file.
  streamUrl: asyncHandler(async (req: Request, res: Response) => {
    const record = await findAccessibleFile(req);
    if (record.mime_type !== 'video/mp4') {
      throw ApiError.badRequest('Only video files can be streamed.');
    }
    const token = jwt.sign({ fileId: record.id }, STREAM_SECRET, { expiresIn: '4h' });
    res.json(ApiResponse.ok({ url: `/api/files/${record.id}/stream?token=${token}` }));
  }),

  stream: asyncHandler(async (req: Request, res: Response) => {
    let fileId: string;
    try {
      fileId = (jwt.verify(String(req.query.token || ''), STREAM_SECRET) as { fileId: string }).fileId;
    } catch {
      throw ApiError.unauthorized('Video link is invalid or has expired.');
    }
    if (fileId !== req.params.id) {
      throw ApiError.forbidden('Video link does not match this file.');
    }

    const [rows]: any = await pool.query(
      "SELECT category, stored_name FROM uploaded_files WHERE id = ? AND mime_type = 'video/mp4' LIMIT 1",
      [fileId]
    );
    if (rows.length === 0) {
      throw ApiError.notFound('File not found');
    }

    // sendFile handles Range requests, which seeking (and Safari) depend on.
    res.sendFile(
      path.join(UPLOADS_ROOT, rows[0].category, rows[0].stored_name),
      { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'private, max-age=3600' } },
      (err) => {
        if (err && !res.headersSent) {
          res.status(404).json({ success: false, message: 'Stored file missing on disk' });
        }
      }
    );
  }),
};
