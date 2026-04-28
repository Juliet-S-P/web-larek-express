import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import Product from '../models/product';
import AppError from '../utils/AppError';

export const getProducts = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const products = await Product.find({});

    return res.send({
      items: products,
      total: products.length,
    });
  } catch (err) {
    return next(err);
  }
};

export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const product = await Product.create(req.body);

    return res.status(201).send({ item: product });
  } catch (err) {
    return next(err);
  }
};

export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return next(new AppError('Некорректный id', 400));
    }

    const updated = await Product.findByIdAndUpdate(
      productId,
      req.body,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updated) {
      return next(new AppError('Товар не найден', 404));
    }

    return res.send(updated);
  } catch (err) {
    return next(err);
  }
};

export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return next(new AppError('Некорректный id', 400));
    }

    const deleted = await Product.findByIdAndDelete(productId);

    if (!deleted) {
      return next(new AppError('Товар не найден', 404));
    }

    if (deleted.image?.fileName) {
      const filePath = path.resolve(
        process.cwd(),
        process.env.UPLOAD_PATH!,
        deleted.image.fileName.replace('/images/', ''),
      );

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    return res.send(deleted);
  } catch (err) {
    return next(err);
  }
};
