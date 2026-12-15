import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigError = !url || !publishableKey
  ? 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.'
  : null

export const supabase: SupabaseClient<Database> | null = url && publishableKey
  ? createClient<Database>(url, publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is unavailable.')
  return supabase
}
