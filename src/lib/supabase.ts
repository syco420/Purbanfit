import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = 
  (typeof process !== 'undefined' && process.env?.SUPABASE_URL) ||
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL) || 
  "https://ebaspaxsfwqwnldwsyik.supabase.co";

export const SUPABASE_ANON_KEY = 
  (typeof process !== 'undefined' && process.env?.SUPABASE_KEY) ||
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) || 
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImViYXNwYXhzZndxd25sZHdzeWlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1OTkwNjgsImV4cCI6MjEwMzE3NTA2OH0.GND1_EAtUQ6prYweJq5PetixN_PbFmalq1HUprviXI4";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
});
