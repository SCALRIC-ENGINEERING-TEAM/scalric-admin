import { Resource, type Field, type Record_ } from '../components/Resource';
import { Badge } from '../components/ui';
import { COUNTRY_NAMES, formatDate, formatDateTime, humanise } from '../lib/format';
import { useAuth } from '../lib/auth';

const cell = (r: Record_, key: string) => String(r.data[key] ?? '');
const main = (r: Record_, key: string, sub?: string) => (
  <>
    <div className="cell-main">{cell(r, key)}</div>
    {sub && <div className="cell-sub">{cell(r, sub)}</div>}
  </>
);
const opts = (...values: string[]) => values.map((v) => ({ value: v, label: humanise(v) }));
const place = (r: Record_) =>
  Array.isArray(r.data.countries)
    ? r.data.countries.map((c) => COUNTRY_NAMES[String(c)] ?? String(c)).join(', ')
    : '';

const publishTone = (s: string) =>
  (({
    published: 'ok',
    active: 'ok',
    draft: 'plain',
    archived: 'plain',
    cancelled: 'bad',
    disabled: 'plain',
    paused: 'warn',
  })[s] as 'ok' | 'plain' | 'bad' | 'warn' | undefined) ?? 'default';

export function Events() {
  const { can } = useAuth();
  const fields: Field[] = [
    { name: 'title', label: 'Title', max: 140 },
    {
      name: 'slug',
      label: 'Address name',
      slugFrom: 'title',
      hint: 'Lowercase letters, numbers and hyphens. It becomes the page address.',
      max: 80,
    },
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: opts('webinar', 'workshop', 'conference', 'meetup', 'launch'),
      half: true,
    },
    {
      name: 'mode',
      label: 'Format',
      type: 'select',
      options: opts('online', 'in-person', 'hybrid'),
      half: true,
    },
    {
      name: 'topic',
      label: 'Topic',
      max: 80,
      hint: 'What people search for, such as appointment reminders',
    },
    { name: 'startsAt', label: 'Starts', type: 'datetime', half: true },
    { name: 'endsAt', label: 'Ends', type: 'datetime', half: true },
    {
      name: 'timeZone',
      label: 'Time zone',
      placeholder: 'Europe/London',
      max: 60,
      half: true,
      hint: 'The zone the session runs in',
    },
    {
      name: 'registrationOpens',
      label: 'Registration opens',
      type: 'datetime',
      optional: true,
      half: true,
    },
    {
      name: 'location',
      label: 'Place',
      optional: true,
      max: 160,
      hint: 'For in-person or hybrid events',
    },
    {
      name: 'joinUrl',
      label: 'Join link',
      type: 'url',
      optional: true,
      hint: 'An https:// address',
    },
    {
      name: 'recordingUrl',
      label: 'Recording link',
      type: 'url',
      optional: true,
      hint: 'Add after the session, for the on-demand page',
    },
    { name: 'host', label: 'Host', optional: true, max: 120 },
    {
      name: 'summary',
      label: 'Summary',
      type: 'textarea',
      rows: 3,
      max: 300,
      hint: 'Who it is for and the one takeaway. Also the search description.',
    },
    {
      name: 'learn',
      label: 'What people will learn',
      type: 'lines',
      optional: true,
      hint: 'One per line',
    },
    {
      name: 'audience',
      label: 'Who it is for',
      type: 'lines',
      optional: true,
      hint: 'One per line',
    },
    {
      name: 'agenda',
      label: 'Agenda',
      type: 'lines',
      optional: true,
      rows: 5,
      hint: 'One per line: 10:00 | Title | Speaker (speaker optional)',
    },
    {
      name: 'speakers',
      label: 'Speakers',
      type: 'lines',
      optional: true,
      rows: 4,
      hint: 'One per line: Name | Role | Organisation | Short bio. Real people who agreed to be listed.',
    },
    {
      name: 'faq',
      label: 'Questions and answers',
      type: 'lines',
      optional: true,
      rows: 4,
      hint: 'One per line: Question | Answer',
    },
    { name: 'countries', label: 'Show on these country sites', type: 'countries' },
  ];
  return (
    <Resource
      title="Events"
      description="Webinars, workshops and conferences shown on the Events pages."
      kind="event"
      noun="event"
      fields={fields}
      statuses={['draft', 'published', 'cancelled', 'archived']}
      tone={publishTone}
      can={can}
      writeNeeds={['events.manage']}
      searchText={(r) => `${cell(r, 'title')} ${cell(r, 'summary')}`}
      emptyText="Create an event. It stays a draft until you publish it."
      allowDelete
      columns={[
        { header: 'Event', render: (r) => main(r, 'title', 'type') },
        {
          header: 'Starts',
          render: (r) => <span className="cell-sub">{formatDateTime(cell(r, 'startsAt'))}</span>,
        },
        { header: 'Sites', render: place },
      ]}
      transitions={[
        { label: 'Publish', status: 'published', from: ['draft', 'archived'] },
        { label: 'Cancel event', status: 'cancelled', from: ['published'] },
        { label: 'Back to draft', status: 'draft', from: ['published', 'cancelled'] },
        { label: 'Archive', status: 'archived', from: ['draft', 'published', 'cancelled'] },
      ]}
    />
  );
}

