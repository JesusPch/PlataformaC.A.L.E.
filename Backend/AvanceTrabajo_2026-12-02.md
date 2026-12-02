# Avance de trabajo — 2 de diciembre de 2026

Resumen del trabajo realizado para mostrar el motivo de rechazo de solicitudes de inscripción tanto en el panel administrativo como en el inicio de sesión de alumnos.

## Implementado

### Motivo de rechazo disponible para la interfaz administrativa

- El listado general de alumnos dejó de excluir el campo `motivo_rechazo`.
- Archivo actualizado:
  - `Backend/src/Controllers/alumno.controller.js`
- `GET /api/alumnos` ahora puede devolver `motivo_rechazo` junto con los datos del alumno.
- El campo continúa excluyendo `contraseña`, por lo que las credenciales no se envían al frontend.

### Mapeo del motivo en el frontend

- El hook `useShowStudentList` ahora guarda el valor recibido como `rejectionReason`.
- Archivo actualizado:
  - `Frontend/frontend-cale/src/hooks/useShowStudentList.js`
- La propiedad queda disponible para las vistas que muestran solicitudes rechazadas.

### Modal administrativo del motivo

- El modal asociado al icono de ayuda de una solicitud rechazada muestra el texto almacenado en `motivo_rechazo`.
- También se eliminaron del modal los textos genéricos:
  - “Deberá atenderse de forma presencial en CALE”
  - Otros textos de atención presencial que no correspondían a la vista administrativa.
- Archivo actualizado:
  - `Frontend/frontend-cale/src/modals/ShowRejectionMessage.jsx`

### Mensaje del alumno al iniciar sesión

- Cuando el alumno intenta iniciar sesión con credenciales correctas y su cuenta está rechazada, el backend devuelve `motivo_rechazo`.
- El frontend ya no muestra el texto completo del motivo en el inicio de sesión.
- Solo muestra el mensaje:

  ```text
  Debes atenderte de forma presencial en CALE.
  ```

- Archivos actualizados:
  - `Backend/src/Controllers/auth.controller.js`
  - `Frontend/frontend-cale/src/pages/LogInScreen.jsx`

Esto evita que el alumno vea el detalle administrativo del rechazo en la pantalla de acceso, mientras mantiene ese detalle disponible para el personal en el panel administrativo.

## Flujo actualizado

1. Un administrador rechaza la solicitud y escribe el motivo.
2. `PATCH /api/alumnos/:id/estado` guarda el texto en `Alumno.motivo_rechazo`.
3. `GET /api/alumnos` devuelve el motivo dentro del listado administrativo.
4. El icono de ayuda de “Rechazado” abre el modal y muestra el motivo guardado.
5. Si el alumno intenta iniciar sesión:
   - Credenciales incorrectas: muestra el error de acceso normal.
   - Cuenta rechazada con credenciales correctas: muestra únicamente que debe presentarse de forma presencial en CALE.
   - Cuenta autorizada: permite iniciar sesión normalmente.
6. Al autorizar o cambiar el alumno a otro estado distinto de rechazado, el backend limpia `motivo_rechazo`.

## Archivos modificados

### Backend

- `Backend/src/Controllers/alumno.controller.js`
- `Backend/src/Controllers/auth.controller.js`

### Frontend

- `Frontend/frontend-cale/src/hooks/useShowStudentList.js`
- `Frontend/frontend-cale/src/pages/LogInScreen.jsx`
- `Frontend/frontend-cale/src/modals/ShowRejectionMessage.jsx`
- `Frontend/frontend-cale/src/constants/strings.js`

## Validaciones realizadas

- Compilación del frontend:
  - `npm run build`
  - Resultado: correcta.
- Comprobación de sintaxis de los controladores backend:
  - `node --check src/Controllers/alumno.controller.js`
  - `node --check src/Controllers/auth.controller.js`
  - Resultado: correcta.
- Lint focalizado del frontend:
  - Hook de listado de alumnos.
  - Pantalla de inicio de sesión.
  - Modal de motivo de rechazo.
  - Constantes de texto.
  - Resultado: correcto.

## Pendientes

- Probar de extremo a extremo el rechazo, la visualización administrativa del motivo y el mensaje del login.
- Reiniciar el backend después de cambiar los controladores para que cargue la implementación actualizada.
- Mantener protegido el acceso al campo `motivo_rechazo` antes de llevar el sistema a producción.
- Implementar autenticación y autorización por rol, hash de contraseñas y sesión o token.
