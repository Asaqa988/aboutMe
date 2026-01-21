import Candidate from '../models/Candidate.js';
import { SecurityError } from '../utils/errors.js';
import { escapeRegex, sanitizeString } from '../utils/helpers.js';

/**
 * Query Builder Service
 * Converts QuerySpec to MongoDB queries safely
 */
class QueryBuilderService {
  // Allowed fields to prevent injection
  static ALLOWED_FIELDS = new Set([
    'fullName', 'email', 'phone', 'yearsOfExperience',
    'primaryRole', 'skills', 'languages', 'certifications', 'location', 'uploadedAt'
  ]);

  /**
   * Execute query based on QuerySpec
   * @param {Object} querySpec - Validated query specification
   * @returns {Promise<Object>} Query results
   */
  async executeQuery(querySpec) {
    const { queryType, filters, sort, limit } = querySpec;

    // Build MongoDB query
    const mongoQuery = this.buildMongoQuery(filters);

    switch (queryType) {
      case 'count':
        return await this.executeCount(mongoQuery);
      
      case 'list':
        return await this.executeList(mongoQuery, sort, limit);
      
      case 'aggregate':
        return await this.executeAggregate(mongoQuery, querySpec);
      
      default:
        throw new Error(`Unknown query type: ${queryType}`);
    }
  }

  /**
   * Build MongoDB query from filters
   * @param {Object} filters - Query filters
   * @returns {Object} MongoDB query object
   */
  buildMongoQuery(filters) {
    const mongoQuery = {};

    for (const [field, condition] of Object.entries(filters || {})) {
      // Safety: Only allow known fields
      if (!QueryBuilderService.ALLOWED_FIELDS.has(field)) {
        throw new SecurityError(`Invalid field: ${field}`);
      }

      // Safety: Sanitize string values
      if (typeof condition.value === 'string') {
        sanitizeString(condition.value);
      }

      mongoQuery[field] = this.buildFieldCondition(field, condition);
    }

    return mongoQuery;
  }

  /**
   * Build condition for a specific field
   * @param {string} field - Field name
   * @param {Object} condition - Field condition
   * @returns {*} MongoDB condition
   */
  buildFieldCondition(field, condition) {
    const { operator, value, min, max, caseInsensitive } = condition;

    switch (operator) {
      case 'eq':
        return caseInsensitive && typeof value === 'string'
          ? new RegExp(`^${escapeRegex(value)}$`, 'i')
          : value;

      case 'gt':
        return { $gt: value };

      case 'gte':
        return { $gte: value };

      case 'lt':
        return { $lt: value };

      case 'lte':
        return { $lte: value };

      case 'between':
        return { $gte: min, $lte: max };

      case 'contains':
        return new RegExp(escapeRegex(String(value)), 'i');

      case 'containsAny':
        // For array fields, check if any value matches
        return { $in: value.map(v => new RegExp(escapeRegex(v), 'i')) };

      case 'containsAll':
        // For array fields, check if all values match
        return { $all: value.map(v => new RegExp(escapeRegex(v), 'i')) };

      case 'in':
        return { $in: Array.isArray(value) ? value : [value] };

      case 'before':
        return { $lt: new Date(value) };

      case 'after':
        return { $gt: new Date(value) };

      default:
        throw new Error(`Unknown operator: ${operator}`);
    }
  }

  /**
   * Execute count query
   */
  async executeCount(mongoQuery) {
    const count = await Candidate.countDocuments(mongoQuery);
    return {
      totalCount: count,
      candidates: []
    };
  }

  /**
   * Execute list query
   */
  async executeList(mongoQuery, sort, limit = 20) {
    let query = Candidate.find(mongoQuery);

    // Apply sorting
    if (sort && sort.field) {
      const sortOrder = sort.order === 'asc' ? 1 : -1;
      query = query.sort({ [sort.field]: sortOrder });
    } else {
      // Default sort by upload date descending
      query = query.sort({ uploadedAt: -1 });
    }

    // Apply limit
    query = query.limit(limit);

    const candidates = await query.exec();
    const totalCount = await Candidate.countDocuments(mongoQuery);

    return {
      totalCount,
      candidates
    };
  }

  /**
   * Execute aggregate query
   */
  async executeAggregate(mongoQuery, querySpec) {
    const { groupBy, aggregation } = querySpec;

    if (!groupBy) {
      throw new Error('groupBy is required for aggregate queries');
    }

    const pipeline = [
      { $match: mongoQuery }
    ];

    if (aggregation === 'count') {
      pipeline.push({
        $group: {
          _id: `$${groupBy}`,
          count: { $sum: 1 }
        }
      });
      pipeline.push({
        $sort: { count: -1 }
      });
    }

    const results = await Candidate.aggregate(pipeline);

    return {
      totalCount: results.length,
      aggregation: results.map(r => ({
        [groupBy]: r._id,
        count: r.count
      }))
    };
  }

  /**
   * Check data availability for required fields
   * @param {Array} fieldsRequired - Required fields
   * @returns {Promise<Object>} Availability stats
   */
  async checkDataAvailability(fieldsRequired) {
    const totalCandidates = await Candidate.countDocuments();
    const availability = {};

    for (const field of fieldsRequired) {
      // Count how many candidates have this field populated
      const query = {};
      
      if (field === 'skills' || field === 'languages' || field === 'certifications') {
        // Array fields: check if not empty
        query[field] = { $exists: true, $ne: [] };
      } else {
        // Other fields: check if not null
        query[field] = { $exists: true, $ne: null };
      }

      const count = await Candidate.countDocuments(query);
      
      availability[field] = {
        candidatesWithField: count,
        totalCandidates,
        coverage: totalCandidates > 0 ? count / totalCandidates : 0
      };
    }

    return availability;
  }
}

export default new QueryBuilderService();
