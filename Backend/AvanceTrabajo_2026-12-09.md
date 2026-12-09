# Avance de trabajo — 9 de diciembre de 2026

Resumen del trabajo de actividades del catálogo: actualización del esquema de `actividad_admin`, carga de PDFs a MinIO, consulta de PDFs, edición de actividades y orden de la lista.

## Esquema de `actividad_admin`

- El modelo `src/Models/ActividadAdmin.js` ahora declara:
  - `horas_requeridas`: entero, obligatorio, valor predeterminado `0`.
  - `enlace`: texto opcional, reemplaza el campo anterior `descripcion`.
  - `pdf_actividad_key`: clave del PDF almacenado en MinIO.
- En la base PostgreSQL local de Compose se renombró `descripcion` a `enlace` y se agregó `horas_requeridas INTEGER NOT NULL DEFAULT 0`. El renombrado conserva los valores anteriores.
- No se modificó `docker-compose.yml` ni se creó un archivo de migración. Compose inicia PostgreSQL, pero no cambia las columnas de una tabla existente; `DB_SYNC=true` tampoco altera columnas existentes.

### Actualización de bases existentes del equipo

Desde la raíz del proyecto, iniciar PostgreSQL y esperar a que esté `healthy`:

```bash
docker compose up -d postgres
docker compose ps postgres
```

Después, ejecutar la actualización SQL una sola vez. Si el campo ya se llama `enlace`, no se vuelve a renombrar:

```bash
docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'actividad_admin'
      AND column_name = 'descripcion'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'actividad_admin'
      AND column_name = 'enlace'
  ) THEN
    ALTER TABLE public.actividad_admin RENAME COLUMN descripcion TO enlace;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'actividad_admin'
      AND column_name = 'enlace'
  ) THEN
    RAISE EXCEPTION 'No se encontró la columna descripcion ni enlace en actividad_admin.';
  END IF;
END $$;

ALTER TABLE public.actividad_admin
  ADD COLUMN IF NOT EXISTS horas_requeridas INTEGER NOT NULL DEFAULT 0;
COMMIT;
SQL
```

No usar `docker compose down -v` para aplicar este cambio: elimina los datos locales de PostgreSQL y MinIO. En bases nuevas, Sequelize crea la tabla con el modelo actualizado cuando `DB_SYNC=true`.

## Endpoints de actividades

- `POST /api/actividades-admin`
  - Recibe `multipart/form-data`: `titulo_actividad`, `id_usuario`, `horas_requeridas`, y opcionalmente `enlace` HTTP(S) y `file`.
  - Requiere al menos un recurso; permite guardar PDF y enlace a la vez.
  - Valida PDFs de hasta 5 MB, incluyendo MIME y firma inicial `%PDF-`.
  - Guarda el archivo en el bucket `actividades-admin` con una clave aleatoria `actividades/<uuid>.pdf`.
  - Persiste la clave en `pdf_actividad_key` y el enlace en `enlace`.
  - Si falla la inserción en PostgreSQL después de subir el PDF, intenta limpiar el objeto nuevo de MinIO.
- `PUT /api/actividades-admin/:id_actividad`
  - Actualiza nombre, horas y enlace.
  - Si no se adjunta un archivo nuevo, conserva `pdf_actividad_key`.
  - Si se reemplaza el PDF, sube el nuevo, guarda su clave y luego intenta eliminar el objeto anterior.
- `GET /api/actividades-admin`
  - Devuelve actividades ordenadas por `id_actividad` ascendente, manteniendo el orden de creación después de modificar una actividad.
- `GET /api/actividades-admin/:id_actividad/pdf`
  - Busca `pdf_actividad_key`, obtiene el objeto privado de `actividades-admin` y transmite el PDF para mostrarlo en el navegador.
  - Responde `404` si falta la actividad, la clave o el objeto; responde `502` ante fallos de MinIO.

## Interfaz conectada

- El formulario de creación envía nombre, horas, enlace y PDF al endpoint `POST`.
- El formulario de modificación carga los valores actuales y envía `PUT`; conserva el PDF existente si no se selecciona un reemplazo.
- El visor de PDFs ahora solicita el endpoint del backend en lugar de tratar la clave de MinIO como una URL pública.
- El login guarda `adminId` en `sessionStorage` al iniciar sesión como administrador. Una sesión creada antes de este cambio debe cerrarse y volver a iniciarse para que tenga ese valor.

## Pendientes y limitaciones

- El botón de eliminar sigue sin conectarse: no existe `DELETE /api/actividades-admin/:id_actividad`. Antes de implementarlo se debe decidir qué hacer con asignaciones y evidencias asociadas; el borrado en cascada podría eliminar datos de alumnos.
- El enlace `enlace` se guarda y devuelve desde la API, pero aún falta presentarlo como vínculo clicable junto al PDF en la lista. Los cambios de interfaz propuestos para mostrarlo se revirtieron.
- Las rutas siguen sin autenticación/autorización real por rol. La consulta del PDF no debe exponerse públicamente antes de proteger la API.
- No se realizó una prueba end-to-end completa de creación, reemplazo de PDF y visualización contra MinIO después de reiniciar el backend.

## Validaciones

- `node --check` de los controladores, rutas y servicio MinIO modificados: correcto.
- `npm run build` del frontend: correcto.
- Lint focalizado del frontend: sin errores; reporta tres advertencias preexistentes en `ActivitiesContentScreen.jsx` sobre imports/variables sin uso.

Después de traer estos cambios o modificar el backend, reiniciar `npm start` desde `Backend`. No es necesario borrar los volúmenes de Compose.
