const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

// List my notifications (latest 50) + unread count
router.get('/notifications', async (req, res, next) => {
  try {
    const [{ rows }, { rows: count }] = await Promise.all([
      query(
        `SELECT id, type, title, body, link, read_at, created_at
         FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
        [req.user.id]
      ),
      query('SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL', [
        req.user.id,
      ]),
    ]);
    res.json({ notifications: rows, unread: count[0].n });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/:id(\\d+)/read', async (req, res, next) => {
  try {
    const { rows } = await query(
      `UPDATE notifications SET read_at = now()
       WHERE id = $1 AND user_id = $2 AND read_at IS NULL RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (!rows[0]) throw new HttpError(404, 'Notification not found');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/read-all', async (req, res, next) => {
  try {
    await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [
      req.user.id,
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
