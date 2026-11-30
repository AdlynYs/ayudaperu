import { usePageTitle } from "@/hooks/usePageTitle";

export default function About() {
  usePageTitle("Sobre nosotros");
  return (
    <main className="page-shell about-page">
      <div className="page-heading">
        <p className="eyebrow">Quiénes somos</p>
        <h1>Sobre AyudaPerú</h1>
      </div>
      <section className="about-intro">
        <img src="/assets/about.jpg" alt="Voluntarios organizando una actividad comunitaria" />
        <div>
          <span className="quote-mark">“</span>
          <p>
            Somos una plataforma que conecta voluntarios comprometidos con iniciativas locales que generan un impacto
            positivo en nuestro ambiente y en los animales.
          </p>
        </div>
      </section>
      <section className="mission-grid">
        <article>
          <span>01</span>
          <h2>MISIÓN</h2>
          <p>
            Conectar a voluntarios comprometidos con iniciativas locales, promoviendo la participación ciudadana activa en
            el cuidado del medio ambiente y el bienestar animal.
          </p>
        </article>
        <article>
          <span>02</span>
          <h2>VISIÓN</h2>
          <p>
            Consolidarnos como la principal red de voluntariado integral a nivel nacional, fomentando una cultura de
            empatía y acción constante.
          </p>
        </article>
      </section>
    </main>
  );
}
