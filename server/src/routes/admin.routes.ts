import { Router } from "express";
import type { z } from "zod";
import { supabaseAdmin as db } from "../config/supabase.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  adminInscripcionBody,
  adminInscripcionesQuery,
  adminMensajesQuery,
  adminOrganizacionesQuery,
  adminUsuarioBody,
  adminUsuariosQuery,
  adminVoluntariadosQuery,
  idParam,
  leidoBody,
  verificarBody,
} from "../schemas/index.js";
import { hoyLima } from "../utils/helpers.js";
import { badRequest, check, likeTerm, notFound, pageMeta, paginate } from "../utils/http.js";
import { VOLUNTARIADO_SELECT } from "./voluntariados.routes.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

async function contar(tabla: string, filtro?: (q: any) => any): Promise<number> {
  let q = db.from(tabla).select("*", { count: "exact", head: true });
  if (filtro) q = filtro(q);
  const { count, error } = await q;
  check({ data: null, error });
  return count ?? 0;
}

// =====================================================================
// Resumen / métricas
// =====================================================================
router.get("/stats", async (_req, res) => {
  const hoy = hoyLima();

  // Últimos 6 meses (incluye el actual)
  const [y, m] = hoy.split("-").map(Number);
  const meses: { key: string; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    meses.push({
      key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      label: `${MESES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`,
    });
  }
  const desde = `${meses[0].key}-01`;

  const [
    voluntarios,
    organizaciones,
    voluntariadosActivos,
    pendientes,
    inscripciones,
    mensajesNoLeidos,
    inscripcionesRecientes,
    voluntariadosCat,
    categorias,
    proximos,
  ] = await Promise.all([
    contar("profiles", (q) => q.eq("role", "voluntario")),
    contar("organizaciones"),
    contar("voluntariados", (q) => q.eq("estado", "aprobado").gte("fecha", hoy)),
    contar("voluntariados", (q) => q.eq("estado", "pendiente")),
    contar("inscripciones", (q) => q.in("estado", ["confirmada", "asistio"])),
    contar("mensajes_contacto", (q) => q.eq("leido", false)),
    db.from("inscripciones").select("created_at").neq("estado", "cancelada").gte("created_at", desde),
    db.from("voluntariados").select("categoria_id").neq("estado", "rechazado"),
    db.from("categorias").select("id, nombre").order("orden"),
    db
      .from("voluntariados")
      .select("id, slug, titulo, subtitulo, fecha, inscritos, cupos")
      .eq("estado", "aprobado")
      .gte("fecha", hoy)
      .order("fecha")
      .limit(5),
  ]);

  const porMes = new Map(meses.map((mm) => [mm.key, 0]));
  const mesLima = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit" });
  for (const i of check(inscripcionesRecientes) ?? []) {
    // "2026-11" según la hora de Lima (created_at viene en UTC)
    const k = mesLima.format(new Date(i.created_at)).slice(0, 7);
    if (porMes.has(k)) porMes.set(k, (porMes.get(k) ?? 0) + 1);
  }

  const cats = check(categorias) ?? [];
  const porCat = new Map<number | null, number>();
  for (const v of check(voluntariadosCat) ?? []) {
    porCat.set(v.categoria_id, (porCat.get(v.categoria_id) ?? 0) + 1);
  }
  const voluntariadosPorCategoria = cats.map((c) => ({ categoria: c.nombre, total: porCat.get(c.id) ?? 0 }));
  if (porCat.get(null)) voluntariadosPorCategoria.push({ categoria: "Sin categoría", total: porCat.get(null)! });

  res.json({
    data: {
      totales: { voluntarios, organizaciones, voluntariadosActivos, pendientes, inscripciones, mensajesNoLeidos },
      inscripcionesPorMes: meses.map((mm) => ({ mes: mm.label, total: porMes.get(mm.key) ?? 0 })),
      voluntariadosPorCategoria,
      proximos: check(proximos),
    },
  });
});

