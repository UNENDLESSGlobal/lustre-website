import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const ownerSupabaseError =
  !supabaseUrl || !supabaseAnonKey
    ? 'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured.'
    : null

/**
 * Dedicated authenticated Supabase client for the owner web app (/app/*).
 * Kept separate from the stateless public ShopPage client so customer pages
 * never persist owner tokens or trigger auth redirects.
 */
export const ownerSupabase =
  ownerSupabaseError === null
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: 'lustre-owner-auth-v1',
        },
      })
    : null
