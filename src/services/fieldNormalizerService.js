import llmService from './llmService.js';
import { normalizePhone } from '../utils/helpers.js';

/**
 * Field Normalizer Service
 * Uses LLM to extract and normalize fields from CV text
 */
class FieldNormalizerService {
  /**
   * Normalize and extract fields from resume text
   * @param {string} resumeText - Raw text from CV
   * @returns {Promise<Object>} Normalized candidate data
   */
  async normalizeFields(resumeText) {
    // Use LLM to extract fields
    const extracted = await llmService.extractFields(resumeText);
    
    // Post-process and normalize
    const normalized = {
      fullName: this.normalizeString(extracted.fullName),
      email: this.normalizeEmail(extracted.email),
      phone: normalizePhone(extracted.phone),
      yearsOfExperience: this.normalizeNumber(extracted.yearsOfExperience),
      primaryRole: this.normalizeString(extracted.primaryRole),
      skills: this.normalizeArray(extracted.skills),
      languages: this.normalizeArray(extracted.languages),
      certifications: this.normalizeArray(extracted.certifications),
      location: this.normalizeString(extracted.location),
      _extractionMeta: {
        fieldsExtracted: this.getExtractedFields(extracted),
        confidence: extracted.confidence || 0,
        extractedAt: new Date()
      }
    };
    
    return {
      candidate: normalized,
      extractionNotes: extracted.extractionNotes || [],
      fieldsExtracted: normalized._extractionMeta.fieldsExtracted,
      fieldsMissing: this.getMissingFields(normalized)
    };
  }

  /**
   * Normalize string field
   */
  normalizeString(value) {
    if (!value || typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  /**
   * Normalize email field
   */
  normalizeEmail(value) {
    if (!value || typeof value !== 'string') return null;
    const trimmed = value.trim().toLowerCase();
    // Basic email validation
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) return null;
    return trimmed;
  }

  /**
   * Normalize number field
   */
  normalizeNumber(value) {
    if (value === null || value === undefined) return null;
    const num = Number(value);
    if (isNaN(num)) return null;
    // Validate range for years of experience
    if (num < 0 || num > 50) return null;
    return num;
  }

  /**
   * Normalize array field
   */
  normalizeArray(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter(item => item && typeof item === 'string')
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }

  /**
   * Get list of successfully extracted fields
   */
  getExtractedFields(extracted) {
    const fields = [];
    const fieldMap = {
      fullName: extracted.fullName,
      email: extracted.email,
      phone: extracted.phone,
      yearsOfExperience: extracted.yearsOfExperience,
      primaryRole: extracted.primaryRole,
      skills: extracted.skills,
      languages: extracted.languages,
      certifications: extracted.certifications,
      location: extracted.location
    };
    
    for (const [field, value] of Object.entries(fieldMap)) {
      if (value !== null && value !== undefined) {
        if (Array.isArray(value) && value.length > 0) {
          fields.push(field);
        } else if (!Array.isArray(value)) {
          fields.push(field);
        }
      }
    }
    
    return fields;
  }

  /**
   * Get list of missing fields
   */
  getMissingFields(normalized) {
    const allFields = ['fullName', 'email', 'phone', 'yearsOfExperience', 
                      'primaryRole', 'skills', 'languages', 'certifications', 'location'];
    
    return allFields.filter(field => {
      const value = normalized[field];
      if (value === null || value === undefined) return true;
      if (Array.isArray(value) && value.length === 0) return true;
      return false;
    });
  }
}

export default new FieldNormalizerService();
