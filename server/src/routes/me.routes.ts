import { Router } from "express";
import type { z } from "zod";
import { supabaseAdmin as db } from "../config/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { perfilBody } from "../schemas/index.js";
import { check, conflict } from "../utils/http.js";

const router = Router();
router.use(requireAuth);

const INSCRIPCION_SELECT =
  "id, estado, created_at, voluntariado:voluntariados!inscripciones_voluntariado_id_fkey(id, slug, titulo, subtitulo, fecha, hora, horas, lugar, imagen_url, estado)";

/** GET /api/me — perfil + impacto */
router.get("/", async (req, res) => {
  const user = req.user!;
  const perfil = check(
    await db
      .from("profiles")
      .select("id, full_name, dni, email, role, avatar_url, is_active, created_at")
      .eq("id", user.id)
      .single(),
  );

  const inscripciones = check(
    await db
      .from("inscripciones")
      .select("estado, voluntariado:voluntariados!inscripciones_voluntariado_id_fkey(horas)")
      .eq("voluntario_id", user.id)
      .neq("estado", "cancelada"),
  ) as unknown as { estado: string; voluntariado: { horas: number } | null }[];

  const impacto = {
    eventos: inscripciones.length,
    horas: inscripciones.reduce((s, i) => s + (i.voluntariado?.horas ?? 0), 0),
    certificados: inscripciones.filter((i) => i.estado === "asistio").length,
  };

  res.json({ data: { ...perfil, impacto } });
});

/** PATCH /api/me — actualizar mis datos */
router.patch("/", validate({ body: perfilBody }), async (req, res) => {
  const body = res.locals.body as z.infer<typeof perfilBody>;

  if (body.dni) {
    const otro = check(
      await db.from("profiles").select("id").eq("dni", body.dni).neq("id", req.user!.id).maybeSingle(),
    );
    if (otro) throw conflict("Ese DNI ya está registrado en otra cuenta");
  }

  const data = check(
    await db
      .from("profiles")
      .update(body)
      .eq("id", req.user!.id)
      .select("id, full_name, dni, email, role, avatar_url, is_active, created_at")
      .single(),
  );
  res.json({ data });
});

/** GET /api/me/inscripciones — mis eventos y certificados */
router.get("/inscripciones", async (req, res) => {
  const data = check(
    await db
      .from("inscripciones")
      .select(INSCRIPCION_SELECT)
      .eq("voluntario_id", req.user!.id)
      .neq("estado", "cancelada")
      .order("created_at", { ascending: false }),
  );
  res.json({ data });
});

export default router;
