import Joi from 'joi';
import { ValidationError } from '../utils/errors.js';

/**
 * QuerySpec validation schema
 */
const querySpecSchema = Joi.object({
  queryType: Joi.string().valid('count', 'list', 'aggregate').required(),
  
  filters: Joi.object({
    yearsOfExperience: Joi.object({
      operator: Joi.string().valid('eq', 'gt', 'gte', 'lt', 'lte', 'between'),
      value: Joi.number().min(0).max(50),
      min: Joi.number().min(0).max(50),
      max: Joi.number().min(0).max(50)
    }),
    primaryRole: Joi.object({
      operator: Joi.string().valid('eq', 'contains', 'in'),
      value: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())),
      caseInsensitive: Joi.boolean().default(true)
    }),
    skills: Joi.object({
      operator: Joi.string().valid('contains', 'containsAll', 'containsAny'),
      value: Joi.array().items(Joi.string()).min(1).max(20)
    }),
    languages: Joi.object({
      operator: Joi.string().valid('contains', 'containsAll', 'containsAny'),
      value: Joi.array().items(Joi.string()).min(1).max(10)
    }),
    certifications: Joi.object({
      operator: Joi.string().valid('contains', 'containsAny'),
      value: Joi.array().items(Joi.string()).min(1).max(10)
    }),
    location: Joi.object({
      operator: Joi.string().valid('eq', 'contains', 'in'),
      value: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string()))
    }),
    uploadedAt: Joi.object({
      operator: Joi.string().valid('before', 'after', 'between'),
      value: Joi.date(),
      start: Joi.date(),
      end: Joi.date()
    })
  }).default({}),
  
  fieldsRequired: Joi.array().items(
    Joi.string().valid('yearsOfExperience', 'primaryRole', 'skills', 'languages', 'certifications', 'location')
  ).default([]),
  
  sort: Joi.object({
    field: Joi.string().valid('yearsOfExperience', 'uploadedAt', 'fullName'),
    order: Joi.string().valid('asc', 'desc').default('desc')
  }),
  
  limit: Joi.number().integer().min(1).max(100).default(20),
  
  groupBy: Joi.string().valid('primaryRole', 'location'),
  aggregation: Joi.string().valid('count'),
  
  unsupported: Joi.boolean(),
  unsupportedReason: Joi.string()
});

/**
 * Validate QuerySpec
 * @param {Object} querySpec - Query specification to validate
 * @returns {Object} Validated QuerySpec
 * @throws {ValidationError} If validation fails
 */
export function validateQuerySpec(querySpec) {
  const { error, value } = querySpecSchema.validate(querySpec, {
    abortEarly: false,
    stripUnknown: true
  });
  
  if (error) {
    const details = error.details.map(detail => detail.message);
    throw new ValidationError('Invalid QuerySpec', details);
  }
  
  return value;
}

/**
 * Get available fields for querying
 */
export const AVAILABLE_FIELDS = {
  yearsOfExperience: {
    type: 'number',
    operators: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
    description: 'Years of professional experience'
  },
  primaryRole: {
    type: 'string',
    operators: ['eq', 'contains', 'in'],
    description: 'Primary job role/title'
  },
  skills: {
    type: 'array',
    operators: ['contains', 'containsAll', 'containsAny'],
    description: 'Technical and soft skills'
  },
  languages: {
    type: 'array',
    operators: ['contains', 'containsAll', 'containsAny'],
    description: 'Spoken languages'
  },
  certifications: {
    type: 'array',
    operators: ['contains', 'containsAny'],
    description: 'Professional certifications'
  },
  location: {
    type: 'string',
    operators: ['eq', 'contains', 'in'],
    description: 'Geographic location'
  }
};
