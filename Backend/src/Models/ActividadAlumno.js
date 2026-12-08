const { DataTypes } = require('sequelize');
const sequelize = require('../DataBase/database');

const ActividadAlumno = sequelize.define('ActividadAlumno', {
  id_evidencia: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  id_alumno: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  id_actividad: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  referencia_minio: DataTypes.TEXT,
  estado_revision: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'sin entregar',
    validate: {
      isIn: [['sin entregar', 'Pendiente', 'autorizado', 'rechazado']]
    }
  },
  horas_relacion: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 999.99
    }
  },
  mensaje_rechazo: DataTypes.TEXT,
  fecha_entrega: DataTypes.DATE,
  fecha_evaluacion: DataTypes.DATE
}, {
  tableName: 'actividad_alumnos',
  timestamps: false,
  indexes: [
    {
      name: 'uq_actividad_alumnos_alumno_actividad',
      unique: true,
      fields: ['id_alumno', 'id_actividad']
    },
    {
      name: 'idx_actividad_alumnos_estado',
      fields: ['estado_revision']
    }
  ]
});

module.exports = ActividadAlumno;