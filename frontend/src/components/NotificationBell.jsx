import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

export default function NotificationBell() {
  const { user } = useAuth();
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const load = () => api('/notifications').then(setData).catch(() => {});

  useEffect(() => {
    if (!user) return undefined;
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const markRead = async (n) => {
    if (!n.read_at) {
      await api(`/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {});
      load();
    }
    if (n.link) setOpen(false);
  };
  const markAll = async () => {
    await api('/notifications/read-all', { method: 'POST' }).catch(() => {});
    load();
  };

  if (!user) return null;

  return (
    <div className="notif-bell" ref={ref}>
      <button className="notif-btn" onClick={() => setOpen(!open)} aria-label="Notifications">
        <BellIcon />
        {data.unread > 0 && <span className="notif-badge">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="notif-dropdown">
          <div className="notif-head">
            <strong>Notifications</strong>
            {data.unread > 0 && (
              <button className="link-btn" onClick={markAll}>Mark all read</button>
            )}
          </div>
          {data.notifications.length === 0 && <p className="muted notif-empty">Nothing yet.</p>}
          {data.notifications.map((n) => (
            <div key={n.id} className={`notif-item ${n.read_at ? '' : 'unread'}`}>
              {n.link ? (
                <Link to={n.link} onClick={() => markRead(n)}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </Link>
              ) : (
                <div onClick={() => markRead(n)}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </div>
              )}
              <small>{new Date(n.created_at).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
