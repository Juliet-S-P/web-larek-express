import { Router } from 'express';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product';

import { validateCreateProduct } from '../validators/productValidator';
import { auth } from '../middlewares/auth';

const router = Router();

router.get('/', getProducts);

router.post(
  '/',
  auth,
  validateCreateProduct,
  createProduct
);

router.patch(
  '/:productId',
  auth,
  validateCreateProduct,
  updateProduct
);

router.delete('/:productId', auth, deleteProduct);

export default router;