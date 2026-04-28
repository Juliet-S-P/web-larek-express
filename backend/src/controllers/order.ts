import { Request, Response, NextFunction } from 'express';
import { faker } from '@faker-js/faker';
import Product, { IProduct } from '../models/product';
import AppError from '../utils/AppError';

export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      items, total,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(new AppError('Список товаров пуст', 400));
    }

    const products = await Product.find({
      _id: { $in: items },
    }).lean<IProduct[]>();

    if (products.length !== items.length) {
      return next(new AppError('Некоторые товары не найдены', 404));
    }

    if (products.some((p) => p.price === null)) {
      return next(new AppError('Товар без цены нельзя купить', 400));
    }

    const calculatedTotal = products.reduce(
      (sum, p) => sum + (p.price ?? 0),
      0,
    );

    if (calculatedTotal !== total) {
      return next(new AppError('Некорректная сумма заказа', 400));
    }

    return res.send({
      id: faker.string.uuid(),
      total: calculatedTotal,
    });
  } catch (error) {
    return next(error);
  }
};
export default createOrder;
