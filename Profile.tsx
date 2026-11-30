import { ChangeEvent, FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { IMAGEN_POR_DEFECTO } from "@/components/EventCard";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { EmptyState, ErrorState, PageLoader } from "@/components/States";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { formatFecha, hoyLima } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { InscripcionConEvento, Perfil } from "@/types";
import { usePageTitle } from "@/hooks/usePageTitle";
import { traducirError } from "@/lib/errores";

type Tab = "eventos" | "certificados" | "datos";

export default function Profile() {
  usePageTitle("Mi perfil");
  const { session, profile, loading, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("eventos");

  if (loading) return <PageLoader />;

  if (!session) {
    return (
      <main className="empty-profile">
        <div className="empty-profile-icon">
          <Icon name="user" size={44} />
        </div>
        <h1>Tu perfil te está esperando</h1>
        <p>Inicia sesión para ver tus datos, eventos e impacto.</p>
        <AppButton onClick={() => navigate("/login")}>Iniciar Sesión</AppButton>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="page-shell">
        <ErrorState message="No pudimos cargar tu perfil. Revisa que el backend esté encendido." onRetry={() => window.location.reload()} />
      </main>
    );
  }

  const logout = async () => {
    await signOut();
    toast("Sesión cerrada correctamente.");
    navigate("/login");
  };

  return (
    <main className="profile-layout">
      <aside className="profile-sidebar">
        <div className="avatar">
          {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <Icon name="user" size={46} />}
        </div>
        <h1>{profile.full_name || "Voluntario"}</h1>
        <p>
          <span>DNI</span>
          {profile.dni ?? "—"}
        </p>
        <p>
          <span>Correo</span>
          {profile.email}
        </p>
        <nav className="profile-nav">
          <button className={tab === "eventos" ? "selected" : ""} onClick={() => setTab("eventos")}>
            Mis Eventos
          </button>
          <button className={tab === "certificados" ? "selected" : ""} onClick={() => setTab("certificados")}>
            Mis certificados
          </button>
          <button className={tab === "datos" ? "selected" : ""} onClick={() => setTab("datos")}>
            Mis datos
          </button>
          {isAdmin && (
            <button onClick={() => navigate("/admin")}>Panel de administración</button>
          )}
          <button className="logout" onClick={logout}>
            Cerrar Sesión
          </button>
        </nav>
      </aside>
      <section className="profile-content">
        {tab === "datos" ? <MisDatos profile={profile} /> : <MisEventos profile={profile} tab={tab} />}
      </section>
    </main>
  );
}

// ---------------------------------------------------------------------
function MisEventos({ profile, tab }: { profile: Perfil; tab: Tab }) {
  const { data, loading, error, reload } = useAsync(
    () => api.get<{ data: InscripcionConEvento[] }>("/me/inscripciones").then((r) => r.data),
    [profile.impacto?.eventos],
  );

  const hoy = hoyLima();
  const lista = (data ?? []).filter((i) => i.voluntariado);
  const proximos = lista
    .filter((i) => i.estado === "confirmada" && i.voluntariado!.fecha >= hoy)
    .sort((a, b) => a.voluntariado!.fecha.localeCompare(b.voluntariado!.fecha));
  const certificados = lista.filter((i) => i.estado === "asistio");
  const impacto = profile.impacto ?? { eventos: 0, horas: 0, certificados: 0 };

  const esCert = tab === "certificados";
  const items = esCert ? certificados : proximos;

  return (
    <>
      <p className="eyebrow">Mi espacio de voluntariado</p>
      <h2>{esCert ? "Mis certificados" : "Mis próximos eventos"}</h2>
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        esCert ? (
          <EmptyState
            icon="award"
            title="Aún no tienes certificados."
            text="Cuando asistas a un evento, el equipo de AyudaPerú registrará tu participación aquí."
          />
        ) : (
          <EmptyState
            title="Todavía no tienes eventos registrados."
            text="Explora las actividades y encuentra una causa para ti."
            action={
              <Link className="btn btn-outline" to="/eventos">
                Ver eventos
              </Link>
            }
          />
        )
      ) : (
        <div className="registered-list">
          {items.map(({ id, voluntariado: v }) => (
            <Link key={id} to={`/eventos/${v!.slug}`}>
              <img src={v!.imagen_url || IMAGEN_POR_DEFECTO} alt="" />
              <span>
                <strong>
                  {v!.titulo} {v!.subtitulo}
                </strong>
                <small>
                  {formatFecha(v!.fecha)} · {v!.lugar}
                  {esCert && ` · ${v!.horas} h de voluntariado`}
                </small>
              </span>
              <Icon name={esCert ? "award" : "arrow"} />
            </Link>
          ))}
        </div>
      )}
      <h2 className="impact-title">Mi impacto</h2>
      <div className="impact-grid">
        {(
          [
            ["Eventos", impacto.eventos],
            ["Horas", impacto.horas],
            ["Certificados", impacto.certificados],
          ] as const
        ).map(([label, number]) => (
          <article key={label}>
            <strong>{number}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------
function MisDatos({ profile }: { profile: Perfil }) {
  const { refreshProfile } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(profile.full_name);
  const [dni, setDni] = useState(profile.dni ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\d{8}$/.test(dni)) return setError("El DNI debe tener 8 dígitos.");
    setSaving(true);
    try {
      await api.patch("/me", { full_name: name.trim(), dni });
      await refreshProfile();
      toast("Tus datos se actualizaron.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const subirAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Usa una imagen JPG, PNG o WEBP.");
    if (file.size > 2 * 1024 * 1024) return setError("La imagen debe pesar menos de 2 MB.");

    setUploading(true);
    setError("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw new Error(traducirError(upErr.message));
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      await api.patch("/me", { avatar_url: data.publicUrl });
      await refreshProfile();
      toast("Foto de perfil actualizada.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <p className="eyebrow">Mi cuenta</p>
      <h2>Mis datos</h2>
      <form className="contact-form profile-form" onSubmit={submit}>
        <div className="avatar-upload">
          <div className="avatar">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <Icon name="user" size={46} />}
          </div>
          <label className="btn btn-outline">
            {uploading ? <span className="spinner" /> : <Icon name="upload" size={18} />}
            Cambiar foto
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={subirAvatar} hidden disabled={uploading} />
          </label>
        </div>
        <Field label="Nombres y Apellidos" name="name" value={name} onChange={setName} />
        <Field label="DNI" name="dni" value={dni} onChange={(v) => setDni(v.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" />
        <Field label="Correo electrónico" name="email" type="email" value={profile.email} onChange={() => undefined} disabled />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <AppButton type="submit" loading={saving}>
          Guardar cambios
        </AppButton>
      </form>
    </>
  );
}
