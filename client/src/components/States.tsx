import type { ReactNode } from "react";
import { AppButton } from "./AppButton";
import { Icon, type IconKey } from "./Icon";

export function PageLoader({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="page-loader" role="status">
      <span className="spinner spinner-lg" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-box state-error" role="alert">
      <div className="empty-icon danger">!</div>
      <div>
        <h3>No pudimos cargar la información</h3>
        <p>{message}</p>
      </div>
      {onRetry && (
        <AppButton variant="outline" onClick={onRetry}>
          Reintentar
        </AppButton>
      )}
    </div>
  );
}

export function EmptyState({
  icon = "leaf",
  title,
  text,
  action,
}: {
  icon?: IconKey;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-events">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <div>
        <h3>{title}</h3>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  );
}
