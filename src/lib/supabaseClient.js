import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?.*$/i, '').replace(/\/+$/, '');
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = () => Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

const TABLE_NAME = 'sms_app_data';

/**
 * Fetch all persisted application state slices from Supabase.
 * Returns a plain object keyed by state key (e.g. 'info', 'staff', 'students').
 */
export const fetchAppDataFromSupabase = async () => {
  if (!supabase) return null;
  const { data, error } = await supabase.from(TABLE_NAME).select('key, data');
  if (error) {
    console.error('[Supabase] Failed to fetch app data:', error.message);
    return null;
  }
  const result = {};
  (data || []).forEach((row) => {
    result[row.key] = row.data;
  });
  return result;
};

/**
 * Upsert a single application state slice to Supabase.
 */
export const saveAppDataKeyToSupabase = async (key, data) => {
  if (!supabase) return { error: null };
  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert(
      {
        key,
        data,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'key' }
    );
  if (error) {
    console.error(`[Supabase] Failed to save key "${key}":`, error.message);
  }
  return { error };
};
