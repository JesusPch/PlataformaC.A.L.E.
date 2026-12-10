# Endpoints del frontend

Inventario único de rutas del backend relacionadas con las pantallas del frontend. Cada ruta aparece una sola vez; la columna **Funciones** reúne todas las acciones de interfaz que usan esa ruta. Las rutas marcadas como pendientes aún no están implementadas.

## Convenciones de MinIO

- El frontend no recibe credenciales de MinIO. Para crear actividades envía el PDF al API; el backend lo guarda en MinIO y guarda su clave en la base de datos.
- `pdf_registro_key` identifica el recibo de inscripción; `pdf_actividad_key`, el PDF del catálogo; `referencia_minio`, la evidencia entregada por el alumno.
- Las referencias no necesariamente son URL públicas. No guardar credenciales permanentes de MinIO en el frontend; definir carga/acceso con permisos limitados o URLs firmadas.
- Los recibos usan `pdf-registro`, las evidencias `entregas-alumnos` y los PDFs del catálogo `actividades-admin`; sus campos de referencia guardan claves de objeto, no nombres de bucket ni URLs.

## Inventario único de rutas

| ID | Método y ruta | Estado | Funciones y comportamiento |
| --- | --- | --- | --- |
| H1 | `GET /` | Implementado | Comprobar que Express está funcionando. |
| A1 | `POST /api/auth/login` | Implementado solo para desarrollo | Recibe credenciales de administrador (`tipo`, `no_empleado`, `contraseña`) o alumno (`tipo`, `numero_cuenta`, `contraseña`). En alumnos valida que el estado sea `autorizado`; si no lo está y tiene `motivo_rechazo`, muestra ese motivo tras validar sus credenciales. Devuelve datos públicos, sin contraseña ni token. Deshabilitado cuando `NODE_ENV=production`; no crea una sesión ni protege las demás rutas. |
| S1 | `POST /api/alumnos` | Implementado | Registrar un alumno con datos personales, `contraseña` y referencia `pdf_registro_key`; por defecto queda `no autorizado`. Ahora, en la misma transacción, crea una fila en `actividad_alumnos` por cada actividad que exista en el catálogo en ese momento. Devuelve el alumno sin la contraseña. |
| S2 | `GET /api/alumnos` | Implementado | Obtener el listado sin contraseñas ni motivos de rechazo. Lo usan las listas administrativas, la búsqueda local del frontend, las solicitudes de registro (`estado === "no autorizado"` o `estado === "rechazado"`), los liberados (`estado === "liberado"`) y los rezagados (`estado === "rezagado"`). La API no filtra por estado, busca ni pagina. |
| S3 | `GET /api/alumnos/:id` | Implementado con limitación | Obtener información pública del alumno y su `pdf_registro_key`, sin contraseña ni motivo de rechazo. Incluye entregas únicamente cuando está `autorizado`; en otro estado responde `entregas: []`. No sirve para revisar evidencias de solicitudes aún no autorizadas. |
| S5 | `GET /api/alumnos/:id/recibo` | Solo pruebas locales | Devuelve el PDF de inscripción desde MinIO. Requiere `ENABLE_LOCAL_RECEIPT_PREVIEW=true`, bloquea el entorno `production` y solo admite conexiones loopback. No usar como acceso de producción sin autenticación y autorización. |
| S4 | `PATCH /api/alumnos/:id/estado` | Implementado con limitaciones | Cambiar estado a `autorizado`, `no autorizado`, `rechazado`, `liberado` o `rezagado`. Para `rechazado`, requiere `motivo_rechazo`; el motivo se borra al cambiar a otro estado. Al liberar, registra `fecha_liberacion`. No comprueba progreso/horas ni verifica que quien llama sea administrador. |
| D1 | `POST /api/admins` | Implementado | Crear administrador. La respuesta actual incluye la contraseña; corregir antes de usar con credenciales reales. |
| D2 | `GET /api/admins` | Implementado | Listar administradores sin incluir sus contraseñas. |
| C1 | `POST /api/actividades-admin` | Implementado | Recibe `multipart/form-data` con `titulo_actividad`, `id_usuario`, `horas_requeridas` y opcionalmente `enlace` HTTP(S) y/o `file` PDF (máximo 5 MB). Guarda el PDF en `actividades-admin` y su clave en `pdf_actividad_key`. No asigna la actividad a alumnos que ya existían. |
| C2 | `GET /api/actividades-admin` | Implementado | Mostrar el catálogo en orden de creación (`id_actividad` ascendente) y los datos básicos del administrador creador. Devuelve `horas_requeridas`, `enlace` y la clave `pdf_actividad_key` cuando hay PDF. |
| C5 | `GET /api/actividades-admin/:id_actividad/pdf` | Implementado | El backend lee el PDF del bucket privado `actividades-admin` usando `pdf_actividad_key` y lo transmite como `application/pdf` para el visor. |
| C3 | `PUT /api/actividades-admin/:id_actividad` | Implementado | Modifica título, horas requeridas y enlace; puede reemplazar el PDF. Si no se envía un archivo nuevo, conserva el PDF registrado. |
| C4 | `DELETE /api/actividades-admin/:id_actividad` | Pendiente | Eliminar o desactivar una actividad desde el botón de cruz. Falta definir qué ocurre con asignaciones y evidencias existentes. |
| E1 | `GET /api/actividades-alumno/alumno/:id_alumno` | Implementado con limitación | Listar las asignaciones/entregas de un alumno con información de la actividad. Solo responde si el alumno está `autorizado`; de lo contrario, `403`. El personal administrativo necesita otra consulta protegida para revisar alumnos en otros estados. |
| E2 | `PUT /api/actividades-alumno/entregar/:id_evidencia` | Implementado | Guardar `referencia_minio` en una asignación existente tras comprobar el objeto en `entregas-alumnos`. Cambia `estado_revision` a `Pendiente`, registra `fecha_entrega` y limpia `mensaje_rechazo`. Solo permite la acción si el alumno está `autorizado`; si no, `403`. |
| E3 | `PATCH /api/actividades-alumno/evaluar/:id_evidencia` | Implementado con limitaciones | Acepta `estado_revision` (`autorizado` o `rechazado`), `mensaje_rechazo` opcional y `horas_relacion` opcional (0–999.99). Registra la fecha; no verifica que quien revisa sea administrador. |
| X1 | `GET /api/admin/alumnos/:id` | Pendiente | Ruta administrativa protegida propuesta para obtener la ficha y las asignaciones/evidencias de un alumno incluso antes de autorizarlo. |
| X2 | `GET /api/admin/peticiones` | Pendiente | Ruta administrativa protegida propuesta para listar solicitudes pendientes en el servidor, en lugar de descargar todos los alumnos. |
| X3 | `GET /api/admin/alumnos/liberados` | Pendiente opcional | Ruta para filtrar liberados en el servidor. Por ahora la lista se obtiene con S2 y se filtra en el frontend. |
| X4 | `DELETE /api/alumnos/:id` | Pendiente | Eliminar un alumno desde la cruz en la lista de registrados. Confirmar si la cruz debe borrar el registro o representar otra acción. |

