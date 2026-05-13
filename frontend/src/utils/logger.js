// ─── Frontend Logger ──────────────────────────────────────────────────────────
// Browsers cannot write files, so each log entry is POSTed to the backend
// which writes it to  backend/logs/frontend.log
//
// The logger is fire-and-forget — it never throws, never blocks the UI.
// Failed log requests are silently ignored so a logging issue can't break
// the app.
//
// Usage anywhere in the frontend:
//   import logger from '../utils/logger';
//   logger.info('Tickets loaded', { count: 5 });
//   logger.success('Login successful', { role: 'agent' });
//   logger.error('API call failed', { url: '/api/tickets', status: 500 });
//   logger.warn('Socket disconnected, retrying...');
// ─────────────────────────────────────────────────────────────────────────────

const send = (level, message, data = null) => {
  const entry = {
    level,
    message,
    data,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };

  // Also print to browser DevTools console for easy live debugging
  const style = {
    INFO:    'color: #3b82f6',
    SUCCESS: 'color: #10b981',
    WARN:    'color: #f59e0b',
    ERROR:   'color: #ef4444',
  };
  console.log(`%c[${entry.timestamp}] ${level}: ${message}`, style[level] || '', data || '');

  // POST to backend — fire and forget, no await
  fetch('/api/logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }).catch(() => {}); // silently swallow network errors
};

const logger = {
  /** General information — page loads, data fetched, user actions */
  info: (message, data) => send('INFO', message, data),

  /** Operation completed successfully — API calls returned 2xx */
  success: (message, data) => send('SUCCESS', message, data),

  /** Something unexpected but non-fatal — retries, fallbacks */
  warn: (message, data) => send('WARN', message, data),

  /** Something failed — API errors, auth failures, exceptions */
  error: (message, data) => send('ERROR', message, data),
};

export default logger;
