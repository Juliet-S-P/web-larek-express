import { Request, Response, NextFunction } from 'express';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError('Маршрут не найден', HTTP_STATUS.NOT_FOUND));
};
export default notFound;
