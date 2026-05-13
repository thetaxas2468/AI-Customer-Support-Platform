// ─── AI routes (agent/admin only) ────────────────────────────────────────────
// POST /api/ai/suggest/:ticketId   — generate a suggested reply based on history
// POST /api/ai/summarize/:ticketId — summarize the conversation and save it
// POST /api/ai/sentiment/:ticketId — detect customer sentiment and save it
//
// All three routes use Groq (free) instead of OpenAI.
// The groq-sdk is API-compatible so the call syntax is identical.
//
// Models:
//   llama-3.3-70b-versatile — used for suggest + summarize (quality matters)
//   llama-3.1-8b-instant    — used for sentiment (one word, speed matters)
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const groq = require('../services/openai'); // file is named openai.js but exports a Groq client
const Message = require('../models/Message');
const Ticket = require('../models/Ticket');
const { protect, authorize } = require('../middleware/auth');

// ─── POST /suggest/:ticketId ──────────────────────────────────────────────────
// Builds a chat history from the last 20 messages and asks Llama to suggest
// what the agent should say next. The suggestion is shown in the agent sidebar
// and can be copied into the message input.
//
// @param ticketId - MongoDB ObjectId of the ticket (URL param)
// @returns { suggestion: string }
router.post('/suggest/:ticketId', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    // Fetch the most recent 20 messages to keep the prompt short
    const messages = await Message.find({ ticket: req.params.ticketId })
      .sort({ createdAt: 1 })
      .limit(20)
      .populate('sender', 'name role');

    // Map to the chat format: customer messages = 'user', everyone else = 'assistant'
    const history = messages.map((m) => ({
      role: m.senderRole === 'customer' ? 'user' : 'assistant',
      content: `${m.sender.name}: ${m.content}`,
    }));

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile', // best free Groq model for natural replies
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful customer support agent. Respond professionally and empathetically. Keep replies concise.',
        },
        ...history,
        { role: 'user', content: 'Suggest a reply to the customer.' },
      ],
      max_tokens: 300,
    });

    res.json({ suggestion: response.choices[0].message.content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /summarize/:ticketId ────────────────────────────────────────────────
// Reads all messages, formats them as a readable conversation log,
// asks Llama to produce a 2-3 sentence summary, then SAVES it to the Ticket.
//
// @param ticketId - MongoDB ObjectId of the ticket (URL param)
// @returns { summary: string }
router.post('/summarize/:ticketId', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    const messages = await Message.find({ ticket: req.params.ticketId })
      .sort({ createdAt: 1 })
      .populate('sender', 'name role');

    if (messages.length === 0) {
      return res.json({ summary: 'No messages to summarize.' });
    }

    // Build a plain-text transcript: "Alice (customer): Hi, I can't login"
    const conversation = messages
      .map((m) => `${m.sender.name} (${m.senderRole}): ${m.content}`)
      .join('\n');

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content:
            'Summarize this customer support conversation in 2-3 sentences. Include the main issue and resolution status.',
        },
        { role: 'user', content: conversation },
      ],
      max_tokens: 200,
    });

    const summary = response.choices[0].message.content;

    // Persist the summary so the agent sidebar can show it without re-running AI
    await Ticket.findByIdAndUpdate(req.params.ticketId, { summary });

    res.json({ summary });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /sentiment/:ticketId ────────────────────────────────────────────────
// Reads the 10 most recent CUSTOMER messages and asks Llama to classify the
// overall feeling. Result is saved to the Ticket.
//
// Uses the smaller/faster model because the task is a single-word classification.
//
// @param ticketId - MongoDB ObjectId of the ticket (URL param)
// @returns { sentiment: 'positive' | 'neutral' | 'negative' | 'angry' }
router.post('/sentiment/:ticketId', protect, authorize('agent', 'admin'), async (req, res) => {
  try {
    // Only look at customer messages — agent text shouldn't influence the score
    const messages = await Message.find({
      ticket: req.params.ticketId,
      senderRole: 'customer',
    })
      .sort({ createdAt: -1 })
      .limit(10);

    if (messages.length === 0) {
      return res.json({ sentiment: 'neutral' });
    }

    const text = messages.map((m) => m.content).join(' ');

    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant', // faster small model — one-word answer is enough
      messages: [
        {
          role: 'system',
          content:
            'Analyze the sentiment of this customer support message. Reply with ONLY one word: positive, neutral, negative, or angry.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 5,
    });

    const raw = response.choices[0].message.content.toLowerCase().trim();

    // Validate — LLM sometimes adds punctuation or extra words
    const allowed = ['positive', 'neutral', 'negative', 'angry'];
    const sentiment = allowed.includes(raw) ? raw : 'neutral';

    await Ticket.findByIdAndUpdate(req.params.ticketId, { sentiment });

    res.json({ sentiment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
