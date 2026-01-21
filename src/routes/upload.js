import express from 'express';
import { uploadMiddleware, handleUpload, getUploadStatus } from '../controllers/uploadController.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * @route   POST /api/upload
 * @desc    Upload and process a CV PDF
 * @access  Public
 */
router.post('/', uploadLimiter, uploadMiddleware, handleUpload);

/**
 * @route   GET /api/upload/:uploadId
 * @desc    Get upload status by ID
 * @access  Public
 */
router.get('/:uploadId', getUploadStatus);

export default router;
