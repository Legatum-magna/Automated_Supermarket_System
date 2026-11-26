const express = require('express');
const pool = require('../db');

const router = express.Router();

// POST /api/auth/login - Verify username, password, and role from users table
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ ok: false, error: 'Username and password are required' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, username, password, role FROM users WHERE username = ? LIMIT 1',
      [String(username).trim()]
    );

    if (rows.length === 0 || rows[0].password !== String(password)) {
      return res.status(401).json({ ok: false, error: 'Invalid username or password' });
    }

    const user = rows[0];
    res.json({
      ok: true,
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ ok: false, error: 'Login failed due to server error' });
  }
});

module.exports = router;