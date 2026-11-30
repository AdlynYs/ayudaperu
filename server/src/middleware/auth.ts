import type { NextFunction, Request, RequestHandler, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { forbidden, unauthorized } from "../utils/http.js";

export type Rol = "voluntario" | "organizacion" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  role: Rol;
  fullName: string;
  isActive: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function bearer(req: Request): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  return h.slice(7).trim() || null;
}

async function resolveUser(token: string): Promise<AuthUser | null> {
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return null;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, role, is_active, email")
    .eq("id", data.user.id)
    .single();

  if (!profile) return null;
  return {
    id: data.user.id,
    email: profile.email ?? data.user.email ?? "",
    role: profile.role as Rol,
    fullName: profile.full_name,
    isActive: profile.is_active,
  };
}

/** Exige un JWT válido de Supabase y una cuenta activa. */
export const requireAuth: RequestHandler = async (req: Request, _res: Response, next: NextFunction) => {
  const token = bearer(req);
  if (!token) throw unauthorized();
  const user = await resolveUser(token);
  if (!user) throw unauthorized("Sesión inválida o expirada. Vuelve a iniciar sesión.");
  if (!user.isActive) throw forbidden("Tu cuenta está desactivada. Comunícate con AyudaPerú.");
  req.user = user;
  next();
};

/** Si hay token lo valida, pero no lo exige (rutas públicas con extras para usuarios). */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = bearer(req);
  if (token) {
    const user = await resolveUser(token);
    if (user?.isActive) req.user = user;
  }
  next();
};

/** Exige uno de los roles indicados. Usar después de requireAuth. */
export function requireRole(...roles: Rol[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
}
