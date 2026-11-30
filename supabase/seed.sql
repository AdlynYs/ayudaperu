-- =====================================================================
-- AyudaPerú · Datos de prueba
-- Ejecutar DESPUÉS de las migraciones.
-- Las imágenes /assets/... se sirven desde client/public/assets.
-- =====================================================================

insert into public.categorias (slug, nombre, descripcion, icono, orden) values
  ('medio-ambiente',   'Medio Ambiente',   'Promovemos la limpieza de playas y espacios para un entorno más saludable.', 'leaf', 1),
  ('bienestar-animal', 'Bienestar Animal', 'Apoyamos a animales en situación de calle mediante alimentación, rescate y adopción.', 'paw', 2),
  ('comunidad',        'Comunidad',        'Fomentamos la participación ciudadana y el trabajo en equipo por un país más solidario.', 'heart', 3)
on conflict (slug) do nothing;

insert into public.organizaciones (id, nombre, descripcion, email, telefono, is_verified) values
  ('00000000-0000-4000-a000-000000000001', 'Ayuda Perú',
   'Plataforma que conecta voluntarios con iniciativas locales.',
   'correo@ayudaperu.org', '+51 987 654 321', true),
  ('00000000-0000-4000-a000-000000000002', 'Huellitas Lima',
   'Colectivo de rescate y adopción responsable de animales.',
   'hola@huellitaslima.org', '+51 912 345 678', true)
on conflict (id) do nothing;

insert into public.voluntariados
  (slug, titulo, subtitulo, descripcion, fecha, hora, horas, lugar, direccion, cupos,
   imagen_url, que_llevar, categoria_id, organizacion_id, estado)
values
  ('limpieza-playa-costa-verde', 'Limpieza de playa', 'Costa Verde',
   'Únete a esta jornada de limpieza para cuidar nuestras playas y el ecosistema marino.',
   current_date + 14, '08:00', 4, 'Chorrillos', 'Playa Costa Verde, Chorrillos', 50,
   '/assets/costa-verde.jpg', array['Ropa cómoda', 'Bloqueador solar', 'Botella de agua'],
   (select id from public.categorias where slug = 'medio-ambiente'),
   '00000000-0000-4000-a000-000000000001', 'aprobado'),

  ('alimentacion-perritos-sjl', 'Alimentación de perritos callejeros', null,
   'Ayúdanos a llevar alimento y cuidado a perritos en situación de calle.',
   current_date + 21, '09:00', 3, 'San Juan de Lurigancho', 'Parque Zonal Huiracocha, San Juan de Lurigancho', 40,
   '/assets/dog-feeding.jpg', array['Ropa cómoda', 'Gorra', 'Muchas ganas de ayudar'],
   (select id from public.categorias where slug = 'bienestar-animal'),
   '00000000-0000-4000-a000-000000000002', 'aprobado'),

  ('jornada-adopcion-miraflores', 'Jornada de adopción', null,
   'Acompáñanos a encontrar hogares responsables para animales rescatados.',
   current_date + 28, '10:00', 5, 'Miraflores', 'Parque Kennedy, Miraflores', 45,
   '/assets/dog-adoption.jpg', array['Ropa cómoda', 'Botella de agua', 'Documento de identidad'],
   (select id from public.categorias where slug = 'bienestar-animal'),
   '00000000-0000-4000-a000-000000000002', 'aprobado'),

  ('minga-parque-comas', 'Minga vecinal', 'Parque Sinchi Roca',
   'Pintado de bancas, siembra de plantas y recojo de residuos junto a los vecinos.',
   current_date + 35, '08:30', 4, 'Comas', 'Parque Zonal Sinchi Roca, Comas', 30,
   '/assets/volunteers.jpg', array['Ropa que se pueda manchar', 'Guantes', 'Botella de agua'],
   (select id from public.categorias where slug = 'comunidad'),
   '00000000-0000-4000-a000-000000000001', 'pendiente')
on conflict (slug) do nothing;
