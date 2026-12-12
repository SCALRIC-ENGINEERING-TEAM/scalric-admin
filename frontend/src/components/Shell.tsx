import { useAuth } from '../lib/auth';
import { Icon } from './ui';

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  /** Any one of these permissions shows the item. Leave out to show it to everyone. */
  needs?: string[];
}

export const NAV: { title: string; needs?: string[]; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  {
    title: 'Inbox',
    needs: ['inbox.read'],
    items: [
      { id: 'messages', label: 'Contact messages', icon: 'mail' },
      { id: 'demos', label: 'Demo bookings', icon: 'calendar' },
      { id: 'leads', label: 'Leads and sign-ups', icon: 'users' },
      { id: 'event-registrations', label: 'Event registrations', icon: 'ticket' },
    ],
  },
  {
    title: 'Content',
    items: [
      {
        id: 'posts',
        label: 'Posts',
        icon: 'edit',
        needs: ['posts.write', 'posts.review', 'posts.publish'],
      },
      {
        id: 'review',
        label: 'Review queue',
        icon: 'check',
        needs: ['posts.review', 'posts.publish'],
      },
      { id: 'events', label: 'Events', icon: 'calendar', needs: ['events.manage'] },
      { id: 'partners', label: 'Partners', icon: 'handshake', needs: ['partners.manage'] },
      { id: 'redirects', label: 'Redirects', icon: 'link', needs: ['redirects.manage'] },
      { id: 'campaigns', label: 'Campaigns', icon: 'megaphone', needs: ['campaigns.manage'] },
    ],
  },
  {
    title: 'Careers',
    items: [
      { id: 'jobs', label: 'Jobs', icon: 'briefcase', needs: ['jobs.manage'] },
      { id: 'applications', label: 'Applications', icon: 'users', needs: ['applications.manage'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'users', label: 'Users and roles', icon: 'shield', needs: ['users.manage'] },
      { id: 'audit', label: 'Audit log', icon: 'shield', needs: ['audit.read'] },
      { id: 'account', label: 'Your account', icon: 'user' },
    ],
  },
];

export function Shell({
  route,
  unread,
  children,
}: {
  route: string;
  unread: number;
  children: React.ReactNode;
}) {
  const { user, signOut, can } = useAuth();
  const visible = (needs?: string[]) => !needs || can(...needs);

  return (
    <div className="shell">
      <nav className="side" aria-label="Admin">
        <div className="brand">
          <span className="brand-mark">S</span>
          Scalric Admin
        </div>
        {NAV.map((group) => {
          const items = visible(group.needs) ? group.items.filter((i) => visible(i.needs)) : [];
          if (items.length === 0) return null;
          return (
            <div key={group.title} style={{ display: 'contents' }}>
              <p className="nav-group">{group.title}</p>
              {items.map((item) => (
                <a
                  key={item.id}
                  className="nav-link"
                  href={`#/${item.id}`}
                  aria-current={route === item.id ? 'page' : undefined}
                >
                  <Icon name={item.icon} />
                  {item.label}
                  {item.id === 'messages' && unread > 0 && (
                    <span className="nav-count" aria-label={`${unread} new`}>
                      {unread}
                    </span>
                  )}
                </a>
              ))}
            </div>
          );
        })}
        <div className="side-foot">
          Signed in as <strong>{user?.email}</strong>
          <button
            type="button"
            className="btn ghost"
            style={{ marginTop: 10, width: '100%' }}
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        </div>
      </nav>
      <main className="main" id="main">
        {children}
      </main>
    </div>
  );
}