## Flujos de las pantallas

### Inicio de sesión

Para desarrollo, el login de administrador usa A1 con `tipo: "administrador"`, `no_empleado` y `contraseña`; el de alumno usa `tipo: "alumno"`, `numero_cuenta` y `contraseña`. El frontend guarda localmente la identidad recibida y navega a `/logged/admin` o `/logged/alumnos`. El login de alumno rechaza cuentas cuyo estado no sea `autorizado`. No se emite token ni se crea una sesión en el backend; las rutas de API siguen sin quedar protegidas y esto no debe exponerse en producción.

### Inscripción y revisión de peticiones

1. El frontend sube el recibo PDF directamente a MinIO y obtiene la clave única.
2. Envía los datos del alumno y la clave en `pdf_registro_key` usando S1. La inscripción queda `no autorizado` y se generan las asignaciones iniciales de actividades del catálogo.
3. La pestaña “Peticiones” usa S2 y muestra tanto `no autorizado` como `rechazado`; los rechazados permanecen visibles para revisión presencial y pueden autorizarse después. El motivo no aparece en esta lista; la interfaz para consultarlo queda pendiente. Los datos y la referencia del recibo provienen de S2; el PDF se abre directamente desde MinIO mediante el acceso autorizado.
4. La palomita usa S4 con `{ "estado": "autorizado" }`. La cruz usa S4 con `{ "estado": "rechazado", "motivo_rechazo": "..." }`.

Al rechazar, S4 guarda el estado `rechazado` y un `motivo_rechazo` obligatorio. Para no exponer esa información en las consultas de alumnos sin autenticación, el motivo solo se muestra al intentar iniciar sesión con credenciales correctas; el acceso a actividades sigue limitado a `autorizado`.

### Alumnos, actividades y evidencias

