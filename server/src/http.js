export function sendError(res, status, error, message, extra = {}) {
  res.status(status).json({ error, message, ...extra })
}
