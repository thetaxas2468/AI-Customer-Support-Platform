// ─── Admin routes (admin only) ────────────────────────────────────────────────
// All routes here are protected by protect + authorize('admin') applied globally
// at the bottom via router.use().
//
// GET   /api/admin/stats           — aggregated dashboard numbers
// GET   /api/admin/agents          — per-agent ticket performance
// GET   /api/admin/users           — full user list
// PATCH /api/admin/users/:id/role  — change a user's role
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const Ticket = require('../models/Ticket');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// Apply auth to every route in this file — no route is publicly accessible
router.use(protect, authorize('admin'));

// ─── GET /stats ───────────────────────────────────────────────────────────────
// Returns all the numbers needed to render the admin dashboard charts:
//   - simple counts (total, open, closed, agents, customers)
//   - sentiment breakdown (pie chart)
//   - tickets created per day over the last 30 days (line chart)
//   - ticket count by priority (bar chart)
//
// @returns {object} stats object with multiple aggregation results
router.get('/stats', async (req, res) => {
  try {
    // Run all simple counts in parallel for speed
    const [totalTickets, openTickets, closedTickets, totalAgents, totalCustomers] =
      await Promise.all([
        Ticket.countDocuments(),
        Ticket.countDocuments({ status: 'open' }),
        Ticket.countDocuments({ status: 'closed' }),
        User.countDocuments({ role: 'agent' }),
        User.countDocuments({ role: 'customer' }),
      ]);

    // Group tickets by their sentiment value → used for the pie chart
    const sentimentCounts = await Ticket.aggregate([
      { $group: { _id: '$sentiment', count: { $sum: 1 } } },
    ]);

    // Group tickets by creation date (YYYY-MM-DD) → used for the line chart
    const ticketsByDay = await Ticket.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }, // only show the last 30 days
    ]);

    // Group tickets by priority → used for the priority bar chart
    const priorityCounts = await Ticket.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    res.json({
      totalTickets,
      openTickets,
      closedTickets,
      totalAgents,
      totalCustomers,
      sentimentCounts,
      ticketsByDay,
      priorityCounts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /agents ──────────────────────────────────────────────────────────────
// Returns all agents with two performance metrics:
//   assigned — total tickets ever assigned to them
//   resolved — tickets they closed
// Used for the agent performance bar chart.
//
// @returns {Array<{ agent, assigned: number, resolved: number }>}
router.get('/agents', async (req, res) => {
  try {
    const agents = await User.find({ role: 'agent' }).select('name email createdAt');

    // For each agent, run two counts in parallel
    const performance = await Promise.all(
      agents.map(async (agent) => {
        const assigned = await Ticket.countDocuments({ assignedAgent: agent._id });
        const resolved = await Ticket.countDocuments({
          assignedAgent: agent._id,
          status: 'closed',
        });
        return { agent, assigned, resolved };
      })
    );

    res.json(performance);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /users ───────────────────────────────────────────────────────────────
// Returns all users (password excluded), newest first.
// Used in the admin Users table to see and manage all accounts.
//
// @returns {Array<User>}
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── PATCH /users/:id/role ────────────────────────────────────────────────────
// Promotes or demotes a user by changing their role.
// Only 'customer', 'agent', and 'admin' are valid — anything else returns 400.
//
// @param id   - MongoDB ObjectId of the target user (URL param)
// @body  role - New role string
// @returns Updated User document (password excluded)
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['customer', 'agent', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select(
      '-password'
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
