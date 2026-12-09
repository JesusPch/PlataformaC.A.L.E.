
# Documentación del backend

API del sistema de control de horas del CALE. Está construida con Node.js, Express, Sequelize y PostgreSQL.

## Preparar y ejecutar localmente

1. Para el entorno compartido de desarrollo, desde la raíz del proyecto inicia PostgreSQL y MinIO con Docker Compose, siguiendo las instrucciones del `README.md`. Compose crea la base `servicio`; no necesitas instalar otro servidor PostgreSQL en el host.
2. Copia `Backend/.env.example` a `Backend/.env`. Para usar la base de Compose desde el host, la configuración de PostgreSQL es:

   ```env
   DB_HOST=127.0.0.1
   DB_PORT=5433
   DB_NAME=servicio
   DB_USER=postgres
   DB_PASSWORD=cale_local_dev
   PORT=3001
   DB_SYNC=true
   ```

   Si usas un PostgreSQL instalado directamente en el host en vez de Compose, ajusta `DB_HOST`, `DB_PORT` y las credenciales para que coincidan con ese servidor.

3. Desde la carpeta `Backend`, instala las dependencias y arranca el servidor:

   ```bash
   npm install
   npm start
   ```

Con `DB_SYNC=true`, al iniciar el backend Sequelize crea las tablas que falten según los modelos. No modifica ni elimina tablas existentes; tampoco reemplaza un sistema de migraciones ni crea triggers SQL personalizados. Usa esta opción únicamente para bases locales de desarrollo y configura `DB_SYNC=false` en producción. El servidor verifica la conexión y completa la sincronización antes de escuchar solicitudes. La URL base local es `http://localhost:3001`. El archivo `.env` contiene configuración local y no se debe compartir ni subir al repositorio.

## Consumir la API

Las rutas que reciben datos esperan JSON. En Postman o Thunder Client selecciona **Body → raw → JSON**; con `curl`, envía `Content-Type: application/json`.

La respuesta normalmente tiene la forma `{ "ok": true, "data": ... }`. Si ocurre un error, los controladores responden con `{ "ok": false, ... }`.

### Login de administrador (solo desarrollo)

`POST /api/auth/login` recibe credenciales de administrador (`tipo: "administrador"`, `no_empleado`, `contraseña`) o alumno (`tipo: "alumno"`, `numero_cuenta`, `contraseña`). Para alumnos, solo permite el acceso cuando el estado es `autorizado`; si las credenciales son correctas pero la cuenta no está autorizada y tiene `motivo_rechazo`, devuelve ese motivo en el mensaje de error. Responde con datos públicos, sin devolver la contraseña. No emite token ni crea una sesión y queda deshabilitado cuando `NODE_ENV=production`. Las contraseñas actuales se almacenan en texto directo; este endpoint es únicamente para desarrollo y no debe exponerse ni usarse con cuentas reales.

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "tipo": "administrador",
    "no_empleado": "ADM001",
    "contraseña": "credencial-de-prueba"
  }'
```

### Comprobación

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/` | Comprueba que Express está funcionando. No consulta la base de datos. |

Ejemplo:

```bash
curl http://localhost:3000/
```

### Alumnos

