import { Router } from "express";
import { supabaseAdmin as db } from "../config/supabase.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  estadoVoluntariadoBody,
  idOrSlugParam,
  idParam,
  voluntariadoBody,
  voluntariadoQuery,
} from "../schemas/index.js";
import { hoyLima, isUuid, randomSuffix, slugify } from "../utils/helpers.js";
import { badRequest, check, conflict, forbidden, likeTerm, notFound, pageMeta, paginate } from "../utils/http.js";
import type { z } from "zod";

export const VOLUNTARIADO_SELECT =
  "*, categoria:categorias!voluntariados_categoria_id_fkey(id, slug, nombre, icono), organizacion:organizaciones!voluntariados_organizacion_id_fkey(id, nombre, is_verified)";

const router = Router();

async function slugUnico(base: string): Promise<string> {
  const slug = slugify(base) || "voluntariado";
  const { data } = await db.from("voluntariados").select("id").eq("slug", slug).maybeSingle();
  return data ? `${slug}-${randomSuffix()}` : slug;
}

async function buscar(idOrSlug: string) {
  const query = db.from("voluntariados").select(VOLUNTARIADO_SELECT);
  const res = isUuid(idOrSlug) ? await query.eq("id", idOrSlug).maybeSingle() : await query.eq("slug", idOrSlug).maybeSingle();
  const data = check(res);
  if (!data) throw notFound("No encontramos este voluntariado");
  return data;
}

/** GET /api/voluntariados — lista pública de próximos voluntariados aprobados */
router.get("/", validate({ query: voluntariadoQuery }), async (_req, res) => {
  const { page, limit, q, categoria } = res.locals.query as z.infer<typeof voluntariadoQuery>;
  const { from, to } = paginate(page, limit);

  let query = db
    .from("voluntariados")
    .select(VOLUNTARIADO_SELECT, { count: "exact" })
    .eq("estado", "aprobado")
    .gte("fecha", hoyLima())
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true })
    .range(from, to);

  if (q) query = query.or(`titulo.ilike.${likeTerm(q)},lugar.ilike.${likeTerm(q)},subtitulo.ilike.${likeTerm(q)}`);
  if (categoria) {
    const cat = check(await db.from("categorias").select("id").eq("slug", categoria).maybeSingle());
    if (!cat) {
      res.json({ data: [], meta: pageMeta(page, limit, 0) });
      return;
    }
    query = query.eq("categoria_id", cat.id);
  }

  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

/** GET /api/voluntariados/:idOrSlug — detalle (+ mi inscripción si hay sesión) */
router.get("/:idOrSlug", optionalAuth, validate({ params: idOrSlugParam }), async (req, res) => {
  const { idOrSlug } = res.locals.params as z.infer<typeof idOrSlugParam>;
  const v = await buscar(idOrSlug);

  const publico = v.estado === "aprobado" || v.estado === "finalizado";
  const puedeVer = publico || req.user?.role === "admin" || (req.user && v.created_by === req.user.id);
  if (!puedeVer) throw notFound("No encontramos este voluntariado");

  let miInscripcion = null;
  if (req.user) {
    miInscripcion = check(
      await db
        .from("inscripciones")
        .select("id, estado, created_at")
        .eq("voluntariado_id", v.id)
        .eq("voluntario_id", req.user.id)
        .maybeSingle(),
    );
  }
  res.json({ data: { ...v, miInscripcion } });
});

/** POST /api/voluntariados — crear (organización o admin) */
router.post(
  "/",
  requireAuth,
  requireRole("organizacion", "admin"),
  validate({ body: voluntariadoBody }),
  async (req, res) => {
    const body = res.locals.body as z.infer<typeof voluntariadoBody>;
    const user = req.user!;

    if (user.role === "organizacion") {
      if (!body.organizacion_id) throw badRequest("Selecciona la organización que organiza el voluntariado");
      const org = check(
        await db.from("organizaciones").select("owner_id").eq("id", body.organizacion_id).maybeSingle(),
      );
      if (!org || org.owner_id !== user.id) throw forbidden("Solo puedes publicar para tu propia organización");
    }

    const estado = user.role === "admin" ? (body.estado ?? "aprobado") : "pendiente";
    const slug = await slugUnico(`${body.titulo} ${body.subtitulo ?? ""}`);

    const data = check(
      await db
        .from("voluntariados")
        .insert({ ...body, estado, slug, created_by: user.id })
        .select(VOLUNTARIADO_SELECT)
        .single(),
    );
    res.status(201).json({ data });
  },
);

