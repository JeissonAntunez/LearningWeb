# Nexo · Portal de permisos y vacaciones

React + TypeScript + Tailwind CSS en el frontend; Python + FastAPI + SQLAlchemy
en el backend; SQLite en disco y migraciones Alembic. Interfaz en español con
paleta morada inspirada en la referencia.

## Empezar

Desde esta carpeta:

```powershell
npm.cmd run dev
```

- Portal: http://127.0.0.1:5173/
- Documentación API: http://127.0.0.1:8011/docs
- **Ctrl+C** detiene ambos servicios. Vite reemplaza Live Server.

La primera visita muestra **Configura tu espacio**. Crea tu propia cuenta
administradora con correo, nombre, área y una contraseña de al menos 12 caracteres.
No existen contraseñas predeterminadas ni usuarios de muestra en la base real.

### Verificación de colaboradores

1. El colaborador entra al portal, pulsa **Regístrate** y solicita acceso.
2. Su cuenta queda pendiente y no puede iniciar sesión.
3. Un administrador entra en **Usuarios** y pulsa **Verificar**.
4. El colaborador ya puede ingresar y gestionar sus propias solicitudes.

La verificación es administrativa: no se envían códigos ni correos automáticos.
El correo es el identificador de acceso; su formato se valida, pero no se verifica
la propiedad del buzón. No se incluye recuperación automática de contraseña.

## Flujo de solicitudes

- Tipos: vacaciones, descanso médico, permiso personal, licencia con goce,
  licencia sin goce y otros permisos.
- Jornada completa o medio día (mañana/tarde).
- Nueva solicitud → **En revisión** → **Aprobada** o **Rechazada**.
- El colaborador puede editar o cancelar únicamente sus solicitudes en revisión.
- El administrador ve todas las solicitudes, puede revisarlas y debe indicar un
  motivo al rechazarlas. No puede aprobar o rechazar sus propias solicitudes;
  otro administrador debe hacerlo.
- Las solicitudes canceladas conservan su registro e historial; no se borran.
- El historial registra envío, modificaciones, revisión y cancelación con autor y fecha.
- No se permiten periodos superpuestos pendientes o aprobados para la misma persona.
  Mañana y tarde de una misma fecha pueden solicitarse por separado.
- Se cuenta la diferencia inclusiva en **días calendario**; medio día = 0,5 días.
  No se calculan feriados, días laborables, devengados ni saldos legales de vacaciones.
  Las reglas de cómputo son de esta aplicación, no una interpretación de legislación.
- Cada solicitud admite hasta 366 días calendario. Las fechas pasadas están permitidas
  para registrar descansos o permisos ya ocurridos.
- No se incluye carga de adjuntos; el motivo se registra como texto.

La interfaz incluye búsqueda, filtros por estado y tipo, paginación, detalle,
actividad reciente y reportes CSV. Los reportes respetan el alcance del usuario y
omiten los motivos personales. Las celdas de texto se protegen frente a fórmulas CSV.
La actividad reciente muestra los estados de las solicitudes; no envía notificaciones
externas ni representa una bandeja de notificaciones no leídas.

## Roles y seguridad

**Colaborador:** ve y gestiona sus propias solicitudes.

**Administrador:** ve las solicitudes del equipo, las aprueba/rechaza y verifica,
activa/desactiva cuentas o asigna roles. No puede cambiar sus propios permisos
de acceso, para evitar dejar el portal sin administrador.

Las comprobaciones se hacen en el backend, además de en la interfaz:

- Contraseñas protegidas con Argon2.
- Sesiones opacas aleatorias en cookies HttpOnly, SameSite=Lax, con expiración de 12 horas.
- La base almacena el hash del identificador de sesión, no su valor original.
- Token CSRF para operaciones autenticadas de escritura y verificación de Origin.
- Bloqueo de acceso durante 15 minutos después de 5 contraseñas incorrectas por correo/IP.
- Cambiar la contraseña invalida todas las sesiones anteriores y crea una sesión nueva.
- Desactivar o quitar verificación invalida las sesiones del usuario.
- Sin tokens ni contraseñas en localStorage.
- Datos de la API sin caché de navegador y consultas SQL parametrizadas mediante SQLAlchemy.

