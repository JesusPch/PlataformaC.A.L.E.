# plataforma-cale

Sistema de control de horas del CALE (UAS Culiacán). Aquí va todo el proyecto: `Backend`,
`Frontend` y `Android`. Cada carpeta tiene su documentación.

## Cómo trabajamos

Usamos GitFlow. Después de clonar:

    git branch main origin/main
    git flow init -d

Cada cambio va en su propia feature desde develop:

    git flow feature start nombre-del-cambio

Nada se sube directo a main.

## Entorno local con PostgreSQL y MinIO

Se requiere Docker Engine y Docker Compose. Este entorno ejecuta PostgreSQL y MinIO en contenedores con volúmenes persistentes locales; no modifica ni utiliza el servicio PostgreSQL instalado en el host. PostgreSQL se publica en el puerto `5433` para evitar conflictos con una instalación local que normalmente usa `5432`.

1. Si aún no existen los archivos locales de entorno, copiar los ejemplos:

       cp .env.example .env
       cp Backend/.env.example Backend/.env

   Si ya existe alguno de esos archivos, no lo sobrescribas: conserva tus valores y ajusta solo las variables necesarias. Las credenciales incluidas son únicamente para desarrollo local; no usar fuera de una máquina de desarrollo.

2. Desde la raíz del proyecto, iniciar los servicios:

       docker compose up -d

   Compose inicia PostgreSQL y MinIO, conserva sus datos en volúmenes Docker e inicializa los buckets `pdf-registro`, `entregas-alumnos` y `actividades-admin`.
   Si ya tienes un MinIO iniciado por separado en los puertos `9000` o `9004`, detén ese contenedor antes de iniciar Compose o cambia `MINIO_API_PORT`/`MINIO_CONSOLE_PORT` en el `.env` de la raíz y `MINIO_PORT` en `Backend/.env`. Compose crea su propio volumen `minio_data`; no importa automáticamente los archivos del contenedor anterior.

### Actualizar el proyecto para obtener los buckets nuevos

Después de traer los cambios más recientes del repositorio, desde la raíz ejecuta:

       git pull
       docker compose up -d

Compose crea automáticamente los buckets `pdf-registro`, `entregas-alumnos` y `actividades-admin`. Los buckets existentes y sus archivos se conservan; no es necesario borrar volúmenes ni ejecutar `docker compose down -v`. La consola de MinIO está en `http://localhost:9004`.

### Reiniciar la base local desde cero (opcional)

Para que Sequelize genere las tablas con los modelos actualizados, inicia la base desde cero. Desde la raíz del repositorio, ejecuta:

       cd "/home/pacheco/Escritorio/proyecto cale/PlataformaC.A.L.E."
       docker compose down -v
       docker compose up -d

   Cada integrante debe ajustar la ruta `cd` a la ubicación donde clonó el proyecto. **`docker compose down -v` borra permanentemente los datos locales de PostgreSQL y MinIO**, incluidos alumnos, actividades y PDFs. No lo ejecutes si necesitas conservarlos. Después de `up -d`, espera a que PostgreSQL aparezca como `healthy` en `docker compose ps` y luego inicia el backend. Con `DB_SYNC=true` se crearán las tablas según los modelos. Un `docker compose up -d` normal conserva la base existente; `DB_SYNC` no agrega columnas a tablas ya creadas.

3. Iniciar el backend:

       cd Backend
       npm install
       npm start

   `DB_SYNC=true` hace que Sequelize cree las tablas modeladas que falten en la base `servicio`. No agrega columnas a tablas ya existentes, no carga datos de prueba ni crea funciones o triggers no definidos en los modelos.

4. En otra terminal, iniciar el frontend:

       cd Frontend/frontend-cale
       npm install
       npm run dev

   MinIO queda disponible en `http://localhost:9000` y su consola en `http://localhost:9004`. El backend, ejecutado desde el host, se conecta a PostgreSQL por `127.0.0.1:5433` y a MinIO por `127.0.0.1:9000`.

Cada integrante tendrá sus propios datos persistidos en sus volúmenes locales; Compose no comparte automáticamente la base de datos ni los archivos entre computadoras. `docker compose down` detiene los servicios sin borrar sus datos. No usar `docker compose down -v` salvo que se quiera borrar intencionalmente toda la información local.
