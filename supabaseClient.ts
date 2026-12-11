import { createClient } from '@supabase/supabase-js';

// Set in .env (see README). Vite only exposes variables that start with VITE_.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set; see README.md.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
