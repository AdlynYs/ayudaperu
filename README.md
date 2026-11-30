# AyudaPerú

Plataforma web de voluntariado que conecta personas con causas que transforman el Perú: limpieza de playas, ayuda a animales en situación de calle y jornadas de adopción.

Proyecto universitario en equipo. El diseño parte del prototipo de alta fidelidad hecho en Figma Make.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend (`/client`) | React 19, Vite, TypeScript, Tailwind CSS 4, React Router 7 |
| Backend (`/server`) | Node.js, Express 5, TypeScript, Zod |
| Base de datos y autenticación (`/supabase`) | Supabase (PostgreSQL, Auth, Storage, Row Level Security) |

## Funcionalidades

**Sitio público**
- Inicio, Eventos (con filtro por causa), Detalle del evento, Causas, Sobre nosotros y Contacto.
- Registro con nombres, DNI, correo y contraseña. Inicio y cierre de sesión. Recuperación de contraseña por correo.
- "Quiero participar" y "Cancelar participación" con control de cupos.
- Perfil: mis próximos eventos, mis certificados (eventos con asistencia registrada), mis datos (con foto de perfil) y mi impacto (eventos, horas y certificados).

**Panel de administración (`/admin`, solo rol `admin`)**
- Resumen: totales, alertas, gráfico de inscripciones por mes, voluntariados por categoría y ocupación de los próximos eventos.
- Voluntariados: crear, editar, aprobar, rechazar, finalizar y eliminar (con subida de imagen).
- Inscripciones: registrar asistencia (genera el certificado), cancelar o eliminar.
- Usuarios: buscar, cambiar rol, activar o desactivar cuentas.
- Organizaciones: crear, editar, verificar y eliminar.
- Mensajes del formulario de contacto.
- Todas las tablas tienen búsqueda, filtros y paginación.

## Estructura

```
ayudaperu/
├── client/                  # Frontend React
│   ├── public/assets/       # Imágenes del prototipo
│   └── src/
│       ├── components/      # Navbar, Footer, Modal, botones, tarjetas, UI del panel
│       ├── context/         # Sesión (AuthContext) y avisos (ToastContext)
│       ├── hooks/           # useAsync, useAdminList
│       ├── lib/             # Cliente de Supabase, cliente de la API, formatos
│       ├── pages/           # Páginas públicas
│       │   └── admin/       # Páginas del panel de administración
│       └── index.css        # Estilos del diseño de Figma
├── server/                  # Backend Express
│   └── src/
│       ├── config/          # Variables de entorno y cliente de Supabase
│       ├── middleware/      # Autenticación (JWT + roles), validación y errores
│       ├── routes/          # Endpoints REST
│       └── schemas/         # Esquemas de validación con Zod
└── supabase/
    ├── migrations/          # Esquema, triggers, RLS y Storage
    └── seed.sql             # Datos de prueba
```

## Cómo funciona

- El **frontend** usa Supabase solo para iniciar sesión y subir imágenes, con la clave pública `anon`.
- Todos los datos pasan por el **backend**. El frontend envía el token de sesión de Supabase en `Authorization: Bearer <token>`.
- El **backend** valida el token, carga el rol del usuario desde `profiles` y usa la `service_role key`. Esta clave solo vive en el servidor.
- **RLS** está activado en todas las tablas. Si alguien usa la clave `anon` directamente, solo puede ver o cambiar lo que su rol permite.
- Hay **triggers** en la base de datos que crean el perfil al registrarse, llevan la cuenta de inscritos y bloquean inscripciones sin cupos, en eventos pasados o no aprobados. También impiden que un usuario se cambie el rol a sí mismo.

### Roles

| Rol | Puede |
|---|---|
| `voluntario` | Ver eventos, inscribirse y cancelar, y editar su perfil. Es el rol por defecto al registrarse. |
| `organizacion` | Lo mismo que un voluntario. Además puede crear su organización y proponer voluntariados, que quedan pendientes de aprobación (por ahora solo desde la API). |
| `admin` | Todo, incluido el panel `/admin`. |

---

## Instalación paso a paso

