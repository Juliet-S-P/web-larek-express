import { Router } from 'express';
import { createOrder } from '../controllers/order';
import { asyncHandler } from '../utils/asyncHandler';
import { validateCreateOrder } from '../validators/orderValidator';

const router = Router();

router.post('/', validateCreateOrder, asyncHandler(createOrder));

export default router;