import { Router } from "express";
import type { z } from "zod";
import { supabaseAdmin as db } from "../config/supabase.js";
import { limitePorIp } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { contactoBody } from "../schemas/index.js";
import { check } from "../utils/http.js";

const router = Router();

/** GET /api/categorias */
router.get("/categorias", async (_req, res) => {
  const data = check(await db.from("categorias").select("id, slug, nombre, descripcion, icono").order("orden"));
  res.json({ data });
});

// Límite por IP para el formulario de contacto (5 mensajes / 10 min)
const limiteContacto = limitePorIp({
  ventanaMs: 10 * 60 * 1000,
  max: 5,
  mensaje: "Enviaste muchos mensajes. Intenta de nuevo en unos minutos.",
});

/** POST /api/contacto */
router.post("/contacto", validate({ body: contactoBody }), limiteContacto, async (_req, res) => {
  const body = res.locals.body as z.infer<typeof contactoBody>;
  check(await db.from("mensajes_contacto").insert(body));
  res.status(201).json({ data: { ok: true } });
});

export default router;
