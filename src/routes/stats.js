import express from 'express';
import { getStats } from '../controllers/statsController.js';

const router = express.Router();

/**
 * @route   GET /api/stats
 * @desc    Get system statistics
 * @access  Public
 */
router.get('/', getStats);

export default router;
