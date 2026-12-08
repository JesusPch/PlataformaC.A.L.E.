const { Alumno, ActividadAlumno, ActividadAdmin } = require('../Models');
const { objectExists } = require('../Services/minio');

// Obtener las entregas/actividades asignadas a un alumno
const obtenerEntregasPorAlumno = async (req, res) => {
  try {
    const { id_alumno } = req.params;
    const alumno = await Alumno.findByPk(id_alumno);

    if (!alumno) {
      return res.status(404).json({ ok: false, message: 'Alumno no encontrado' });
    }

    if (alumno.estado !== 'autorizado') {
      return res.status(403).json({
        ok: false,
        message: 'El alumno no está autorizado para acceder a sus actividades'
      });
    }

    const entregas = await ActividadAlumno.findAll({
      where: { id_alumno },
      include: [{ model: ActividadAdmin, as: 'actividad_info' }]
    });
    res.json({ ok: true, data: entregas });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

// Registrar/Actualizar evidencia subida a MinIO por el alumno
const entregarEvidencia = async (req, res) => {
  try {
    const { id_evidencia } = req.params;
    const { referencia_minio } = req.body;

    if (!referencia_minio || typeof referencia_minio !== 'string' || !referencia_minio.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'referencia_minio es requerida'
      });
    }

    const entrega = await ActividadAlumno.findByPk(id_evidencia);
    if (!entrega) {
      return res.status(404).json({ ok: false, message: 'Registro de entrega no encontrado' });
    }

    const alumno = await Alumno.findByPk(entrega.id_alumno);
    if (!alumno || alumno.estado !== 'autorizado') {
      return res.status(403).json({
        ok: false,
        message: 'El alumno no está autorizado para entregar evidencias'
      });
    }

    try {
      await objectExists(referencia_minio.trim());
    } catch (error) {
      if (error.name === 'NotFound' || error.name === 'NoSuchKey' ||
        error.$metadata?.httpStatusCode === 404) {
        return res.status(404).json({
          ok: false,
          message: 'El objeto de evidencias no existe en MinIO'
        });
      }
      throw error;
    }

    entrega.referencia_minio = referencia_minio.trim();
    entrega.estado_revision = 'Pendiente';
    entrega.fecha_entrega = new Date();
    entrega.mensaje_rechazo = null;

    await entrega.save();
    res.json({ ok: true, message: 'Evidencia registrada con éxito', data: entrega });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

// Evaluar entrega (Aprobar o Rechazar por el Administrador)
const evaluarEntrega = async (req, res) => {
  try {
    const { id_evidencia } = req.params;
    const { estado_revision, mensaje_rechazo, horas_relacion } = req.body;

    if (!['autorizado', 'rechazado'].includes(estado_revision)) {
      return res.status(400).json({
        ok: false,
        message: "estado_revision debe ser 'autorizado' o 'rechazado'"
      });
    }

    if (mensaje_rechazo !== undefined && typeof mensaje_rechazo !== 'string') {
      return res.status(400).json({
        ok: false,
        message: 'mensaje_rechazo debe ser texto'
      });
    }

    if (horas_relacion !== undefined &&
      (!Number.isFinite(Number(horas_relacion)) ||
        Number(horas_relacion) < 0 ||
        Number(horas_relacion) > 999.99)) {
      return res.status(400).json({
        ok: false,
        message: 'horas_relacion debe ser un número entre 0 y 999.99'
      });
    }

    const entrega = await ActividadAlumno.findByPk(id_evidencia);
    if (!entrega) {
      return res.status(404).json({ ok: false, message: 'Registro de entrega no encontrado' });
    }

    entrega.estado_revision = estado_revision;
    entrega.mensaje_rechazo = estado_revision === 'rechazado' && mensaje_rechazo?.trim()
      ? mensaje_rechazo.trim()
      : null;
    if (horas_relacion !== undefined) {
      entrega.horas_relacion = Number(horas_relacion);
    }
    entrega.fecha_evaluacion = new Date();

    await entrega.save();
    res.json({ ok: true, message: `Actividad ${estado_revision}`, data: entrega });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

module.exports = {
  obtenerEntregasPorAlumno,
  entregarEvidencia,
  evaluarEntrega
};