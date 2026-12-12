import { useAuth } from '../lib/auth';
import { humanise } from '../lib/format';
import { ChangePassword } from './ChangePassword';

export function Account() {
  const { user } = useAuth();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Your account</h1>
          <p>
            {user?.email} · {humanise(user?.role ?? '')}
          </p>
        </div>
      </div>
      <ChangePassword forced={false} />
    </>
  );
}
