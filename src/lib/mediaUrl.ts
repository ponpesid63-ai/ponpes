import { SUPABASE_URL } from '@/lib/supabase/env';

const DRIVE_MEDIA_PATTERN = new RegExp(`^${SUPABASE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/functions/v1/media-file/([0-9a-f-]{36})$`, 'i');

export function mediaPublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!import.meta.env.PROD || import.meta.env.BASE_URL !== '/') return url;
  const match = DRIVE_MEDIA_PATTERN.exec(url);
  return match ? `/media/${match[1]}` : url;
}

export const moduleDownloadUrl = (id: string): string => `${SUPABASE_URL}/functions/v1/media-file/${id}`;
