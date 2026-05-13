const mongoose = require('mongoose');

// ─── Schema ───────────────────────────────────────────────────────────────────
// A Ticket represents a single support request raised by a customer.
// It tracks the lifecycle (status), urgency (priority), how the customer
// feels (sentiment set by AI), and an AI-generated summary of the conversation.
// ─────────────────────────────────────────────────────────────────────────────
const ticketSchema = new mongoose.Schema(
  {
    subject:       { type: String, required: true, trim: true },

    // The customer who opened the ticket
    customer:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // The agent currently handling it (null = unassigned)
    assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Lifecycle: open → pending (agent picked it up) → closed | escalated
    status: {
      type: String,
      enum: ['open', 'pending', 'closed', 'escalated'],
      default: 'open',
    },

    // How urgent the ticket is (can be set manually by agents)
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },

    // Detected by the AI sentiment route — auto-updated after analysis
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'negative', 'angry'],
      default: 'neutral',
    },

    // 2-3 sentence AI-generated summary saved after the agent clicks "Summarize"
    summary:      { type: String, default: '' },
    tags:         [{ type: String }],

    // Snapshot of the last message text for list previews (updated via socket)
    lastMessage:  { type: String, default: '' },
    messageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ticket', ticketSchema);
