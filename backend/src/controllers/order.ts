import { Request, Response, NextFunction } from 'express';
import Product from '../models/product';
import { AppError } from '../utils/AppError';
import { faker } from '@faker-js/faker';

export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { items, total, payment, email, phone, address } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Список товаров пуст', 400);
    }

    if (!payment || !['card', 'online'].includes(payment)) {
      throw new AppError('Некорректный способ оплаты', 400);
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email)) {
      throw new AppError('Некорректный email', 400);
    }

    if (!phone || typeof phone !== 'string') {
      throw new AppError('Некорректный телефон', 400);
    }

    if (!address || typeof address !== 'string') {
      throw new AppError('Некорректный адрес', 400);
    }

    const products = await Product.find({ _id: { $in: items } });

    if (products.length !== items.length) {
      throw new AppError('Некоторые товары не найдены', 400);
    }

    if (products.some((p) => p.price === null)) {
      throw new AppError('Товар без цены нельзя купить', 400);
    }

    const calculatedTotal = products.reduce(
      (sum, p) => sum + (p.price || 0),
      0
    );

    if (calculatedTotal !== total) {
      throw new AppError('Некорректная сумма заказа', 400);
    }

    return res.send({
      id: faker.string.uuid(),
      total: calculatedTotal,
    });
  } catch (error) {
    next(error);
  }
};