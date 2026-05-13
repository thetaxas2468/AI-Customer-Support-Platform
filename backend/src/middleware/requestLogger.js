// ─── HTTP request logger middleware ──────────────────────────────────────────
// Logs every incoming request and its response status + duration.
// Skips the /api/logs endpoint to avoid infinite log loops.
//
// Output example:
//   [10:30:00] INFO : → POST /api/auth/login
//   [10:30:00] INFO : ← POST /api/auth/login 200 (12ms)
//   [10:30:01] WARN : ← GET  /api/tickets/bad-id 404 (3ms)
//   [10:30:02] ERROR: ← POST /api/tickets 500 (8ms)
// ─────────────────────────────────────────────────────────────────────────────
const logger = require('../utils/logger');

/**
 * requestLogger — Express middleware that times and logs every HTTP request.
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const requestLogger = (req, res, next) => {
  // Skip logging frontend log submissions to avoid an infinite loop
  if (req.path === '/api/logs') return next();

  const start = Date.now();
  logger.info(`→ ${req.method.padEnd(6)} ${req.path}`);

  // Hook into res.finish so we log after the response is sent
  res.on('finish', () => {
    const ms = Date.now() - start;
    const msg = `← ${req.method.padEnd(6)} ${req.path} ${res.statusCode} (${ms}ms)`;

    if (res.statusCode >= 500) logger.error(msg);
    else if (res.statusCode >= 400) logger.warn(msg);
    else logger.info(msg);
  });

  next();
};

module.exports = requestLogger;
