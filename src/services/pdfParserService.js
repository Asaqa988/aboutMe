import pdfParse from 'pdf-parse';
import { ParseError } from '../utils/errors.js';

/**
 * PDF Parser Service
 * Extracts raw text from PDF files
 */
class PDFParserService {
  /**
   * Extract text from PDF buffer
   * @param {Buffer} buffer - PDF file buffer
   * @returns {Promise<string>} Extracted text
   */
  async extractText(buffer) {
    try {
      if (!buffer || buffer.length === 0) {
        throw new ParseError('Empty PDF file', ['The uploaded file contains no data']);
      }

      const data = await pdfParse(buffer);
      
      if (!data.text || data.text.trim().length === 0) {
        throw new ParseError(
          'No text content found in PDF',
          [
            'The PDF may be image-based or scanned.',
            'Try uploading a text-based PDF or use OCR to convert the document.'
          ]
        );
      }

      // Check for minimum content
      if (data.text.trim().length < 50) {
        throw new ParseError(
          'Insufficient text content',
          ['The PDF contains very little text. Please ensure it\'s a valid resume.']
        );
      }

      // Truncate if too large (prevent token limit issues)
      const MAX_TEXT_LENGTH = 20000; // ~5000 tokens
      let extractedText = data.text;
      
      if (extractedText.length > MAX_TEXT_LENGTH) {
        extractedText = extractedText.substring(0, MAX_TEXT_LENGTH);
        console.warn(`PDF text truncated from ${data.text.length} to ${MAX_TEXT_LENGTH} characters`);
      }

      return extractedText;
      
    } catch (error) {
      if (error instanceof ParseError) {
        throw error;
      }
      
      // Handle pdf-parse specific errors
      if (error.message.includes('Invalid PDF')) {
        throw new ParseError(
          'Invalid PDF file',
          ['The file appears to be corrupted or is not a valid PDF format.']
        );
      }
      
      throw new ParseError(
        'Failed to parse PDF',
        [`Error: ${error.message}`]
      );
    }
  }

  /**
   * Validate PDF file
   * @param {Object} file - Multer file object
   * @returns {Object} Validation result
   */
  validatePDF(file) {
    const errors = [];
    
    if (!file) {
      errors.push('No file provided');
    }
    
    if (file && file.mimetype !== 'application/pdf') {
      errors.push(`Invalid file type: ${file.mimetype}. Only PDF files are accepted.`);
    }
    
    const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB default
    if (file && file.size > MAX_FILE_SIZE) {
      errors.push(`File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Maximum: ${(MAX_FILE_SIZE / 1024 / 1024).toFixed(2)}MB`);
    }
    
    if (file && file.size === 0) {
      errors.push('File is empty');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export default new PDFParserService();