### Requisitos
- Node.js 20 o superior
- Una cuenta gratuita en [supabase.com](https://supabase.com)

### 1. Clonar e instalar

```bash
git clone https://github.com/AdlynYs/ayudaperu.git
cd ayudaperu
npm run install:all
```

### 2. Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com), crea un proyecto nuevo y espera a que termine de iniciarse.
2. En **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:5173`
   - **Redirect URLs:** agrega `http://localhost:5173/**`
3. *(Opcional para pruebas)* En **Authentication → Sign In / Providers → Email** puedes desactivar **Confirm email**. Así no necesitas confirmar el correo al registrarte.

### 3. Ejecutar las migraciones y los datos de prueba

**Opción A: SQL Editor (la más simple)**

En Supabase ve a **SQL Editor → New query**. Pega y ejecuta **en este orden** el contenido de:
1. `supabase/migrations/20261129000001_esquema_inicial.sql`
2. `supabase/migrations/20261129000002_rls_y_storage.sql`
3. `supabase/migrations/20261129000003_permisos.sql`
4. `supabase/seed.sql` (datos de prueba: categorías, organizaciones y voluntariados)

**Opción B: Supabase CLI**

```bash
npx supabase init          # solo la primera vez (crea supabase/config.toml)
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push       # aplica las migraciones
```
Después ejecuta `supabase/seed.sql` desde el SQL Editor.

### 4. Configurar las variables de entorno

En Supabase ve a **Project Settings → API Keys** y copia la **Publishable key** (`sb_publishable_...`) y la **Secret key** (`sb_secret_...`). En proyectos antiguos se llaman `anon` y `service_role` (pestaña *Legacy API Keys*); funcionan igual. La URL del proyecto está en **Project Settings → Data API**.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`
```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
SUPABASE_URL=https://TU-PROYECTO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxxxxxx
```

`client/.env`
```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxx
VITE_API_URL=/api
```

> ⚠️ La Secret key (`sb_secret_...`, antes `service_role`) da acceso total a la base de datos. Va **solo** en `server/.env`. Nunca la pongas en el frontend ni la subas a GitHub. Los archivos `.env` ya están en `.gitignore`.

### 5. Levantar el proyecto en local

En dos terminales:

```bash
npm run dev:server   # API en http://localhost:4000/api
npm run dev:client   # Web en http://localhost:5173
```

Comprueba la API en http://localhost:4000/api/health.

### 6. Crear el primer administrador

1. Regístrate normalmente en http://localhost:5173/registro.
2. En Supabase, **SQL Editor**, ejecuta (con tu correo):
   ```sql
   update public.profiles set role = 'admin' where email = 'tu-correo@ejemplo.com';
   ```
3. Cierra sesión y vuelve a entrar. Aparecerá **Panel** en el menú y podrás entrar a http://localhost:5173/admin.

Desde el panel puedes convertir en admin a otros usuarios (**Usuarios → Rol**).

---

## API REST

Base: `http://localhost:4000/api`. 🔒 = requiere `Authorization: Bearer <token>`.

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/health` | público | Estado del servidor |
| GET | `/categorias` | público | Causas / categorías |
| POST | `/contacto` | público | Enviar mensaje de contacto |
| GET | `/voluntariados?page&limit&q&categoria` | público | Próximos voluntariados aprobados |
| GET | `/voluntariados/:idOrSlug` | público | Detalle (incluye mi inscripción si hay sesión) |
| POST | `/voluntariados` | 🔒 organización / admin | Crear |
| PUT | `/voluntariados/:id` | 🔒 creador / admin | Editar |
| PATCH | `/voluntariados/:id/estado` | 🔒 admin | Aprobar, rechazar o finalizar |
| DELETE | `/voluntariados/:id` | 🔒 admin | Eliminar |
| POST | `/voluntariados/:id/inscripcion` | 🔒 | Quiero participar |
| DELETE | `/voluntariados/:id/inscripcion` | 🔒 | Cancelar participación |
| GET | `/me` | 🔒 | Mi perfil e impacto |
| PATCH | `/me` | 🔒 | Actualizar mis datos |
| GET | `/me/inscripciones` | 🔒 | Mis eventos y certificados |
| GET | `/organizaciones` | público | Organizaciones verificadas |
| GET | `/organizaciones/mias` | 🔒 | Mis organizaciones |
| GET | `/organizaciones/:id` | público | Detalle |
| POST | `/organizaciones` | 🔒 organización / admin | Crear |
| PUT | `/organizaciones/:id` | 🔒 dueño / admin | Editar |
| DELETE | `/organizaciones/:id` | 🔒 admin | Eliminar |
| GET | `/admin/stats` | 🔒 admin | Métricas del panel |
| GET / PATCH | `/admin/usuarios`, `/admin/usuarios/:id` | 🔒 admin | Listar, cambiar rol, activar o desactivar |
| GET | `/admin/voluntariados` | 🔒 admin | Todos los voluntariados (cualquier estado) |
| GET / PATCH | `/admin/organizaciones`, `/admin/organizaciones/:id/verificar` | 🔒 admin | Listar y verificar |
| GET / PATCH / DELETE | `/admin/inscripciones`, `/admin/inscripciones/:id` | 🔒 admin | Listar, cambiar estado, eliminar |
| GET / PATCH / DELETE | `/admin/mensajes`, `/admin/mensajes/:id` | 🔒 admin | Bandeja de contacto |

Las respuestas de los listados tienen la forma `{ data: [...], meta: { page, limit, total, totalPages } }`. Los errores tienen la forma `{ error: "mensaje", details?: [...] }`.

---

## Trabajo en equipo con Git

Ramas:

- `main`: versión estable (la que se presenta).
- `develop`: integración del equipo.
- `feature/<modulo>`: una rama por tarea. Ejemplos: `feature/frontend`, `feature/backend`, `feature/admin-dashboard`.

Flujo para cada integrante:

```bash
git checkout develop
git pull
git checkout -b feature/mi-tarea
# ... cambios ...
git add .
git commit -m "Agrega filtro por fecha en eventos"
git push -u origin feature/mi-tarea
```

Después abre un **Pull Request** hacia `develop` en GitHub. Cuando `develop` esté estable, se hace merge a `main`.

Commits: cortos, en español y en presente ("Agrega…", "Corrige…", "Actualiza…").

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run install:all` | Instala dependencias de `server` y `client` |
| `npm run dev:server` | Backend con recarga automática |
| `npm run dev:client` | Frontend con Vite |
| `npm run build` | Compila backend y frontend |

## Despliegue (opcional)

- **Frontend:** Vercel o Netlify. Carpeta `client`, comando `npm run build`, salida `dist`. Configura `VITE_API_URL` con la URL pública del backend y agrega el dominio en Supabase → Authentication → URL Configuration.
- **Backend:** Render o Railway. Carpeta `server`, comando `npm run build`, inicio con `npm start`. Configura `CLIENT_ORIGIN` con el dominio del frontend.
- En el frontend configura la redirección de todas las rutas a `index.html` (SPA).
