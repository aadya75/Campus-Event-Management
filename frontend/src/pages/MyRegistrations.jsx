import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function MyRegistrations() {
  const [items, setItems] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [error, setError] = useState('');

  const load = () => {
    api('/registrations/mine').then((d) => setItems(d.registrations)).catch((e) => setError(e.message));
    api('/waitlist/mine').then((d) => setWaitlist(d.waitlist)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    try { await api(`/events/${id}/register`, { method: 'DELETE' }); load(); }
    catch (e) { setError(e.message); }
  };
  const leaveWaitlist = async (id) => {
    try { await api(`/events/${id}/waitlist`, { method: 'DELETE' }); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <>
      <h2>My Registrations</h2>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="muted">You have not registered for any events yet.</p>}
      {items.map((r) => (
        <div className="card row" key={r.id}>
          <div><h3>{r.title}</h3><p className="muted">{new Date(r.event_date).toLocaleString()} · {r.venue}</p></div>
          <button className="btn danger" onClick={() => cancel(r.event_id)}>Cancel</button>
        </div>
      ))}

      {waitlist.length > 0 && (
        <>
          <h2>My Waitlist</h2>
          {waitlist.map((w) => (
            <div className="card row" key={w.id}>
              <div>
                <h3>{w.title} <span className="badge Pending">#{w.position} in line</span></h3>
                <p className="muted">{new Date(w.event_date).toLocaleString()} · {w.venue} · {w.seats_available} seats left</p>
              </div>
              <button className="btn danger" onClick={() => leaveWaitlist(w.event_id)}>Leave</button>
            </div>
          ))}
        </>
      )}
    </>
  );
}
