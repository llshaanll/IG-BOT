export function errorHandler(err, req, res, _next) {
  console.error('[Error] %s %s: %s', req.method, req.path, err.message);

  if (err.message?.includes('Invalid webhook signature') || err.message?.includes('Missing X-Hub-Signature')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  res.status(500).json({ error: 'Internal server error' });
}
