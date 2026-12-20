const path = require('path');

async function saveUploadedFile(file, folder) {
  if (!file) return null;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = require('@vercel/blob');
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const key = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const blob = await put(key, file.buffer, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN,
      contentType: file.mimetype
    });
    return blob.url;
  }

  // Lokal (diskStorage)
  return `/uploads/${folder}/${file.filename}`;
}

module.exports = { saveUploadedFile };