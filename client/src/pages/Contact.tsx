import { FormEvent, useState } from "react";
import { AppButton } from "@/components/AppButton";
import { Icon, type IconKey } from "@/components/Icon";
import { useToast } from "@/context/ToastContext";
import { api, errorMessage } from "@/lib/api";

const INFO: [IconKey, string, string][] = [
  ["mail", "Correo", "correo@ayudaperu.org"],
  ["phone", "Teléfono", "+51 987 654 321"],
  ["pin", "Ubicación", "Lima, Perú"],
];

export default function Contact() {
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setSending(true);
    setError("");
    try {
      await api.post("/contacto", {
        nombre: String(fd.get("name") ?? ""),
        email: String(fd.get("email") ?? ""),
        mensaje: String(fd.get("message") ?? ""),
      });
      form.reset();
      toast("¡Gracias! Hemos recibido tu mensaje.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="page-shell contact-page">
      <div className="page-heading">
        <p className="eyebrow">Conversemos</p>
        <h1>Contáctanos</h1>
        <p>Estamos aquí para ayudarte a encontrar tu próxima oportunidad de voluntariado.</p>
      </div>
      <section className="contact-layout">
        <div className="contact-info">
          {INFO.map(([icon, label, text]) => (
            <article key={label}>
              <div>
                <Icon name={icon} size={27} />
              </div>
              <p>
                <span>{label}</span>
                {text}
              </p>
            </article>
          ))}
          <div className="social-row">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">f</a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">ig</a>
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X">𝕏</a>
          </div>
        </div>
        <form className="contact-form" onSubmit={submit}>
          <label>
            <span>Nombre</span>
            <input name="name" placeholder="Tu nombre" required minLength={2} maxLength={100} />
          </label>
          <label>
            <span>Correo electrónico</span>
            <input name="email" type="email" placeholder="tu@correo.com" required maxLength={150} />
          </label>
          <label>
            <span>Mensaje</span>
            <textarea name="message" placeholder="Cuéntanos cómo podemos ayudarte" required minLength={5} maxLength={2000} />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <AppButton type="submit" loading={sending}>
            Enviar mensaje <Icon name="arrow" size={18} />
          </AppButton>
        </form>
      </section>
    </main>
  );
}
