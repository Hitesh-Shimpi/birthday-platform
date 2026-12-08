import { createClient } from '@supabase/supabase-js';

const RAW_SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://kvdhrxzclvvieerruxyb.supabase.co';
// Ensure base project URL without trailing /rest/v1/ so both PostgREST and Storage URLs resolve properly
export const SUPABASE_URL = RAW_SUPABASE_URL.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_NPiRFbn59N37QHK32zAkUQ_PNdWSPNK';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const MEDIA_BUCKET = 'media';
export const CELEBRATIONS_TABLE = 'celebrations';

export interface CelebrationRecord {
  id: string;
  recipient_name: string;
  sender_name: string | null;
  birthday_note: string;
  photos: string[];
  cake_music_url: string | null;
  memories_music_url: string | null;
}

export async function fetchCelebrationById(slug: string): Promise<CelebrationRecord | null> {
  const { data, error } = await supabase
    .from(CELEBRATIONS_TABLE)
    .select(
      'id, recipient_name, sender_name, birthday_note, photos, cake_music_url, memories_music_url'
    )
    .eq('id', slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Unable to load celebration.');
  }

  if (!data) return null;

  return {
    id: data.id,
    recipient_name: data.recipient_name ?? 'Friend',
    sender_name: data.sender_name ?? null,
    birthday_note: data.birthday_note ?? '',
    photos: Array.isArray(data.photos) ? data.photos.filter(Boolean) : [],
    cake_music_url: data.cake_music_url || null,
    memories_music_url: data.memories_music_url || null,
  };
}

function sanitizeSlug(slug: string): string {
  return (
    slug
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-_]+|[-_]+$/g, '') || 'celebration'
  );
}

function sanitizeFileName(name: string): string {
  const trimmed = name.trim();
  const lastDot = trimmed.lastIndexOf('.');
  const rawBase = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
  const rawExt = lastDot > 0 ? trimmed.slice(lastDot + 1) : '';

  const safeBase = rawBase
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '-')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 48);

  const safeExt = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 10);

  const randomToken = Math.random().toString(36).slice(2, 8);
  const timestampPart = `${Date.now()}-${randomToken}`;
  const basePart = safeBase || 'media';

  return safeExt ? `${timestampPart}-${basePart}.${safeExt}` : `${timestampPart}-${basePart}`;
}

export async function uploadMediaFile(slug: string, file: File): Promise<string> {
  const safeSlug = sanitizeSlug(slug);
  const safeFileName = sanitizeFileName(file.name);
  const safeContentType =
    (file.type || 'application/octet-stream').replace(/[^\x20-\x7E]/g, '') ||
    'application/octet-stream';

  const sanitizedFile = new File([file], safeFileName, {
    type: safeContentType,
    lastModified: file.lastModified,
  });

  const path = `${safeSlug}/${safeFileName}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, sanitizedFile, {
      cacheControl: '3600',
      contentType: safeContentType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Upload failed for "${file.name}": ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new Error(`Could not retrieve public URL for "${file.name}".`);
  }

  return data.publicUrl;
}

export async function createCelebration(record: CelebrationRecord): Promise<CelebrationRecord> {
  const { data, error } = await supabase
    .from(CELEBRATIONS_TABLE)
    .insert(record)
    .select(
      'id, recipient_name, sender_name, birthday_note, photos, cake_music_url, memories_music_url'
    )
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        `The custom link "${record.id}" is already taken. Please try a slightly different URL slug.`
      );
    }
    throw new Error(error.message || 'Could not save celebration.');
  }

  return data as CelebrationRecord;
}
