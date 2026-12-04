const multer = require('multer');

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, callback) => (
    file.mimetype.startsWith('image/')
      ? callback(null, true)
      : callback(new Error('Only image files are allowed'))
  ),
});
