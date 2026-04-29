import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs/promises';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

type RequestWithFile = Request & {
  // eslint-disable-next-line no-undef
  file?: Express.Multer.File;
};

const tempDir = process.env.UPLOAD_PATH_TEMP || 'public/temp';
const imagesDir = process.env.UPLOAD_PATH || 'public/images';

const tempPath = path.resolve(process.cwd(), tempDir);
const imagesPath = path.resolve(process.cwd(), imagesDir);

const uploadFile = async (
  req: RequestWithFile,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      return next(new AppError('Файл не передан', HTTP_STATUS.BAD_REQUEST));
    }

    await fs.mkdir(imagesPath, { recursive: true });

    const tempFilePath = path.join(tempPath, req.file.filename);

    const fileExt = path.extname(req.file.originalname);

    const baseName = path.basename(req.file.filename, fileExt);

    const finalName = `${Date.now()}-${baseName}${fileExt}`;

    const finalFilePath = path.join(imagesPath, finalName);

    await fs.rename(tempFilePath, finalFilePath);

    return res.status(HTTP_STATUS.CREATED).send({
      fileName: `/images/${finalName}`,
      originalName: req.file.originalname,
    });
  } catch (err) {
    return next(err);
  }
};
export default uploadFile;
