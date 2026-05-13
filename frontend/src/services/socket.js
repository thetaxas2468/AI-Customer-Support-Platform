// ─── Socket.IO client singleton ───────────────────────────────────────────────
// Maintains a single shared socket connection for the whole app.
// The token is passed in the handshake so the server can verify identity
// before accepting the connection (see backend/src/socket/index.js auth middleware).
// ─────────────────────────────────────────────────────────────────────────────
import { io } from 'socket.io-client';
import logger from '../utils/logger';

// Module-level variable — only one socket exists at a time
let socket = null;

/**
 * connectSocket — Creates (or reuses) the Socket.IO connection.
 * Safe to call multiple times; returns the existing socket if already connected.
 *
 * @param {string} token - JWT to authenticate the socket handshake
 * @returns {import('socket.io-client').Socket}
 */
export const connectSocket = (token) => {
  if (socket?.connected) return socket; // reuse if already alive

  socket = io('http://localhost:5000', {
    auth: { token },
    autoConnect: true,
    reconnectionAttempts: 5, // retry up to 5 times before giving up
  });

  // ─── Connection lifecycle logging ─────────────────────────────────────────
  socket.on('connect', () => {
    logger.success('Socket connected', { socketId: socket.id });
  });

  socket.on('disconnect', (reason) => {
    logger.warn('Socket disconnected', { reason });
  });

  socket.on('connect_error', (err) => {
    logger.error('Socket connection error', { error: err.message });
  });

  socket.on('reconnect', (attempt) => {
    logger.info('Socket reconnected', { attempt });
  });

  return socket;
};

/**
 * disconnectSocket — Gracefully closes the connection and resets the module
 * reference. Called on logout so the next user starts with a fresh socket.
 */
export const disconnectSocket = () => {
  if (socket) {
    logger.info('Socket disconnecting (logout)');
    socket.disconnect();
    socket = null;
  }
};

/**
 * getSocket — Returns the current socket instance (may be null if not connected).
 * Components call this inside event handlers to avoid stale closure issues.
 *
 * @returns {import('socket.io-client').Socket | null}
 */
export const getSocket = () => socket;
