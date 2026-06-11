import { useState } from 'react';
import { api } from '../api';

export default function Login({ onDone }: { onDone: () => void }) {
  const [passcode, setPasscode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/auth', { method: 'POST', body: JSON.stringify({ passcode, name }) });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login" onSubmit={submit}>
        <h1>Team Tracker</h1>
        <p className="muted">
          {import.meta.env.VITE_DEMO === '1'
            ? 'Demo build — any passcode works. Log in as a seeded member (e.g. Sam, Lena, Marco) or any new name. Data lives in your browser.'
            : 'Enter the team passcode and your name.'}
        </p>
        <input
          type="password"
          placeholder="Team passcode"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          autoFocus
        />
        <input type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy || !passcode || !name.trim()}>
          {busy ? '…' : 'Enter'}
        </button>
      </form>
    </div>
  );
}
