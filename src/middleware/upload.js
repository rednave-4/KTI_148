const multer = require('multer');
const path = require('path');
const fs = require('fs');

const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const posterDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../public/uploads/posters');
const locationDir = path.resolve(__dirname, '../../public/uploads/locations');

if (!useBlob) {
  fs.mkdirSync(posterDir, { recursive: true });
  fs.mkdirSync(locationDir, { recursive: true });
}

const storage = useBlob
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(req, file, cb) {
        cb(null, file.fieldname === 'photo' ? locationDir : posterDir);
      },
      filename(req, file, cb) {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, file.fieldname + '-' + unique + ext);
      }
    });

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 4 * 1024 * 1024 } // 4 MB, aman di bawah limit Vercel 4.5 MB
});

module.exports = upload;