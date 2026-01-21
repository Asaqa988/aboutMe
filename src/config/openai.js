import OpenAI from 'openai';

/**
 * OpenAI client configuration
 */
export function createOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is required');
  }
  
  return new OpenAI({
    apiKey,
  });
}

/**
 * OpenAI configuration constants
 */
export const OPENAI_CONFIG = {
  model: process.env.OPENAI_MODEL || 'gpt-4',
  temperature: 0, // Deterministic outputs
  maxRetries: 3,
  timeout: 30000, // 30 seconds
};
