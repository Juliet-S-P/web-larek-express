import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import cookieParser from 'cookie-parser';
import { errors } from 'celebrate';

import productRouter from './routes/product';
import orderRouter from './routes/order';
import authRouter from './routes/auth';
import uploadRouter from './routes/upload';

import {
  requestLogger,
  errorLogger,
} from './middlewares/logger';

import errorHandler from './middlewares/errorHandler';
import notFound from './middlewares/notFound';
import authMiddleware from './middlewares/auth';

const app = express();

const PORT = process.env.PORT || 3000;

const DB_ADDRESS = process.env.DB_ADDRESS
  || 'mongodb://127.0.0.1:27017/weblarek';

app.use(requestLogger);

app.use(cors({
  origin: process.env.ORIGIN_ALLOW,
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

app.use(
  '/images',
  express.static(
    path.resolve(
      process.cwd(),
      'public/images',
    ),
  ),
);

app.use('/auth', authRouter);

app.get('/', (_req, res) => res.send({
  message: 'API is working 🚀',
}));

app.use('/upload', authMiddleware, uploadRouter);
app.use('/product', authMiddleware, productRouter);
app.use('/order', authMiddleware, orderRouter);

app.use(errors());

app.use(notFound);

app.use(errorLogger);

app.use(errorHandler);

mongoose
  .connect(DB_ADDRESS)
  .then(() => {
    // eslint-disable-next-line no-console
    console.log(
      `Connected to MongoDB: ${DB_ADDRESS}`,
    );
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(
      'MongoDB connection error:',
      err,
    );
  });

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(
    `Server started on http://localhost:${PORT}`,
  );
});
