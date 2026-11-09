import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [ev, setEv] = useState(null);
  const [registered, setRegistered] = useState(false);
  const [waitPos, setWaitPos] = useState(null);
  const [fav, setFav] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api(`/events/${id}`);
      setEv(d.event);
      if (user?.role === 'student') {
        const [r, w, f] = await Promise.all([
          api('/registrations/mine'), api('/waitlist/mine'), api('/favorites/mine'),
        ]);
        setRegistered(r.registrations.some((x) => x.event_id === d.event.id));
        const wl = w.waitlist.find((x) => x.event_id === d.event.id);
        setWaitPos(wl ? wl.position : null);
        setFav(f.events.some((x) => x.id === d.event.id));
      }
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => { load(); }, [load]);

  const act = async (fn, ok) => {
    if (!user) return nav('/login');
    setBusy(true);
    try {
      await fn();
      setMsg({ type: 'ok', text: ok });
      await load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const toggleFav = () =>
    act(() => api(`/events/${id}/favorite`, { method: 'POST', body: { favorite: !fav } }),
      fav ? 'Removed from saved events' : 'Saved to your events');

  if (loading) return <p className="container muted">Loading...</p>;
  if (!ev) return <p className="container error">{msg.text || 'Event not found.'}</p>;

  const full = ev.seats_available < 1;
  const past = new Date(ev.event_date) < new Date();
  const canAct = user?.role === 'student' && !past;

  return (
    <div className="detail-page">
      {msg.text && <div className={msg.type === 'error' ? 'message error' : 'message success'}>{msg.text}</div>}

      <div className="detail-hero">
        {ev.image_url ? (
          <img src={ev.image_url} alt={ev.title} className="detail-image" />
        ) : (
          <div className="detail-image event-image-pattern" />
        )}
      </div>

      <div className="detail-body">
        <div className="detail-head">
          <div>
            <span className="event-category">{ev.category}</span>
            <h1>{ev.title}</h1>
            <p className="muted">Organized by {ev.organizer_name}</p>
          </div>
          {canAct && (
            <button className={`fav-btn ${fav ? 'on' : ''}`} onClick={toggleFav} disabled={busy} title="Save event">
              {fav ? '♥ Saved' : '♡ Save'}
            </button>
          )}
        </div>

        <p className="detail-desc">{ev.description || 'No description provided.'}</p>

        <div className="event-details detail-meta">
          <div><span>DATE & TIME</span><strong>{new Date(ev.event_date).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</strong></div>
          <div><span>VENUE</span><strong>{ev.venue}</strong></div>
          <div><span>SEATS</span><strong>{ev.seats_available} / {ev.capacity} available</strong></div>
          {ev.waitlist_count > 0 && <div><span>WAITLIST</span><strong>{ev.waitlist_count} waiting</strong></div>}
        </div>

        <div className="row">
          <Link to="/events" className="btn ghost">← Back to events</Link>
          {canAct && (registered ? (
            <button className="btn danger" disabled={busy}
              onClick={() => act(() => api(`/events/${id}/register`, { method: 'DELETE' }), 'Registration cancelled')}>
              Cancel registration
            </button>
          ) : waitPos ? (
            <span className="badge Pending">Waitlist position #{waitPos}</span>
          ) : full ? (
            <button className="btn" disabled={busy}
              onClick={() => act(() => api(`/events/${id}/waitlist`, { method: 'POST' }), `You're on the waitlist`)}>
              Join waitlist
            </button>
          ) : (
            <button className="btn" disabled={busy}
              onClick={() => act(() => api(`/events/${id}/register`, { method: 'POST' }), `You're registered for "${ev.title}"`)}>
              Register
            </button>
          ))}
        </div>
        {waitPos && canAct && (
          <button className="link-btn" disabled={busy}
            onClick={() => act(() => api(`/events/${id}/waitlist`, { method: 'DELETE' }), 'Left waitlist')}>
            Leave waitlist
          </button>
        )}
      </div>
    </div>
  );
}
