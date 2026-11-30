const { Administrador } = require('../Models');

const iniciarSesionAdmin = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ ok: false, error: 'Ruta no disponible.' });
  }

  const { tipo, no_empleado, contraseña } = req.body || {};
  if (
    tipo !== 'administrador' ||
    typeof no_empleado !== 'string' ||
    no_empleado.trim() === '' ||
    typeof contraseña !== 'string' ||
    contraseña.length === 0
  ) {
    return res.status(400).json({ ok: false, error: 'Completa tus credenciales.' });
  }

  try {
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
    console.error('Error al validar el inicio de sesión de administrador:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo validar el acceso.' });
  }
};

module.exports = { iniciarSesionAdmin };
