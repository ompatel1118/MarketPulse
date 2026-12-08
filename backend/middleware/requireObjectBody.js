const requireObjectBody = (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ status: 'error', message: 'Request body must be a JSON object' });
  }
  return next();
};

module.exports = requireObjectBody;