/** PUT /api/voluntariados/:id — editar (creador o admin) */
router.put(
  "/:id",
  requireAuth,
  requireRole("organizacion", "admin"),
  validate({ params: idParam, body: voluntariadoBody }),
  async (req, res) => {
    const { id } = res.locals.params as z.infer<typeof idParam>;
    const body = res.locals.body as z.infer<typeof voluntariadoBody>;
    const actual = await buscar(id);
    const user = req.user!;

    if (user.role !== "admin" && actual.created_by !== user.id) throw forbidden();
    if (body.cupos < actual.inscritos) {
      throw badRequest(`Ya hay ${actual.inscritos} inscritos; los cupos no pueden ser menos que eso`);
    }

    const cambios: Record<string, unknown> = { ...body };
    if (user.role !== "admin") delete cambios.estado;
    else if (!body.estado) delete cambios.estado;

    const data = check(
      await db.from("voluntariados").update(cambios).eq("id", id).select(VOLUNTARIADO_SELECT).single(),
    );
    res.json({ data });
  },
);

/** PATCH /api/voluntariados/:id/estado — aprobar / rechazar / finalizar (admin) */
router.patch(
  "/:id/estado",
  requireAuth,
  requireRole("admin"),
  validate({ params: idParam, body: estadoVoluntariadoBody }),
  async (_req, res) => {
    const { id } = res.locals.params as z.infer<typeof idParam>;
    const { estado } = res.locals.body as z.infer<typeof estadoVoluntariadoBody>;
    const data = check(
      await db.from("voluntariados").update({ estado }).eq("id", id).select(VOLUNTARIADO_SELECT).maybeSingle(),
    );
    if (!data) throw notFound();
    res.json({ data });
  },
);

/** DELETE /api/voluntariados/:id — eliminar (admin) */
router.delete("/:id", requireAuth, requireRole("admin"), validate({ params: idParam }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const data = check(await db.from("voluntariados").delete().eq("id", id).select("id").maybeSingle());
  if (!data) throw notFound();
  res.status(204).end();
});

/** POST /api/voluntariados/:id/inscripcion — quiero participar */
router.post("/:id/inscripcion", requireAuth, validate({ params: idParam }), async (req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const user = req.user!;
  const v = await buscar(id);
  if (v.estado !== "aprobado") throw badRequest("Este voluntariado no está disponible para inscripciones");

  const existente = check(
    await db
      .from("inscripciones")
      .select("id, estado")
      .eq("voluntariado_id", id)
      .eq("voluntario_id", user.id)
      .maybeSingle(),
  );

  if (existente && existente.estado !== "cancelada") throw conflict("Ya estás inscrito en este voluntariado");

  // Los triggers de la BD validan cupos, fecha y estado.
  const data = existente
    ? check(
        await db
          .from("inscripciones")
          .update({ estado: "confirmada" })
          .eq("id", existente.id)
          .select("id, estado, created_at")
          .single(),
      )
    : check(
        await db
          .from("inscripciones")
          .insert({ voluntariado_id: id, voluntario_id: user.id })
          .select("id, estado, created_at")
          .single(),
      );

  res.status(201).json({ data });
});

/** DELETE /api/voluntariados/:id/inscripcion — cancelar participación */
router.delete("/:id/inscripcion", requireAuth, validate({ params: idParam }), async (req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const v = await buscar(id);
  if (v.fecha < hoyLima()) throw badRequest("No puedes cancelar un voluntariado que ya pasó");

  const data = check(
    await db
      .from("inscripciones")
      .update({ estado: "cancelada" })
      .eq("voluntariado_id", id)
      .eq("voluntario_id", req.user!.id)
      .eq("estado", "confirmada")
      .select("id")
      .maybeSingle(),
  );
  if (!data) throw notFound("No tienes una inscripción activa en este voluntariado");
  res.status(204).end();
});

export default router;
