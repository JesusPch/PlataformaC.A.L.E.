const { Administrador, Alumno } = require('../Models');

const iniciarSesion = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ ok: false, error: 'Ruta no disponible.' });
  }

  const { tipo, no_empleado, numero_cuenta, contraseña } = req.body || {};
  if (
    (tipo !== 'administrador' && tipo !== 'alumno') ||
    typeof contraseña !== 'string' ||
    contraseña.length === 0
  ) {
    return res.status(400).json({ ok: false, error: 'Completa tus credenciales.' });
  }

  try {
    if (tipo === 'alumno') {
      if (typeof numero_cuenta !== 'string' || numero_cuenta.trim() === '') {
        return res.status(400).json({ ok: false, error: 'Completa tus credenciales.' });
      }

      const alumno = await Alumno.findOne({
        where: { numero_cuenta: numero_cuenta.trim() }
      });

      if (!alumno || alumno.contraseña !== contraseña) {
        return res.status(401).json({ ok: false, error: 'Credenciales incorrectas.' });
      }

      if (alumno.estado !== 'autorizado') {
        const motivo = typeof alumno.motivo_rechazo === 'string'
          ? alumno.motivo_rechazo.trim()
          : '';
        if (motivo) {
          return res.status(403).json({
            ok: false,
            error: 'Tu comprobante no fue aceptado.',
            motivo_rechazo: motivo
          });
        }

        const error = alumno.estado === 'no autorizado'
          ? 'Tu solicitud aún no ha sido autorizada.'
          : alumno.estado === 'rechazado'
            ? 'Tu solicitud fue rechazada. Contacta a la administración para más información.'
            : 'Tu cuenta no tiene acceso activo a las actividades.';
        return res.status(403).json({ ok: false, error });
      }

      return res.json({
        ok: true,
        data: {
          id_alumno: alumno.id_alumno,
          numero_cuenta: alumno.numero_cuenta,
          nombre: alumno.nombre,
          apellido: alumno.apellido,
          estado: alumno.estado
        }
      });
    }

    if (typeof no_empleado !== 'string' || no_empleado.trim() === '') {
      return res.status(400).json({ ok: false, error: 'Completa tus credenciales.' });
    }

    const admin = await Administrador.findOne({
      where: { no_empleado: no_empleado.trim() }
    });

    if (!admin || admin.contraseña !== contraseña) {
      return res.status(401).json({ ok: false, error: 'Credenciales incorrectas.' });
    }

    return res.json({
      ok: true,
      data: {
        id_usuario: admin.id_usuario,
        no_empleado: admin.no_empleado,
        nombre: admin.nombre,
        apellido: admin.apellido,
        rol: admin.rol
      }
    });
  } catch (error) {
    console.error('Error al validar el inicio de sesión:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo validar el acceso.' });
  }
};

module.exports = { iniciarSesion };
