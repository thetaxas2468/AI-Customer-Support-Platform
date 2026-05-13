// ─── Auth routes ─────────────────────────────────────────────────────────────
// POST /api/auth/register  — create a new account, return token + user
// POST /api/auth/login     — verify credentials, return token + user
// GET  /api/auth/me        — return the logged-in user (requires token)
// ─────────────────────────────────────────────────────────────────────────────
const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

/**
 * signToken — Creates a signed JWT for a user that expires in 7 days.
 *
 * @param {object} user - Mongoose User document (needs _id and role)
 * @returns {string} Signed JWT string
 */
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// ─── POST /register ───────────────────────────────────────────────────────────
// Body: { name, email, password, role? }
// Prevents self-promotion to admin — only 'customer' or 'agent' are allowed.
// Returns: { token, user }  (password excluded)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields required' });
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    // Only allow 'customer' or 'agent' via self-registration
    const allowedRoles = ['customer', 'agent'];
    const userRole = allowedRoles.includes(role) ? role : 'customer';

    const user = await User.create({ name, email, password, role: userRole });
    const token = signToken(user);
    res.status(201).json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /login ──────────────────────────────────────────────────────────────
// Body: { email, password }
// Returns: { token, user }  (password excluded)
// Uses a generic "Invalid credentials" message to avoid leaking which field is wrong.
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // comparePassword is a bcrypt check defined on the User model
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /me ─────────────────────────────────────────────────────────────────
// Returns the currently authenticated user (attached by the protect middleware).
// Used on app startup to restore session without re-entering credentials.
router.get('/me', protect, (req, res) => {
  res.json(req.user);
});

module.exports = router;
