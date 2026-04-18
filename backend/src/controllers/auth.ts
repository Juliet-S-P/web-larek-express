import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import ms from 'ms';
import User from '../models/user';
import { AppError } from '../utils/AppError';

const JWT_SECRET = 'secret-key';

interface JwtPayloadWithId extends jwt.JwtPayload {
  _id: string;
}

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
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
    });

    const accessToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    const refreshToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    user.tokens = user.tokens || [];
    user.tokens.push({ token: refreshToken });
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: ms('7d'),
    });

    res.send({
      user: {
        email: user.email,
        name: user.name,
      },
      success: true,
      accessToken,
    });
  } catch (err: any) {
    if (err.code === 11000) {
      return next(new AppError('Пользователь уже существует', 409));
    }
    next(err);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password +tokens');

    if (!user) {
      return next(new AppError('Неверный email или пароль', 401));
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return next(new AppError('Неверный email или пароль', 401));
    }

    const accessToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    const refreshToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    user.tokens = user.tokens || [];
    user.tokens.push({ token: refreshToken });
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: ms('7d'),
    });

    res.send({
      user: {
        email: user.email,
        name: user.name,
      },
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

    let payload: JwtPayloadWithId;

    try {
      payload = jwt.verify(refreshToken, JWT_SECRET) as JwtPayloadWithId;
    } catch {
      return next(new AppError('Невалидный токен', 401));
    }

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', 404));
    }

    user.tokens = user.tokens || [];

    const isTokenExist = user.tokens.some(
      (t) => t.token === refreshToken
    );

    if (!isTokenExist) {
      return next(new AppError('Невалидный токен', 401));
    }

    const accessToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    const newRefreshToken = jwt.sign(
      { _id: user._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    user.tokens = user.tokens.filter(
      (t) => t.token !== refreshToken
    );

    user.tokens.push({ token: newRefreshToken });

    await user.save();

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: ms('7d'),

    res.send({
      user: {
        email: user.email,
        name: user.name,
      },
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

    let payload: JwtPayloadWithId;

    try {
      payload = jwt.verify(refreshToken, JWT_SECRET) as JwtPayloadWithId;
    } catch {
      return next(new AppError('Невалидный токен', 401));
    }

    const user = await User.findById(payload._id).select('+tokens');

    if (!user) {
      return next(new AppError('Пользователь не найден', 404));
    }

    user.tokens = user.tokens || [];

    user.tokens = user.tokens.filter(
      (t) => t.token !== refreshToken
    );

    await user.save();

    res.clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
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
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Нет авторизации', 401));
    }

    const token = authHeader.split(' ')[1];

    let payload: JwtPayloadWithId;

    try {
      payload = jwt.verify(token, JWT_SECRET) as JwtPayloadWithId;
    } catch {
      return next(new AppError('Невалидный токен', 401));
    }

    const user = await User.findById(payload._id);

    if (!user) {
      return next(new AppError('Пользователь не найден', 404));
    }

    res.send({
      user: {
        email: user.email,
        name: user.name,
      },
      success: true,
    });
  } catch (err) {
    next(err);
  }
};