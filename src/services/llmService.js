import { createOpenAIClient, OPENAI_CONFIG } from '../config/openai.js';
import { LLMError } from '../utils/errors.js';
import { SYSTEM_PROMPT as EXTRACTION_SYSTEM_PROMPT, buildExtractionPrompt } from '../prompts/fieldNormalizerPrompt.js';
import { SYSTEM_PROMPT as QUERY_SYSTEM_PROMPT, buildUserPrompt } from '../prompts/queryInterpreterPrompt.js';

/**
 * LLM Service for OpenAI GPT interactions
 */
class LLMService {
  constructor() {
    this.client = null;
    this.model = OPENAI_CONFIG.model;
    this.temperature = OPENAI_CONFIG.temperature;
    this.maxRetries = OPENAI_CONFIG.maxRetries;
  }

  /**
   * Initialize OpenAI client
   */
  initialize() {
    if (!this.client) {
      this.client = createOpenAIClient();
    }
  }

  /**
   * Extract fields from resume text
   * @param {string} resumeText - Raw text from CV
   * @returns {Promise<Object>} Extracted fields
   */
  async extractFields(resumeText) {
    this.initialize();
    
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        temperature: this.temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
          { role: 'user', content: buildExtractionPrompt(resumeText) }
        ]
      });
      
      const content = response.choices[0].message.content;
      const extracted = JSON.parse(content);
      
      // Validate the extracted data has expected structure
      if (!this.validateExtractedFields(extracted)) {
        throw new LLMError('LLM returned invalid extraction format');
      }
      
      return extracted;
      
    } catch (error) {
      if (error instanceof LLMError) {
        throw error;
      }
      
      if (error.name === 'SyntaxError') {
        throw new LLMError(`Failed to parse LLM response: ${error.message}`);
      }
      
      throw new LLMError(`Field extraction failed: ${error.message}`);
    }
  }

  /**
   * Interpret natural language query into QuerySpec
   * @param {string} question - Natural language question
   * @returns {Promise<Object>} QuerySpec object
   */
  async interpretQuery(question) {
    this.initialize();
    
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        temperature: this.temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: QUERY_SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(question) }
        ]
      });
      
      const content = response.choices[0].message.content;
      const querySpec = JSON.parse(content);
      
      // Check if query is unsupported
      if (querySpec.unsupported) {
        return querySpec;
      }
      
      // Validate the query spec has expected structure
      if (!this.validateQuerySpec(querySpec)) {
        throw new LLMError('LLM returned invalid QuerySpec format');
      }
      
      return querySpec;
      
    } catch (error) {
      if (error instanceof LLMError) {
        throw error;
      }
      
      if (error.name === 'SyntaxError') {
        throw new LLMError(`Failed to parse LLM response: ${error.message}`);
      }
      
      throw new LLMError(`Query interpretation failed: ${error.message}`);
    }
  }

  /**
   * Validate extracted fields structure
   * @param {Object} extracted - Extracted fields object
   * @returns {boolean} Valid or not
   */
  validateExtractedFields(extracted) {
    if (!extracted || typeof extracted !== 'object') {
      return false;
    }
    
    const requiredFields = ['fullName', 'email', 'phone', 'yearsOfExperience', 
                           'primaryRole', 'skills', 'languages', 'certifications', 
                           'location', 'confidence', 'extractionNotes'];
    
    return requiredFields.every(field => field in extracted);
  }

  /**
   * Validate QuerySpec structure
   * @param {Object} querySpec - Query specification object
   * @returns {boolean} Valid or not
   */
  validateQuerySpec(querySpec) {
    if (!querySpec || typeof querySpec !== 'object') {
      return false;
    }
    
    if (!querySpec.queryType) {
      return false;
    }
    
    const validQueryTypes = ['count', 'list', 'aggregate'];
    if (!validQueryTypes.includes(querySpec.queryType)) {
      return false;
    }
    
    return true;
  }
}

export default new LLMService();
