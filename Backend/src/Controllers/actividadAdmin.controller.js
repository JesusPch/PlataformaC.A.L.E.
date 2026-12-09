const { randomUUID } = require('node:crypto');
const multer = require('multer');
const { pipeline } = require('node:stream/promises');
const { ActividadAdmin, Administrador } = require('../Models');
const {
  uploadActivityPdf,
  deleteActivityPdf,
  downloadActivityPdf
} = require('../Services/minio');

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});

const cargarPdfActividad = (req, res, next) => {
  pdfUpload.single('file')(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        ok: false,
        error: 'El PDF no puede superar los 5 MB.'
      });
    }

    return res.status(400).json({
      ok: false,
      error: 'No se pudo procesar el archivo PDF.'
    });
  });
};

function esPdfValido(file) {
  return Boolean(
    file &&
      file.mimetype === 'application/pdf' &&
      file.buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  );
}

function esEnlaceValido(link) {
  if (!link) {
    return true;
  }

  try {
    const parsedLink = new URL(link);
    return ['http:', 'https:'].includes(parsedLink.protocol);
  } catch {
    return false;
  }
}

// Crear actividad en el catálogo general
const crearActividad = async (req, res) => {
  const {
    titulo_actividad,
    id_usuario,
    horas_requeridas,
    enlace
  } = req.body || {};
  const nombre = typeof titulo_actividad === 'string' ? titulo_actividad.trim() : '';
  const adminId = Number(id_usuario);
  const horas = horas_requeridas === undefined ? 0 : Number(horas_requeridas);
  const link = typeof enlace === 'string' ? enlace.trim() : '';
  const file = req.file;

  if (!nombre || nombre.length > 150) {
    return res.status(400).json({
      ok: false,
      error: 'titulo_actividad es obligatorio y no debe superar 150 caracteres.'
    });
  }

  if (!Number.isInteger(adminId) || adminId < 1) {
    return res.status(400).json({ ok: false, error: 'id_usuario no es válido.' });
  }

  if (
    horas_requeridas !== undefined &&
    ((typeof horas_requeridas !== 'number' && typeof horas_requeridas !== 'string') ||
      (typeof horas_requeridas === 'string' && horas_requeridas.trim() === '') ||
      !Number.isInteger(horas) ||
      horas < 0)
  ) {
    return res.status(400).json({
      ok: false,
      error: 'horas_requeridas debe ser un entero mayor o igual a 0.'
    });
  }

  if (!file && !link) {
    return res.status(400).json({
      ok: false,
      error: 'Adjunta un PDF o proporciona un enlace para la actividad.'
    });
  }

  if (!esEnlaceValido(link)) {
    return res.status(400).json({
      ok: false,
      error: 'enlace debe ser una URL válida que comience con http:// o https://.'
    });
  }

  if (file && !esPdfValido(file)) {
    return res.status(400).json({
      ok: false,
      error: 'El archivo debe ser un PDF válido.'
    });
  }

  const objectKey = file ? `actividades/${randomUUID()}.pdf` : null;

  if (file) {
    try {
      await uploadActivityPdf(objectKey, file.buffer);
    } catch (error) {
      return res.status(502).json({
        ok: false,
        error: `No se pudo guardar el PDF en MinIO: ${error.message}`
      });
    }
  }

  try {
    const nuevaActividad = await ActividadAdmin.create({
      titulo_actividad: nombre,
      pdf_actividad_key: objectKey,
      id_usuario: adminId,
      horas_requeridas: horas,
      enlace: link || null
    });

    return res.status(201).json({ ok: true, data: nuevaActividad });
  } catch (error) {
    if (objectKey) {
      try {
        await deleteActivityPdf(objectKey);
      } catch (cleanupError) {
        console.error('No se pudo limpiar el PDF de actividad tras fallar el registro:', cleanupError);
      }
    }

    return res.status(500).json({ ok: false, error: error.message });
  }
};

