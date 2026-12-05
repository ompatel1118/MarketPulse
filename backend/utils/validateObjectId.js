const mongoose = require('mongoose');
const httpError = require('./httpError');

const validateObjectId = (value, label = 'id') => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw httpError(400, `Invalid ${label}`);
  }
};

module.exports = validateObjectId;
