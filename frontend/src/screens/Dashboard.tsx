import { useAuth } from '../lib/auth';
import { formatDateTime, humanise } from '../lib/format';
import { useList } from '../lib/useList';
import { Badge } from '../components/ui';

interface Contact {
  id: string;
  name: string;
  topic: string;
  status: string;
  createdAt: string;
}
interface Row {
  createdAt: string;
}

const last7 = (rows: Row[] | null) =>
  rows
    ? rows.filter((r) => Date.now() - new Date(r.createdAt).getTime() < 7 * 86_400_000).length
    : null;

function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: number | null;
  note: string;
  href: string;
}) {
  return (
    <a className="stat" href={href}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value ?? '…'}</p>
      <p className="stat-note">{note}</p>
    </a>
  );
}

export function Dashboard() {
  const { user, can } = useAuth();
  const inbox = can('inbox.read');
  const contacts = useList<Contact>(inbox ? '/inbox/contacts' : null);
  const demos = useList<Row>(inbox ? '/inbox/demos' : null);
  const leads = useList<Row>(inbox ? '/inbox/leads' : null);
  const events = useList<Row>(inbox ? '/inbox/event-registrations' : null);
  const unread = contacts.items?.filter((c) => c.status === 'new').length ?? null;
  const failed = [contacts, demos, leads, events].find((l) => l.error)?.error;

  if (!inbox) {
    return (
      <div className="page-head">
        <div>
          <h1>Welcome</h1>
          <p>You are signed in as {humanise(user?.role ?? '')}. Use the menu to open your work.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>What visitors have sent through the website.</p>
        </div>
      </div>
      {failed && (
        <p className="notice bad" role="alert" style={{ marginBottom: 18 }}>
          {failed}
        </p>
      )}
      <div className="card stats">
        <Stat label="New messages" value={unread} note="Waiting for a reply" href="#/messages" />
        <Stat
          label="Demo bookings"
          value={demos.items?.length ?? null}
          note={`${last7(demos.items) ?? '…'} in the last 7 days`}
          href="#/demos"
        />
        <Stat
          label="Leads and sign-ups"
          value={leads.items?.length ?? null}
          note={`${last7(leads.items) ?? '…'} in the last 7 days`}
          href="#/leads"
        />
        <Stat
          label="Event registrations"
          value={events.items?.length ?? null}
          note={`${last7(events.items) ?? '…'} in the last 7 days`}
          href="#/event-registrations"
        />
      </div>

      <section className="card" aria-label="Latest messages">
        <h2 className="panel-title">Latest messages</h2>
        {contacts.items && contacts.items.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">From</th>
                  <th scope="col">Topic</th>
                  <th scope="col">Status</th>
                  <th scope="col">Received</th>
                </tr>
              </thead>
              <tbody>
                {contacts.items.slice(0, 8).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <a
                        className="cell-main"
                        href="#/messages"
                        style={{ color: 'var(--brand-dark)', textDecoration: 'none' }}
                      >
                        {c.name}
                      </a>
                    </td>
                    <td>{humanise(c.topic)}</td>
                    <td>
                      <Badge tone={c.status === 'new' ? 'warn' : 'plain'}>
                        {humanise(c.status)}
                      </Badge>
                    </td>
                    <td className="cell-sub">{formatDateTime(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">{contacts.items ? 'No messages yet.' : 'Loading…'}</p>
        )}
      </section>
    </>
  );
}
