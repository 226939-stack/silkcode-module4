module.exports = function handleError(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
    ? err.status : 500;
  if (status >= 500) console.error(err.code || err.name);
  const message = err.type === 'entity.parse.failed' ? 'Invalid JSON'
    : status >= 500 ? 'Internal server error' : 'Invalid request';
  res.status(status).json({ error: message });
};
