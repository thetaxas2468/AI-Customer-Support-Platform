const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─── Schema ───────────────────────────────────────────────────────────────────
// Stores every person who can log in: customers, support agents, and admins.
// The password is NEVER stored in plain text — see the pre-save hook below.
// ─────────────────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    // Controls what the user can access (see middleware/auth.js authorize)
    role:     { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' },
    isActive: { type: Boolean, default: true },
    avatar:   { type: String, default: '' },
  },
  { timestamps: true } // auto adds createdAt / updatedAt
);

// ─── Pre-save hook ────────────────────────────────────────────────────────────
// Hashes the password with bcrypt (cost factor 10) whenever it changes.
// Skips hashing if password was not modified (e.g. updating name only).
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ─── Instance methods ─────────────────────────────────────────────────────────

/**
 * comparePassword — Checks a plain-text password against the stored hash.
 *
 * @param {string} plain - The raw password submitted by the user
 * @returns {Promise<boolean>} true if the password matches
 */
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

/**
 * toPublic — Returns the user object without the password field.
 * Used when sending user data to the client so the hash is never exposed.
 *
 * @returns {object} Plain user object with password removed
 */
userSchema.methods.toPublic = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
