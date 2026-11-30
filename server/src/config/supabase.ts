import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

/**
 * Cliente con la service role key: omite RLS.
 * Solo se usa en el servidor; cada ruta valida permisos por su cuenta.
 */
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
