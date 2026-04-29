import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import ms from 'ms';
import User from '../models/user';
import AppError from '../utils/AppError';
import HTTP_STATUS from '../constants/httpStatus';

const { JWT_SECRET } = process.env;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

const ACCESS_EXP = (process.env.AUTH_ACCESS_TOKEN_EXPIRY ?? '10m') as ms.StringValue;
const REFRESH_EXP = (process.env.AUTH_REFRESH_TOKEN_EXPIRY ?? '7d') as ms.StringValue;

type TokenPayload = JwtPayload & {
  _id: string;
};

const toMs = (value: ms.StringValue): number => {
  const result = ms(value);
  if (typeof result !== 'number') {
    throw new Error('Invalid ms format');
  }
  return result;
};

const signOptions = (exp: ms.StringValue): SignOptions => ({
  expiresIn: exp,
});

const generateTokens = (id: string) => {
  const accessToken = jwt.sign({ _id: id }, JWT_SECRET, signOptions(ACCESS_EXP));

  const refreshToken = jwt.sign({ _id: id }, JWT_SECRET, signOptions(REFRESH_EXP));

  return { accessToken, refreshToken };
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return next(new AppError('Некорректные данные', HTTP_STATUS.BAD_REQUEST));
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      password: hash,
      name,
      tokens: [],
    });

    const { accessToken, refreshToken } = generateTokens(user._id.toString());

    user.tokens = [{ token: refreshToken }];
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: toMs(REFRESH_EXP),
    });

    return res.status(HTTP_STATUS.CREATED).send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });
  } catch (err) {
    if ((err as any)?.code === 11000) {
      return next(new AppError('Пользователь уже существует', HTTP_STATUS.CONFLICT));
    }

    return next(err);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select(
      '+password +tokens',
    );

    if (!user) {
      return next(new AppError('Неверный email или пароль', HTTP_STATUS.UNAUTHORIZED));
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return next(new AppError('Неверный email или пароль', HTTP_STATUS.UNAUTHORIZED));
    }

    const { accessToken, refreshToken } = generateTokens(
      user._id.toString(),
    );

    user.tokens = [...(user.tokens || []), { token: refreshToken }].slice(-5);

    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ms(REFRESH_EXP),
    });

    return res.send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });
  } catch (err) {
    return next(err);
  }
};

export const refreshAccessToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return next(new AppError('Нет токена', HTTP_STATUS.UNAUTHORIZED));
    }

    let payload: TokenPayload;

    try {
      payload = jwt.verify(refreshToken, JWT_SECRET) as TokenPayload;
    } catch {
      return next(new AppError('Невалидный токен', HTTP_STATUS.UNAUTHORIZED));
    }

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', HTTP_STATUS.NOT_FOUND));
    }

    const tokenIndex = user.tokens.findIndex(
      (t) => t.token === refreshToken,
    );

    if (tokenIndex === -1) {
      return next(new AppError('Невалидный токен', HTTP_STATUS.UNAUTHORIZED));
    }

    user.tokens.splice(tokenIndex, 1);

    const { accessToken, refreshToken: newRefresh } = generateTokens(user._id.toString());

    user.tokens = [...user.tokens.slice(-4), { token: newRefresh }];

    await user.save();

    res.cookie('refreshToken', newRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ms(REFRESH_EXP),
    });

    return res.send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });
  } catch (err) {
    return next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return next(new AppError('Нет токена', HTTP_STATUS.UNAUTHORIZED));
    }

    const payload = jwt.verify(refreshToken, JWT_SECRET) as TokenPayload;

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', HTTP_STATUS.NOT_FOUND));
    }

    user.tokens = user.tokens.filter((t) => t.token !== refreshToken);

    await user.save();

    res.clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });

    return res.send({ success: true });
  } catch (err) {
    return next(err);
  }
};

export const getCurrentUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { user } = req as unknown as { user: TokenPayload };

    if (!user) {
      return next(new AppError('Нет авторизации', HTTP_STATUS.UNAUTHORIZED));
    }

    const dbUser = await User.findById(user._id);

    if (!dbUser) {
      return next(new AppError('Пользователь не найден', HTTP_STATUS.NOT_FOUND));
    }

    return res.send({
      user: {
        email: dbUser.email,
        name: dbUser.name,
      },
      success: true,
    });
  } catch (err) {
    return next(err);
  }
};
