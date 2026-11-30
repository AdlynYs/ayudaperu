-- =====================================================================
-- AyudaPerú · Row Level Security (RLS) y Storage
-- El backend usa la service role key (omite RLS) y valida permisos por
-- su cuenta. Estas políticas protegen el acceso directo con la anon key.
-- =====================================================================

alter table public.profiles           enable row level security;
alter table public.categorias         enable row level security;
alter table public.organizaciones     enable row level security;
alter table public.voluntariados      enable row level security;
alter table public.inscripciones      enable row level security;
alter table public.mensajes_contacto  enable row level security;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
drop policy if exists "profiles: ver el propio o admin" on public.profiles;
create policy "profiles: ver el propio o admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: editar el propio" on public.profiles;
create policy "profiles: editar el propio" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: admin elimina" on public.profiles;
create policy "profiles: admin elimina" on public.profiles
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- categorias (lectura pública)
-- ---------------------------------------------------------------------
drop policy if exists "categorias: lectura publica" on public.categorias;
create policy "categorias: lectura publica" on public.categorias
  for select to anon, authenticated
  using (true);

drop policy if exists "categorias: admin gestiona" on public.categorias;
create policy "categorias: admin gestiona" on public.categorias
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
-- organizaciones
-- ---------------------------------------------------------------------
drop policy if exists "organizaciones: lectura publica" on public.organizaciones;
create policy "organizaciones: lectura publica" on public.organizaciones
  for select to anon, authenticated
  using (true);

drop policy if exists "organizaciones: crear (organizacion o admin)" on public.organizaciones;
create policy "organizaciones: crear (organizacion o admin)" on public.organizaciones
  for insert to authenticated
  with check (
    public.is_admin()
    or (public.current_role_name() = 'organizacion' and owner_id = auth.uid() and is_verified = false)
  );

drop policy if exists "organizaciones: editar (duenio o admin)" on public.organizaciones;
create policy "organizaciones: editar (duenio o admin)" on public.organizaciones
  for update to authenticated
  using (public.is_admin() or owner_id = auth.uid())
  with check (public.is_admin() or owner_id = auth.uid());

-- Solo un admin puede verificar una organización
create or replace function public.protect_organizacion_verificada()
returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  new.is_verified = old.is_verified;
  new.owner_id = old.owner_id;
  return new;
end $$;

drop trigger if exists trg_organizaciones_protect on public.organizaciones;
create trigger trg_organizaciones_protect before update on public.organizaciones
  for each row execute function public.protect_organizacion_verificada();

drop policy if exists "organizaciones: admin elimina" on public.organizaciones;
create policy "organizaciones: admin elimina" on public.organizaciones
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- voluntariados
-- ---------------------------------------------------------------------
drop policy if exists "voluntariados: lectura" on public.voluntariados;
create policy "voluntariados: lectura" on public.voluntariados
  for select to anon, authenticated
  using (
    estado in ('aprobado', 'finalizado')
    or created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "voluntariados: crear (organizacion o admin)" on public.voluntariados;
create policy "voluntariados: crear (organizacion o admin)" on public.voluntariados
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.current_role_name() = 'organizacion'
      and exists (
        select 1 from public.organizaciones o
        where o.id = organizacion_id and o.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "voluntariados: editar (creador o admin)" on public.voluntariados;
create policy "voluntariados: editar (creador o admin)" on public.voluntariados
  for update to authenticated
  using (public.is_admin() or created_by = auth.uid())
  with check (public.is_admin() or created_by = auth.uid());

drop policy if exists "voluntariados: admin elimina" on public.voluntariados;
create policy "voluntariados: admin elimina" on public.voluntariados
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- inscripciones
-- ---------------------------------------------------------------------
drop policy if exists "inscripciones: lectura" on public.inscripciones;
create policy "inscripciones: lectura" on public.inscripciones
  for select to authenticated
  using (
    voluntario_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.voluntariados v
      where v.id = voluntariado_id and v.created_by = auth.uid()
    )
  );

drop policy if exists "inscripciones: inscribirse" on public.inscripciones;
create policy "inscripciones: inscribirse" on public.inscripciones
  for insert to authenticated
  with check (voluntario_id = auth.uid() and estado = 'confirmada');

drop policy if exists "inscripciones: confirmar o cancelar la propia" on public.inscripciones;
create policy "inscripciones: confirmar o cancelar la propia" on public.inscripciones
  for update to authenticated
  using (voluntario_id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (voluntario_id = auth.uid() and estado in ('confirmada', 'cancelada'))
  );

drop policy if exists "inscripciones: admin elimina" on public.inscripciones;
create policy "inscripciones: admin elimina" on public.inscripciones
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- mensajes_contacto
-- ---------------------------------------------------------------------
drop policy if exists "mensajes: cualquiera envia" on public.mensajes_contacto;
create policy "mensajes: cualquiera envia" on public.mensajes_contacto
  for insert to anon, authenticated
  with check (leido = false);

drop policy if exists "mensajes: admin gestiona" on public.mensajes_contacto;
create policy "mensajes: admin gestiona" on public.mensajes_contacto
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =====================================================================
-- Storage: buckets públicos para imágenes
--   avatars/<user_id>/archivo.jpg         → fotos de perfil
--   voluntariados/<user_id>/archivo.jpg   → imágenes de campañas
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('voluntariados', 'voluntariados', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "storage: lectura publica de imagenes" on storage.objects;
create policy "storage: lectura publica de imagenes" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('avatars', 'voluntariados'));

drop policy if exists "storage: subir avatar propio" on storage.objects;
create policy "storage: subir avatar propio" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "storage: actualizar avatar propio" on storage.objects;
create policy "storage: actualizar avatar propio" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "storage: borrar avatar propio" on storage.objects;
create policy "storage: borrar avatar propio" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists "storage: subir imagen de voluntariado" on storage.objects;
create policy "storage: subir imagen de voluntariado" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'voluntariados'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (public.is_admin() or public.current_role_name() = 'organizacion')
  );

drop policy if exists "storage: gestionar imagen de voluntariado" on storage.objects;
create policy "storage: gestionar imagen de voluntariado" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'voluntariados'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
