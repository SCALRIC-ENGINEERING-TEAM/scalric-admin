import { formatDateTime } from '../lib/format';
import { useList } from '../lib/useList';
import { Badge, Empty } from '../components/ui';

interface Entry {
  at: string;
  actor: string;
  action: string;
  target: string | null;
  ip: string;
}

export function Audit() {
  const list = useList<Entry>('/audit');
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Audit log</h1>
          <p>
            Sign-ins and changes made in this admin. Held in memory until the database is connected.
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={list.reload}>
          Refresh
        </button>
      </div>
      {list.error && (
        <p className="notice bad" role="alert">
          {list.error}
        </p>
      )}
      <section className="card" aria-label="Audit log">
        {list.items && list.items.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Who</th>
                  <th scope="col">What</th>
                  <th scope="col">Item</th>
                  <th scope="col">Address</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((e, i) => (
                  <tr key={`${e.at}-${i}`}>
                    <td className="cell-sub">{formatDateTime(e.at)}</td>
                    <td>{e.actor}</td>
                    <td>
                      <Badge tone={e.action.endsWith('failed') ? 'bad' : 'default'}>
                        {e.action}
                      </Badge>
                    </td>
                    <td className="cell-sub">{e.target ?? '—'}</td>
                    <td className="cell-sub">{e.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title={list.items ? 'Nothing recorded yet' : 'Loading…'} />
        )}
      </section>
    </>
  );
}
