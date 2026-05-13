// ─── Message routes ───────────────────────────────────────────────────────────
// GET /api/messages/:ticketId — load the full message history for a ticket
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const Message = require('../models/Message');
const Ticket = require('../models/Ticket');
const { protect } = require('../middleware/auth');

// ─── GET /:ticketId ───────────────────────────────────────────────────────────
// Returns all messages for a ticket in chronological order.
// Access is restricted: only the ticket's customer or any agent/admin can read it.
// Populates sender name and role for display in the chat UI.
router.get('/:ticketId', protect, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    const isOwner = ticket.customer.toString() === req.user._id.toString();
    const isAgentOrAdmin = ['agent', 'admin'].includes(req.user.role);
    if (!isOwner && !isAgentOrAdmin) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = await Message.find({ ticket: req.params.ticketId })
      .sort({ createdAt: 1 })
      .populate('sender', 'name role');
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
