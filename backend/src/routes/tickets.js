// ─── Ticket routes ────────────────────────────────────────────────────────────
// POST   /api/tickets           — customer creates a new ticket
// GET    /api/tickets/my        — customer lists their own tickets
// GET    /api/tickets           — agent/admin lists all tickets (filterable)
// GET    /api/tickets/:id       — any participant fetches a single ticket
// PATCH  /api/tickets/:id       — agent/admin updates status/priority/etc.
// POST   /api/tickets/:id/assign — agent assigns the ticket to themselves
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const Ticket = require('../models/Ticket');
const Message = require('../models/Message');
const { protect, authorize } = require('../middleware/auth');

// ─── POST / ───────────────────────────────────────────────────────────────────
// Any logged-in user can open a ticket (typically a customer).
// Body: { subject }
// Returns: the new Ticket document
router.post('/', protect, async (req, res) => {
  try {
    const { subject } = req.body;
    if (!subject) return res.status(400).json({ message: 'Subject required' });
    const ticket = await Ticket.create({ subject, customer: req.user._id });
    res.status(201).json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /my ──────────────────────────────────────────────────────────────────
// Returns only the tickets belonging to the currently logged-in customer.
// Sorted newest-first, includes assigned agent name for display.
router.get('/my', protect, async (req, res) => {
  try {
    const tickets = await Ticket.find({ customer: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('assignedAgent', 'name');
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET / ────────────────────────────────────────────────────────────────────
// Agent/admin view — all tickets with optional filters:
//   ?status=open|pending|closed|escalated
//   ?priority=low|medium|high
//   ?assigned=me   (only tickets assigned to the caller)
router.get('/', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.status)   filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.assigned === 'me') filter.assignedAgent = req.user._id;

    const tickets = await Ticket.find(filter)
      .sort({ updatedAt: -1 })
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name');
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /:id ─────────────────────────────────────────────────────────────────
// Returns a single ticket. Accessible by the ticket's customer OR any agent/admin.
// Returns 403 if a different customer tries to read someone else's ticket.
router.get('/:id', protect, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name email');

    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    // Ownership check: the customer can only see their own ticket
    const isOwner = ticket.customer._id.toString() === req.user._id.toString();
    const isAgentOrAdmin = ['agent', 'admin'].includes(req.user.role);
    if (!isOwner && !isAgentOrAdmin) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── PATCH /:id ───────────────────────────────────────────────────────────────
// Agent/admin can update any combination of: status, priority, assignedAgent,
// summary (AI-generated), or sentiment.
// Body: { status?, priority?, assignedAgent?, summary?, sentiment? }
// Returns: updated Ticket with customer and agent populated
router.patch('/:id', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    const { status, priority, assignedAgent, summary, sentiment } = req.body;
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { status, priority, assignedAgent, summary, sentiment },
      { new: true, runValidators: true }
    ).populate('customer assignedAgent', 'name email');

    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /:id/assign ─────────────────────────────────────────────────────────
// Shortcut for an agent to assign a ticket to themselves and set it to "pending".
// Returns: updated Ticket
router.post('/:id/assign', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { assignedAgent: req.user._id, status: 'pending' },
      { new: true }
    ).populate('customer assignedAgent', 'name email');
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