export function Partners() {
  const { can } = useAuth();
  const fields: Field[] = [
    { name: 'name', label: 'Name', max: 100 },
    { name: 'slug', label: 'Address name', slugFrom: 'name', max: 80 },
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: opts('technology', 'integration', 'agency', 'reseller'),
    },
    { name: 'website', label: 'Website', type: 'url', hint: 'An https:// address' },
    {
      name: 'logoUrl',
      label: 'Logo address',
      type: 'url',
      optional: true,
      hint: 'Only a logo you have permission to show',
    },
    { name: 'summary', label: 'What the partnership is', type: 'textarea', rows: 3, max: 300 },
    { name: 'countries', label: 'Show on these country sites', type: 'countries' },
  ];
  return (
    <Resource
      title="Partners"
      description="Partners shown on the Partners pages. List only real, agreed partnerships."
      kind="partner"
      noun="partner"
      fields={fields}
      statuses={['draft', 'published', 'archived']}
      tone={publishTone}
      can={can}
      writeNeeds={['partners.manage']}
      searchText={(r) => `${cell(r, 'name')} ${cell(r, 'summary')}`}
      emptyText="Add a partner once the partnership is agreed."
      allowDelete
      columns={[
        { header: 'Partner', render: (r) => main(r, 'name', 'type') },
        {
          header: 'Website',
          render: (r) => <span className="cell-sub">{cell(r, 'website')}</span>,
        },
        { header: 'Sites', render: place },
      ]}
      transitions={[
        { label: 'Publish', status: 'published', from: ['draft', 'archived'] },
        { label: 'Back to draft', status: 'draft', from: ['published'] },
        { label: 'Archive', status: 'archived', from: ['draft', 'published'] },
      ]}
    />
  );
}

export function Redirects() {
  const { can } = useAuth();
  const fields: Field[] = [
    {
      name: 'from',
      label: 'Old address',
      placeholder: '/old-page/',
      max: 300,
      hint: 'A path on this site, starting with /',
    },
    {
      name: 'code',
      label: 'Kind',
      asNumber: true,
      type: 'select',
      options: [
        { value: '301', label: '301 Moved for good' },
        { value: '302', label: '302 Moved for now' },
        { value: '410', label: '410 Removed' },
      ],
      half: true,
    },
    {
      name: 'to',
      label: 'New address',
      optional: true,
      max: 500,
      placeholder: '/new-page/',
      hint: 'A path, or an https:// address. Leave empty for a 410.',
    },
    { name: 'note', label: 'Note', optional: true, max: 200 },
  ];
  return (
    <Resource
      title="Redirects"
      description="Send an old address to a new one, or mark a page as removed."
      kind="redirect"
      noun="redirect"
      fields={fields}
      statuses={['active', 'disabled']}
      tone={publishTone}
      can={can}
      writeNeeds={['redirects.manage']}
      searchText={(r) => `${cell(r, 'from')} ${cell(r, 'to')} ${cell(r, 'note')}`}
      emptyText="Add a redirect when a page moves or is removed, so visitors and search engines are not left on an error."
      allowDelete
      columns={[
        { header: 'From', render: (r) => <span className="cell-main">{cell(r, 'from')}</span> },
        {
          header: 'To',
          render: (r) => <span className="cell-sub">{cell(r, 'to') || 'Removed'}</span>,
        },
        { header: 'Kind', render: (r) => <Badge>{cell(r, 'code')}</Badge> },
      ]}
      transitions={[
        { label: 'Turn off', status: 'disabled', from: ['active'] },
        { label: 'Turn on', status: 'active', from: ['disabled'] },
      ]}
    />
  );
}

