const sharp = require('sharp');
const cloudinary = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uploadBuffer = (buffer, folder) => new Promise((resolve, reject) => {
  cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (err, r) => (err ? reject(err) : resolve(r.secure_url)))
    .end(buffer);
});

// Compress original (max 1600px, webp) and generate a 400px thumbnail
exports.processAndUpload = async (files = []) => Promise.all(files.map(async (f) => {
  const full = await sharp(f.buffer).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const thumb = await sharp(f.buffer).rotate().resize(400, 300, { fit: 'cover' }).webp({ quality: 70 }).toBuffer();
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    const id = crypto.randomBytes(12).toString('hex');
    const fullName = `${id}.webp`;
    const thumbName = `${id}-thumb.webp`;
    fs.writeFileSync(path.join(uploadDir, fullName), full);
    fs.writeFileSync(path.join(uploadDir, thumbName), thumb);
    const origin = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`;
    return { url: `${origin}/uploads/${fullName}`, thumbUrl: `${origin}/uploads/${thumbName}` };
  }
  const [url, thumbUrl] = await Promise.all([uploadBuffer(full, 'properties'), uploadBuffer(thumb, 'properties/thumbs')]);
  return { url, thumbUrl };
}));
