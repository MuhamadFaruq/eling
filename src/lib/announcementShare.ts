export const ANNOUNCEMENT_UNREAD_EVENT = 'elingway:announcements-unread-changed';

export function emitAnnouncementUnreadCount(unreadCount: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(ANNOUNCEMENT_UNREAD_EVENT, {
      detail: { unreadCount: Math.max(0, Math.floor(unreadCount)) },
    })
  );
}

export interface WhatsAppSharePayload {
  title: string;
  content: string;
  category?: string;
  publishDate?: string;
  publishTime?: string;
  audience?: string;
  targetProgram?: string | null;
  targetClass?: string | null;
  authorName?: string;
  institutionName?: string;
  isPinned?: boolean;
}

export function formatWhatsAppAnnouncementText(item: WhatsAppSharePayload): string {
  const headerTag = item.isPinned ? '📌 *[PENTING]* ' : '📢 ';
  const catTag = item.category ? `[${item.category}] ` : '';
  const targetParts = [item.targetProgram, item.targetClass].filter(Boolean);
  const scopeLine =
    targetParts.length > 0
      ? `🎯 Target: ${targetParts.join(' • ')}`
      : item.audience
        ? `👥 Target: ${item.audience}`
        : '';
  const campusLine = item.institutionName ? `🏫 Kampus: ${item.institutionName}` : '';
  const dateLine = item.publishDate
    ? `🗓️ Tanggal: ${item.publishDate}${item.publishTime ? ` (${item.publishTime})` : ''}`
    : '';
  const authorLine = item.authorName ? `✍️ Oleh: ${item.authorName}` : '';

  const lines = [
    `${headerTag}*${catTag}${item.title}*`,
    '',
    item.content.trim(),
    '',
    ...[scopeLine, campusLine, dateLine, authorLine].filter(Boolean),
    '',
    '_Dikirim melalui Elingway LMS_',
  ];

  return lines.join('\n');
}

export async function copyAnnouncementForWhatsApp(
  item: WhatsAppSharePayload
): Promise<boolean> {
  const text = formatWhatsAppAnnouncementText(item);
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