Prefijo: `/api/alumnos`

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/alumnos` | Registra un alumno. El cuerpo puede incluir `numero_cuenta`, `nombre`, `apellido`, `contraseña`, `correo` y, opcionalmente, `edad`, `telefono`, `nivel`, `modalidad`, `estado`, `fecha_liberacion` y `pdf_registro_key`. En una misma transacción, crea una asignación inicial en `actividad_alumnos` por cada actividad existente en `actividad_admin`. La respuesta excluye `contraseña`. |
| `POST` | `/api/alumnos/recibo` | Recibe `multipart/form-data` con el campo `file`, valida un PDF de hasta 5 MB, lo almacena en MinIO y devuelve su clave en `data.pdf_registro_key`. |
| `GET` | `/api/alumnos` | Lista los alumnos; excluye `contraseña` y `motivo_rechazo` de la respuesta. |
| `GET` | `/api/alumnos/:id` | Obtiene un alumno por su ID y excluye la contraseña y el motivo de rechazo. Incluye sus entregas solo si su estado es `autorizado`; en otro estado devuelve `entregas: []`. |
| `GET` | `/api/alumnos/:id/recibo` | Devuelve el PDF de inscripción asociado al alumno con `Content-Type: application/pdf`. Solo funciona en desarrollo si `ENABLE_LOCAL_RECEIPT_PREVIEW=true` y la solicitud proviene de loopback. |
| `PATCH` | `/api/alumnos/:id/estado` | Cambia el estado a `autorizado`, `no autorizado`, `rechazado` o `liberado`. Para rechazar requiere `{ "estado": "rechazado", "motivo_rechazo": "..." }`. Al cambiar a otro estado, limpia el motivo. Si se cambia a `liberado`, establece `fecha_liberacion`. Al pasar a `autorizado` puede ejecutarse el trigger de PostgreSQL configurado para el proyecto. |

Ejemplo de registro:

```bash
curl -X POST http://localhost:3000/api/alumnos \
  -H "Content-Type: application/json" \
  -d '{
    "numero_cuenta": "12345678",
    "nombre": "Ana",
    "apellido": "López",
    "contraseña": "cambiar-por-una-credencial-de-prueba",
    "correo": "ana@example.com"
  }'
```

El recibo se sube primero a `/api/alumnos/recibo`. Al recibir `data.pdf_registro_key`, envíala en el JSON de `POST /api/alumnos`; el navegador no debe recibir las credenciales de MinIO.

Para consultar un recibo en pruebas locales, agrega `ENABLE_LOCAL_RECEIPT_PREVIEW=true` a `Backend/.env` y reinicia el backend. En Thunder Client usa `GET http://localhost:3001/api/alumnos/4/recibo` (reemplaza `4` por el ID real). No envíes body ni credenciales de MinIO. La respuesta es el PDF, no JSON. Esta ruta está deshabilitada en producción y rechaza solicitudes que no sean locales; no la expongas mediante un proxy ni la habilites para uso público antes de implementar autenticación y autorización.

Los valores de estado usados por el código son `no autorizado`, `autorizado`, `rechazado` y `liberado`. El motivo del rechazo se guarda en `motivo_rechazo`. **Solo un alumno con estado `autorizado` puede acceder a sus actividades y entregas**; los demás estados no tienen acceso.

Para rechazar la solicitud del alumno con ID `4`:

```bash
curl -X PATCH http://localhost:3001/api/alumnos/4/estado \
  -H "Content-Type: application/json" \
  -d '{
    "estado": "rechazado",
    "motivo_rechazo": "El comprobante no muestra claramente la fecha de pago."
  }'
```

Al alumno se le muestra el motivo cuando inicia sesión con sus credenciales. En una base nueva, `DB_SYNC=true` crea la columna desde el modelo. Si una base existente no la tiene, ejecuta desde la raíz del proyecto:

```bash
docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "ALTER TABLE alumnos ADD COLUMN IF NOT EXISTS motivo_rechazo TEXT;"'
```

`DB_SYNC=true` crea tablas faltantes, pero no agrega columnas a tablas existentes.

Para autorizar al alumno con ID `4` y habilitar su acceso:

```bash
curl -X PATCH http://localhost:3000/api/alumnos/4/estado \
  -H "Content-Type: application/json" \
  -d '{ "estado": "autorizado" }'
```

### Administradores

Prefijo: `/api/admins`

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/admins` | Registra un administrador. Requiere `no_empleado`, `nombre`, `apellido`, `contraseña` y `rol`. |
| `GET` | `/api/admins` | Lista los administradores; excluye `contraseña` de la respuesta. |

Ejemplo:

```bash
curl -X POST http://localhost:3000/api/admins \
  -H "Content-Type: application/json" \
  -d '{
    "no_empleado": "ADM001",
    "nombre": "Alex",
    "apellido": "García",
    "contraseña": "credencial-solo-para-pruebas",
    "rol": "admin"
  }'
