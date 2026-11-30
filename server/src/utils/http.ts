import type { PostgrestError } from "@supabase/supabase-js";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (msg: string, details?: unknown) => new HttpError(400, msg, details);
export const unauthorized = (msg = "Debes iniciar sesión") => new HttpError(401, msg);
export const forbidden = (msg = "No tienes permisos para esta acción") => new HttpError(403, msg);
export const notFound = (msg = "Recurso no encontrado") => new HttpError(404, msg);
export const conflict = (msg: string) => new HttpError(409, msg);

/** Convierte un error de Supabase/Postgres en un HttpError legible. */
export function fromDb(error: PostgrestError | null): HttpError | null {
  if (!error) return null;
  switch (error.code) {
    case "23505":
      return conflict("Ya existe un registro con esos datos");
    case "23503":
      return badRequest("Referencia inválida a otro registro");
    case "23514":
      return badRequest("Algún dato no cumple el formato requerido");
    case "22P02":
      return badRequest("Identificador inválido");
    case "PGRST116":
      return notFound();
    case "P0001":
    case "42501":
      return badRequest(error.message);
    default:
      return new HttpError(500, "Error de base de datos", { code: error.code, message: error.message });
  }
}

/** Lanza si la respuesta de Supabase trae error. */
export function check<T>(res: { data: T; error: PostgrestError | null }): T {
  const err = fromDb(res.error);
  if (err) throw err;
  return res.data;
}

/** Paginación estándar: ?page=1&limit=10 */
export function paginate(page: number, limit: number) {
  const from = (page - 1) * limit;
  return { from, to: from + limit - 1 };
}

export function pageMeta(page: number, limit: number, total: number | null) {
  const t = total ?? 0;
  return { page, limit, total: t, totalPages: Math.max(1, Math.ceil(t / limit)) };
}

/** Escapa comodines para filtros ilike de PostgREST */
export function likeTerm(q: string) {
  return `%${q.replace(/[%_,()]/g, " ").trim()}%`;
}
