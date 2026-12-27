import { Router } from 'express';
import { getExternalWord } from '../controllers/external.controller.js';

const router = Router();

router.get('/', getExternalWord);

export default router;