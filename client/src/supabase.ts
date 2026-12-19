import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Supabase Auth is used when the project URL + anon (client) key are set.
// Without them the store talks to the backend API in demo mode.
// The service_role key is never used anywhere in this app.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000"
).replace(/\/$/, "");
