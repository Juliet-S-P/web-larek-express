import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';

type RequestWithFile = Request & {
  file?: Express.Multer.File;
};

const tempDir = process.env.UPLOAD_PATH_TEMP || 'public/temp';
const imagesDir = process.env.UPLOAD_PATH || 'public/images';

const tempPath = path.resolve(process.cwd(), tempDir);
const imagesPath = path.resolve(process.cwd(), imagesDir);

export const uploadFile = async (
  req: RequestWithFile,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.file) {
      return next(new Error('Файл не передан'));
    }

    if (!fs.existsSync(imagesPath)) {
      fs.mkdirSync(imagesPath, { recursive: true });
    }

    const tempFilePath = path.join(tempPath, req.file.filename);

    const fileExt = path.extname(req.file.originalname);
    const finalName = `${Date.now()}-${req.file.filename}${fileExt}`;

    const finalFilePath = path.join(imagesPath, finalName);

    fs.renameSync(tempFilePath, finalFilePath);

    return res.status(201).send({
      fileName: `/images/${finalName}`,
      originalName: req.file.originalname,
    });
  } catch (err) {
    next(err);
  }
};