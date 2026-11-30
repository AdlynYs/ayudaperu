import { FormEvent, useState } from "react";
import { AppButton } from "@/components/AppButton";
import { Icon, type IconKey } from "@/components/Icon";
import { useToast } from "@/context/ToastContext";
import { SITIO } from "@/config/sitio";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api, errorMessage } from "@/lib/api";

// [icono, etiqueta, texto, enlace]: los datos se editan en src/config/sitio.ts
const INFO: [IconKey, string, string, string | null][] = (
  [
    ["mail", "Correo", SITIO.correo, `mailto:${SITIO.correo}`],
    ["phone", "Teléfono", SITIO.telefono, `tel:${SITIO.telefono.replace(/[^\d+]/g, "")}`],
    ["pin", "Ubicación", SITIO.ubicacion, null],
  ] as [IconKey, string, string, string | null][]
).filter(([, , texto]) => texto.trim() !== "");

const REDES: [string, string, string][] = (
  [
    ["Facebook", "f", SITIO.redes.facebook],
    ["Instagram", "ig", SITIO.redes.instagram],
    ["X", "𝕏", SITIO.redes.x],
  ] as [string, string, string][]
).filter(([, , url]) => url.trim() !== "");

export default function Contact() {
  usePageTitle("Contacto");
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
          {INFO.map(([icon, label, text, href]) => (
            <article key={label}>
              <div>
                <Icon name={icon} size={27} />
              </div>
              <p>
                <span>{label}</span>
                {href ? <a href={href}>{text}</a> : text}
              </p>
            </article>
          ))}
          {REDES.length > 0 && (
            <div className="social-row">
              {REDES.map(([nombre, simbolo, url]) => (
                <a key={nombre} href={url} target="_blank" rel="noreferrer" aria-label={nombre}>
                  {simbolo}
                </a>
              ))}
            </div>
          )}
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
