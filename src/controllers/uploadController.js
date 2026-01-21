import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Candidate from '../models/Candidate.js';
import Upload from '../models/Upload.js';
import pdfParserService from '../services/pdfParserService.js';
import fieldNormalizerService from '../services/fieldNormalizerService.js';
import { validateCandidate, determineParseStatus } from '../validators/candidateValidator.js';
import { ParseError, ValidationError } from '../utils/errors.js';

// Configure multer for file uploads
const uploadDir = process.env.UPLOAD_DIR || './uploads';

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') // 10MB default
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

/**
 * Upload middleware
 */
export const uploadMiddleware = upload.single('file');

/**
 * Handle CV upload and processing
 */
export async function handleUpload(req, res, next) {
  let uploadRecord = null;
  
  try {
    const file = req.file;
    
    if (!file) {
      throw new ValidationError('No file uploaded', ['Please provide a PDF file']);
    }

    // Validate PDF
    const validation = pdfParserService.validatePDF(file);
    if (!validation.valid) {
      throw new ValidationError('Invalid file', validation.errors);
    }

    // Create upload record
    uploadRecord = new Upload({
      originalFileName: file.originalname,
      originalFileUrl: file.path,
      fileSize: file.size,
      mimeType: file.mimetype,
      parseStatus: 'processing'
    });
    await uploadRecord.save();

    // Extract text from PDF
    const buffer = fs.readFileSync(file.path);
    const resumeText = await pdfParserService.extractText(buffer);

    // Normalize fields using LLM
    const { candidate, extractionNotes, fieldsExtracted, fieldsMissing } = 
      await fieldNormalizerService.normalizeFields(resumeText);

    // Validate candidate data
    const validatedCandidate = validateCandidate(candidate);

    // Check for duplicate email
    const existingCandidate = await Candidate.findOne({ email: validatedCandidate.email });
    if (existingCandidate) {
      throw new ValidationError(
        'Duplicate candidate',
        [`A candidate with email ${validatedCandidate.email} already exists`]
      );
    }

    // Save candidate
    const savedCandidate = new Candidate(validatedCandidate);
    await savedCandidate.save();

    // Determine parse status
    const parseStatus = determineParseStatus(fieldsExtracted, fieldsMissing);

    // Update upload record
    uploadRecord.candidateId = savedCandidate._id;
    uploadRecord.parseStatus = parseStatus;
    uploadRecord.fieldsExtracted = fieldsExtracted;
    uploadRecord.fieldsMissing = fieldsMissing;
    uploadRecord.processedAt = new Date();
    
    // Add warnings if applicable
    if (parseStatus === 'partial' && extractionNotes.length > 0) {
      uploadRecord.parseErrors = extractionNotes;
    }
    
    await uploadRecord.save();

    // Prepare response
    const response = {
      success: true,
      data: {
        uploadId: uploadRecord._id,
        candidateId: savedCandidate._id,
        parseStatus,
        candidate: {
          fullName: savedCandidate.fullName,
          email: savedCandidate.email,
          yearsOfExperience: savedCandidate.yearsOfExperience,
          primaryRole: savedCandidate.primaryRole,
          skills: savedCandidate.skills,
          languages: savedCandidate.languages,
          certifications: savedCandidate.certifications,
          location: savedCandidate.location
        },
        fieldsExtracted,
        fieldsMissing
      }
    };

    // Add warnings for partial success
    if (parseStatus === 'partial') {
      response.data.warnings = extractionNotes;
    }

    res.status(201).json(response);

  } catch (error) {
    // Update upload record with failure
    if (uploadRecord) {
      uploadRecord.parseStatus = 'failed';
      uploadRecord.parseErrors = error.details || [error.message];
      uploadRecord.processedAt = new Date();
      await uploadRecord.save();
    }

    next(error);
  }
}

/**
 * Get upload status
 */
export async function getUploadStatus(req, res, next) {
  try {
    const { uploadId } = req.params;
    
    const upload = await Upload.findById(uploadId).populate('candidateId');
    
    if (!upload) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Upload not found'
        }
      });
    }

    res.json({
      success: true,
      data: upload
    });

  } catch (error) {
    next(error);
  }
}