Esta instalación escucha solo en **127.0.0.1**. Antes de publicarla para una
organización, configura HTTPS, `COOKIE_SECURE=true`, orígenes autorizados,
respaldos y las políticas de permisos y privacidad que necesite esa organización.
El registro de nuevas cuentas es público dentro del portal y requiere aprobación
administrativa para acceder. No hay recuperación por correo, MFA ni SSO.

## Estructura

```text
src/
  App.tsx                      Sesión, navegación y listado
  components/AuthScreen.tsx    Acceso, registro y configuración inicial
  components/LeaveForm.tsx     Creación y edición de solicitudes
  components/LeaveDetail.tsx   Revisión e historial
  components/UsersPanel.tsx    Verificación y administración de acceso
  components/Reports.tsx       Resumen y exportación
  components/SettingsPanel.tsx Cambio de contraseña
  components/Modal.tsx         Ventana nativa con foco y cierre por teclado
  lib/portal.ts                Tipos y cliente HTTP con CSRF
  styles.css                   Tailwind y sistema visual morado
backend/app/
  main.py                      API y controles del navegador
  auth.py                      Acceso y administración de cuentas
  security.py                  Hashes, cookies, sesiones y roles
  hr_models.py                 Usuarios, sesiones, solicitudes y eventos
  hr_schemas.py                Validación de entradas y respuestas
  leaves.py                    Reglas y rutas de permisos
  database.py                  Conexión y sesión por petición
backend/migrations/            Historial versionado del esquema
backend/tests/                 Pruebas con bases SQLite temporales
legacy/tasks-v1/               Copia de la aplicación anterior de tareas
```

La tabla antigua `tasks` y sus datos se conservan para no perder la versión
anterior. Su API deja de estar publicada. `models.py` conserva ese modelo para
mantener el historial de migraciones; los modelos nuevos viven en `hr_models.py`.

## Instalación reproducible

Requisitos: Node.js 22.12+ y Python 3.13.

```powershell
# Solo si falta Python 3.13 en Windows:
py install 3.13

npm.cmd run setup
npm.cmd run dev
```

`setup` instala las dependencias de `package-lock.json` y
`backend/requirements.lock.txt` en un entorno `.venv`, y aplica las migraciones.
No es necesario activar el entorno ni modificar las políticas de PowerShell.

## Verificación

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run test:api
npm.cmd run build
```

Las pruebas API usan migraciones reales y archivos SQLite temporales; no crean
usuarios ni solicitudes en tu base real. Cubren roles, propiedad de solicitudes,
verificación, CSRF, aprobación/rechazo, sesiones, contraseñas y superposiciones.

`npm.cmd run format` aplica formato al frontend; el backend usa Ruff.

## Base de datos

El archivo predeterminado es `backend/data/tasks.db`, compartido con el historial
del proyecto anterior. La migración `0002` añade las tablas del portal sin eliminar
las tareas. No publiques esa carpeta: contiene cuentas y datos personales.

`npm.cmd run db:migrate` aplica migraciones pendientes; `npm.cmd run dev` y
`npm.cmd start` lo hacen también antes de arrancar.

Para modificar modelos, crea y revisa una migración:

```powershell
.\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini revision --autogenerate -m "describir cambio"
npm.cmd run db:migrate
```

Detén la aplicación antes de respaldar la carpeta `backend/data`. No borres la
base para cambiar el esquema. `.env.example` describe la conexión y las opciones
de cookies y orígenes. Los secretos, datos y archivos de sesión se excluyen de Git.

## Versión compilada

```powershell
npm.cmd run build
npm.cmd start
```

Abre http://127.0.0.1:8011/. FastAPI sirve la interfaz y la API desde el mismo origen.
Reinicia el servidor después de volver a compilar.

Referencias: [FastAPI](https://fastapi.tiangolo.com/), [React](https://react.dev/),
[Tailwind](https://tailwindcss.com/docs/), [SQLAlchemy](https://docs.sqlalchemy.org/en/20/),
[Alembic](https://alembic.sqlalchemy.org/en/latest/tutorial.html).
