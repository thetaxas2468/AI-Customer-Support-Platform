const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * protect — Express middleware that verifies the JWT on every protected route.
 *
 * Reads the "Authorization: Bearer <token>" header, verifies it against
 * JWT_SECRET, then loads the matching User from MongoDB and attaches it
 * to req.user so downstream route handlers can use it.
 *
 * @param {import('express').Request}  req  - Must have headers.authorization = "Bearer <token>"
 * @param {import('express').Response} res  - Sends 401 if token is missing or invalid
 * @param {import('express').NextFunction} next - Called when token is valid
 * @returns {void}
 */
const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  // No token at all → reject immediately
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    // Extract the token string after "Bearer "
    const token = header.split(' ')[1];

    // Decode and verify signature; throws if expired or tampered
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch the real user from DB (excluding the password hash)
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) return res.status(401).json({ message: 'User not found' });

    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

/**
 * authorize — Factory that returns a middleware restricting a route to
 * specific roles (e.g. 'agent', 'admin').
 *
 * Must be used AFTER protect, because it reads req.user.role.
 *
 * @param {...string} roles - One or more allowed roles (e.g. 'agent', 'admin')
 * @returns {import('express').RequestHandler} Middleware that sends 403 if role not allowed
 *
 * @example
 * router.get('/admin-only', protect, authorize('admin'), handler)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};

module.exports = { protect, authorize };
