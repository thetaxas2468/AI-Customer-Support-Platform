// ─── Frontend log receiver ────────────────────────────────────────────────────
// POST /api/logs
//
// The browser cannot write files directly, so the frontend logger sends each
// log entry here as a JSON payload. This route writes them to:
//   logs/frontend.log
//
// No auth required — logs must be accepted even before the user logs in
// (e.g. to record failed login attempts or load errors).
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const { createLogger, format, transports } = require('winston');
const path = require('path');
const fs = require('fs');

// Separate Winston instance that writes ONLY to frontend.log
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const frontendLogger = createLogger({
  format: format.combine(
    format.printf(({ message }) => message) // raw lines, timestamp already in payload
  ),
  transports: [
    new transports.File({
      filename: path.join(logsDir, 'frontend.log'),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    }),
  ],
});

/**
 * POST /api/logs
 * Body: { level, message, data?, timestamp }
 *
 * Accepts a single log entry from the React app and appends it to frontend.log.
 * Returns 204 No Content on success (no response body needed).
 */
router.post('/', (req, res) => {
  const { level = 'INFO', message, data, timestamp } = req.body;

  if (!message) return res.status(400).json({ message: 'message is required' });

  // Build a readable line matching the backend format
  const metaStr = data ? '  ' + JSON.stringify(data) : '';
  const ts = timestamp || new Date().toISOString().replace('T', ' ').slice(0, 19);
  frontendLogger.info(`[${ts}] ${String(level).toUpperCase().padEnd(7)}: ${message}${metaStr}`);

  res.sendStatus(204);
});

module.exports = router;
