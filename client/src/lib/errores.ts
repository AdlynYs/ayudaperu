/** Traduce los errores de Supabase (Auth y Storage) a mensajes claros en español */
export function traducirError(message: string): string {
  const m = message.toLowerCase();

  // Inicio de sesión y registro
  if (m.includes("invalid login credentials")) return "Correo o contraseña incorrectos. Si aún no tienes cuenta, regístrate.";
  if (m.includes("email not confirmed")) return "Aún no confirmas tu correo. Revisa tu bandeja de entrada (y spam).";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ya existe una cuenta con este correo.";
  if (m.includes("database error saving new user")) return "Ya existe una cuenta con este DNI.";
  if (m.includes("banned")) return "Tu cuenta está desactivada. Comunícate con AyudaPerú.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "El registro de nuevas cuentas está desactivado por ahora.";
  if (m.includes("unable to validate email") || m.includes("invalid format") || (m.includes("email address") && m.includes("invalid")))
    return "El correo electrónico no es válido.";

  // Contraseñas
  const minimo = m.match(/password should be at least (\d+)/);
  if (minimo) return `La contraseña debe tener al menos ${minimo[1]} caracteres.`;
  if (m.includes("weak") && m.includes("password")) return "Esa contraseña es muy fácil de adivinar. Usa una más segura.";
  if (m.includes("should be different from the old password")) return "La nueva contraseña debe ser diferente a la anterior.";

  // Sesión y enlaces
  if (m.includes("token has expired") || m.includes("otp_expired") || m.includes("link is invalid"))
    return "El enlace expiró o ya fue usado. Pide uno nuevo.";
  if (m.includes("jwt expired") || m.includes("session not found") || m.includes("auth session missing"))
    return "Tu sesión expiró. Vuelve a iniciar sesión.";

  // Configuración y conexión
  if (m.includes("invalid api key") || m.includes("no api key"))
    return "La clave de Supabase no es válida. Revisa VITE_SUPABASE_ANON_KEY en client/.env y reinicia el cliente.";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (m.includes("failed to fetch") || m.includes("network")) return "No pudimos conectar con Supabase. Revisa tu conexión y la configuración del .env.";

  // Subida de imágenes (Storage)
  if (m.includes("bucket not found")) return "No existe el espacio para imágenes en Supabase. Ejecuta todas las migraciones.";
  if (m.includes("exceeded the maximum allowed size") || m.includes("payload too large")) return "La imagen es demasiado pesada.";
  if (m.includes("row-level security") || m.includes("unauthorized")) return "No tienes permiso para subir esta imagen.";

  return message;
}
