import { useState } from 'react';
import { api } from '../lib/api';
import { COUNTRY_NAMES, formatDateTime, humanise } from '../lib/format';
import { Inbox } from '../components/Inbox';
import { Badge, Drawer, Facts } from '../components/ui';

interface Contact {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  country: string;
  source: string;
  service: string | null;
  intent: string | null;
  status: 'new' | 'read' | 'replied' | 'archived';
  createdAt: string;
}

const STATUSES: Contact['status'][] = ['new', 'read', 'replied', 'archived'];
const TONE = { new: 'warn', read: 'default', replied: 'ok', archived: 'plain' } as const;
const TOPICS = [
  'products',
  'services',
  'support',
  'partnership',
  'media',
  'security',
  'careers',
  'other',
];

export function Messages() {
  return (
    <Inbox<Contact>
      title="Contact messages"
      description="Messages from the contact page and the service enquiry forms."
      path="/inbox/contacts"
      rowKey={(c) => c.id}
      searchText={(c) => `${c.name} ${c.email} ${c.message}`}
      filters={[
        {
          label: 'Statuses',
          options: STATUSES.map((s) => ({ value: s, label: humanise(s) })),
          get: (c) => c.status,
        },
        {
          label: 'Topics',
          options: TOPICS.map((t) => ({ value: t, label: humanise(t) })),
          get: (c) => c.topic,
        },
      ]}
      emptyTitle="No messages yet"
      emptyText="Messages sent from the website appear here."
      columns={[
        {
          header: 'From',
          render: (c) => (
            <>
              <div className="cell-main">{c.name}</div>
              <div className="cell-sub">{c.email}</div>
            </>
          ),
        },
        { header: 'Topic', render: (c) => humanise(c.topic) },
        { header: 'Message', render: (c) => <div className="clip">{c.message}</div> },
        {
          header: 'Status',
          render: (c) => <Badge tone={TONE[c.status]}>{humanise(c.status)}</Badge>,
        },
        {
          header: 'Received',
          render: (c) => <span className="cell-sub">{formatDateTime(c.createdAt)}</span>,
        },
      ]}
      detail={(c, close, list) => (
        <MessageDrawer
          contact={c}
          close={close}
          onStatus={(status) => list.patch((r) => r.id === c.id, { status })}
        />
      )}
    />
  );
}

function MessageDrawer({
  contact,
  close,
  onStatus,
}: {
  contact: Contact;
  close: () => void;
  onStatus: (status: Contact['status']) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(status: Contact['status']) {
    setBusy(status);
    setError(null);
    try {
      await api(`/inbox/contacts/${contact.id}`, { method: 'PATCH', body: { status } });
      onStatus(status);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the status.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Drawer
      title={contact.name}
      subtitle={formatDateTime(contact.createdAt)}
      onClose={close}
      footer={
        <>
          <a
            className="btn"
            href={`mailto:${encodeURIComponent(contact.email)}`}
            onClick={() => contact.status === 'new' && void setStatus('read')}
          >
            Reply by email
          </a>
          {STATUSES.filter((s) => s !== contact.status).map((s) => (
            <button
              key={s}
              type="button"
              className="btn ghost"
              disabled={busy !== null}
              onClick={() => void setStatus(s)}
            >
              {busy === s ? 'Saving…' : `Mark ${s}`}
            </button>
          ))}
        </>
      }
    >
      <Facts
        rows={[
          [
            'Status',
            <Badge key="s" tone={TONE[contact.status]}>
              {humanise(contact.status)}
            </Badge>,
          ],
          ['Email', contact.email],
          ['Topic', humanise(contact.topic)],
          ['Service', contact.service ? humanise(contact.service) : null],
          [
            'Asked for',
            contact.intent === 'proposal'
              ? 'A proposal'
              : contact.intent === 'talk'
                ? 'A conversation'
                : null,
          ],
          ['Country', COUNTRY_NAMES[contact.country] ?? contact.country],
          ['Came from', contact.source],
        ]}
      />
      <p className="cell-sub" style={{ marginBottom: 6 }}>
        Message
      </p>
      <div className="message">{contact.message}</div>
      {error && (
        <p className="notice bad" role="alert" style={{ marginTop: 14 }}>
          {error}
        </p>
      )}
    </Drawer>
  );
}
