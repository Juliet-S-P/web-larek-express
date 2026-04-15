import { Request, Response } from 'express';
import Product from '../models/product';

export const getProducts = async (req: Request, res: Response) => {
  const products = await Product.find();

  res.send({
    items: products,
    total: products.length,
  });
};

export const createProduct = async (req: Request, res: Response) => {
  try {
    const product = await Product.create(req.body);

    res.status(201).send(product);
  } catch (error) {
    res.status(500).send({ message: 'Ошибка при создании товара' });
  }
};