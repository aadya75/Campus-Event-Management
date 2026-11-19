const express = require('express');
const { query } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

// Admin: list all users with registration counts
router.get('/users', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
        (SELECT COUNT(*) FROM events e WHERE e.organizer_id = u.id) AS events_created,
        (SELECT COUNT(*) FROM registrations r WHERE r.student_id = u.id AND r.status = 'registered') AS registrations
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
