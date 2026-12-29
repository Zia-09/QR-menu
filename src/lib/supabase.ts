import { createClient } from '@supabase/supabase-js';
import type { MenuData, RestaurantConfig } from '../types/menu';
import { validateAppData } from '../utils/validation';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!)
  : null;

export interface RemoteMenuState {
  config: RestaurantConfig | null;
  menu: MenuData | null;
}

export async function fetchRemoteMenuState(
  fallbackConfig: RestaurantConfig,
  fallbackMenu: MenuData
): Promise<RemoteMenuState> {
  if (!supabase) return { config: null, menu: null };

  const { data, error } = await supabase
    .from('qr_menu_state')
    .select('id, data')
    .in('id', ['config', 'menu']);

  if (error || !data || data.length === 0) {
    return { config: null, menu: null };
  }

  let nextConfig: RestaurantConfig | null = null;
  let nextMenu: MenuData | null = null;

  for (const row of data) {
    if (row.id === 'config' && row.data) {
      nextConfig = row.data as RestaurantConfig;
    } else if (row.id === 'menu' && row.data) {
      nextMenu = row.data as MenuData;
    }
  }

  const check = validateAppData(nextConfig ?? fallbackConfig, nextMenu ?? fallbackMenu);
  if ('errors' in check) {
    return { config: null, menu: null };
  }

  return {
    config: nextConfig ? check.config : null,
    menu: nextMenu ? check.menu : null,
  };
}

export async function saveRemoteMenuState(
  config: RestaurantConfig,
  menu: MenuData
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };

  const now = new Date().toISOString();
  const { error } = await supabase.from('qr_menu_state').upsert(
    [
      { id: 'config', data: config, updated_at: now },
      { id: 'menu', data: menu, updated_at: now },
    ],
    { onConflict: 'id' }
  );

  if (error) {
    return { error: error.message };
  }
  return { error: null };
}