// =====================================================================
// Usuarios
// =====================================================================
router.get("/usuarios", validate({ query: adminUsuariosQuery }), async (_req, res) => {
  const { page, limit, q, role, estado } = res.locals.query as z.infer<typeof adminUsuariosQuery>;
  const { from, to } = paginate(page, limit);
  let query = db
    .from("profiles")
    .select("id, full_name, dni, email, role, avatar_url, is_active, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`full_name.ilike.${likeTerm(q)},email.ilike.${likeTerm(q)},dni.ilike.${likeTerm(q)}`);
  if (role) query = query.eq("role", role);
  if (estado) query = query.eq("is_active", estado === "activo");
  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

router.patch("/usuarios/:id", validate({ params: idParam, body: adminUsuarioBody }), async (req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const body = res.locals.body as z.infer<typeof adminUsuarioBody>;

  if (id === req.user!.id && (body.is_active === false || (body.role && body.role !== "admin"))) {
    throw badRequest("No puedes quitarte el rol de admin ni desactivar tu propia cuenta");
  }

  const data = check(
    await db
      .from("profiles")
      .update(body)
      .eq("id", id)
      .select("id, full_name, dni, email, role, avatar_url, is_active, created_at")
      .maybeSingle(),
  );
  if (!data) throw notFound("Usuario no encontrado");

  // Bloquea / desbloquea el inicio de sesión en Supabase Auth
  if (body.is_active !== undefined) {
    const { error } = await db.auth.admin.updateUserById(id, {
      ban_duration: body.is_active ? "none" : "876000h",
    });
    if (error) console.error("[admin] no se pudo actualizar el bloqueo en Auth:", error.message);
  }
  res.json({ data });
});

// =====================================================================
// Voluntariados (todos los estados)
// =====================================================================
router.get("/voluntariados", validate({ query: adminVoluntariadosQuery }), async (_req, res) => {
  const { page, limit, q, estado, categoria } = res.locals.query as z.infer<typeof adminVoluntariadosQuery>;
  const { from, to } = paginate(page, limit);
  let query = db
    .from("voluntariados")
    .select(VOLUNTARIADO_SELECT, { count: "exact" })
    .order("fecha", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`titulo.ilike.${likeTerm(q)},lugar.ilike.${likeTerm(q)}`);
  if (estado) query = query.eq("estado", estado);
  if (categoria) query = query.eq("categoria_id", categoria);
  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

// =====================================================================
// Organizaciones
// =====================================================================
router.get("/organizaciones", validate({ query: adminOrganizacionesQuery }), async (_req, res) => {
  const { page, limit, q, verificada } = res.locals.query as z.infer<typeof adminOrganizacionesQuery>;
  const { from, to } = paginate(page, limit);
  let query = db
    .from("organizaciones")
    .select("*, owner:profiles!organizaciones_owner_id_fkey(id, full_name, email), voluntariados(count)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`nombre.ilike.${likeTerm(q)},email.ilike.${likeTerm(q)}`);
  if (verificada) query = query.eq("is_verified", verificada === "si");
  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

router.patch(
  "/organizaciones/:id/verificar",
  validate({ params: idParam, body: verificarBody }),
  async (_req, res) => {
    const { id } = res.locals.params as z.infer<typeof idParam>;
    const { is_verified } = res.locals.body as z.infer<typeof verificarBody>;
    const data = check(
      await db.from("organizaciones").update({ is_verified }).eq("id", id).select("*").maybeSingle(),
    );
    if (!data) throw notFound("Organización no encontrada");
    res.json({ data });
  },
);

// =====================================================================
// Inscripciones
// =====================================================================
router.get("/inscripciones", validate({ query: adminInscripcionesQuery }), async (_req, res) => {
  const { page, limit, q, estado, voluntariado_id } = res.locals.query as z.infer<typeof adminInscripcionesQuery>;
  const { from, to } = paginate(page, limit);

  let query = db
    .from("inscripciones")
    .select(
      "id, estado, created_at, voluntario:profiles!inscripciones_voluntario_id_fkey(id, full_name, email, dni), voluntariado:voluntariados!inscripciones_voluntariado_id_fkey(id, slug, titulo, subtitulo, fecha)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (estado) query = query.eq("estado", estado);
  if (voluntariado_id) query = query.eq("voluntariado_id", voluntariado_id);

  if (q) {
    const term = likeTerm(q);
    const [perfiles, eventos] = await Promise.all([
      db.from("profiles").select("id").or(`full_name.ilike.${term},email.ilike.${term},dni.ilike.${term}`).limit(200),
      db.from("voluntariados").select("id").ilike("titulo", term).limit(200),
    ]);
    const pIds = (check(perfiles) ?? []).map((p) => p.id);
    const vIds = (check(eventos) ?? []).map((v) => v.id);
    if (!pIds.length && !vIds.length) {
      res.json({ data: [], meta: pageMeta(page, limit, 0) });
      return;
    }
    const partes = [];
    if (pIds.length) partes.push(`voluntario_id.in.(${pIds.join(",")})`);
    if (vIds.length) partes.push(`voluntariado_id.in.(${vIds.join(",")})`);
    query = query.or(partes.join(","));
  }

  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

router.patch(
  "/inscripciones/:id",
  validate({ params: idParam, body: adminInscripcionBody }),
  async (_req, res) => {
    const { id } = res.locals.params as z.infer<typeof idParam>;
    const { estado } = res.locals.body as z.infer<typeof adminInscripcionBody>;

    // La asistencia (que genera el certificado) solo se registra desde el día del evento
    if (estado === "asistio") {
      const actual = check(
        await db
          .from("inscripciones")
          .select("id, voluntariado:voluntariados!inscripciones_voluntariado_id_fkey(fecha)")
          .eq("id", id)
          .maybeSingle(),
      ) as unknown as { id: string; voluntariado: { fecha: string } | null } | null;
      if (!actual) throw notFound("Inscripción no encontrada");
      if (actual.voluntariado && actual.voluntariado.fecha > hoyLima()) {
        throw badRequest("Solo puedes registrar la asistencia desde el día del evento.");
      }
    }

    const data = check(await db.from("inscripciones").update({ estado }).eq("id", id).select("*").maybeSingle());
    if (!data) throw notFound("Inscripción no encontrada");
    res.json({ data });
  },
);

router.delete("/inscripciones/:id", validate({ params: idParam }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const data = check(await db.from("inscripciones").delete().eq("id", id).select("id").maybeSingle());
  if (!data) throw notFound("Inscripción no encontrada");
  res.status(204).end();
});

// =====================================================================
// Mensajes de contacto
// =====================================================================
router.get("/mensajes", validate({ query: adminMensajesQuery }), async (_req, res) => {
  const { page, limit, q, leido } = res.locals.query as z.infer<typeof adminMensajesQuery>;
  const { from, to } = paginate(page, limit);
  let query = db
    .from("mensajes_contacto")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`nombre.ilike.${likeTerm(q)},email.ilike.${likeTerm(q)},mensaje.ilike.${likeTerm(q)}`);
  if (leido) query = query.eq("leido", leido === "si");
  const { data, error, count } = await query;
  check({ data, error });
  res.json({ data, meta: pageMeta(page, limit, count) });
});

router.patch("/mensajes/:id", validate({ params: idParam, body: leidoBody }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const { leido } = res.locals.body as z.infer<typeof leidoBody>;
  const data = check(await db.from("mensajes_contacto").update({ leido }).eq("id", id).select("*").maybeSingle());
  if (!data) throw notFound("Mensaje no encontrado");
  res.json({ data });
});

router.delete("/mensajes/:id", validate({ params: idParam }), async (_req, res) => {
  const { id } = res.locals.params as z.infer<typeof idParam>;
  const data = check(await db.from("mensajes_contacto").delete().eq("id", id).select("id").maybeSingle());
  if (!data) throw notFound("Mensaje no encontrado");
  res.status(204).end();
});

export default router;
