import { COUNTRY_NAMES, formatDateTime, humanise } from '../lib/format';
import { Inbox } from '../components/Inbox';
import { Badge, Drawer, Facts } from '../components/ui';

interface Lead {
  type: string;
  email: string;
  name: string | null;
  country: string;
  source: string;
  createdAt: string;
}

const TYPES = ['newsletter', 'demo', 'trial', 'contact', 'partner', 'talent'];

export function Leads() {
  return (
    <Inbox<Lead>
      title="Leads and sign-ups"
      description="Newsletter, trial, partner and talent network sign-ups, with where each came from."
      path="/inbox/leads"
      rowKey={(l) => `${l.type}:${l.email}`}
      searchText={(l) => `${l.name ?? ''} ${l.email} ${l.source}`}
      filters={[
        {
          label: 'Types',
          options: TYPES.map((t) => ({ value: t, label: humanise(t) })),
          get: (l) => l.type,
        },
      ]}
      emptyTitle="No sign-ups yet"
      emptyText="Newsletter and trial sign-ups appear here."
      columns={[
        {
          header: 'Person',
          render: (l) => (
            <>
              <div className="cell-main">{l.name ?? l.email}</div>
              {l.name && <div className="cell-sub">{l.email}</div>}
            </>
          ),
        },
        { header: 'Type', render: (l) => <Badge>{humanise(l.type)}</Badge> },
        { header: 'Country', render: (l) => COUNTRY_NAMES[l.country] ?? l.country },
        { header: 'Came from', render: (l) => <span className="cell-sub">{l.source}</span> },
        {
          header: 'Signed up',
          render: (l) => <span className="cell-sub">{formatDateTime(l.createdAt)}</span>,
        },
      ]}
      detail={(l, close) => (
        <Drawer title={l.name ?? l.email} subtitle={humanise(l.type)} onClose={close}>
          <Facts
            rows={[
              ['Type', humanise(l.type)],
              ['Email', l.email],
              ['Name', l.name],
              ['Country', COUNTRY_NAMES[l.country] ?? l.country],
              ['Came from', l.source],
              ['Signed up', formatDateTime(l.createdAt)],
            ]}
          />
        </Drawer>
      )}
    />
  );
}
