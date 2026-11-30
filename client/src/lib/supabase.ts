import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigurado = Boolean(url && anonKey);

if (!supabaseConfigurado) {
  console.warn(
    "[AyudaPerú] Faltan VITE_SUPABASE_URL y/o VITE_SUPABASE_ANON_KEY en client/.env. " +
      "Copia client/.env.example como client/.env y completa los valores.",
  );
}

/** Cliente público (anon key). Solo para autenticación y subida de imágenes. */
export const supabase = createClient(url ?? "http://localhost:54321", anonKey ?? "falta-configurar", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
