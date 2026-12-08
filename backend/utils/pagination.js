const httpError = require('./httpError');

const MAX_PAGE = 1_000_001;
const MAX_SKIP = 1_000_000;

const readInteger = (value, fallback, label) => {
  if (value === undefined || value === '') return fallback;
  if (!/^\d+$/.test(String(value))) throw httpError(400, `${label} must be a whole number`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw httpError(400, `${label} is outside the supported range`);
  return parsed;
};

const getPagination = (query) => {
  const page = Math.max(readInteger(query.page, 1, 'page'), 1);
  const requestedLimit = readInteger(query.limit, 10, 'limit') || 10;
  const limit = Math.min(Math.max(requestedLimit, 1), 100);
  const skip = (page - 1) * limit;
  if (page > MAX_PAGE || !Number.isSafeInteger(skip) || skip > MAX_SKIP) {
    throw httpError(400, `page exceeds the maximum supported offset (${MAX_SKIP})`);
  }
  return { page, limit, skip };
};

module.exports = getPagination;
