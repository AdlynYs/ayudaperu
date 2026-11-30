import { Link } from "react-router-dom";
import { formatFecha, formatHora } from "@/lib/format";
import type { Voluntariado } from "@/types";
import { Icon } from "./Icon";

export const IMAGEN_POR_DEFECTO = "/assets/volunteers.jpg";

/** "Quedan 12 cupos" · "Queda 1 cupo" · "Cupos agotados" */
export function textoCupos(event: Pick<Voluntariado, "cupos" | "inscritos">): string {
  const libres = Math.max(0, event.cupos - event.inscritos);
  if (libres === 0) return "Cupos agotados";
  return libres === 1 ? "Queda 1 cupo" : `Quedan ${libres} cupos`;
}

export function EventCard({ event }: { event: Voluntariado }) {
  const to = `/eventos/${event.slug}`;
  const agotado = event.inscritos >= event.cupos;
  return (
    <article className="event-card">
      <Link className="card-image" to={to} aria-label={`Ver ${event.titulo}`}>
        <img src={event.imagen_url || IMAGEN_POR_DEFECTO} alt={event.titulo} loading="lazy" />
        <span>{formatFecha(event.fecha)}</span>
      </Link>
      <div className="event-card-body">
        {event.categoria && <p className="event-card-category">{event.categoria.nombre}</p>}
        <h2>{event.titulo}</h2>
        {event.subtitulo && <p className="event-subtitle">{event.subtitulo}</p>}
        <ul className="event-card-meta">
          <li>
            <Icon name="pin" size={16} />
            {event.lugar}
          </li>
          <li>
            <Icon name="calendar" size={16} />
            {formatHora(event.hora)} · {event.horas} {event.horas === 1 ? "hora" : "horas"}
          </li>
          <li className={agotado ? "is-full" : undefined}>
            <Icon name="users" size={16} />
            {textoCupos(event)}
          </li>
        </ul>
        <Link className="card-link" to={to}>
          Ver más <Icon name="arrow" size={18} />
        </Link>
      </div>
    </article>
  );
}
