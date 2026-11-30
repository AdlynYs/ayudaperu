import type { Session } from "@supabase/supabase-js";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { traducirError } from "@/lib/errores";
import { supabase } from "@/lib/supabase";
import type { Perfil } from "@/types";

interface RegistroDatos {
  fullName: string;
  dni: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  profile: Perfil | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<Perfil | null>;
  signUp: (datos: RegistroDatos) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refreshProfile: () => Promise<Perfil | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (): Promise<Perfil | null> => {
    try {
      const { data } = await api.get<{ data: Perfil }>("/me");
      setProfile(data);
      return data;
    } catch (err) {
      console.error("[auth] no se pudo cargar el perfil", err);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let activo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      setSession(data.session);
      if (data.session) await loadProfile();
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (!newSession) setProfile(null);
      else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        // Se difiere para no bloquear el callback de Supabase
        setTimeout(() => void loadProfile(), 0);
      }
    });

    return () => {
      activo = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(traducirError(error.message));
      const p = await loadProfile();
      if (p && !p.is_active) {
        await supabase.auth.signOut();
        throw new Error("Tu cuenta está desactivada. Comunícate con AyudaPerú.");
      }
      return p;
    },
    [loadProfile],
  );

  const signUp = useCallback(async ({ fullName, dni, email, password }: RegistroDatos) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, dni },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw new Error(traducirError(error.message));
    // Supabase devuelve un usuario sin identidades si el correo ya existía
    if (data.user && data.user.identities?.length === 0) throw new Error("Ya existe una cuenta con este correo.");
    // Si la confirmación por correo está activa no hay sesión todavía
    if (data.session) await supabase.auth.signOut();
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/restablecer-contrasena`,
    });
    if (error) throw new Error(traducirError(error.message));
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(traducirError(error.message));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      loading,
      isAdmin: profile?.role === "admin",
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      updatePassword,
      refreshProfile: loadProfile,
    }),
    [session, profile, loading, signIn, signUp, signOut, sendPasswordReset, updatePassword, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
