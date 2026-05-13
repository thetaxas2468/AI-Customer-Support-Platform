// ─── Groq AI client ───────────────────────────────────────────────────────────
// Groq is a FREE alternative to OpenAI. Sign up at https://console.groq.com
// and generate a free API key — no credit card required.
//
// The groq-sdk is API-compatible with the OpenAI SDK, so all calls in the
// routes use the exact same syntax (chat.completions.create, audio.transcriptions.create).
//
// Models used in this project:
//   llama-3.3-70b-versatile  — high-quality replies and summaries
//   llama-3.1-8b-instant     — fast single-word sentiment classification
//   whisper-large-v3-turbo   — voice message transcription (same as OpenAI Whisper)
//
// Free tier limits (more than enough for development):
//   Chat  → 6,000 tokens/min,  100 requests/min
//   Audio → 7,200 seconds/hr,   20 requests/min
// ─────────────────────────────────────────────────────────────────────────────
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = groq;
