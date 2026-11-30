import { z } from "zod";

// Mensajes de error por defecto en español
z.setErrorMap((issue, ctx) => {
  if (issue.code === z.ZodIssueCode.invalid_type) {
    if (issue.received === "undefined" || issue.received === "null") return { message: "Campo obligatorio" };
    return { message: `Tipo inválido: se esperaba ${issue.expected}` };
  }
  if (issue.code === z.ZodIssueCode.invalid_enum_value) {
    return { message: `Valor inválido. Opciones: ${issue.options.join(", ")}` };
  }
  return { message: ctx.defaultError };
});

// ---------- Comunes ----------
export const uuid = z.string().uuid("Identificador inválido");
export const idParam = z.object({ id: uuid });

export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(100).optional(),
});

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha: AAAA-MM-DD");
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Formato de hora: HH:MM");
const imagen = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v.startsWith("/") || /^https?:\/\//.test(v), "Debe ser una URL o una ruta /assets/...");

export const estadoVoluntariado = z.enum(["pendiente", "aprobado", "rechazado", "finalizado"]);
export const estadoInscripcion = z.enum(["confirmada", "cancelada", "asistio"]);
export const rol = z.enum(["voluntario", "organizacion", "admin"]);

// ---------- Voluntariados ----------
export const voluntariadoBody = z.object({
  titulo: z.string().trim().min(3, "Mínimo 3 caracteres").max(120),
  subtitulo: z.string().trim().max(120).nullish().transform((v) => v || null),
  descripcion: z.string().trim().min(10, "Describe la actividad (mínimo 10 caracteres)").max(2000),
  fecha,
  hora,
  horas: z.coerce.number().int().min(1).max(24),
  lugar: z.string().trim().min(2).max(80),
  direccion: z.string().trim().min(5).max(200),
  cupos: z.coerce.number().int().min(1).max(1000),
  imagen_url: imagen.nullish().transform((v) => v || null),
  que_llevar: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  categoria_id: z.coerce.number().int().positive().nullish().transform((v) => v ?? null),
  organizacion_id: uuid.nullish().transform((v) => v ?? null),
  estado: estadoVoluntariado.optional(),
});

export const voluntariadoQuery = pagination.extend({
  categoria: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(9),
});

export const estadoVoluntariadoBody = z.object({ estado: estadoVoluntariado });

export const idOrSlugParam = z.object({ idOrSlug: z.string().trim().min(1).max(160) });

// ---------- Perfil ----------
export const perfilBody = z
  .object({
    full_name: z.string().trim().min(3, "Ingresa tus nombres y apellidos").max(120),
    dni: z.string().trim().regex(/^\d{8}$/, "El DNI debe tener 8 dígitos"),
    avatar_url: imagen.nullable(),
  })
  .partial();

// ---------- Organizaciones ----------
export const organizacionBody = z.object({
  nombre: z.string().trim().min(2).max(120),
  descripcion: z.string().trim().max(1000).default(""),
  email: z.string().trim().email("Correo inválido").nullish().transform((v) => v || null),
  telefono: z.string().trim().max(30).nullish().transform((v) => v || null),
  logo_url: imagen.nullish().transform((v) => v || null),
  owner_id: uuid.nullish(),
  is_verified: z.boolean().optional(),
});

// ---------- Contacto ----------
export const contactoBody = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre").max(100),
  email: z.string().trim().email("Correo inválido").max(150),
  mensaje: z.string().trim().min(5, "Escribe un mensaje").max(2000),
});

// ---------- Admin ----------
export const adminUsuariosQuery = pagination.extend({
  role: rol.optional(),
  estado: z.enum(["activo", "inactivo"]).optional(),
});

export const adminUsuarioBody = z
  .object({ role: rol, is_active: z.boolean() })
  .partial()
  .refine((v) => v.role !== undefined || v.is_active !== undefined, "Envía role o is_active");

export const adminVoluntariadosQuery = pagination.extend({
  estado: estadoVoluntariado.optional(),
  categoria: z.coerce.number().int().positive().optional(),
});

export const adminOrganizacionesQuery = pagination.extend({
  verificada: z.enum(["si", "no"]).optional(),
});

export const adminInscripcionesQuery = pagination.extend({
  estado: estadoInscripcion.optional(),
  voluntariado_id: uuid.optional(),
});

export const adminInscripcionBody = z.object({ estado: estadoInscripcion });

export const adminMensajesQuery = pagination.extend({
  leido: z.enum(["si", "no"]).optional(),
});

export const verificarBody = z.object({ is_verified: z.boolean() });
export const leidoBody = z.object({ leido: z.boolean() });
