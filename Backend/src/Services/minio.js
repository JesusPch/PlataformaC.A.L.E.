const {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client
} = require('@aws-sdk/client-s3');

let client;

function getClient() {
  if (client) {
    return client;
  }

  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;

  if (!accessKey || !secretKey) {
    throw new Error('Configura MINIO_ACCESS_KEY y MINIO_SECRET_KEY en Backend/.env.');
  }

  const port = Number(process.env.MINIO_PORT || 9000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('MINIO_PORT debe ser un puerto válido.');
  }

  const useSSL = process.env.MINIO_USE_SSL === 'true';
  const protocol = useSSL ? 'https' : 'http';

  client = new S3Client({
    region: process.env.MINIO_REGION || 'us-east-1',
    endpoint: `${protocol}://${process.env.MINIO_ENDPOINT || 'localhost'}:${port}`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: accessKey,
      secretAccessKey: secretKey
    }
  });

  return client;
}

async function uploadPdfToBucket(bucketName, objectKey, buffer) {
  const s3Client = getClient();
  await s3Client.send(new HeadBucketCommand({ Bucket: bucketName }));
  await s3Client.send(new PutObjectCommand({
    Bucket: bucketName,
    Key: objectKey,
    Body: buffer,
    ContentType: 'application/pdf'
  }));
}

async function uploadPdf(objectKey, buffer) {
  const bucketName = process.env.MINIO_BUCKET || 'pdf-registro';
  return uploadPdfToBucket(bucketName, objectKey, buffer);
}

async function uploadActivityPdf(objectKey, buffer) {
  return uploadPdfToBucket('actividades-admin', objectKey, buffer);
}

async function deleteActivityPdf(objectKey) {
  return getClient().send(new DeleteObjectCommand({
    Bucket: 'actividades-admin',
    Key: objectKey
  }));
}

async function downloadPdf(objectKey) {
  const bucketName = process.env.MINIO_BUCKET || 'pdf-registro';
  return getClient().send(new GetObjectCommand({
    Bucket: bucketName,
    Key: objectKey
  }));
}

async function downloadActivityPdf(objectKey) {
  return getClient().send(new GetObjectCommand({
    Bucket: 'actividades-admin',
    Key: objectKey
  }));
}

async function objectExists(objectKey) {
  const bucketName = process.env.MINIO_EVIDENCE_BUCKET || 'entregas-alumnos';
  await getClient().send(new HeadObjectCommand({
    Bucket: bucketName,
    Key: objectKey
  }));
  return true;
}

module.exports = {
  uploadPdf,
  uploadActivityPdf,
  deleteActivityPdf,
  downloadPdf,
  downloadActivityPdf,
  objectExists
};
