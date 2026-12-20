const multer = require('multer');
const path = require('path');
const fs = require('fs');
const posterDir = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.resolve(__dirname, '../../public/uploads/posters');
const locationDir = path.resolve(__dirname, '../../public/uploads/locations');

fs.mkdirSync(posterDir, { recursive: true });
fs.mkdirSync(locationDir, { recursive: true });

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        if (file.fieldname === 'photo')cb(null, locationDir);
        else cb(null, posterDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.'), false);
};

const upload = multer({storage: storage, fileFilter: fileFilter, limits: { fileSize: 15 * 1024 * 1024 }});

module.exports = upload;