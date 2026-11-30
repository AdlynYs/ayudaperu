import { FormEvent, ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Modal } from "@/components/Modal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { errorMessage } from "@/lib/api";
import { primerNombre } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { usePageTitle } from "@/hooks/usePageTitle";

function AuthShell({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/">
          AyudaPerú
        </Link>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
        <Link className="back-home" to="/">
          ← Volver al inicio
        </Link>
      </section>
    </main>
  );
}

function FormError({ error }: { error: string }) {
  if (!error) return null;
  return (
    <p className="form-error" role="alert">
      {error}
    </p>
  );
}

// ---------------------------------------------------------------------
export function Login() {
  const { signIn, session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (session && !loading) navigate(from ?? "/perfil", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const perfil = await signIn(email.trim().toLowerCase(), password);
      toast(`¡Bienvenido, ${primerNombre(perfil?.full_name ?? "")}!`);
      navigate(from ?? (perfil?.role === "admin" ? "/admin" : "/perfil"), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Qué bueno verte de nuevo" title="Iniciar Sesión">
      <form onSubmit={submit}>
        <Field label="Correo electrónico" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field label="Contraseña" name="password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
        <FormError error={error} />
        <AppButton type="submit" className="full" loading={loading}>
          Ingresar
        </AppButton>
      </form>
      <Link className="text-link" to="/recuperar-contrasena">
        ¿Olvidaste tu contraseña?
      </Link>
      <p className="auth-switch">
        ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
      </p>
    </AuthShell>
  );
}

// ---------------------------------------------------------------------
export function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [dni, setDni] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ email: string; needsConfirmation: boolean } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const datos = { fullName: name.trim(), dni: dni.trim(), email: email.trim().toLowerCase(), password };
    if (datos.fullName.split(/\s+/).length < 2) return setError("Ingresa tus nombres y apellidos.");
    if (!/^\d{8}$/.test(datos.dni)) return setError("El DNI debe tener 8 dígitos.");
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");

    setLoading(true);
    try {
      const r = await signUp(datos);
      setCreated({ email: datos.email, needsConfirmation: r.needsConfirmation });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Súmate a nuestra comunidad" title="Crear Cuenta">
      <form onSubmit={submit}>
        <Field label="Nombres y Apellidos" name="name" value={name} onChange={setName} autoComplete="name" />
        <Field label="DNI" name="dni" value={dni} onChange={(v) => setDni(v.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" />
        <Field label="Correo electrónico" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field label="Contraseña" name="password" type="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
        <FormError error={error} />
        <AppButton type="submit" className="full" loading={loading}>
          Registrarse
        </AppButton>
      </form>
      <p className="auth-switch">
        ¿Ya tienes cuenta? <Link to="/login">Iniciar Sesión</Link>
      </p>

      {created && (
        <Modal
          title="¡Cuenta creada correctamente!"
          confirmText="Continuar"
          cancelText={null}
          onClose={() => setCreated(null)}
          onConfirm={() => navigate("/login")}
        >
          {created.needsConfirmation ? (
            <>
              <p>Te enviamos un correo de confirmación a:</p>
              <strong>{created.email}</strong>
              <p>Abre el enlace del correo y luego inicia sesión.</p>
            </>
          ) : (
            <>
              <p>Tu cuenta quedó registrada con el correo:</p>
              <strong>{created.email}</strong>
              <p>Tu cuenta ya está lista para iniciar sesión.</p>
            </>
          )}
        </Modal>
      )}
    </AuthShell>
  );
}

// ---------------------------------------------------------------------
export function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await sendPasswordReset(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Te ayudamos a volver" title="Recuperar contraseña">
      {sent ? (
        <div className="auth-success">
          <p>
            Si existe una cuenta con <strong>{email}</strong>, recibirás un correo con un enlace para crear una nueva
            contraseña.
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <Field label="Correo electrónico" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <FormError error={error} />
          <AppButton type="submit" className="full" loading={loading}>
            Enviar enlace
          </AppButton>
        </form>
      )}
      <p className="auth-switch">
        ¿La recordaste? <Link to="/login">Iniciar Sesión</Link>
      </p>
    </AuthShell>
  );
}

// ---------------------------------------------------------------------
export function ResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase crea una sesión temporal al abrir el enlace del correo
    supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setLoading(true);
    try {
      await updatePassword(password);
      toast("Contraseña actualizada correctamente.");
      navigate("/perfil", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Un último paso" title="Nueva contraseña">
      {!ready ? (
        <div className="auth-success">
          <p>
            Abre esta página desde el enlace que te enviamos por correo. Si ya expiró,{" "}
            <Link to="/recuperar-contrasena">solicita uno nuevo</Link>.
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <Field label="Nueva contraseña" name="password" type="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
          <Field label="Repite la contraseña" name="confirm" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <FormError error={error} />
          <AppButton type="submit" className="full" loading={loading}>
            Guardar contraseña
          </AppButton>
        </form>
      )}
    </AuthShell>
  );
}
