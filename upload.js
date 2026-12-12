const path = require('path');
const fs = require('fs');
const multer = require('multer');

function createUploader(subFolder, prefix) {
  const destDir = path.join(__dirname, '..', '..', 'uploads', subFolder);
  fs.mkdirSync(destDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '.png').toLowerCase();
      const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.png';
      cb(null, `${prefix}-${Date.now()}${safeExt}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WEBP image files are allowed.'));
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 },
  });
}

module.exports = {
  qrUpload: createUploader('qr', 'payment-qr'),
  menuUpload: createUploader('menu', 'dish'),
};
