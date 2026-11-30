import { ReactNode, useEffect } from "react";
import { Icon, type IconKey } from "@/components/Icon";
import { PageLoader } from "@/components/States";
import type { PageMeta } from "@/types";

// ---------------------------------------------------------------------
// Encabezado de cada sección del panel
// ---------------------------------------------------------------------
export function AdminHeader({ eyebrow, title, text, action }: { eyebrow: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="admin-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  );
}

// ---------------------------------------------------------------------
// Tarjeta de métrica
// ---------------------------------------------------------------------
export function StatCard({ icon, label, value, hint }: { icon: IconKey; label: string; value: number | string; hint?: string }) {
  return (
    <article className="stat-card">
      <div className="feature-icon">
        <Icon name={icon} size={26} />
      </div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------
// Gráfico de barras verticales (sin librerías)
// ---------------------------------------------------------------------
export function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bar-chart" role="img" aria-label={label}>
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={`${d.label}: ${d.value}`}>
          <span className="bar-value">{d.value}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------
// Gráfico de barras horizontales
// ---------------------------------------------------------------------
export function HBarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="hbar-chart" role="img" aria-label={label}>
      {data.map((d) => (
        <div className="hbar-row" key={d.label}>
          <div className="hbar-top">
            <span>{d.label}</span>
            <strong>
              {d.value}
              <small>{total ? ` · ${Math.round((d.value / total) * 100)}%` : ""}</small>
            </strong>
          </div>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------
// Etiqueta de estado
// ---------------------------------------------------------------------
const TONOS: Record<string, string> = {
  aprobado: "ok",
  confirmada: "ok",
  asistio: "info",
  activo: "ok",
  verificada: "ok",
  admin: "info",
  organizacion: "info",
  pendiente: "warn",
  "no leído": "warn",
  rechazado: "bad",
  cancelada: "bad",
  inactivo: "bad",
  finalizado: "muted",
  voluntario: "muted",
  leído: "muted",
  "sin verificar": "warn",
};

const ETIQUETAS: Record<string, string> = { asistio: "asistió", organizacion: "organización" };

export function Badge({ value }: { value: string }) {
  return <span className={`badge badge-${TONOS[value] ?? "muted"}`}>{ETIQUETAS[value] ?? value}</span>;
}

// ---------------------------------------------------------------------
// Barra de búsqueda y filtros
// ---------------------------------------------------------------------
export function Toolbar({
  search,
  onSearch,
  placeholder = "Buscar…",
  children,
}: {
  search: string;
  onSearch: (v: string) => void;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <div className="admin-toolbar">
      <label className="search-box">
        <Icon name="search" size={19} />
        <input type="search" value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      </label>
      {children}
    </div>
  );
}

export function FilterSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
  label: string;
}) {
  return (
    <select className="filter-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

// ---------------------------------------------------------------------
// Tabla de datos
// ---------------------------------------------------------------------
export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T extends { id: string | number }>({
  columns,
  rows,
  loading,
  error,
  empty = "No hay registros que coincidan con la búsqueda.",
  onRetry,
}: {
  columns: Column<T>[];
  rows: T[];
  loading: boolean;
  error: string | null;
  empty?: string;
  onRetry?: () => void;
}) {
  if (error) {
    return (
      <div className="table-state error" role="alert">
        <p>{error}</p>
        {onRetry && (
          <button className="text-link" onClick={onRetry}>
            Reintentar
          </button>
        )}
      </div>
    );
  }
  return (
    <div className={`table-wrap ${loading ? "is-loading" : ""}`}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.header} className={c.className}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => (
                <td key={c.header} className={c.className} data-label={c.header}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {loading && rows.length === 0 && <PageLoader />}
      {!loading && rows.length === 0 && <div className="table-state">{empty}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------
// Paginación
// ---------------------------------------------------------------------
export function Pagination({ meta, onPage }: { meta: PageMeta | null; onPage: (p: number) => void }) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <div className="pagination">
      <span>
        {from}–{to} de {meta.total}
      </span>
      <div>
        <button onClick={() => onPage(meta.page - 1)} disabled={meta.page <= 1} aria-label="Página anterior">
          <Icon name="chevronLeft" size={18} />
        </button>
        <span>
          {meta.page} / {meta.totalPages}
        </span>
        <button onClick={() => onPage(meta.page + 1)} disabled={meta.page >= meta.totalPages} aria-label="Página siguiente">
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Botón de acción con ícono
// ---------------------------------------------------------------------
export function IconAction({
  icon,
  label,
  onClick,
  tone = "default",
  disabled,
}: {
  icon: IconKey;
  label: string;
  onClick: () => void;
  tone?: "default" | "danger" | "ok";
  disabled?: boolean;
}) {
  return (
    <button className={`icon-action ${tone}`} onClick={onClick} title={label} aria-label={label} disabled={disabled}>
      <Icon name={icon} size={18} />
    </button>
  );
}

// ---------------------------------------------------------------------
// Diálogo amplio para formularios
// ---------------------------------------------------------------------
export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const listener = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={(e) => e.stopPropagation()}>
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </section>
    </div>
  );
}
