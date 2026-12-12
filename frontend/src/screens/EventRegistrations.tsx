import { COUNTRY_NAMES, formatDateTime, humanise } from '../lib/format';
import { Inbox } from '../components/Inbox';
import { Badge, Drawer, Facts } from '../components/ui';

interface Registration {
  eventSlug: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  industry: string;
  country: string;
  marketing: boolean;
  source: string;
  createdAt: string;
}

export function EventRegistrations() {
  return (
    <Inbox<Registration>
      title="Event registrations"
      description="Who registered for each event or webinar."
      path="/inbox/event-registrations"
      rowKey={(r) => `${r.eventSlug}:${r.email}`}
      searchText={(r) => `${r.firstName} ${r.lastName} ${r.email} ${r.company} ${r.eventSlug}`}
      emptyTitle="No registrations yet"
      emptyText="Registrations from event pages appear here once an event is published."
      columns={[
        {
          header: 'Attendee',
          render: (r) => (
            <>
              <div className="cell-main">
                {r.firstName} {r.lastName}
              </div>
              <div className="cell-sub">{r.email}</div>
            </>
          ),
        },
        { header: 'Company', render: (r) => r.company },
        { header: 'Event', render: (r) => humanise(r.eventSlug) },
        {
          header: 'Emails',
          render: (r) => (
            <Badge tone={r.marketing ? 'ok' : 'plain'}>
              {r.marketing ? 'Agreed' : 'Event only'}
            </Badge>
          ),
        },
        {
          header: 'Registered',
          render: (r) => <span className="cell-sub">{formatDateTime(r.createdAt)}</span>,
        },
      ]}
      detail={(r, close) => (
        <Drawer
          title={`${r.firstName} ${r.lastName}`}
          subtitle={humanise(r.eventSlug)}
          onClose={close}
        >
          <Facts
            rows={[
              ['Email', r.email],
              ['Company', r.company],
              ['Industry', humanise(r.industry)],
              ['Country', COUNTRY_NAMES[r.country] ?? r.country],
              ['Other emails', r.marketing ? 'Agreed to hear from Scalric' : 'Event emails only'],
              ['Came from', r.source],
              ['Registered', formatDateTime(r.createdAt)],
            ]}
          />
        </Drawer>
      )}
    />
  );
}
