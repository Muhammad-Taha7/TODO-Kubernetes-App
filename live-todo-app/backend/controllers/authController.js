const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const { syncUsersToJson } = require('../services/jsonSyncService');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName || user.username,
  };
}

exports.signup = async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const displayName = typeof req.body.displayName === 'string' ? req.body.displayName.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (username.length < 3 || !/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({
        error: 'Username must be at least 3 characters (letters, numbers, underscores only).',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({ error: 'Username is already taken.' });
    }

    const user = await User.create({
      username,
      displayName: displayName || username,
      passwordHash: hashPassword(password),
    });

    await syncUsersToJson();

    const userData = formatUser(user);
    const token = signToken(userData);
    res.status(201).json({ token, user: userData });
  } catch (error) {
    res.status(500).json({ error: 'Signup failed', details: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = await User.findOne({ username });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const userData = formatUser(user);
    const token = signToken(userData);
    res.json({ token, user: userData });
  } catch (error) {
    res.status(500).json({ error: 'Login failed', details: error.message });
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};
