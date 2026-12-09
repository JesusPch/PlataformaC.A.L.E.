const { Router } = require('express');
const router = Router();
const {
  cargarPdfActividad,
  crearActividad,
  actualizarActividad,
  obtenerActividades,
  obtenerPdfActividad
} = require('../Controllers/actividadAdmin.controller');

router.post('/', cargarPdfActividad, crearActividad);
router.put('/:id_actividad', cargarPdfActividad, actualizarActividad);
router.get('/', obtenerActividades);
router.get('/:id_actividad/pdf', obtenerPdfActividad);

module.exports = router;