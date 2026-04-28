import { Request, Response, NextFunction } from 'express';
import AppError from '../utils/AppError';

const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError('Маршрут не найден', 404));
};
export default notFound;
