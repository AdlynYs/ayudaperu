import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { IMAGEN_POR_DEFECTO } from "@/components/EventCard";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorState, PageLoader } from "@/components/States";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAsync } from "@/hooks/useAsync";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api, ApiError, errorMessage } from "@/lib/api";
import { formatFecha, formatHora, hoyLima } from "@/lib/format";
import type { MiInscripcion, Voluntariado } from "@/types";

type Detalle = Voluntariado & { miInscripcion: MiInscripcion | null };

export default function EventDetail() {
  const { slug = "" } = useParams();
  const { session, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [modal, setModal] = useState<"join" | "cancel" | "registered" | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: event, loading, error, reload } = useAsync(
    () =>
      api
        .get<{ data: Detalle }>(`/voluntariados/${encodeURIComponent(slug)}`)
        .then((r) => r.data)
        .catch((err: unknown) => {
          // 404: el evento no existe (no es un error de conexión, así que no tiene sentido reintentar)
          if (err instanceof ApiError && err.status === 404) return null;
          throw err;
        }),
    [slug, session?.user.id],
  );

  usePageTitle(event ? event.titulo : loading ? undefined : "Evento no encontrado");

  if (loading && !event) return <PageLoader />;
  if (error) {
    return (
      <main className="page-shell detail-page">
        <Link className="back-link" to="/eventos">
          ← Volver a Eventos
        </Link>
        <ErrorState message={error} onRetry={reload} />
      </main>
    );
  }
  if (!event) {
    return (
      <main className="page-shell detail-page">
        <Link className="back-link" to="/eventos">
          ← Volver a Eventos
        </Link>
        <EmptyState
          icon="calendar"
          title="Este evento no existe"
          text="Puede que el enlace esté mal escrito o que el evento haya sido eliminado."
          action={
            <Link className="btn btn-primary" to="/eventos">
              Ver próximos eventos
            </Link>
          }
        />
      </main>
    );
  }

  const isRegistered = event.miInscripcion?.estado === "confirmada" || event.miInscripcion?.estado === "asistio";
  const yaPaso = event.fecha < hoyLima();
  const lleno = event.inscritos >= event.cupos;

  const askParticipation = () => {
    if (!session) {
      toast("Inicia sesión para participar en este evento.");
      navigate("/login", { state: { from: `/eventos/${event.slug}` } });
      return;
    }
    setModal("join");
  };

  const joinEvent = async () => {
    setSaving(true);
    try {
      await api.post(`/voluntariados/${event.id}/inscripcion`);
      await Promise.all([reload(), refreshProfile()]);
      setModal("registered");
    } catch (err) {
      setModal(null);
      toast(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const cancelEvent = async () => {
    setSaving(true);
    try {
      await api.delete(`/voluntariados/${event.id}/inscripcion`);
      await Promise.all([reload(), refreshProfile()]);
      setModal(null);
      toast("Tu participación fue cancelada.");
    } catch (err) {
      setModal(null);
      toast(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const imagen = event.imagen_url || IMAGEN_POR_DEFECTO;

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/eventos">
        ← Volver a Eventos
      </Link>
      <section className="event-detail">
        <div className="detail-visual">
          <img src={imagen} alt={event.titulo} />
          <div className="detail-description">
            <h2>Descripción</h2>
            <p>{event.descripcion}</p>
            {event.que_llevar.length > 0 && (
              <>
                <h3>Qué llevar:</h3>
                <ul>
                  {event.que_llevar.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
        <div className="detail-info">
          <p className="eyebrow">{event.categoria?.nombre ?? "Actividad de voluntariado"}</p>
          <h1>
            {event.titulo}
            {event.subtitulo && (
              <>
                <br />
                {event.subtitulo}
              </>
            )}
          </h1>
          <div className="detail-facts">
            <p>
              <span>Fecha</span>
              {formatFecha(event.fecha)}
            </p>
            <p>
              <span>Hora</span>
              {formatHora(event.hora)}
            </p>
            <p>
              <span>Lugar</span>
              {event.direccion}
            </p>
            <p>
              <span>Organizado por</span>
              {event.organizacion?.nombre ?? "Ayuda Perú"}
            </p>
            <p>
              <span>Participantes</span>
              {event.inscritos} / {event.cupos}
            </p>
          </div>
          {event.estado !== "aprobado" ? (
            <div className="success-chip">Estado: {event.estado}</div>
          ) : isRegistered ? (
            <div className="confirmed-actions">
              <div className="success-chip">Participación confirmada</div>
              {!yaPaso && (
                <AppButton variant="danger" onClick={() => setModal("cancel")}>
                  Cancelar participación
                </AppButton>
              )}
            </div>
          ) : yaPaso ? (
            <div className="success-chip">Este evento ya se realizó</div>
          ) : lleno ? (
            <div className="success-chip">Cupos agotados</div>
          ) : (
            <AppButton onClick={askParticipation}>
              Quiero participar <Icon name="arrow" size={19} />
            </AppButton>
          )}
        </div>
      </section>

      {modal === "join" && (
        <Modal
          title="¿Estás seguro de que deseas participar en este evento?"
          confirmText="Sí, participar"
          onConfirm={joinEvent}
          onClose={() => setModal(null)}
          loading={saving}
        >
          <div className="modal-event">
            <img src={imagen} alt="" />
            <span>
              <strong>{event.titulo}</strong>
              <small>
                {formatFecha(event.fecha)} · {event.lugar}
              </small>
            </span>
          </div>
        </Modal>
      )}
      {modal === "registered" && (
        <Modal
          title="¡Te has registrado correctamente!"
          confirmText="Ver mi perfil"
          onConfirm={() => navigate("/perfil")}
          onClose={() => setModal(null)}
        >
          <p>
            Tu participación en <strong>{event.titulo}</strong> está confirmada. El evento ya aparece en tu perfil.
          </p>
        </Modal>
      )}
      {modal === "cancel" && (
        <Modal
          danger
          title="¿Estás seguro de que deseas cancelar tu participación?"
          confirmText="Sí, cancelar"
          onConfirm={cancelEvent}
          onClose={() => setModal(null)}
          loading={saving}
        >
          <p>El evento se eliminará de tus próximos eventos y tu impacto se actualizará.</p>
        </Modal>
      )}
    </main>
  );
}
