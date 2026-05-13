// ─── Backend Logger (Winston) ─────────────────────────────────────────────────
// Writes structured logs to both the console and two rotating log files:
//
//   logs/app.log     — all levels (info, warn, error, debug)
//   logs/errors.log  — errors only, for quick diagnosis
//
// Log line format:
//   [2026-05-13 10:30:00] INFO  : GET /api/tickets 200 (45ms)
//
// Usage anywhere in the backend:
//   const logger = require('../utils/logger');
//   logger.info('Server started', { port: 5000 });
//   logger.error('DB failed', { error: err.message });
// ─────────────────────────────────────────────────────────────────────────────
const { createLogger, format, transports } = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure the logs directory exists before Winston tries to write to it
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

// ─── Custom format ────────────────────────────────────────────────────────────
// Produces:  [2026-05-13 10:30:00] INFO  : message  {"key":"value"}
const lineFormat = format.printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? '  ' + JSON.stringify(meta) : '';
  return `[${timestamp}] ${level.toUpperCase().padEnd(5)}: ${message}${metaStr}`;
});

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    lineFormat
  ),
  transports: [
    // All log levels → app.log
    new transports.File({
      filename: path.join(logsDir, 'app.log'),
      maxsize: 5 * 1024 * 1024, // rotate after 5 MB
      maxFiles: 3,               // keep last 3 rotated files
    }),
    // Errors only → errors.log
    new transports.File({
      filename: path.join(logsDir, 'errors.log'),
      level: 'error',
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    }),
    // Coloured output in the terminal during development
    new transports.Console({
      format: format.combine(format.colorize(), format.timestamp({ format: 'HH:mm:ss' }), lineFormat),
    }),
  ],
});

module.exports = logger;
