# Cambios del Frontend — 2026-12-09

## Pantalla de actividades
- Se soluciono el error de el span de visualizar actividades siendo reemplazado por el link de la actividad, ahora mostrando un boton exclusivo para los links.
- Se ajustó el botón para eliminar actividades para que coincida en tamaño con los botones de la pantalla de Solicitudes: 24 × 24 px.
- Se igualó a 16 px el tamaño del icono de cierre y se definieron reglas CSS explícitas para el botón.

## Pantalla de solicitudes

- Se agregó el encabezado «Descartar» y se alinearon «Liberación» y «Descartar» con sus respectivas acciones en las filas.
- La acción de descarte dejó de presentarse como una eliminación: su propósito es mover al alumno de la lista de registrados a la lista de rezagados. El icono ahora es un signo menos y la confirmación indica ese destino.

## Modales y textos

- En `DeleteStudentModal.jsx`, el texto de confirmación ahora pregunta si se desea mover al alumno a la lista de rezagados y el botón de confirmación dice «Mover».
- En `DeleteActivityModal.jsx`, el texto ahora se refiere a deshabilitar la actividad y el botón dice «Deshabilitar».
- Se actualizaron los textos compartidos en `frontend-cale/src/constants/strings.js`: `deleteStudentTitle`, `btnDelete`, `deleteActivityTitle` y el nuevo `btnDisable`. Los cambios de texto se reflejan en los modales correspondientes.

## Validación

- La compilación de producción del frontend finalizó correctamente con `npm run build`.
