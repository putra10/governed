// ─────────────────────────────────────────────────────────────────────────────
// Both are safe to commit to GitHub — Supabase security is enforced by RLS
// policies on the database, not by keeping the anon key secret.
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://bkredpkqcvntcxvvytcr.supabase.co';
const SUPABASE_ANON = 'sb_publishable_X87XZ4OoZCZ-1WwUTJhqug_sp-MR51q';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);