```

### Actividades del catálogo

Prefijo: `/api/actividades-admin`

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/actividades-admin` | Recibe `multipart/form-data` con `titulo_actividad`, `id_usuario`, `horas_requeridas`, y opcionalmente `enlace` y `file`. Debe incluir un enlace HTTP(S), un PDF o ambos. El backend guarda el PDF (máximo 5 MB) en el bucket `actividades-admin` y persiste su clave en `pdf_actividad_key`. |
| `PUT` | `/api/actividades-admin/:id_actividad` | Actualiza el título, las horas, el enlace y opcionalmente reemplaza el PDF. Si no se adjunta un PDF nuevo, conserva el actual. |
| `GET` | `/api/actividades-admin` | Lista las actividades en orden de creación (`id_actividad` ascendente) e incluye los campos `id_usuario`, `nombre` y `apellido` del administrador creador. |
| `GET` | `/api/actividades-admin/:id_actividad/pdf` | Transmite el PDF privado de la actividad desde MinIO para visualizarlo en el navegador. Responde `404` si no existe actividad o PDF. |

Ejemplo para guardar un PDF y un enlace:

```bash
curl -X POST http://localhost:3000/api/actividades-admin \
  -F "titulo_actividad=Apoyo en biblioteca" \
  -F "id_usuario=1" \
  -F "horas_requeridas=2" \
  -F "enlace=https://example.com/actividad" \
  -F "file=@./actividad.pdf;type=application/pdf"
```

### Actividades y evidencias de alumnos

Prefijo: `/api/actividades-alumno`

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/actividades-alumno/alumno/:id_alumno` | Lista las entregas asociadas al alumno e incluye la información de la actividad. Solo está disponible si el estado del alumno es `autorizado`; si no, responde `403`. |
| `PUT` | `/api/actividades-alumno/entregar/:id_evidencia` | Registra o reemplaza `referencia_minio` en una asignación existente. Verifica que el objeto exista en el bucket de evidencias, establece `estado_revision` en `Pendiente`, registra `fecha_entrega` y limpia `mensaje_rechazo`. Solo permite entregar evidencia si el alumno propietario está `autorizado`; si no, responde `403`. |
| `PATCH` | `/api/actividades-alumno/evaluar/:id_evidencia` | Acepta `estado_revision` (`autorizado` o `rechazado`), `mensaje_rechazo` opcional y `horas_relacion` opcional entre 0 y 999.99. Registra `fecha_evaluacion`. |

Ejemplo para registrar metadatos de una evidencia:

```bash
curl -X PUT http://localhost:3000/api/actividades-alumno/entregar/1 \
  -H "Content-Type: application/json" \
  -d '{
    "referencia_minio": "alumnos/1/evidencias/archivo.pdf"
  }'
```

El archivo debe estar cargado previamente en el bucket `entregas-alumnos`; este endpoint solo registra su clave. También es necesario que ya exista el registro de entrega identificado por `id_evidencia`; esta API no expone actualmente una ruta para crear ese registro.

Ejemplo para evaluar:

```bash
curl -X PATCH http://localhost:3000/api/actividades-alumno/evaluar/1 \
  -H "Content-Type: application/json" \
  -d '{
    "estado_revision": "autorizado",
    "horas_relacion": 2.5
  }'
```

Al rechazar se puede enviar `mensaje_rechazo`. La base limita los estados a `sin entregar`, `Pendiente`, `autorizado` y `rechazado`, y asegura una sola asignación por cada pareja alumno-actividad.

## Respuestas de error y notas para pruebas

- Las rutas de actividades responden `403` cuando el estado del alumno no es exactamente `autorizado`; cambialo con `PATCH /api/alumnos/:id/estado`.
- Los endpoints de búsqueda por ID responden `404` cuando no encuentran al alumno o la entrega.
- Los errores capturados por los controladores responden `500` con un mensaje de error.
- La comprobación de estado limita el acceso a las actividades, pero las rutas no autentican la identidad de quien llama ni verifican roles. No deben exponerse como API pública sin implementar autenticación y autorización por usuario.
- El endpoint de creación de administrador devuelve actualmente la propiedad `contraseña`; no uses contraseñas reales al probarlo. Las contraseñas aún se almacenan en texto directo y deben protegerse antes de usar cuentas reales.
- Prueba primero los `GET`. Para probar `PUT` y `PATCH` de entregas necesitas un `id_evidencia` existente en la base de datos.
