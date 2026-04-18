import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import productRouter from './routes/product';
import orderRouter from './routes/order';
import { errorHandler } from './middlewares/errorHandler';
import { notFound } from './middlewares/notFound';
import path from 'path';
import { errors } from 'celebrate';
import { requestLogger, errorLogger } from './middlewares/logger';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth';

const app = express();
const PORT = 3000;

app.use(requestLogger);

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use(express.static(path.join(__dirname, '../public')));

app.use('/product', productRouter);
app.use('/order', orderRouter);
app.use('/auth', authRouter);


app.use(notFound);

app.use(errorLogger);
app.use(errors());
app.use(errorHandler);

app.get('/', (req, res) => {
  res.send({ message: 'API is working 🚀' });
});

const DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek';

mongoose.connect(DB_ADDRESS)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});