import { Router } from "express";
import type { z } from "zod";
import { supabaseAdmin as db } from "../config/supabase.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParam, organizacionBody, pagination } from "../schemas/index.js";
import { check, forbidden, likeTerm, notFound, pageMeta, paginate } from "../utils/http.js";

const router = Router();
const SELECT = "id, nombre, descripcion, email, telefono, logo_url, is_verified, owner_id, created_at";

/** GET /api/organizaciones — lista pública (verificadas) */
router.get("/", validate({ query: pagination }), async (_req, res) => {
  const { page, limit, q } = res.locals.query as z.infer<typeof pagination>;
  const { from, to } = paginate(page, limit);
  let query = db
    .from("organizaciones")
    .select("id, nombre, descripcion, email, telefono, logo_url, is_verified", { count: "exact" })
    .eq("is_verified", true)
    .order("nombre")
    .range(from, to);
  if (q) query = query.ilike("nombre", likeTerm(q));
  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

/** GET /api/organizaciones/mias — organizaciones del usuario (rol organización) */
router.get("/mias", requireAuth, async (req, res) => {
  const data = check(await db.from("organizaciones").select(SELECT).eq("owner_id", req.user!.id).order("nombre"));
  res.json({ data });
});

/** GET /api/organizaciones/:id */
router.get("/:id", validate({ params: idParam }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const data = check(await db.from("organizaciones").select(SELECT).eq("id", id).maybeSingle());
  if (!data) throw notFound("Organización no encontrada");
  res.json({ data });
});

/** POST /api/organizaciones — crear (organización o admin) */
router.post(
  "/",
  requireAuth,
  requireRole("organizacion", "admin"),
  validate({ body: organizacionBody }),
  async (req, res) => {
    const body = res.locals.body as z.infer<typeof organizacionBody>;
    const user = req.user!;
    const fila =
      user.role === "admin"
        ? { ...body, owner_id: body.owner_id ?? null, is_verified: body.is_verified ?? true }
        : { ...body, owner_id: user.id, is_verified: false };
    const data = check(await db.from("organizaciones").insert(fila).select(SELECT).single());
    res.status(201).json({ data });
  },
);

/** PUT /api/organizaciones/:id — editar (dueño o admin) */
router.put(
  "/:id",
  requireAuth,
  validate({ params: idParam, body: organizacionBody }),
  async (req, res) => {
    const { id } = res.locals.params as z.infer<typeof idParam>;
    const body = res.locals.body as z.infer<typeof organizacionBody>;
    const user = req.user!;

    const actual = check(await db.from("organizaciones").select("owner_id").eq("id", id).maybeSingle());
    if (!actual) throw notFound("Organización no encontrada");
    if (user.role !== "admin" && actual.owner_id !== user.id) throw forbidden();

    const cambios: Record<string, unknown> = { ...body };
    if (user.role !== "admin") {
      delete cambios.owner_id;
      delete cambios.is_verified;
    } else {
      if (body.owner_id === undefined) delete cambios.owner_id;
      if (body.is_verified === undefined) delete cambios.is_verified;
    }

    const data = check(await db.from("organizaciones").update(cambios).eq("id", id).select(SELECT).single());
    res.json({ data });
  },
);

/** DELETE /api/organizaciones/:id — eliminar (admin) */
router.delete("/:id", requireAuth, requireRole("admin"), validate({ params: idParam }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const data = check(await db.from("organizaciones").delete().eq("id", id).select("id").maybeSingle());
  if (!data) throw notFound("Organización no encontrada");
  res.status(204).end();
});

export default router;
