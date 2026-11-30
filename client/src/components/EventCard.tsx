import { Link } from "react-router-dom";
import { formatFecha } from "@/lib/format";
import type { Voluntariado } from "@/types";
import { Icon } from "./Icon";

export const IMAGEN_POR_DEFECTO = "/assets/volunteers.jpg";

export function EventCard({ event }: { event: Voluntariado }) {
  const to = `/eventos/${event.slug}`;
  return (
    <article className="event-card">
      <Link className="card-image" to={to} aria-label={`Ver ${event.titulo}`}>
        <img src={event.imagen_url || IMAGEN_POR_DEFECTO} alt={event.titulo} loading="lazy" />
        <span>{formatFecha(event.fecha)}</span>
      </Link>
      <div className="event-card-body">
        <h2>{event.titulo}</h2>
        {event.subtitulo && <p className="event-subtitle">{event.subtitulo}</p>}
        <p>
          <strong>Lugar:</strong> {event.lugar}
        </p>
        <Link className="card-link" to={to}>
          Ver más <Icon name="arrow" size={18} />
        </Link>
      </div>
    </article>
  );
}
