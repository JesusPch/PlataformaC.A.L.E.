# Especificación de Cambio de Esquema: `actividad_alumnos` (`ActividadAlumno`)

## Objetivo
Actualizar la estructura de la tabla `actividad_alumnos` en PostgreSQL y su correspondiente modelo/controlador en el Backend (Node.js + Sequelize) para gestionar las entregas de los alumnos con referencia directa a MinIO, estados de revisión detallados, control de horas acumuladas y motivos de rechazo.

## 1. Nuevo Esquema SQL (PostgreSQL)

Reemplazar la definición anterior de `actividad_alumnos` por la siguiente estructura:

```sql
DROP TABLE IF EXISTS Actividad_alumnos CASCADE;

CREATE TABLE Actividad_alumnos (
    id_evidencia SERIAL PRIMARY KEY,
    id_alumno INT NOT NULL,
    id_actividad INT NOT NULL,
    referencia_minio TEXT, -- Clave/ruta del PDF de la actividad completada en MinIO
    estado_revision VARCHAR(30) DEFAULT 'sin entregar'
        CHECK (estado_revision IN ('sin entregar', 'Pendiente', 'autorizado', 'rechazado')),
    horas_relacion NUMERIC(5,2) DEFAULT 0, -- Tiempo sumado de inicio a entrega (en horas)
    mensaje_rechazo TEXT, -- Motivo en caso de rechazo por el administrador
    fecha_entrega TIMESTAMP, -- Fecha en que el alumno sube el PDF
    fecha_evaluacion TIMESTAMP, -- Fecha en que el administrador evalúa la entrega

    CONSTRAINT uq_alumno_actividad UNIQUE (id_alumno, id_actividad),
    CONSTRAINT fk_actividad_alumnos_alumno 
        FOREIGN KEY (id_alumno) 
        REFERENCES Alumnos(id_alumno) 
        ON DELETE CASCADE 
        ON UPDATE CASCADE,
    CONSTRAINT fk_actividad_alumnos_actividad 
        FOREIGN KEY (id_actividad) 
        REFERENCES Actividad_admin(id_actividad) 
        ON DELETE CASCADE 
        ON UPDATE CASCADE
);

CREATE INDEX idx_actividad_alumnos_lookup ON Actividad_alumnos (id_alumno, id_actividad);
CREATE INDEX idx_actividad_alumnos_estado ON Actividad_alumnos (estado_revision);
```

### Mapeo de Campos (Anterior -> Nuevo)
* `object_key` -> `referencia_minio`
* `estado` -> `estado_revision` (Valores: `'sin entregar'`, `'Pendiente'`, `'autorizado'`, `'rechazado'`)
* `comentario` -> `mensaje_rechazo`
* `fecha` -> `fecha_entrega`
* *(Nuevo)* `horas_relacion` (`NUMERIC(5,2)`, default `0`)
* *(Se eliminan)* `bucket_name`, `mime_type`, `file_size_bytes` (manejados a nivel de configuración de MinIO)

## 2. Nuevo Modelo Sequelize (`Backend/src/Models/ActividadAlumno.js`)

```javascript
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
  referencia_minio: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  estado_revision: {
    type: DataTypes.STRING(30),
    defaultValue: 'sin entregar'
  },
  horas_relacion: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0
  },
  mensaje_rechazo: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  fecha_entrega: {
    type: DataTypes.DATE,
    allowNull: true
  },
  fecha_evaluacion: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'actividad_alumnos',
  timestamps: false
});

module.exports = ActividadAlumno;
```

## 3. Instrucciones de Refactorización para el Proyecto

Al aplicar este cambio en el código existente, revisar y actualizar los siguientes puntos:

1. **Modelo (`Backend/src/Models/ActividadAlumno.js`)**: Sustituir las propiedades por la nueva definición. Mantener intactas las asociaciones en `Backend/src/Models/index.js` (`id_alumno` e `id_actividad`).
2. **Controlador de Entregas (`Backend/src/Controllers/actividadAlumno.controller.js`)**:
   * En `entregarEvidencia`: Recibir `referencia_minio`, actualizar `estado_revision = 'Pendiente'`, establecer `fecha_entrega = new Date()` y limpiar `mensaje_rechazo = null`.
   * En `evaluarEntrega`: Recibir `estado_revision` (`'autorizado'` o `'rechazado'`), guardar `mensaje_rechazo` cuando sea rechazado, actualizar `horas_relacion` si se envía y registrar `fecha_evaluacion = new Date()`.
3. **Controlador de Alumnos (`Backend/src/Controllers/alumno.controller.js`) y Triggers SQL**:
   * En `crearAlumno` (donde se generan las asignaciones iniciales en transacción) o en el trigger de PostgreSQL `generar_actividades_alumno_autorizado()`, reemplazar el campo `estado` por `estado_revision` con valor inicial `'sin entregar'`.
4. **Integración con MinIO**:
   * Validar con `statObject` que `referencia_minio` exista en el bucket antes de confirmar la entrega en `entregarEvidencia`.