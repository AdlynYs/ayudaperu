import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import type { Categoria } from "@/types";
import { usePageTitle } from "@/hooks/usePageTitle";

// Contenido del prototipo: se usa si la API aún no responde
const POR_DEFECTO: Categoria[] = [
  { id: 1, slug: "medio-ambiente", nombre: "Medio Ambiente", icono: "leaf", descripcion: "Promovemos la limpieza de playas y espacios para un entorno más saludable." },
  { id: 2, slug: "bienestar-animal", nombre: "Bienestar Animal", icono: "paw", descripcion: "Apoyamos a animales en situación de calle mediante alimentación, rescate y adopción." },
  { id: 3, slug: "comunidad", nombre: "Comunidad", icono: "heart", descripcion: "Fomentamos la participación ciudadana y el trabajo en equipo por un país más solidario." },
];

export default function Causes() {
  usePageTitle("Nuestras causas");
  const [causas, setCausas] = useState<Categoria[]>(POR_DEFECTO);

  useEffect(() => {
    api
      .get<{ data: Categoria[] }>("/categorias")
      .then((r) => r.data.length && setCausas(r.data))
      .catch(() => undefined);
  }, []);

  return (
    <main className="page-shell causes-page">
      <div className="page-heading">
        <p className="eyebrow">Acciones que nos unen</p>
        <h1>Nuestras Causas</h1>
      </div>
      <section className="causes-list">
        {causas.map((c, index) => (
          <Link key={c.slug} to={`/eventos?categoria=${c.slug}`} className="cause-card">
            <span className="cause-number">{String(index + 1).padStart(2, "0")}</span>
            <div className="cause-icon">
              <Icon name={c.icono} size={38} />
            </div>
            <div>
              <h2>{c.nombre}</h2>
              <p>{c.descripcion}</p>
            </div>
            <Icon name="arrow" size={28} />
          </Link>
        ))}
      </section>
    </main>
  );
}
