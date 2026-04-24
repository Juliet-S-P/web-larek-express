import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import ms from 'ms';
import User from '../models/user';
import { AppError } from '../utils/AppError';

const JWT_SECRET = process.env.JWT_SECRET as string;

const ACCESS_EXP =
  (process.env.AUTH_ACCESS_TOKEN_EXPIRY ?? '10m') as ms.StringValue;

const REFRESH_EXP =
  (process.env.AUTH_REFRESH_TOKEN_EXPIRY ?? '7d') as ms.StringValue;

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
  const accessToken = jwt.sign(
    { _id: id },
    JWT_SECRET,
    signOptions(ACCESS_EXP)
  );

  const refreshToken = jwt.sign(
    { _id: id },
    JWT_SECRET,
    signOptions(REFRESH_EXP)
  );

  return { accessToken, refreshToken };
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return next(new AppError('Некорректные данные', 400));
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

    return res.status(201).send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });

  } catch (err) {
    console.log('REGISTER ERROR:', err);

    if (err && typeof err === 'object' && 'code' in err && (err as any).code === 11000) {
      return next(new AppError('Пользователь уже существует', 409));
    }

    return next(err);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select(
      '+password +tokens'
    );

    if (!user) {
      return next(new AppError('Неверный email или пароль', 401));
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return next(new AppError('Неверный email или пароль', 401));
    }

    const { accessToken, refreshToken } = generateTokens(
      user._id.toString()
    );

    user.tokens = user.tokens || [];
    user.tokens.push({ token: refreshToken });
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ms(REFRESH_EXP),
    });

    res.send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });
  } catch (err) {
    next(err);
  }
};

export const refreshAccessToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return next(new AppError('Нет токена', 401));
    }

    let payload: TokenPayload;

    try {
      payload = jwt.verify(
        refreshToken,
        JWT_SECRET
      ) as TokenPayload;
    } catch {
      return next(new AppError('Невалидный токен', 401));
    }

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', 404));
    }

    const exist = user.tokens.some(
      (t: { token: string }) => t.token === refreshToken
    );

    if (!exist) {
      return next(new AppError('Невалидный токен', 401));
    }

    const { accessToken, refreshToken: newRefresh } =
      generateTokens(user._id.toString());

    user.tokens = user.tokens.filter(
      (t: { token: string }) => t.token !== refreshToken
    );

    user.tokens.push({ token: newRefresh });

    await user.save();

    res.cookie('refreshToken', newRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ms(REFRESH_EXP),
    });

    res.send({
      user: { email: user.email, name: user.name },
      success: true,
      accessToken,
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return next(new AppError('Нет токена', 401));
    }

    let payload: TokenPayload;

    try {
      payload = jwt.verify(
        refreshToken,
        JWT_SECRET
      ) as TokenPayload;
    } catch {
      return next(new AppError('Невалидный токен', 401));
    }

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', 404));
    }

    user.tokens = user.tokens.filter(
      (t: { token: string }) => t.token !== refreshToken
    );

    await user.save();

    res.clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });

    res.send({ success: true });
  } catch (err) {
    next(err);
  }
};

export const getCurrentUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = (req as unknown as { user: TokenPayload }).user;

    if (!user) {
      return next(new AppError('Нет авторизации', 401));
    }

    const dbUser = await User.findById(user._id);

    if (!dbUser) {
      return next(new AppError('Пользователь не найден', 404));
    }

    res.send({
      user: {
        email: dbUser.email,
        name: dbUser.name,
      },
      success: true,
    });
  } catch (err) {
    next(err);
  }
};