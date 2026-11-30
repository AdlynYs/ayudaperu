import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Dialog } from "@/components/admin/AdminUI";
import { AppButton } from "@/components/AppButton";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import { hoyLima } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { Categoria, EstadoVoluntariado, Organizacion, Paginated, Voluntariado } from "@/types";
import { traducirError } from "@/lib/errores";

interface Props {
  inicial: Voluntariado | null;
  onClose: () => void;
  onSaved: (v: Voluntariado) => void;
}

const vacio = {
  titulo: "",
  subtitulo: "",
  descripcion: "",
  fecha: "",
  hora: "08:00",
  horas: "3",
  lugar: "",
  direccion: "",
  cupos: "30",
  imagen_url: "",
  que_llevar: "Ropa cómoda\nBotella de agua",
  categoria_id: "",
  organizacion_id: "",
  estado: "aprobado" as EstadoVoluntariado,
};

export function VoluntariadoForm({ inicial, onClose, onSaved }: Props) {
  const { profile } = useAuth();
  const [f, setF] = useState(() =>
    inicial
      ? {
          titulo: inicial.titulo,
          subtitulo: inicial.subtitulo ?? "",
          descripcion: inicial.descripcion,
          fecha: inicial.fecha,
          hora: inicial.hora.slice(0, 5),
          horas: String(inicial.horas),
          lugar: inicial.lugar,
          direccion: inicial.direccion,
          cupos: String(inicial.cupos),
          imagen_url: inicial.imagen_url ?? "",
          que_llevar: inicial.que_llevar.join("\n"),
          categoria_id: inicial.categoria_id ? String(inicial.categoria_id) : "",
          organizacion_id: inicial.organizacion_id ?? "",
          estado: inicial.estado,
        }
      : vacio,
  );
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [orgs, setOrgs] = useState<Organizacion[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<{ data: Categoria[] }>("/categorias").then((r) => setCategorias(r.data)).catch(() => undefined);
    api
      .get<Paginated<Organizacion>>("/admin/organizaciones", { limit: 100 })
      .then((r) => setOrgs(r.data))
      .catch(() => undefined);
  }, []);

  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const subirImagen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !profile) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Usa una imagen JPG, PNG o WEBP.");
    if (file.size > 5 * 1024 * 1024) return setError("La imagen debe pesar menos de 5 MB.");
    setUploading(true);
    setError("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${profile.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("voluntariados").upload(path, file, { contentType: file.type });
      if (upErr) throw new Error(traducirError(upErr.message));
      const { data } = supabase.storage.from("voluntariados").getPublicUrl(path);
      setF((prev) => ({ ...prev, imagen_url: data.publicUrl }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const body = {
      titulo: f.titulo,
      subtitulo: f.subtitulo || null,
      descripcion: f.descripcion,
      fecha: f.fecha,
      hora: f.hora,
      horas: Number(f.horas),
      lugar: f.lugar,
      direccion: f.direccion,
      cupos: Number(f.cupos),
      imagen_url: f.imagen_url || null,
      que_llevar: f.que_llevar
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      categoria_id: f.categoria_id ? Number(f.categoria_id) : null,
      organizacion_id: f.organizacion_id || null,
      estado: f.estado,
    };
    try {
      const r = inicial
        ? await api.put<{ data: Voluntariado }>(`/voluntariados/${inicial.id}`, body)
        : await api.post<{ data: Voluntariado }>("/voluntariados", body);
      onSaved(r.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={inicial ? "Editar voluntariado" : "Nuevo voluntariado"}
      onClose={onClose}
      footer={
        <>
          <AppButton variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </AppButton>
          <AppButton type="submit" form="voluntariado-form" loading={saving}>
            {inicial ? "Guardar cambios" : "Publicar"}
          </AppButton>
        </>
      }
    >
      <form id="voluntariado-form" className="admin-form" onSubmit={submit}>
        <div className="form-grid">
          <label className="field span-2">
            <span>Título</span>
            <input value={f.titulo} onChange={set("titulo")} required minLength={3} maxLength={120} placeholder="Limpieza de playa" />
          </label>
          <label className="field span-2">
            <span>Subtítulo (opcional)</span>
            <input value={f.subtitulo} onChange={set("subtitulo")} maxLength={120} placeholder="Costa Verde" />
          </label>
          <label className="field span-2">
            <span>Descripción</span>
            <textarea value={f.descripcion} onChange={set("descripcion")} required minLength={10} maxLength={2000} rows={3} />
          </label>
          <label className="field">
            <span>Fecha</span>
            <input type="date" value={f.fecha} onChange={set("fecha")} min={inicial ? undefined : hoyLima()} required />
          </label>
          <label className="field">
            <span>Hora de inicio</span>
            <input type="time" value={f.hora} onChange={set("hora")} required />
          </label>
          <label className="field">
            <span>Duración (horas)</span>
            <input type="number" min={1} max={24} value={f.horas} onChange={set("horas")} required />
          </label>
          <label className="field">
            <span>Cupos</span>
            <input type="number" min={Math.max(1, inicial?.inscritos ?? 1)} max={1000} value={f.cupos} onChange={set("cupos")} required />
          </label>
          <label className="field">
            <span>Distrito / zona</span>
            <input value={f.lugar} onChange={set("lugar")} required maxLength={80} placeholder="Chorrillos" />
          </label>
          <label className="field">
            <span>Dirección completa</span>
            <input value={f.direccion} onChange={set("direccion")} required minLength={5} maxLength={200} placeholder="Playa Costa Verde, Chorrillos" />
          </label>
          <label className="field">
            <span>Categoría</span>
            <select value={f.categoria_id} onChange={set("categoria_id")}>
              <option value="">Sin categoría</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Organiza</span>
            <select value={f.organizacion_id} onChange={set("organizacion_id")}>
              <option value="">Ayuda Perú (sin organización)</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Estado</span>
            <select value={f.estado} onChange={set("estado")}>
              <option value="aprobado">Aprobado (publicado)</option>
              <option value="pendiente">Pendiente</option>
              <option value="rechazado">Rechazado</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </label>
          <label className="field span-2">
            <span>Qué llevar (uno por línea)</span>
            <textarea value={f.que_llevar} onChange={set("que_llevar")} rows={3} />
          </label>
          <div className="field span-2">
            <span>Imagen</span>
            <div className="image-picker">
              {f.imagen_url ? <img src={f.imagen_url} alt="Vista previa" /> : <div className="image-empty">Sin imagen</div>}
              <div>
                <input value={f.imagen_url} onChange={set("imagen_url")} placeholder="/assets/costa-verde.jpg o https://…" aria-label="URL de la imagen" />
                <label className="btn btn-outline">
                  {uploading ? <span className="spinner" /> : <Icon name="upload" size={18} />}
                  Subir imagen
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={subirImagen} hidden disabled={uploading} />
                </label>
              </div>
            </div>
          </div>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