export function Campaigns() {
  const { can } = useAuth();
  const fields: Field[] = [
    { name: 'name', label: 'Name', max: 120 },
    { name: 'slug', label: 'Address name', slugFrom: 'name', max: 80 },
    {
      name: 'channel',
      label: 'Channel',
      type: 'select',
      options: opts('google', 'meta', 'linkedin', 'email', 'partner', 'other'),
      half: true,
    },
    {
      name: 'utmCampaign',
      label: 'Campaign tag (utm_campaign)',
      max: 80,
      half: true,
      hint: 'Lowercase letters, numbers, hyphens, underscores',
    },
    { name: 'landingPath', label: 'Landing page', placeholder: '/book-a-demo/', max: 200 },
    { name: 'startsOn', label: 'Starts', type: 'date', half: true },
    { name: 'endsOn', label: 'Ends', type: 'date', optional: true, half: true },
    { name: 'notes', label: 'Notes', type: 'textarea', rows: 4, max: 2000, optional: true },
  ];
  return (
    <Resource
      title="Campaigns"
      description="Ad and email campaigns, with the tag used to track them in leads and demo bookings."
      kind="campaign"
      noun="campaign"
      fields={fields}
      statuses={['draft', 'active', 'paused', 'ended']}
      tone={publishTone}
      can={can}
      writeNeeds={['campaigns.manage']}
      searchText={(r) => `${cell(r, 'name')} ${cell(r, 'utmCampaign')}`}
      emptyText="Create a campaign to keep its tag, landing page and dates in one place."
      allowDelete
      columns={[
        { header: 'Campaign', render: (r) => main(r, 'name', 'utmCampaign') },
        { header: 'Channel', render: (r) => humanise(cell(r, 'channel')) },
        {
          header: 'Runs',
          render: (r) => (
            <span className="cell-sub">
              {formatDate(cell(r, 'startsOn'))}
              {r.data.endsOn ? ` to ${formatDate(cell(r, 'endsOn'))}` : ''}
            </span>
          ),
        },
      ]}
      transitions={[
        { label: 'Start', status: 'active', from: ['draft', 'paused'] },
        { label: 'Pause', status: 'paused', from: ['active'] },
        { label: 'End', status: 'ended', from: ['active', 'paused'] },
      ]}
    />
  );
}

const POST_TONE = (s: string) =>
  (({ draft: 'plain', in_review: 'warn', approved: 'default', published: 'ok', archived: 'plain' })[
    s
  ] as 'plain' | 'warn' | 'default' | 'ok' | undefined) ?? 'default';

const POST_FIELDS: Field[] = [
  { name: 'title', label: 'Title', max: 120 },
  { name: 'slug', label: 'Address name', slugFrom: 'title', max: 80 },
  { name: 'topic', label: 'Topic', max: 60, half: true, hint: 'Lowercase, for example operations' },
  {
    name: 'authorName',
    label: 'Author',
    max: 100,
    half: true,
    hint: 'A real person who agreed to be named',
  },
  {
    name: 'excerpt',
    label: 'Summary',
    type: 'textarea',
    rows: 2,
    max: 300,
    hint: 'Shown in lists and shares',
  },
  {
    name: 'body',
    label: 'Article',
    type: 'textarea',
    rows: 16,
    max: 50000,
    hint: 'Plain text. A blank line starts a new paragraph.',
  },
  { name: 'seoTitle', label: 'Search title', optional: true, max: 70, half: true },
  { name: 'seoDescription', label: 'Search description', optional: true, max: 170, half: true },
];

const POST_TRANSITIONS = [
  { label: 'Submit for review', status: 'in_review', from: ['draft'], needs: 'posts.write' },
  { label: 'Approve', status: 'approved', from: ['in_review'], needs: 'posts.review' },
  {
    label: 'Send back to draft',
    status: 'draft',
    from: ['in_review', 'approved'],
    needs: 'posts.review',
  },
  { label: 'Publish', status: 'published', from: ['approved'], needs: 'posts.publish' },
  { label: 'Unpublish', status: 'draft', from: ['published'], needs: 'posts.publish' },
  { label: 'Archive', status: 'archived', from: ['published'], needs: 'posts.publish' },
];

