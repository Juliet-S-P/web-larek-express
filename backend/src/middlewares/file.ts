import multer from 'multer';
import path from 'path';
import fs from 'fs';

const tempDir = process.env.UPLOAD_PATH_TEMP || 'public/temp';

const tempPath = path.resolve(process.cwd(), tempDir);

if (!fs.existsSync(tempPath)) {
  fs.mkdirSync(tempPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    cb(null, tempPath);
  },

  filename: (_, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const allowedTypes = [
  'image/png',
  'image/jpg',
  'image/jpeg',
  'image/gif',
  'image/svg+xml',
];

export default multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (_, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      cb(new Error('Only image files allowed'));
      return;
    }

    cb(null, true);
  },
});
