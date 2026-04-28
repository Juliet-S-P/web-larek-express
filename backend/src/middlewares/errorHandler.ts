import { Request, Response, NextFunction } from 'express';
import { Error as MongooseError } from 'mongoose';
import { isCelebrateError, CelebrateError } from 'celebrate';
import AppError from '../utils/AppError';

type MongoError = {
  code?: number;
};

const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (isCelebrateError(err)) {
    const celebrateErr = err as CelebrateError;

    const details = Array.from(celebrateErr.details.values())
      .map((detail) => detail.message)
      .join(', ');

    return res.status(400).send({
      message: details || 'Некорректные данные запроса',
    });
  }

  if (err instanceof MongooseError.ValidationError) {
    return res.status(400).send({
      message: err.message,
    });
  }

  const mongoErr = err as MongoError;

  if (mongoErr.code === 11000) {
    return res.status(409).send({
      message: 'Конфликт уникального поля (дубликат записи)',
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
export default errorHandler;