const postColumns = [
  { header: 'Article', render: (r: Record_) => main(r, 'title', 'authorName') },
  { header: 'Topic', render: (r: Record_) => humanise(cell(r, 'topic')) },
  {
    header: 'From',
    render: (r: Record_) => (
      <Badge tone="plain">{cell(r, 'source') === 'scalric-one' ? 'Scalric One' : 'Team'}</Badge>
    ),
  },
];

export function Posts() {
  const { can } = useAuth();
  return (
    <Resource
      title="Posts"
      description="Write articles for Insights. Nothing is published until it has been reviewed and approved."
      kind="post"
      noun="post"
      fields={POST_FIELDS}
      statuses={['draft', 'in_review', 'approved', 'published', 'archived']}
      tone={POST_TONE}
      can={can}
      writeNeeds={['posts.write']}
      searchText={(r) => `${cell(r, 'title')} ${cell(r, 'excerpt')} ${cell(r, 'authorName')}`}
      emptyText="Start a draft. Name a real author and write only what you can stand behind."
      allowDelete
      columns={postColumns}
      transitions={POST_TRANSITIONS}
    />
  );
}

export function ReviewQueue() {
  const { can } = useAuth();
  return (
    <Resource
      title="Review queue"
      description="Posts waiting for a check, and approved posts waiting to go live. Drafts from Scalric One arrive here too."
      kind="post"
      noun="post"
      fields={POST_FIELDS}
      statuses={['in_review', 'approved']}
      onlyStatuses={['in_review', 'approved']}
      tone={POST_TONE}
      can={can}
      writeNeeds={['posts.review']}
      searchText={(r) => `${cell(r, 'title')} ${cell(r, 'authorName')}`}
      emptyText="Nothing is waiting for review."
      columns={postColumns}
      transitions={POST_TRANSITIONS}
    />
  );
}

export function Applications() {
  const { can } = useAuth();
  const fields: Field[] = [
    { name: 'name', label: 'Name' },
    { name: 'email', label: 'Email' },
    { name: 'phone', label: 'Phone', optional: true },
    { name: 'jobSlug', label: 'Role' },
    {
      name: 'country',
      label: 'Country',
      type: 'select',
      options: Object.entries(COUNTRY_NAMES).map(([value, label]) => ({ value, label })),
    },
    { name: 'linkUrl', label: 'Link', type: 'url', optional: true },
    { name: 'message', label: 'Message', type: 'textarea' },
  ];
  const move = (label: string, status: string, from: string[]) => ({
    label,
    status,
    from,
    needs: 'applications.manage',
  });
  return (
    <Resource
      title="Applications"
      description="People who applied for an open role. Keep only as long as the privacy policy says, then delete."
      kind="application"
      noun="application"
      fields={fields}
      statuses={['new', 'reviewing', 'interview', 'offer', 'hired', 'rejected', 'archived']}
      tone={(s) =>
        (({ new: 'warn', hired: 'ok', rejected: 'bad', archived: 'plain' })[s as 'new'] ??
          'default') as 'warn'
      }
      can={can}
      searchText={(r) => `${cell(r, 'name')} ${cell(r, 'email')} ${cell(r, 'jobSlug')}`}
      emptyText="Applications appear here when someone applies to a published role."
      allowDelete={can('applications.manage')}
      writeNeeds={['applications.manage']}
      readOnly
      columns={[
        { header: 'Applicant', render: (r) => main(r, 'name', 'email') },
        { header: 'Role', render: (r) => humanise(cell(r, 'jobSlug')) },
        {
          header: 'Country',
          render: (r) => COUNTRY_NAMES[cell(r, 'country')] ?? cell(r, 'country'),
        },
      ]}
      transitions={[
        move('Start review', 'reviewing', ['new']),
        move('Interview', 'interview', ['new', 'reviewing']),
        move('Make offer', 'offer', ['interview']),
        move('Mark hired', 'hired', ['offer']),
        move('Reject', 'rejected', ['new', 'reviewing', 'interview', 'offer']),
        move('Archive', 'archived', ['hired', 'rejected']),
      ]}
    />
  );
}
