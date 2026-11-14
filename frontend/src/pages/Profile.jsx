import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const body = { name };
      if (password) body.password = password;
      await updateProfile(body);
      setPassword('');
      setMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card form" style={{ maxWidth: 480 }}>
      <h2>Profile</h2>
      <p className="muted">{user?.email} · {user?.role}</p>
      {msg.text && <p className={msg.type === 'error' ? 'error' : 'success'}>{msg.text}</p>}
      <form onSubmit={save}>
        <label>Name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>New password <small className="muted">(leave blank to keep current)</small>
          <input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
        </label>
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
      </form>
    </div>
  );
}
