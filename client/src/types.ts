export type Rol = "voluntario" | "organizacion" | "admin";
export type EstadoVoluntariado = "pendiente" | "aprobado" | "rechazado" | "finalizado";
export type EstadoInscripcion = "confirmada" | "cancelada" | "asistio";
export type IconName = "leaf" | "paw" | "heart";

export interface Categoria {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  icono: IconName;
}

export interface Organizacion {
  id: string;
  nombre: string;
  descripcion: string;
  email: string | null;
  telefono: string | null;
  logo_url: string | null;
  is_verified: boolean;
  owner_id?: string | null;
  created_at?: string;
}

export interface Voluntariado {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string | null;
  descripcion: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM:SS
  horas: number;
  lugar: string;
  direccion: string;
  cupos: number;
  inscritos: number;
  imagen_url: string | null;
  que_llevar: string[];
  categoria_id: number | null;
  organizacion_id: string | null;
  estado: EstadoVoluntariado;
  created_by: string | null;
  created_at: string;
  categoria: Pick<Categoria, "id" | "slug" | "nombre" | "icono"> | null;
  organizacion: Pick<Organizacion, "id" | "nombre" | "is_verified"> | null;
}

export interface MiInscripcion {
  id: string;
  estado: EstadoInscripcion;
  created_at: string;
}

export interface Perfil {
  id: string;
  full_name: string;
  dni: string | null;
  email: string;
  role: Rol;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  impacto?: { eventos: number; horas: number; certificados: number };
}

export interface InscripcionConEvento {
  id: string;
  estado: EstadoInscripcion;
  created_at: string;
  voluntariado: Pick<
    Voluntariado,
    "id" | "slug" | "titulo" | "subtitulo" | "fecha" | "hora" | "horas" | "lugar" | "imagen_url" | "estado"
  > | null;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface MensajeContacto {
  id: string;
  nombre: string;
  email: string;
  mensaje: string;
  leido: boolean;
  created_at: string;
}

export interface AdminStats {
  totales: {
    voluntarios: number;
    organizaciones: number;
    voluntariadosActivos: number;
    pendientes: number;
    inscripciones: number;
    mensajesNoLeidos: number;
  };
  inscripcionesPorMes: { mes: string; total: number }[];
  voluntariadosPorCategoria: { categoria: string; total: number }[];
  proximos: Pick<Voluntariado, "id" | "slug" | "titulo" | "subtitulo" | "fecha" | "inscritos" | "cupos">[];
}

export interface AdminInscripcion {
  id: string;
  estado: EstadoInscripcion;
  created_at: string;
  voluntario: { id: string; full_name: string; email: string; dni: string | null } | null;
  voluntariado: { id: string; slug: string; titulo: string; subtitulo: string | null; fecha: string } | null;
}

export interface AdminOrganizacion extends Organizacion {
  owner: { id: string; full_name: string; email: string } | null;
  voluntariados: { count: number }[];
}
