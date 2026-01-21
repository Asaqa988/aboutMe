/**
 * Helper utilities for the HR AI Assistant
 */

/**
 * Escape special regex characters
 */
export function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Sanitize string to prevent injection
 */
export function sanitizeString(value) {
  if (typeof value === 'string' && value.startsWith('$')) {
    throw new Error('Invalid query value');
  }
  return value;
}

/**
 * Normalize phone number
 */
export function normalizePhone(phone) {
  if (!phone) return null;
  return phone.replace(/\D/g, '');
}

/**
 * Calculate years from date range
 */
export function calculateYears(startDate, endDate = new Date()) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const years = (end - start) / (1000 * 60 * 60 * 24 * 365);
  return Math.round(years * 10) / 10;
}

/**
 * Format response with evidence
 */
export function formatResponseWithEvidence(candidates, querySpec) {
  return candidates.map(candidate => {
    const matchedCriteria = {};
    
    for (const [field, condition] of Object.entries(querySpec.filters || {})) {
      matchedCriteria[field] = {
        field,
        operator: condition.operator,
        required: condition.value,
        actual: candidate[field],
        matched: evaluateMatch(candidate[field], condition)
      };
      
      // Add matched values for array fields
      if (Array.isArray(candidate[field]) && condition.operator.includes('contains')) {
        matchedCriteria[field].matchedValues = findMatchedValues(
          candidate[field],
          condition.value
        );
      }
    }
    
    return {
      ...candidate.toObject(),
      matchedCriteria
    };
  });
}

/**
 * Evaluate if a value matches a condition
 */
function evaluateMatch(value, condition) {
  const { operator, value: condValue, min, max } = condition;
  
  switch (operator) {
    case 'eq':
      return value === condValue;
    case 'gt':
      return value > condValue;
    case 'gte':
      return value >= condValue;
    case 'lt':
      return value < condValue;
    case 'lte':
      return value <= condValue;
    case 'between':
      return value >= min && value <= max;
    case 'contains':
      return String(value).toLowerCase().includes(String(condValue).toLowerCase());
    case 'containsAny':
      return Array.isArray(value) && value.some(v => 
        condValue.some(cv => v.toLowerCase().includes(cv.toLowerCase()))
      );
    case 'containsAll':
      return Array.isArray(value) && condValue.every(cv => 
        value.some(v => v.toLowerCase().includes(cv.toLowerCase()))
      );
    case 'in':
      return Array.isArray(condValue) ? condValue.includes(value) : condValue === value;
    default:
      return false;
  }
}

/**
 * Find matched values in arrays
 */
function findMatchedValues(actualValues, requiredValues) {
  if (!Array.isArray(actualValues) || !Array.isArray(requiredValues)) {
    return [];
  }
  
  return actualValues.filter(av =>
    requiredValues.some(rv => 
      av.toLowerCase().includes(rv.toLowerCase())
    )
  );
}

/**
 * Generate natural language answer
 */
export function generateAnswer(queryType, totalCount, querySpec) {
  const filters = querySpec.filters || {};
  const conditions = [];
  
  if (filters.yearsOfExperience) {
    const exp = filters.yearsOfExperience;
    if (exp.operator === 'gt') {
      conditions.push(`more than ${exp.value} years experience`);
    } else if (exp.operator === 'gte') {
      conditions.push(`${exp.value}+ years experience`);
    } else if (exp.operator === 'between') {
      conditions.push(`${exp.min}-${exp.max} years experience`);
    }
  }
  
  if (filters.primaryRole) {
    conditions.push(`role matching "${filters.primaryRole.value}"`);
  }
  
  if (filters.skills) {
    const skills = Array.isArray(filters.skills.value) 
      ? filters.skills.value.join(', ') 
      : filters.skills.value;
    conditions.push(`skills including ${skills}`);
  }
  
  if (filters.location) {
    conditions.push(`located in ${filters.location.value}`);
  }
  
  if (filters.languages) {
    const langs = Array.isArray(filters.languages.value)
      ? filters.languages.value.join(', ')
      : filters.languages.value;
    conditions.push(`speaking ${langs}`);
  }
  
  if (filters.certifications) {
    const certs = Array.isArray(filters.certifications.value)
      ? filters.certifications.value.join(', ')
      : filters.certifications.value;
    conditions.push(`with ${certs} certification`);
  }
  
  const conditionsText = conditions.length > 0 
    ? ' with ' + conditions.join(' and ')
    : '';
  
  if (queryType === 'count') {
    return `Found ${totalCount} candidate${totalCount !== 1 ? 's' : ''}${conditionsText}.`;
  } else if (queryType === 'list') {
    return `Found ${totalCount} candidate${totalCount !== 1 ? 's' : ''}${conditionsText}.`;
  }
  
  return `Found ${totalCount} results.`;
}
