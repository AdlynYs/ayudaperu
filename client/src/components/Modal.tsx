import { ReactNode, useEffect } from "react";
import { AppButton } from "./AppButton";
import { Icon } from "./Icon";

interface Props {
  title: string;
  children: ReactNode;
  confirmText: string;
  onConfirm: () => void;
  onClose: () => void;
  danger?: boolean;
  loading?: boolean;
  cancelText?: string | null;
}

export function Modal({ title, children, confirmText, onConfirm, onClose, danger = false, loading = false, cancelText = "No" }: Props) {
  useEffect(() => {
    const listener = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Cerrar">
          <Icon name="close" />
        </button>
        <div className={`modal-symbol ${danger ? "danger" : ""}`}>{danger ? "!" : "✓"}</div>
        <h2 id="modal-title">{title}</h2>
        <div className="modal-copy">{children}</div>
        <div className="modal-actions">
          <AppButton variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmText}
          </AppButton>
          {cancelText && (
            <AppButton variant="ghost" onClick={onClose} disabled={loading}>
              {cancelText}
            </AppButton>
          )}
        </div>
      </section>
    </div>
  );
}
