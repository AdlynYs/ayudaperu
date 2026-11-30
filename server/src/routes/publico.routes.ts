import { Router } from "express";
import type { z } from "zod";
import { supabaseAdmin as db } from "../config/supabase.js";
import { validate } from "../middleware/validate.js";
import { contactoBody } from "../schemas/index.js";
import { HttpError, check } from "../utils/http.js";

const router = Router();

/** GET /api/categorias */
router.get("/categorias", async (_req, res) => {
  const data = check(await db.from("categorias").select("id, slug, nombre, descripcion, icono").order("orden"));
  res.json({ data });
});

// Límite simple por IP para el formulario de contacto (5 mensajes / 10 min)
const ventanas = new Map<string, number[]>();
const VENTANA_MS = 10 * 60 * 1000;

/** POST /api/contacto */
router.post("/contacto", validate({ body: contactoBody }), async (req, res) => {
  const ip = req.ip ?? "desconocida";
  const ahora = Date.now();
  const recientes = (ventanas.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= 5) throw new HttpError(429, "Enviaste muchos mensajes. Intenta de nuevo en unos minutos.");
  ventanas.set(ip, [...recientes, ahora]);

  const body = res.locals.body as z.infer<typeof contactoBody>;
  check(await db.from("mensajes_contacto").insert(body));
  res.status(201).json({ data: { ok: true } });
});

export default router;
