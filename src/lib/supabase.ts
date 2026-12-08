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

function sanitizeFileName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-');
}

export async function uploadMediaFile(slug: string, file: File): Promise<string> {
  const cleanName = sanitizeFileName(file.name) || 'asset';
  const path = `${slug}/${Date.now()}-${cleanName}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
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
