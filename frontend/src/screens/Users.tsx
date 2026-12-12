import { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate, humanise } from '../lib/format';
import { useList } from '../lib/useList';
import { Badge, Drawer, Empty } from '../components/ui';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: 'active' | 'disabled';
  createdAt: string;
}

interface Credentials {
  user: User;
  temporaryPassword: string;
  totpSecret: string;
  otpauthUri: string;
}

const ROLES: { value: string; label: string; text: string }[] = [
  { value: 'admin', label: 'Admin', text: 'Everything, including users' },
  {
    value: 'editor',
    label: 'Editor',
    text: 'Edit and approve posts, manage events and partners, read the inbox',
  },
  { value: 'publisher', label: 'Publisher', text: 'Approve and publish posts, manage events' },
  { value: 'author', label: 'Author', text: 'Write drafts and submit them for review' },
  { value: 'hr', label: 'HR', text: 'Jobs and applications' },
  { value: 'marketing', label: 'Marketing', text: 'Inbox, campaigns and events' },
  { value: 'seo', label: 'SEO', text: 'Redirects and review of posts' },
];

export function Users() {
  const { user: me } = useAuth();
  const list = useList<User>('/users');
  const [adding, setAdding] = useState(false);
  const [shown, setShown] = useState<Credentials | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function change(u: User, body: { role?: string; status?: string }) {
    setError(null);
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body });
      list.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change this person.');
    }
  }

  async function reset(u: User) {
    if (
      !window.confirm(
        `Reset the password and authenticator for ${u.email}? They are signed out at once.`,
      )
    )
      return;
    setError(null);
    try {
      setShown(await api<Credentials>(`/users/${u.id}/reset`, { method: 'POST' }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reset this person.');
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Users and roles</h1>
          <p>
            Who can sign in, and what each role may do. Every person needs a password and an
            authenticator app.
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          Add person
        </button>
      </div>
      {(list.error || error) && (
        <p className="notice bad" role="alert" style={{ marginBottom: 14 }}>
          {error ?? list.error}
        </p>
      )}
      <section className="card" aria-label="People">
        {list.items?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Added</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="cell-main">{u.name}</div>
                      <div className="cell-sub">{u.email}</div>
                    </td>
                    <td>
                      <select
                        className="select"
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        disabled={u.email === me?.email}
                        onChange={(e) => void change(u, { role: e.target.value })}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <Badge tone={u.status === 'active' ? 'ok' : 'plain'}>
                        {humanise(u.status)}
                      </Badge>
                    </td>
                    <td className="cell-sub">{formatDate(u.createdAt)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {u.email !== me?.email && (
                        <>
                          <button
                            type="button"
                            className="btn ghost"
                            onClick={() =>
                              void change(u, {
                                status: u.status === 'active' ? 'disabled' : 'active',
                              })
                            }
                          >
                            {u.status === 'active' ? 'Disable' : 'Enable'}
                          </button>{' '}
                          <button type="button" className="btn ghost" onClick={() => void reset(u)}>
                            Reset sign-in
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title={list.items ? 'No one else yet' : 'Loading…'}>
            {list.items ? 'Add the people who will write, review, publish or manage hiring.' : null}
          </Empty>
        )}
      </section>

      <section className="card" aria-label="Roles" style={{ marginTop: 18 }}>
        <h2 className="panel-title">What each role can do</h2>
        <dl className="facts" style={{ padding: '14px 18px', margin: 0 }}>
          {ROLES.map((r) => (
            <div key={r.value} style={{ display: 'contents' }}>
              <dt>{r.label}</dt>
              <dd>{r.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {adding && (
        <AddPerson
          close={() => setAdding(false)}
          created={(c) => {
            setAdding(false);
            setShown(c);
            list.reload();
          }}
        />
      )}
      {shown && <CredentialsDialog credentials={shown} close={() => setShown(null)} />}
    </>
  );
}

function AddPerson({ close, created }: { close: () => void; created: (c: Credentials) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? '').trim();
    setBusy(true);
    setError(null);
    try {
      created(
        await api<Credentials>('/users', {
          method: 'POST',
          body: { name: text('name'), email: text('email'), role: text('role') },
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add this person.');
      setBusy(false);
    }
  }

  return (
    <Drawer
      title="Add a person"
      subtitle="They get a temporary password and must choose their own at first sign-in"
      onClose={close}
      footer={
        <>
          <button className="btn" type="submit" form="user-form" disabled={busy}>
            {busy ? 'Adding…' : 'Add person'}
          </button>
          <button className="btn ghost" type="button" onClick={close}>
            Cancel
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          Full name
          <input className="input" name="name" maxLength={100} autoComplete="off" />
        </label>
        <label className="field">
          Work email
          <input className="input" name="email" type="email" maxLength={254} autoComplete="off" />
        </label>
        <label className="field">
          Role
          <select className="select" name="role" defaultValue="author">
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label} — {r.text}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p className="notice bad" role="alert" style={{ marginTop: 16 }}>
            {error}
          </p>
        )}
      </form>
    </Drawer>
  );
}

function CredentialsDialog({
  credentials,
  close,
}: {
  credentials: Credentials;
  close: () => void;
}) {
  return (
    <Drawer
      title="Share these once"
      subtitle={credentials.user.email}
      onClose={close}
      footer={
        <button className="btn" type="button" onClick={close}>
          I have passed these on
        </button>
      }
    >
      <p className="notice" style={{ marginBottom: 16 }}>
        These are shown only now and cannot be looked up later. Send them to the person over a
        private channel, in two separate messages.
      </p>
      <p className="cell-sub">Temporary password</p>
      <p className="message" style={{ marginBottom: 16, fontFamily: 'ui-monospace, monospace' }}>
        {credentials.temporaryPassword}
      </p>
      <p className="cell-sub">Authenticator key (type it into an authenticator app)</p>
      <p className="message" style={{ marginBottom: 16, fontFamily: 'ui-monospace, monospace' }}>
        {credentials.totpSecret}
      </p>
      <p className="cell-sub">Or open this on their phone to add it automatically</p>
      <p className="message" style={{ fontSize: '0.8rem' }}>
        {credentials.otpauthUri}
      </p>
    </Drawer>
  );
}
