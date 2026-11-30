import { Link, useNavigate } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { Icon, type IconKey } from "@/components/Icon";

const FEATURES: [IconKey, string, string, string][] = [
  ["leaf", "Limpieza de playas", "Cuidamos nuestro litoral", "medio-ambiente"],
  ["paw", "Ayuda a animales", "Protegemos a quienes nos necesitan", "bienestar-animal"],
  ["heart", "Apoyo en jornadas de adopción", "Conectamos familias responsables", "bienestar-animal"],
];

export default function Home() {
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
    </main>
  );
}
