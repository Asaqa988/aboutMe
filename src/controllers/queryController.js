import llmService from '../services/llmService.js';
import queryBuilderService from '../services/queryBuilderService.js';
import { validateQuerySpec, AVAILABLE_FIELDS } from '../validators/querySpecValidator.js';
import { UnsupportedQueryError } from '../utils/errors.js';
import { formatResponseWithEvidence, generateAnswer } from '../utils/helpers.js';
import Candidate from '../models/Candidate.js';

/**
 * Handle natural language query
 */
export async function handleQuery(req, res, next) {
  try {
    const { question } = req.body;

    if (!question || typeof question !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_REQUEST',
          message: 'Question is required and must be a string'
        }
      });
    }

    // Interpret query using LLM
    const rawQuerySpec = await llmService.interpretQuery(question);

    // Check if query is unsupported
    if (rawQuerySpec.unsupported) {
      throw new UnsupportedQueryError(
        'Cannot answer this type of question.',
        rawQuerySpec.unsupportedReason,
        Object.keys(AVAILABLE_FIELDS)
      );
    }

    // Validate QuerySpec
    const querySpec = validateQuerySpec(rawQuerySpec);

    // Check data availability for required fields
    const fieldsRequired = querySpec.fieldsRequired || [];
    if (fieldsRequired.length > 0) {
      const availability = await queryBuilderService.checkDataAvailability(fieldsRequired);
      
      // Check if any required field has very low coverage
      for (const field of fieldsRequired) {
        const fieldAvail = availability[field];
        if (fieldAvail.candidatesWithField === 0) {
          return res.json({
            success: true,
            data: {
              answer: 'Not enough data to answer this question.',
              reason: `The query requires the '${field}' field, but no candidates have this data extracted.`,
              queryType: querySpec.queryType,
              totalCount: 0,
              candidates: [],
              missingData: {
                field,
                candidatesWithField: fieldAvail.candidatesWithField,
                totalCandidates: fieldAvail.totalCandidates,
                suggestion: `The '${field}' field could not be extracted from the uploaded CVs. Consider re-uploading CVs with clearly labeled ${field} sections.`
              },
              querySpec
            }
          });
        }
      }
    }

    // Execute query
    const results = await queryBuilderService.executeQuery(querySpec);

    // Format response based on query type
    if (querySpec.queryType === 'aggregate') {
      return res.json({
        success: true,
        data: {
          answer: `Grouped results by ${querySpec.groupBy}.`,
          queryType: querySpec.queryType,
          totalCount: results.totalCount,
          aggregation: results.aggregation,
          querySpec
        }
      });
    }

    // For count and list queries
    const answer = generateAnswer(querySpec.queryType, results.totalCount, querySpec);

    // Add evidence for list queries
    let candidates = results.candidates;
    if (querySpec.queryType === 'list' && candidates.length > 0) {
      candidates = formatResponseWithEvidence(candidates, querySpec);
    }

    res.json({
      success: true,
      data: {
        answer,
        queryType: querySpec.queryType,
        totalCount: results.totalCount,
        candidates: querySpec.queryType === 'list' ? candidates : [],
        querySpec
      }
    });

  } catch (error) {
    next(error);
  }
}

/**
 * Get query schema information
 */
export async function getQuerySchema(req, res, next) {
  try {
    // Get field coverage statistics
    const totalCandidates = await Candidate.countDocuments();
    const fieldCoverage = {};

    for (const [fieldName, fieldInfo] of Object.entries(AVAILABLE_FIELDS)) {
      const query = {};
      
      if (fieldInfo.type === 'array') {
        query[fieldName] = { $exists: true, $ne: [] };
      } else {
        query[fieldName] = { $exists: true, $ne: null };
      }

      const count = await Candidate.countDocuments(query);
      
      fieldCoverage[fieldName] = {
        ...fieldInfo,
        coverage: totalCandidates > 0 ? parseFloat((count / totalCandidates).toFixed(2)) : 0
      };
    }

    res.json({
      success: true,
      data: {
        availableFields: fieldCoverage,
        queryTypes: ['count', 'list', 'aggregate'],
        limits: {
          maxResults: 100,
          defaultResults: 20
        }
      }
    });

  } catch (error) {
    next(error);
  }
}
