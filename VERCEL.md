# Publicación de Nexo en Vercel

El proyecto se vincula desde esta carpeta mediante `.vercel/project.json`.
El frontend React compilado y FastAPI se sirven desde el mismo dominio.

## Preparación ya incluida

- `vercel.json`: preset FastAPI y construcción con `scripts/vercel_build.py`.
- `.python-version`: Python 3.13.
- `requirements.txt`: dependencias Python instalables en Vercel.
- `.vercelignore`: excluye bases locales, registros, copias antiguas y secretos.
- SQLAlchemy con Psycopg para PostgreSQL y TLS obligatorio en Vercel.
- Sin escrituras a la carpeta del proyecto ni SQLite efímero en el servidor.
- Cookies Secure automáticas y orígenes exactos de las URLs del despliegue.
- Clave privada obligatoria para configurar al primer administrador público.

## Variables del entorno Production

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` o `POSTGRES_URL` | Conexión PostgreSQL persistente, idealmente con pool del proveedor |
| `BOOTSTRAP_TOKEN` | Clave aleatoria privada, mínimo 32 caracteres |
| `COOKIE_SECURE` | `true`; en Vercel se exige automáticamente |
| `PUBLIC_APP_URL` | Opcional, para un dominio personalizado |
| `TRUSTED_ORIGINS` | Opcional, orígenes adicionales exactos separados por comas |

Nunca uses el prefijo `VITE_` para esas variables ni las guardes en archivos públicos.

## Base de datos

Se utiliza Neon PostgreSQL mediante Vercel Marketplace, con el plan `free_v3`.
La primera instalación requiere que el titular acepte las condiciones de Neon
desde su cuenta de Vercel. El agente no debe aceptarlas en su nombre.

Después de esa aceptación:

```powershell
vercel integration add neon --name nexo-permisos-db --billing-plan free_v3 --meta region=iad1 --meta auth=false --environment production --no-env-pull --json
```

La conexión queda inyectada en Production. No se conecta automáticamente la misma
base a Preview o Development: usa recursos separados si necesitas esos entornos.

## Publicar

```powershell
vercel deploy --prod
```

La construcción instala npm, compila React y aplica Alembic a PostgreSQL. Un
bloqueo transaccional coordina las migraciones de construcciones concurrentes.
El primer despliegue crea un esquema nuevo: la base SQLite y los datos locales
no se suben ni se transfieren automáticamente.

Después verifica la URL del portal y `/api/health`. Configura tu cuenta
administradora con la clave privada de `BOOTSTRAP_TOKEN`. El servidor no publica
el valor de esa clave: solo informa de que debe introducirse.

## Verificar Vercel en el agente

La instalación global sigue https://vercel.com/get-started.md:

- Vercel CLI global y `vercel whoami`.
- Plugin oficial con alcance de usuario, sin instalar además el paquete alternativo de skills.
- Conexión compartida `vercel` registrada en la configuración de Codex:
  `https://mcp.vercel.com`.
- OAuth del MCP es independiente del acceso de la CLI y debe autorizarlo el usuario.

Una sesión abierta antes de instalar el plugin puede necesitar recargarse para
descubrir los nuevos comandos y herramientas. La CLI puede publicar mientras tanto.
