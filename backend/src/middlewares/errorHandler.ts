import { Request, Response, NextFunction } from 'express';
import { Error as MongooseError } from 'mongoose';
import { AppError } from '../utils/AppError';
import {
  BadRequestError,
  ConflictError,
  InternalServerError,
} from '../utils/errors';

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error(err);

  if (err instanceof MongooseError.ValidationError) {
    return res.status(400).send({
      message: err.message,
    });
  }

  if (
    err instanceof Error &&
    err.message.includes('E11000')
  ) {
    return res.status(409).send({
      message: 'Товар с таким title уже существует',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).send({
      message: err.message,
    });
  }

  return res.status(500).send({
    message: 'Внутренняя ошибка сервера',
  });
};