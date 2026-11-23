const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const config = require('../config');
const { signToken, authenticate } = require('../auth');
const { AppError, ValidationError } = require('../domain/errors');

const router = express.Router();

const DUMMY_HASH = bcrypt.hashSync('dummy-password', config.bcryptRounds);

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new ValidationError('validation_failed', [{ field: 'email/password', code: 'required' }]);
  }
  const rows = await db.query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  const user = rows[0];
  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !user.active) {
    throw new AppError(401, 'unknown_account');
  }
  if (!passwordOk) {
    throw new AppError(401, 'invalid_credentials');
  }
  const profile = { id: user.id, name: user.name, email: user.email, role: user.role, level: user.level };
  res.json({ token: signToken(profile), user: profile });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
