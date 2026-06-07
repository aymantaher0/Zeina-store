// Browser Supabase client — used ONLY for authentication (sign in/out, session).
// All data access goes through server functions (service-role). This client uses
// the PUBLIC anon key, safe to ship to the browser.
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// During SSR there's no localStorage; supabase-js guards this, but we only ever
// touch auth on the client. A single shared instance keeps one session.
let _client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY");
  }
  if (!_client) {
    _client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
    // Cache the access token so synchronous mutators can attach it without an
    // async round-trip on every call.
    _client.auth.onAuthStateChange((_event, session) => {
      _token = session?.access_token ?? null;
    });
    _client.auth.getSession().then(({ data }) => {
      _token = data.session?.access_token ?? null;
    });
  }
  return _client;
}

let _token: string | null = null;

/** Best-effort synchronous access token for optimistic mutators. May be null
 *  on the very first paint before the session loads. */
export function authToken(): string | null {
  return _token;
}

/** Authoritative async token fetch (use when correctness matters more than
 *  immediacy, e.g. guards and one-shot mutations). */
export async function getAccessToken(): Promise<string | null> {
  const { data } = await getSupabase().auth.getSession();
  _token = data.session?.access_token ?? null;
  return _token;
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data } = await getSupabase().auth.getSession();
  return data.session;
}

export function isConfigured(): boolean {
  return Boolean(url && anonKey);
}
