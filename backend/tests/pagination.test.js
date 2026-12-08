const test = require('node:test');
const assert = require('node:assert/strict');
const getPagination = require('../utils/pagination');

test('pagination defaults and caps page size', () => {
  assert.deepEqual(getPagination({}), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(getPagination({ page: '4', limit: '250' }), { page: 4, limit: 100, skip: 300 });
});

test('pagination rejects malformed and excessive offsets before Mongo queries', () => {
  for (const query of [{ page: '1e12' }, { page: '2junk' }, { page: '1000002' }, { page: '10002', limit: '100' }]) {
    assert.throws(() => getPagination(query), { statusCode: 400 });
  }
});
