import express from 'express';
import { handleQuery, getQuerySchema } from '../controllers/queryController.js';

const router = express.Router();

/**
 * @route   POST /api/query
 * @desc    Submit a natural language query
 * @access  Public
 */
router.post('/', handleQuery);

/**
 * @route   GET /api/query/schema
 * @desc    Get available fields and operators
 * @access  Public
 */
router.get('/schema', getQuerySchema);

export default router;
