const { URGENCY_LEVELS, IMPACT_LEVELS } = require('./priority');

const CATEGORIES = ['hardware', 'software', 'network', 'account', 'security', 'other'];

const TITLE_MIN = 5;
const TITLE_MAX = 100;
const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 2000;
const COMMENT_MAX = 1000;
const PAGE_SIZE_DEFAULT = 20;
const PAGE_SIZE_MAX = 100;

function lengthOf(value) {
  return typeof value === 'string' ? value.trim().length : -1;
}

function validateTicketInput(input) {
  const errors = [];
  const body = input || {};

  const titleLength = lengthOf(body.title);
  if (titleLength <= TITLE_MIN || titleLength > TITLE_MAX) {
    errors.push({ field: 'title', code: 'length_out_of_range' });
  }
  const descriptionLength = lengthOf(body.description);
  if (descriptionLength < DESCRIPTION_MIN || descriptionLength >= DESCRIPTION_MAX) {
    errors.push({ field: 'description', code: 'length_out_of_range' });
  }
  if (!CATEGORIES.includes(body.category)) {
    errors.push({ field: 'category', code: 'invalid_value' });
  }
  if (!URGENCY_LEVELS.includes(body.urgency)) {
    errors.push({ field: 'urgency', code: 'invalid_value' });
  }
  if (!IMPACT_LEVELS.includes(body.impact)) {
    errors.push({ field: 'impact', code: 'invalid_value' });
  }
  return errors;
}

function validateComment(input) {
  const body = input || {};
  const length = lengthOf(body.body);
  if (length < 1 || length > COMMENT_MAX) {
    return [{ field: 'body', code: 'length_out_of_range' }];
  }
  return [];
}

function validateRating(score) {
  if (!Number.isInteger(score) || score < 0 || score > 5) {
    return [{ field: 'score', code: 'out_of_range' }];
  }
  return [];
}

function parsePaging(query) {
  const errors = [];
  let page = 1;
  let pageSize = PAGE_SIZE_DEFAULT;

  if (query.page !== undefined) {
    page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) {
      errors.push({ field: 'page', code: 'invalid_value' });
    }
  }
  if (query.pageSize !== undefined) {
    pageSize = Number(query.pageSize);
    if (!Number.isInteger(pageSize) || pageSize < 1) {
      errors.push({ field: 'pageSize', code: 'invalid_value' });
    }
  }
  return { page, pageSize, errors };
}

module.exports = {
  CATEGORIES,
  TITLE_MIN,
  TITLE_MAX,
  DESCRIPTION_MIN,
  DESCRIPTION_MAX,
  COMMENT_MAX,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  validateTicketInput,
  validateComment,
  validateRating,
  parsePaging,
};
