import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import AppError from '../utils/AppError';

const { JWT_SECRET } = process.env;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

interface AuthPayload extends JwtPayload {
  _id: string;
}

interface AuthRequest extends Request {
  user?: AuthPayload;
}
const auth = (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
      return next(new AppError('Нет авторизации', 401));
    }

    const token = header.split(' ')[1];

    const payload = jwt.verify(token, JWT_SECRET);

    if (
      !payload
      || typeof payload !== 'object'
      || !('_id' in payload)
    ) {
      return next(new AppError('Невалидный токен', 401));
    }

    req.user = payload as AuthPayload;

    return next();
  } catch {
    return next(new AppError('Невалидный токен', 401));
  }
};
export default auth;