const actualizarActividad = async (req, res) => {
  const actividadId = Number(req.params.id_actividad);
  if (!Number.isInteger(actividadId) || actividadId < 1) {
    return res.status(400).json({ ok: false, error: 'id_actividad no es válido.' });
  }

  let actividad;
  try {
    actividad = await ActividadAdmin.findByPk(actividadId);
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
  if (!actividad) {
    return res.status(404).json({
      ok: false,
      error: 'No se encontró la actividad que quieres modificar.'
    });
  }

  const {
    titulo_actividad,
    horas_requeridas,
    enlace
  } = req.body || {};
  const nombre = typeof titulo_actividad === 'string' ? titulo_actividad.trim() : '';
  const horas = Number(horas_requeridas);
  const link = typeof enlace === 'string' ? enlace.trim() : '';
  const file = req.file;

  if (!nombre || nombre.length > 150) {
    return res.status(400).json({
      ok: false,
      error: 'titulo_actividad es obligatorio y no debe superar 150 caracteres.'
    });
  }

  if (
    horas_requeridas === undefined ||
    (typeof horas_requeridas !== 'number' && typeof horas_requeridas !== 'string') ||
    (typeof horas_requeridas === 'string' && horas_requeridas.trim() === '') ||
    !Number.isInteger(horas) ||
    horas < 0
  ) {
    return res.status(400).json({
      ok: false,
      error: 'horas_requeridas debe ser un entero mayor o igual a 0.'
    });
  }

  if (!esEnlaceValido(link)) {
    return res.status(400).json({
      ok: false,
      error: 'enlace debe ser una URL válida que comience con http:// o https://.'
    });
  }

  if (file && !esPdfValido(file)) {
    return res.status(400).json({
      ok: false,
      error: 'El archivo debe ser un PDF válido.'
    });
  }

  const oldObjectKey = actividad.pdf_actividad_key;
  const newObjectKey = file ? `actividades/${randomUUID()}.pdf` : oldObjectKey;
  if (!newObjectKey && !link) {
    return res.status(400).json({
      ok: false,
      error: 'La actividad debe conservar un PDF o un enlace.'
    });
  }

  if (file) {
    try {
      await uploadActivityPdf(newObjectKey, file.buffer);
    } catch (error) {
      return res.status(502).json({
        ok: false,
        error: `No se pudo guardar el nuevo PDF en MinIO: ${error.message}`
      });
    }
  }

  actividad.titulo_actividad = nombre;
  actividad.horas_requeridas = horas;
  actividad.enlace = link || null;
  actividad.pdf_actividad_key = newObjectKey;

  try {
    await actividad.save();
  } catch (error) {
    if (file) {
      try {
        await deleteActivityPdf(newObjectKey);
      } catch (cleanupError) {
        console.error('No se pudo limpiar el nuevo PDF tras fallar la modificación:', cleanupError);
      }
    }

    return res.status(500).json({ ok: false, error: error.message });
  }

  if (file && oldObjectKey) {
    try {
      await deleteActivityPdf(oldObjectKey);
    } catch (error) {
      console.error('No se pudo eliminar el PDF anterior de MinIO:', error);
    }
  }

  return res.json({ ok: true, data: actividad });
};

// Listar todas las actividades del catálogo
const obtenerActividades = async (req, res) => {
  try {
    const actividades = await ActividadAdmin.findAll({
      include: [{ model: Administrador, as: 'creador', attributes: ['id_usuario', 'nombre', 'apellido'] }],
      order: [['id_actividad', 'ASC']]
    });
    res.json({ ok: true, data: actividades });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

const obtenerPdfActividad = async (req, res) => {
  const actividadId = Number(req.params.id_actividad);

  if (!Number.isInteger(actividadId) || actividadId < 1) {
    return res.status(400).json({ ok: false, error: 'id_actividad no es válido.' });
  }

  try {
    const actividad = await ActividadAdmin.findByPk(actividadId);
    if (!actividad || !actividad.pdf_actividad_key) {
      return res.status(404).json({
        ok: false,
        error: 'No se encontró el PDF de esta actividad.'
      });
    }

    const objectKey = actividad.pdf_actividad_key;
    if (!objectKey.startsWith('actividades/') || !objectKey.endsWith('.pdf')) {
      return res.status(404).json({
        ok: false,
        error: 'La referencia del PDF no es válida.'
      });
    }

    let object;
    try {
      object = await downloadActivityPdf(objectKey);
    } catch (error) {
      if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
        return res.status(404).json({
          ok: false,
          error: 'No se encontró el PDF en MinIO.'
        });
      }

      return res.status(502).json({
        ok: false,
        error: `No se pudo recuperar el PDF de MinIO: ${error.message}`
      });
    }

    if (!object.Body) {
      return res.status(502).json({
        ok: false,
        error: 'MinIO devolvió el PDF sin contenido.'
      });
    }

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="actividad-${actividadId}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });

    try {
      await pipeline(object.Body, res);
    } catch (error) {
      console.error('No se pudo transmitir el PDF de actividad desde MinIO:', error);
      if (!res.destroyed) {
        res.destroy(error);
      }
    }
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
};

module.exports = {
  cargarPdfActividad,
  crearActividad,
  actualizarActividad,
  obtenerActividades,
  obtenerPdfActividad
};