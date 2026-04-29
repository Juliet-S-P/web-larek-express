import { Request, Response, NextFunction } from 'express';
import { faker } from '@faker-js/faker';
import Product, { IProduct } from '../models/product';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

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
      return next(new AppError('Список товаров пуст', HTTP_STATUS.BAD_REQUEST));
    }

    const products = await Product.find({
      _id: { $in: items },
    }).lean<IProduct[]>();

    if (products.length !== items.length) {
      return next(new AppError('Некоторые товары не найдены', HTTP_STATUS.NOT_FOUND));
    }

    if (products.some((product) => product.price === null || product.price === undefined)) {
      return next(
        new AppError(
          'Товар без цены нельзя купить',
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
    }

    const calculatedTotal = products.reduce(
      (sum, product) => sum + Number(product.price),
      0,
    );

    if (calculatedTotal !== total) {
      return next(new AppError('Некорректная сумма заказа', HTTP_STATUS.BAD_REQUEST));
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
