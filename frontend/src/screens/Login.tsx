import { useState } from 'react';
import { useAuth } from '../lib/auth';

export function Login() {
  const { signIn, mfaRequired } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? '');
    setBusy(true);
    setError(null);
    try {
      await signIn({
        email: text('email').trim(),
        password: text('password'),
        code: text('code').trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-art" aria-hidden>
        <div className="brand" style={{ padding: 0, color: '#fff' }}>
          <span className="brand-mark" style={{ background: '#fff', color: 'var(--brand)' }}>
            S
          </span>
          Scalric Admin
        </div>
        <div>
          <p className="auth-kicker">Internal workspace</p>
          <h2>Run the Scalric website from one place.</h2>
          <ul>
            <li>Replies, demo bookings and sign-ups</li>
            <li>Articles, events and partners, with review before anything goes live</li>
            <li>Jobs, applications and redirects</li>
          </ul>
        </div>
        <p className="auth-foot">
          Access is limited to the Scalric team and every action is logged.
        </p>
      </aside>
      <main className="auth-panel">
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <h1>Sign in</h1>
          <p className="cell-sub">Use your Scalric work email.</p>

          <label className="field">
            Email
            <input
              className="input"
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
            />
          </label>
          <label className="field">
            Password
            <input
              className="input"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={200}
            />
          </label>
          {mfaRequired && (
            <label className="field">
              Authenticator code
              <input
                className="input"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="6 digits"
              />
            </label>
          )}
          {error && (
            <p className="notice bad" role="alert">
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="fine">Trouble signing in? Ask an administrator to reset your sign-in.</p>
        </form>
      </main>
    </div>
  );
}
