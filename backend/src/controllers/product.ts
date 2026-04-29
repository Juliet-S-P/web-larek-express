import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import Product from '../models/product';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

const DEFAULT_PRODUCTS_LIMIT = 20;
const MAX_PRODUCTS_LIMIT = 100;

export const getProducts = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      limit,
      page,
    } = _req.query;

    const parsedLimit = Number(limit) || DEFAULT_PRODUCTS_LIMIT;
    const parsedPage = Number(page) || 1;

    const safeLimit = Math.min(
      parsedLimit,
      MAX_PRODUCTS_LIMIT,
    );

    const safePage = parsedPage > 0
      ? parsedPage
      : 1;

    const skip = (safePage - 1) * safeLimit;

    const products = await Product.find({})
      .limit(safeLimit)
      .skip(skip);

    const total = await Product.countDocuments();

    return res.send({
      items: products,
      total,
      page: safePage,
      limit: safeLimit,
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
    const {
      title,
      description,
      price,
      category,
      image,
    } = req.body;

    if (
      !title
      || !description
      || !price
      || !category
    ) {
      return next(
        new AppError(
          'Некорректные данные товара',
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
    }

    const product = await Product.create({
      title,
      description,
      price,
      category,
      image,
    });

    return res
      .status(HTTP_STATUS.CREATED)
      .send({
        item: product,
      });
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
      return next(
        new AppError(
          'Некорректный id',
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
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
      return next(
        new AppError(
          'Товар не найден',
          HTTP_STATUS.NOT_FOUND,
        ),
      );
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
      return next(
        new AppError(
          'Некорректный id',
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
    }

    const deleted = await Product.findByIdAndDelete(
      productId,
    );

    if (!deleted) {
      return next(
        new AppError(
          'Товар не найден',
          HTTP_STATUS.NOT_FOUND,
        ),
      );
    }

    if (deleted.image?.fileName) {
      const filePath = path.resolve(
        process.cwd(),
        process.env.UPLOAD_PATH!,
        deleted.image.fileName.replace(
          '/images/',
          '',
        ),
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
