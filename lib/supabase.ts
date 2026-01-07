import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// Lazy initialization to avoid errors during module load if env vars are missing
let supabaseClient: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!supabaseClient) {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error(
        "Supabase URL or Anon Key is missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file."
      );
    }
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseClient;
}

// Export a getter function instead of direct client
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return getClient()[prop as keyof SupabaseClient];
  },
});

// Server-side Supabase client (for API routes)
// Uses service role key to bypass RLS for server-side operations
export function createServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  
  // Debug logging
  console.log("Creating server client with URL:", supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : "EMPTY");
  console.log("Service role key present:", !!serviceRoleKey);
  
  if (!supabaseUrl) {
    const error = new Error("NEXT_PUBLIC_SUPABASE_URL is missing in environment variables. Please check your .env.local file.");
    console.error("Supabase client error:", error.message);
    console.error("Available env vars:", Object.keys(process.env).filter(k => k.includes("SUPABASE")));
    throw error;
  }
  
  if (!serviceRoleKey) {
    const error = new Error("SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) is missing in environment variables. Please check your .env.local file.");
    console.error("Supabase client error:", error.message);
    throw error;
  }
  
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

