// Sends a reminder notification to registered students ~24h before an event.
// Runs hourly via setInterval (started from server.js). Tracks progress with
// events.reminder_sent_at so each event is reminded exactly once.
const { query } = require('../config/db');
const { notify } = require('./notification');

const REMINDER_HOURS = Number(process.env.REMINDER_HOURS) || 24;

async function sendReminders() {
  const { rows: events } = await query(
    `SELECT id, title, venue, event_date FROM events
     WHERE status = 'Approved' AND reminder_sent_at IS NULL
       AND event_date > now() AND event_date <= now() + ($1 || ' hours')::interval`,
    [REMINDER_HOURS]
  );
  for (const ev of events) {
    const { rows: students } = await query(
      `SELECT u.id, u.email FROM registrations r JOIN users u ON u.id = r.student_id
       WHERE r.event_id = $1 AND r.status = 'registered'`,
      [ev.id]
    );
    const when = new Date(ev.event_date).toLocaleString();
    for (const s of students) {
      await notify(s.email, 'Event reminder', `Reminder: "${ev.title}" is happening ${when} at ${ev.venue}.`, {
        userId: s.id,
        type: 'reminder',
        link: `/events/${ev.id}`,
      });
    }
    await query('UPDATE events SET reminder_sent_at = now() WHERE id = $1', [ev.id]);
    console.log(`[REMINDER] notified ${students.length} student(s) for event ${ev.id} ("${ev.title}")`);
  }
}

function startReminderJob() {
  const run = () => sendReminders().catch((e) => console.error('[REMINDER] job failed:', e.message));
  setTimeout(run, 60_000).unref(); // first run shortly after boot
  setInterval(run, 60 * 60 * 1000).unref(); // then hourly
}

module.exports = { startReminderJob, sendReminders };
