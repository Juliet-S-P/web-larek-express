import {
  Request,
  Response,
  NextFunction,
} from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

const { JWT_SECRET } = process.env;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

interface AuthPayload extends JwtPayload {
  _id: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

const authMiddleware = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(
      new AppError('Требуется авторизация', HTTP_STATUS.UNAUTHORIZED),
    );
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthPayload;

    if (!payload._id) {
      return next(
        new AppError(
          'Невалидный токен',
          HTTP_STATUS.UNAUTHORIZED,
        ),
      );
    }

    req.user = payload;

    return next();
  } catch {
    return next(
      new AppError(
        'Невалидный токен',
        HTTP_STATUS.UNAUTHORIZED,
      ),
    );
  }
};

export default authMiddleware;
