import { Router } from 'express';
import {
  login,
  register,
  refreshAccessToken,
  logout,
  getCurrentUser,
} from '../controllers/auth';


const router = Router();

router.post('/register', register);
router.post('/login', login);

router.get('/token', refreshAccessToken);
router.get('/logout', logout);
router.get('/user', getCurrentUser);
export default router;