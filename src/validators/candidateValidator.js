import Joi from 'joi';
import { ValidationError } from '../utils/errors.js';

/**
 * Candidate data validation schema
 */
const candidateSchema = Joi.object({
  fullName: Joi.string().required().min(2).max(100).trim(),
  email: Joi.string().required().email().lowercase().trim(),
  phone: Joi.string().allow(null).optional().pattern(/^\d+$/),
  yearsOfExperience: Joi.number().allow(null).optional().min(0).max(50),
  primaryRole: Joi.string().allow(null).optional().max(200),
  skills: Joi.array().items(Joi.string().max(100)).default([]),
  languages: Joi.array().items(Joi.string().max(50)).default([]),
  certifications: Joi.array().items(Joi.string().max(200)).default([]),
  location: Joi.string().allow(null).optional().max(200),
  _extractionMeta: Joi.object({
    fieldsExtracted: Joi.array().items(Joi.string()).default([]),
    confidence: Joi.number().min(0).max(1).default(0),
    extractedAt: Joi.date().default(() => new Date())
  }).optional()
});

/**
 * Validate candidate data
 * @param {Object} data - Candidate data to validate
 * @returns {Object} Validated data
 * @throws {ValidationError} If validation fails
 */
export function validateCandidate(data) {
  const { error, value } = candidateSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });
  
  if (error) {
    const details = error.details.map(detail => detail.message);
    throw new ValidationError('Invalid candidate data', details);
  }
  
  return value;
}

/**
 * Check if candidate has minimum required fields
 * @param {Object} candidate - Candidate object
 * @returns {Object} Status and missing fields
 */
export function checkRequiredFields(candidate) {
  const required = ['fullName', 'email'];
  const missing = required.filter(field => !candidate[field]);
  
  return {
    hasRequired: missing.length === 0,
    missing
  };
}

/**
 * Determine parse status based on extracted fields
 * @param {Array} fieldsExtracted - List of extracted fields
 * @param {Array} fieldsMissing - List of missing fields
 * @returns {string} Parse status
 */
export function determineParseStatus(fieldsExtracted, fieldsMissing) {
  // Check required fields
  if (!fieldsExtracted.includes('fullName') || !fieldsExtracted.includes('email')) {
    return 'failed';
  }
  
  // If we have most fields, it's a success
  const totalPossibleFields = 9; // fullName, email, phone, experience, role, skills, languages, certs, location
  const extractedCount = fieldsExtracted.length;
  
  if (extractedCount >= 7) {
    return 'success';
  } else if (extractedCount >= 4) {
    return 'partial';
  } else {
    return 'partial';
  }
}