- La lista de alumnos registrados y búsqueda local usan S2 y muestran únicamente alumnos con `estado === "autorizado"`. Al pulsar «Liberar», el frontend envía S4 con `{ "estado": "liberado" }` y vuelve a cargar S2; el alumno deja la lista de registrados y aparece en el modal «Lista de alumnos liberados» con `fecha_liberacion`. La ficha usa S3. Las columnas de progreso y horas no están calculadas por la API.
- En el modal de liberados, «Regresar» usa S4 con `{ "estado": "autorizado" }`; el backend limpia `fecha_liberacion` y el alumno vuelve a la lista de registrados. El login vuelve a permitirle entrar por tener estado `autorizado`.
- El botón «Descartar» de un alumno registrado usa S4 con `{ "estado": "rezagado" }`; el alumno pasa a la lista de rezagados y pierde acceso al login/actividades. Esta acción conserva sus asignaciones, progreso y referencias de evidencias sin modificarlos.
- El botón «Reincorporar» de la lista de rezagados usa S4 con `{ "estado": "autorizado" }`; el alumno vuelve a Registrados y recupera el acceso al login/actividades. Sus asignaciones y evidencias se conservan.
- La lista de asignaciones usa E1 para alumnos autorizados. Para una vista administrativa sin restricción de estado debe implementarse X1 con autenticación/autorización.
- El alumno sube su evidencia al bucket `entregas-alumnos` y envía su `referencia_minio` a E2. El personal revisa el resultado con E3.
- Una actividad del catálogo se crea con C1 después de cargar su PDF a MinIO; se lista con C2. C3 y C4 están pendientes.
- S4 con `{ "estado": "liberado" }` cambia el estado y establece la fecha. El login también exige estado exactamente `autorizado`, por lo que un alumno liberado no puede iniciar sesión; las rutas E1 y E2 tampoco le permiten consultar ni entregar actividades.
- El botón dorado “Liberación” obtiene alumnos con S2 y filtra `estado === "liberado"`. Mostrar nombre, apellido, número de cuenta y `fecha_liberacion`; la búsqueda también puede hacerse localmente. X3 sería opcional si se requiere filtro del lado del servidor.

## Asignación automática del catálogo

Al registrar un alumno, S1 busca las actividades existentes en `actividad_admin` y crea una asignación por actividad en `actividad_alumnos`, con estado inicial `sin entregar`. La pareja `(id_alumno, id_actividad)` es única, por lo que existe como máximo una asignación por actividad para cada alumno. La creación del alumno y sus asignaciones ocurre en una transacción: si falla alguna inserción, no queda un registro parcial.

Las actividades creadas después con C1 **no se asignan automáticamente a alumnos ya registrados**. Falta decidir e implementar si se agregan también a todos los alumnos existentes. El endpoint E2 registra evidencia, no crea asignaciones; esas asignaciones iniciales ahora las genera S1.

## Resumen de implementación pendiente

### Prioridad de seguridad

1. Reemplazar el A1 de desarrollo por autenticación segura con hash y sesión/token antes de producción.
2. Guardar contraseñas con hash y migrar las contraseñas actuales en texto directo. La creación de alumnos excluye su contraseña de la respuesta, pero todavía no la cifra/hash.
3. Proteger las rutas administrativas de cambio de estado, revisión, catálogo y consultas con autenticación y autorización por rol.
4. Definir el acceso del frontend a MinIO sin credenciales permanentes.

### Funcionalidad y datos

5. Implementar X1 y X2 para consulta de administrador y peticiones pendientes, incluyendo evidencias de alumnos no autorizados.
6. Agregar en la interfaz administrativa una forma de consultar el motivo de rechazo sin exponerlo en el listado general.
7. Decidir qué pasa al crear una actividad nueva: asignarla también a alumnos existentes o solo a futuros alumnos.
8. Agregar horas requeridas al modelo/persistencia de actividades y acordar cómo calcular progreso de actividades/horas y cuándo permitir liberar.
9. Implementar C3 y C4 definiendo qué pasa con las asignaciones y evidencias al modificar/eliminar una actividad.
10. Definir qué acción representa la cruz en la lista de alumnos registrados; implementar X4 solo si significa eliminar.
11. Agregar X3 si la lista grande de liberados requiere filtro/paginación en el servidor.

## Contratos de solicitud existentes

Login de administrador (solo desarrollo):

```json
{
  "tipo": "administrador",
  "no_empleado": "ADM001",
  "contraseña": "credencial-de-prueba"
}
```

Login de alumno (solo desarrollo):

```json
{
  "tipo": "alumno",
  "numero_cuenta": "12345678",
  "contraseña": "credencial-de-prueba"
}
```

Crear alumno con una referencia MinIO (la contraseña de ejemplo es solo para pruebas):

```json
{
  "numero_cuenta": "12345678",
  "nombre": "Ana",
  "apellido": "López",
  "correo": "ana@example.com",
  "contraseña": "contraseña-de-prueba",
  "edad": 20,
  "telefono": "5551234567",
  "nivel": "Básico",
  "modalidad": "Presencial",
  "pdf_registro_key": "alumnos/12345678/inscripcion/recibo-uuid.pdf"
}
```

Crear una actividad con PDF y enlace opcional (el backend carga el PDF a MinIO):

```bash
curl -X POST http://localhost:3001/api/actividades-admin \
  -F "titulo_actividad=LISTENING | Everyday related topics B2" \
  -F "id_usuario=1" \
  -F "horas_requeridas=2" \
  -F "enlace=https://example.com/recurso" \
  -F "file=@./actividad.pdf;type=application/pdf"
```

Guardar evidencia (el objeto debe existir en MinIO y el registro de asignación debe existir):

```json
{
  "referencia_minio": "alumnos/4/evidencias/evidencia-uuid.pdf"
}
```

Evaluar evidencia:

```json
{
  "estado_revision": "autorizado",
  "horas_relacion": 2.5
}
```
