-- =====================================================================
-- AyudaPerú · Esquema inicial
-- Tablas: profiles, categorias, organizaciones, voluntariados,
--         inscripciones, mensajes_contacto
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.rol_usuario as enum ('voluntario', 'organizacion', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.estado_voluntariado as enum ('pendiente', 'aprobado', 'rechazado', 'finalizado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.estado_inscripcion as enum ('confirmada', 'cancelada', 'asistio');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- profiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  dni         text unique check (dni is null or dni ~ '^[0-9]{8}$'),
  email       text not null,
  role        public.rol_usuario not null default 'voluntario',
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------
-- categorias
-- ---------------------------------------------------------------------
create table if not exists public.categorias (
  id          serial primary key,
  slug        text not null unique,
  nombre      text not null,
  descripcion text not null default '',
  icono       text not null default 'heart' check (icono in ('leaf', 'paw', 'heart')),
  orden       int  not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- organizaciones
-- ---------------------------------------------------------------------
create table if not exists public.organizaciones (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null,
  descripcion  text not null default '',
  email        text,
  telefono     text,
  logo_url     text,
  owner_id     uuid references public.profiles (id) on delete set null,
  is_verified  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists organizaciones_owner_idx on public.organizaciones (owner_id);

-- ---------------------------------------------------------------------
-- voluntariados (eventos / campañas)
-- ---------------------------------------------------------------------
create table if not exists public.voluntariados (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  titulo           text not null,
  subtitulo        text,
  descripcion      text not null default '',
  fecha            date not null,
  hora             time not null,
  horas            int  not null default 1 check (horas between 1 and 24),
  lugar            text not null,            -- distrito / zona corta
  direccion        text not null,            -- dirección completa
  cupos            int  not null default 20 check (cupos > 0),
  inscritos        int  not null default 0,  -- mantenido por trigger
  imagen_url       text,
  que_llevar       text[] not null default '{}',
  categoria_id     int  references public.categorias (id) on delete set null,
  organizacion_id  uuid references public.organizaciones (id) on delete set null,
  estado           public.estado_voluntariado not null default 'pendiente',
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists voluntariados_estado_fecha_idx on public.voluntariados (estado, fecha);
create index if not exists voluntariados_categoria_idx on public.voluntariados (categoria_id);
create index if not exists voluntariados_org_idx on public.voluntariados (organizacion_id);

-- ---------------------------------------------------------------------
-- inscripciones (voluntario <-> voluntariado)
-- ---------------------------------------------------------------------
create table if not exists public.inscripciones (
  id               uuid primary key default gen_random_uuid(),
  voluntariado_id  uuid not null references public.voluntariados (id) on delete cascade,
  voluntario_id    uuid not null references public.profiles (id) on delete cascade,
  estado           public.estado_inscripcion not null default 'confirmada',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (voluntariado_id, voluntario_id)
);

create index if not exists inscripciones_voluntario_idx on public.inscripciones (voluntario_id);
create index if not exists inscripciones_created_idx on public.inscripciones (created_at);

-- ---------------------------------------------------------------------
-- mensajes_contacto (formulario de Contacto)
-- ---------------------------------------------------------------------
create table if not exists public.mensajes_contacto (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  email       text not null,
  mensaje     text not null,
  leido       boolean not null default false,
  created_at  timestamptz not null default now()
);

-- =====================================================================
-- Funciones y triggers
-- =====================================================================

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_organizaciones_updated on public.organizaciones;
create trigger trg_organizaciones_updated before update on public.organizaciones
  for each row execute function public.set_updated_at();

drop trigger if exists trg_voluntariados_updated on public.voluntariados;
create trigger trg_voluntariados_updated before update on public.voluntariados
  for each row execute function public.set_updated_at();

drop trigger if exists trg_inscripciones_updated on public.inscripciones;
create trigger trg_inscripciones_updated before update on public.inscripciones
  for each row execute function public.set_updated_at();

-- ¿El usuario actual es admin activo?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  );
$$;

-- Rol del usuario actual
create or replace function public.current_role_name()
returns public.rol_usuario
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active;
$$;

-- Crea el perfil al registrarse un usuario en auth.users.
-- El rol SIEMPRE empieza como 'voluntario' (no se confía en los metadatos).
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_dni text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'dni', '')), '');
begin
  insert into public.profiles (id, full_name, dni, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    v_dni,
    new.email
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mantiene profiles.email sincronizado si el usuario cambia su correo
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Un usuario normal no puede cambiarse el rol ni activarse/desactivarse
-- (Las peticiones del backend usan service_role y las funciones internas
--  corren como su dueño, así que solo se restringe a 'authenticated'/'anon'.)
create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    raise exception 'Solo un administrador puede cambiar el rol o el estado de una cuenta'
      using errcode = '42501';
  end if;
  -- El correo se sincroniza desde auth.users; no se edita a mano
  new.email = old.email;
  return new;
end $$;

drop trigger if exists trg_profiles_protect on public.profiles;
create trigger trg_profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Una organización no puede auto-aprobar sus voluntariados
create or replace function public.protect_voluntariado_estado()
returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.estado = 'pendiente';
    new.created_by = auth.uid();
    new.inscritos = 0;
  elsif new.estado is distinct from old.estado then
    raise exception 'Solo un administrador puede cambiar el estado del voluntariado'
      using errcode = '42501';
  else
    new.inscritos = old.inscritos;
  end if;
  return new;
end $$;

drop trigger if exists trg_voluntariados_protect on public.voluntariados;
create trigger trg_voluntariados_protect before insert or update on public.voluntariados
  for each row execute function public.protect_voluntariado_estado();

-- Valida cupos y que el voluntariado esté aprobado y no haya pasado
create or replace function public.validar_inscripcion()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v public.voluntariados%rowtype;
begin
  if new.estado <> 'confirmada' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.estado in ('confirmada', 'asistio') then
    return new;
  end if;

  select * into v from public.voluntariados where id = new.voluntariado_id for update;

  if v.estado <> 'aprobado' then
    raise exception 'Este voluntariado no está disponible para inscripciones' using errcode = 'P0001';
  end if;
  if v.fecha < current_date then
    raise exception 'Este voluntariado ya se realizó' using errcode = 'P0001';
  end if;
  if v.inscritos >= v.cupos then
    raise exception 'No quedan cupos disponibles para este voluntariado' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists trg_inscripciones_validar on public.inscripciones;
create trigger trg_inscripciones_validar before insert or update on public.inscripciones
  for each row execute function public.validar_inscripcion();

-- Recalcula voluntariados.inscritos
create or replace function public.recalcular_inscritos()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := coalesce(new.voluntariado_id, old.voluntariado_id);
begin
  update public.voluntariados
     set inscritos = (
       select count(*) from public.inscripciones
       where voluntariado_id = v_id and estado in ('confirmada', 'asistio')
     )
   where id = v_id;
  if tg_op = 'UPDATE' and new.voluntariado_id <> old.voluntariado_id then
    update public.voluntariados
       set inscritos = (
         select count(*) from public.inscripciones
         where voluntariado_id = old.voluntariado_id and estado in ('confirmada', 'asistio')
       )
     where id = old.voluntariado_id;
  end if;
  return null;
end $$;

drop trigger if exists trg_inscripciones_conteo on public.inscripciones;
create trigger trg_inscripciones_conteo after insert or update or delete on public.inscripciones
  for each row execute function public.recalcular_inscritos();
