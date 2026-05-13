// ─── Entry point ────────────────────────────────────────────────────────────
// Boots Express, attaches Socket.IO to the same HTTP server, connects to
// MongoDB, registers all route groups, and starts listening.
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const connectDB = require('./config/db');
const { initSocket } = require('./socket');
const logger = require('./utils/logger');
const requestLogger = require('./middleware/requestLogger');

// Route modules — each covers one resource
const authRoutes    = require('./routes/auth');
const ticketRoutes  = require('./routes/tickets');
const messageRoutes = require('./routes/messages');
const aiRoutes      = require('./routes/ai');
const adminRoutes   = require('./routes/admin');
const logsRoutes    = require('./routes/logs');

const app = express();

// Socket.IO needs the raw HTTP server, not the Express app
const httpServer = createServer(app);

// Attach Socket.IO and connect to MongoDB before handling any requests
initSocket(httpServer);
connectDB();

// ─── Global middleware ────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(requestLogger); // logs every request + response to logs/app.log

// ─── API routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);    // register, login, me
app.use('/api/tickets',  ticketRoutes);  // create, list, update tickets
app.use('/api/messages', messageRoutes); // get messages
app.use('/api/ai',       aiRoutes);      // suggest reply, summarize, sentiment
app.use('/api/admin',    adminRoutes);   // stats, agents, user management
app.use('/api/logs',     logsRoutes);    // receive frontend log entries

// Simple health-check used by deployment platforms
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => logger.info(`Server running on port ${PORT}`));
