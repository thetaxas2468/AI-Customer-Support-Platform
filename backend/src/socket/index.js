// ─── Socket.IO server ─────────────────────────────────────────────────────────
// Handles all real-time events for the chat system.
//
// Connection flow:
//   1. Client connects with { auth: { token } } in handshake
//   2. Middleware verifies the JWT — unauthenticated sockets are rejected
//   3. Client emits 'join_ticket' to subscribe to a room
//   4. Messages sent via 'send_message' are saved to MongoDB then broadcast
//      to everyone in the same ticket room
//
// Events emitted TO clients:
//   new_message   — a message was sent (includes tempId for optimistic UI)
//   user_typing   — someone in the room started/stopped typing
//   message_seen  — a user has read a specific message
//   message_error — sending a message failed (client can show an error state)
// ─────────────────────────────────────────────────────────────────────────────
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

/**
 * initSocket — Attaches Socket.IO to the existing HTTP server and sets up
 * all event listeners. Called once at app startup before listen().
 *
 * @param {import('http').Server} httpServer - The Node HTTP server
 * @returns {import('socket.io').Server} The Socket.IO server instance
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  // ─── Auth middleware ────────────────────────────────────────────────────────
  // Runs before every connection. Verifies the JWT and attaches the decoded
  // payload (id, role) to socket.user for use in event handlers below.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { id: userId, role } = socket.user;

    // ── join_ticket ──────────────────────────────────────────────────────────
    // Client calls this when they open a ticket chat page.
    // Joins the Socket.IO room so they receive messages for that ticket.
    socket.on('join_ticket', (ticketId) => {
      socket.join(`ticket:${ticketId}`);
    });

    // ── leave_ticket ─────────────────────────────────────────────────────────
    // Client calls this when they navigate away from the chat page.
    socket.on('leave_ticket', (ticketId) => {
      socket.leave(`ticket:${ticketId}`);
    });

    // ── send_message ─────────────────────────────────────────────────────────
    // Saves the message to MongoDB, then broadcasts it to all clients in the
    // ticket room. The tempId from the client is echoed back so the optimistic
    // UI bubble can be replaced with the real persisted message.
    //
    // @param { ticketId, message, tempId } data
    socket.on('send_message', async (data) => {
      const { ticketId, message, tempId } = data;
      try {
        const Message = require('../models/Message');
        const Ticket = require('../models/Ticket');

        const ticket = await Ticket.findById(ticketId);
        if (!ticket) return; // silently ignore if ticket no longer exists

        const saved = await Message.create({
          ticket: ticketId,
          sender: userId,
          content: message,
          senderRole: role,
        });

        // Populate sender so the client can display name without extra requests
        const populated = await saved.populate('sender', 'name role');

        // Broadcast to everyone in the room (including the sender)
        io.to(`ticket:${ticketId}`).emit('new_message', {
          ...populated.toObject(),
          tempId, // client uses this to replace the optimistic bubble
        });

        // Touch the ticket's updatedAt so it sorts to the top of lists
        await Ticket.findByIdAndUpdate(ticketId, { updatedAt: new Date() });
      } catch (err) {
        // Tell only the sender that something went wrong
        socket.emit('message_error', { tempId, error: err.message });
      }
    });

    // ── typing ───────────────────────────────────────────────────────────────
    // Forwarded to all OTHER users in the ticket room.
    // Client debounces this and sends isTyping=false after 1.5s of silence.
    //
    // @param { ticketId, isTyping: boolean } data
    socket.on('typing', ({ ticketId, isTyping }) => {
      socket.to(`ticket:${ticketId}`).emit('user_typing', { userId, isTyping });
    });

    // ── mark_seen ────────────────────────────────────────────────────────────
    // Records that this user has read a specific message.
    // Adds userId to Message.seenBy and broadcasts the update to the room.
    //
    // @param { ticketId, messageId } data
    socket.on('mark_seen', async ({ ticketId, messageId }) => {
      try {
        const Message = require('../models/Message');
        // $addToSet prevents duplicate entries in the seenBy array
        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { seenBy: userId },
        });
        io.to(`ticket:${ticketId}`).emit('message_seen', { messageId, userId });
      } catch {}
    });

    socket.on('disconnect', () => {});
  });

  return io;
};

/**
 * getIO — Returns the active Socket.IO instance.
 * Used by route handlers (e.g. voice upload) that need to emit events
 * outside of a socket event callback.
 *
 * @returns {import('socket.io').Server}
 * @throws {Error} If called before initSocket()
 */
const getIO = () => {
  if (!io) throw new Error('Socket not initialized');
  return io;
};

module.exports = { initSocket, getIO };
