import { Link, useNavigate } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { EventCard } from "@/components/EventCard";
import { Icon, type IconKey } from "@/components/Icon";
import { PageLoader } from "@/components/States";
import { useAsync } from "@/hooks/useAsync";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api } from "@/lib/api";
import type { Paginated, Voluntariado } from "@/types";

const FEATURES: [IconKey, string, string, string][] = [
  ["leaf", "Limpieza de playas", "Cuidamos nuestro litoral", "medio-ambiente"],
  ["paw", "Ayuda a animales", "Protegemos a quienes nos necesitan", "bienestar-animal"],
  ["heart", "Apoyo en jornadas de adopción", "Conectamos familias responsables", "bienestar-animal"],
];

/** Los 3 próximos eventos. Si la API falla o no hay eventos, la sección no se muestra. */
function ProximosEventos() {
  const { data: eventos, loading, error } = useAsync(
    () => api.get<Paginated<Voluntariado>>("/voluntariados", { page: 1, limit: 3 }).then((r) => r.data),
    [],
  );

  if (loading && !eventos) return <PageLoader label="Buscando próximos eventos…" />;
  if (error || !eventos || eventos.length === 0) return null;

  return (
    <section className="home-events" aria-labelledby="home-events-title">
      <div className="home-events-heading">
        <div>
          <p className="eyebrow">Súmate esta temporada</p>
          <h2 id="home-events-title">Próximos eventos</h2>
        </div>
        <Link className="card-link" to="/eventos">
          Ver todos los eventos <Icon name="arrow" size={18} />
        </Link>
      </div>
      <div className="event-grid">
        {eventos.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle(null);
  const navigate = useNavigate();
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Voluntariado que deja huella</p>
          <h1>Conecta tu solidaridad con causas que transforman</h1>
          <p>Únete a actividades de voluntariado que cuidan nuestro ambiente y ayudan a los animales.</p>
          <AppButton onClick={() => navigate("/eventos")}>
            Ver eventos <Icon name="arrow" size={19} />
          </AppButton>
        </div>
        <div className="hero-image">
          <img src="/assets/volunteers.jpg" alt="Voluntarios colaborando en una jornada ambiental" />
          <span>Juntos hacemos la diferencia</span>
        </div>
      </section>
      <section className="feature-strip" aria-label="Nuestras actividades">
        {FEATURES.map(([icon, title, text, categoria]) => (
          <Link className="feature-card" key={title} to={`/eventos?categoria=${categoria}`}>
            <div className="feature-icon">
              <Icon name={icon} size={30} />
            </div>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </Link>
        ))}
      </section>
      <ProximosEventos />
    </main>
  );
}
