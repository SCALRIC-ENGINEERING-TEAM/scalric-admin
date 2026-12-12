import { useState } from 'react';
import { useAuth } from '../lib/auth';

/** Shown instead of the admin until a new person has replaced their temporary password. */
export function ChangePassword({ forced, done }: { forced: boolean; done?: () => void }) {
  const { changePassword, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? '');
    if (text('next') !== text('again')) return setError('The two new passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await changePassword(text('current'), text('next'));
      setSaved(true);
      done?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  }

  const form = (
    <form className={forced ? 'card login-card' : ''} onSubmit={onSubmit} noValidate>
      <h1 style={forced ? undefined : { fontSize: '1.15rem' }}>
        {forced ? 'Choose a new password' : 'Change password'}
      </h1>
      {forced && (
        <p className="cell-sub">Your temporary password must be replaced before you continue.</p>
      )}
      <label className="field">
        Current password
        <input
          className="input"
          name="current"
          type="password"
          autoComplete="current-password"
          maxLength={200}
        />
      </label>
      <label className="field">
        New password
        <input
          className="input"
          name="next"
          type="password"
          autoComplete="new-password"
          maxLength={200}
        />
        <span className="cell-sub" style={{ fontWeight: 400 }}>
          At least 12 characters. Mix letters, numbers or symbols, or make it 16 or longer.
        </span>
      </label>
      <label className="field">
        New password again
        <input
          className="input"
          name="again"
          type="password"
          autoComplete="new-password"
          maxLength={200}
        />
      </label>
      {error && (
        <p className="notice bad" role="alert">
          {error}
        </p>
      )}
      {saved && !forced && (
        <p className="notice" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>
          Password changed.
        </p>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Change password'}
      </button>
      {forced && (
        <button className="btn ghost" type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      )}
    </form>
  );
  return forced ? (
    <div className="login">{form}</div>
  ) : (
    <section className="card" style={{ padding: 22, maxWidth: 460 }}>
      {form}
    </section>
  );
}
