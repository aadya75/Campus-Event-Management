const express = require('express');
const { query } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate, authorize('student'));

// My saved events (full event rows, upcoming approved first)
router.get('/favorites/mine', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT e.*, u.name AS organizer_name,
        (SELECT COUNT(*) FROM waitlist w WHERE w.event_id = e.id) AS waitlist_count
       FROM favorites f JOIN events e ON e.id = f.event_id
       JOIN users u ON u.id = e.organizer_id
       WHERE f.student_id = $1 AND e.status = 'Approved' AND e.event_date >= now()
       ORDER BY e.event_date ASC`,
      [req.user.id]
    );
    res.json({ events: rows });
  } catch (err) {
    next(err);
  }
});

// Favorite / unfavorite toggle. Body: { favorite: bool }
router.post('/events/:id(\\d+)/favorite', async (req, res, next) => {
  try {
    const fav = req.body?.favorite !== false;
    if (fav) {
      const { rows: ev } = await query(
        `INSERT INTO favorites (student_id, event_id)
         SELECT $1, id FROM events WHERE id = $2 AND status = 'Approved'
         ON CONFLICT DO NOTHING RETURNING event_id`,
        [req.user.id, req.params.id]
      );
      if (!ev[0]) throw new HttpError(404, 'Event not found');
    } else {
      await query('DELETE FROM favorites WHERE student_id = $1 AND event_id = $2', [
        req.user.id,
        req.params.id,
      ]);
    }
    res.json({ favorite: fav });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
