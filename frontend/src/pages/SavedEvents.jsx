import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function SavedEvents() {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('/favorites/mine').then((d) => setEvents(d.events)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const unfav = async (id) => {
    try {
      await api(`/events/${id}/favorite`, { method: 'POST', body: { favorite: false } });
      load();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h2>Saved Events</h2>
      {error && <p className="error">{error}</p>}
      {events.length === 0 && <p className="muted">No saved events yet. Tap ♡ on any event to save it.</p>}
      <div className="grid">
        {events.map((ev) => (
          <div className="card" key={ev.id}>
            <span className="tag">{ev.category}</span>
            <h3><Link to={`/events/${ev.id}`}>{ev.title}</Link></h3>
            <p className="muted">{new Date(ev.event_date).toLocaleString()} · {ev.venue}</p>
            <p className="muted">{ev.seats_available}/{ev.capacity} seats left</p>
            <button className="btn small ghost" onClick={() => unfav(ev.id)}>Remove</button>
          </div>
        ))}
      </div>
    </>
  );
}
