import { COUNTRY_NAMES, formatDateTime, humanise } from '../lib/format';
import { Inbox } from '../components/Inbox';
import { Badge, Drawer, Facts } from '../components/ui';

interface Demo {
  id: string;
  name: string;
  email: string;
  company: string;
  industry: string;
  location: string;
  country: string;
  phone: string | null;
  source: string;
  campaign: string | null;
  slotAt: string | null;
  status: string;
  createdAt: string;
}

const TONE: Record<string, 'default' | 'ok' | 'warn' | 'bad' | 'plain'> = {
  new: 'warn',
  time_requested: 'default',
  confirmed: 'ok',
  attended: 'ok',
  no_show: 'bad',
  cancelled: 'plain',
};
const STATUSES = Object.keys(TONE);

export function Demos() {
  return (
    <Inbox<Demo>
      title="Demo bookings"
      description="People who asked for a demo, and the time they chose."
      path="/inbox/demos"
      rowKey={(d) => d.id}
      searchText={(d) => `${d.name} ${d.email} ${d.company}`}
      filters={[
        {
          label: 'Statuses',
          options: STATUSES.map((s) => ({ value: s, label: humanise(s) })),
          get: (d) => d.status,
        },
      ]}
      emptyTitle="No demo requests yet"
      emptyText="Requests from the Book a demo page appear here."
      columns={[
        {
          header: 'Contact',
          render: (d) => (
            <>
              <div className="cell-main">{d.name}</div>
              <div className="cell-sub">{d.email}</div>
            </>
          ),
        },
        { header: 'Company', render: (d) => d.company },
        { header: 'Industry', render: (d) => humanise(d.industry) },
        {
          header: 'Chosen time',
          render: (d) =>
            d.slotAt ? formatDateTime(d.slotAt) : <span className="cell-sub">Not chosen</span>,
        },
        {
          header: 'Status',
          render: (d) => <Badge tone={TONE[d.status] ?? 'default'}>{humanise(d.status)}</Badge>,
        },
        {
          header: 'Requested',
          render: (d) => <span className="cell-sub">{formatDateTime(d.createdAt)}</span>,
        },
      ]}
      detail={(d, close) => (
        <Drawer
          title={d.name}
          subtitle={d.company}
          onClose={close}
          footer={
            <a className="btn" href={`mailto:${encodeURIComponent(d.email)}`}>
              Email {d.name.split(' ')[0]}
            </a>
          }
        >
          <Facts
            rows={[
              [
                'Status',
                <Badge key="s" tone={TONE[d.status] ?? 'default'}>
                  {humanise(d.status)}
                </Badge>,
              ],
              ['Email', d.email],
              ['Phone', d.phone],
              ['Company', d.company],
              ['Industry', humanise(d.industry)],
              ['Based in', COUNTRY_NAMES[d.location] ?? humanise(d.location)],
              ['Chosen time', d.slotAt ? formatDateTime(d.slotAt) : null],
              ['Site', COUNTRY_NAMES[d.country] ?? d.country],
              ['Came from', d.source],
              ['Campaign', d.campaign],
            ]}
          />
        </Drawer>
      )}
    />
  );
}
