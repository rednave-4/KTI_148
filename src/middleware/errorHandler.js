const multer = require('multer');

function errorHandler(err, req, res, next) {
  console.error('[Error]', err.stack || err.message);

  if (err instanceof multer.MulterError) {
    let message = `Error upload file: ${err.message}`;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Ukuran file terlalu besar! Maksimal 4 MB (atau sesuai batas server).';
    }
    return res.status(400).json({ success: false, message });
  }

  if (err.message && err.message.includes('Format file tidak didukung')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  return res.status(500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan pada server.'
  });
}

module.exports = errorHandler;