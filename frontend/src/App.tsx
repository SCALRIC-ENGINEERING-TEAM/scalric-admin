import { useEffect } from 'react';
import { NAV, Shell } from './components/Shell';
import { AuthProvider, useAuth } from './lib/auth';
import { useRoute } from './lib/route';
import { useList } from './lib/useList';
import { Account } from './screens/Account';
import { Audit } from './screens/Audit';
import { ChangePassword } from './screens/ChangePassword';
import { Dashboard } from './screens/Dashboard';
import { Demos } from './screens/Demos';
import { EventRegistrations } from './screens/EventRegistrations';
import { Jobs } from './screens/Jobs';
import { Leads } from './screens/Leads';
import { Login } from './screens/Login';
import { Messages } from './screens/Messages';
import { Users } from './screens/Users';
import {
  Applications,
  Campaigns,
  Events,
  Partners,
  Posts,
  Redirects,
  ReviewQueue,
} from './screens/content';

const SCREENS: Record<string, () => React.ReactNode> = {
  dashboard: () => <Dashboard />,
  messages: () => <Messages />,
  demos: () => <Demos />,
  leads: () => <Leads />,
  'event-registrations': () => <EventRegistrations />,
  posts: () => <Posts />,
  review: () => <ReviewQueue />,
  events: () => <Events />,
  partners: () => <Partners />,
  redirects: () => <Redirects />,
  campaigns: () => <Campaigns />,
  jobs: () => <Jobs />,
  applications: () => <Applications />,
  users: () => <Users />,
  audit: () => <Audit />,
  account: () => <Account />,
};

const NEEDS = Object.fromEntries(
  NAV.flatMap((g) => g.items.map((i) => [i.id, i.needs ?? g.needs] as const)),
);

function Authenticated() {
  const { can } = useAuth();
  const route = useRoute();
  const contacts = useList<{ status: string }>(can('inbox.read') ? '/inbox/contacts' : null);
  const reload = contacts.reload;
  useEffect(() => reload(), [route, reload]);
  const unread = contacts.items?.filter((c) => c.status === 'new').length ?? 0;

  const needs = NEEDS[route];
  const allowed = route in SCREENS && (!needs || can(...needs));
  const current = allowed ? route : 'dashboard';
  return (
    <Shell route={current} unread={unread}>
      {SCREENS[current]!()}
    </Shell>
  );
}

function Gate() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Login />;
  if (user.mustChangePassword) return <ChangePassword forced />;
  return <Authenticated />;
}

/** The admin: sign in first, then only the screens the person's role allows. */
export function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
