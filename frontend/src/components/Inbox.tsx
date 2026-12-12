import { useMemo, useState } from 'react';
import { useList, type ListState } from '../lib/useList';
import { Empty } from './ui';

export interface Column<T> {
  header: string;
  render: (row: T) => React.ReactNode;
}

export interface Filter<T> {
  label: string;
  options: { value: string; label: string }[];
  get: (row: T) => string;
}

/** A searchable, filterable list of what visitors sent, with a side panel for one row. */
export function Inbox<T>({
  title,
  description,
  path,
  columns,
  rowKey,
  searchText,
  filters = [],
  emptyTitle,
  emptyText,
  detail,
}: {
  title: string;
  description: string;
  path: string;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  searchText: (row: T) => string;
  filters?: Filter<T>[];
  emptyTitle: string;
  emptyText: string;
  detail: (row: T, close: () => void, list: ListState<T>) => React.ReactNode;
}) {
  const list = useList<T>(path);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [openKey, setOpenKey] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (list.items ?? []).filter(
      (row) =>
        (!q || searchText(row).toLowerCase().includes(q)) &&
        filters.every((f) => !chosen[f.label] || f.get(row) === chosen[f.label]),
    );
  }, [list.items, query, chosen, filters, searchText]);

  const open = list.items?.find((row) => rowKey(row) === openKey);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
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

      <section className="card" aria-label={title} style={{ marginTop: list.error ? 14 : 0 }}>
        <div className="toolbar">
          <label className="sr-only" htmlFor="inbox-search">
            Search {title}
          </label>
          <input
            id="inbox-search"
            className="input"
            type="search"
            placeholder="Search name, email or text"
            value={query}
            maxLength={100}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filters.map((f) => (
            <label key={f.label}>
              <span className="sr-only">{f.label}</span>
              <select
                className="select"
                value={chosen[f.label] ?? ''}
                onChange={(e) => setChosen((c) => ({ ...c, [f.label]: e.target.value }))}
              >
                <option value="">All {f.label.toLowerCase()}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        {list.items === null && !list.error ? (
          <Empty title="Loading…" />
        ) : rows.length === 0 ? (
          list.items?.length ? (
            <Empty title="Nothing matches">Try a different search or filter.</Empty>
          ) : (
            <Empty title={emptyTitle}>{emptyText}</Empty>
          )
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.header} scope="col">
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const key = rowKey(row);
                  return (
                    <tr
                      key={key}
                      className="clickable"
                      tabIndex={0}
                      onClick={() => setOpenKey(key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setOpenKey(key);
                      }}
                    >
                      {columns.map((c) => (
                        <td key={c.header}>{c.render(row)}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {list.items && list.items.length > 0 && (
          <p className="table-foot">
            Showing {rows.length} of {list.items.length}, newest first.
          </p>
        )}
      </section>

      {open && detail(open, () => setOpenKey(null), list)}
    </>
  );
}
