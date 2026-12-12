import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { formatDate, formatDateTime, humanise } from '../lib/format';
import { useList } from '../lib/useList';
import { Badge, Drawer, Empty, Facts } from './ui';

export interface Record_ {
  id: string;
  status: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Field {
  name: string;
  label: string;
  type?:
    'text' | 'textarea' | 'select' | 'date' | 'datetime' | 'url' | 'number' | 'lines' | 'countries';
  options?: { value: string; label: string }[];
  hint?: string;
  optional?: boolean;
  max?: number;
  rows?: number;
  /** Fills this field from another one while the person types, until they edit it themselves. */
  slugFrom?: string;
  half?: boolean;
  placeholder?: string;
  /** The stored value is a number, though the menu offers text. */
  asNumber?: boolean;
}

export interface Transition {
  label: string;
  status: string;
  /** Hidden unless the record is in one of these statuses. */
  from?: string[];
  needs?: string;
  danger?: boolean;
}

type Tone = 'default' | 'ok' | 'warn' | 'bad' | 'plain';

const COUNTRY_OPTIONS = [
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'au', label: 'Australia' },
  { value: 'in', label: 'India' },
];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

const toLocalInput = (iso: unknown) => {
  if (typeof iso !== 'string') return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/** Shows a stored value the way a person expects to read it. */
export function display(field: Field, value: unknown): React.ReactNode {
  if (value === undefined || value === null || value === '') return '—';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  if (field.type === 'datetime') return formatDateTime(String(value));
  if (field.type === 'date') return formatDate(String(value));
  if (field.type === 'select')
    return field.options?.find((o) => o.value === String(value))?.label ?? humanise(String(value));
  return String(value);
}

interface Props {
  title: string;
  description: string;
  /** Path after /content/, such as "event". */
  kind: string;
  noun: string;
  fields: Field[];
  columns: { header: string; render: (r: Record_) => React.ReactNode }[];
  tone: (status: string) => Tone;
  statuses: string[];
  transitions?: Transition[];
  can: (...p: string[]) => boolean;
  /** Permission needed to change anything here. */
  writeNeeds?: string[];
  /** Records can be moved through statuses and deleted, but not written or edited by hand. */
  readOnly?: boolean;
  searchText: (r: Record_) => string;
  /** Show only these statuses unless a filter is chosen. */
  onlyStatuses?: string[];
  emptyText: string;
  allowDelete?: boolean;
  newFirst?: boolean;
}

/** One screen that lists a kind of content, creates and edits it, and moves it through its statuses. */
export function Resource(p: Props) {
  const list = useList<Record_>(`/content/${p.kind}`);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<{ mode: 'view' | 'edit'; id: string } | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (list.items ?? []).filter(
      (r) =>
        (!p.onlyStatuses || p.onlyStatuses.includes(r.status)) &&
        (!filter || r.status === filter) &&
        (!q || p.searchText(r).toLowerCase().includes(q)),
    );
  }, [list.items, query, filter, p]);

  const canWrite = p.writeNeeds ? p.can(...p.writeNeeds) : false;
  const writable = canWrite && !p.readOnly;
  const current = open && open !== 'new' ? list.items?.find((r) => r.id === open.id) : undefined;

  async function move(r: Record_, t: Transition) {
    setError(null);
    try {
      await api(`/content/${p.kind}/${r.id}`, { method: 'PATCH', body: { status: t.status } });
      list.patch((x) => x.id === r.id, { status: t.status });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the status.');
    }
  }

  async function remove(r: Record_) {
    if (!window.confirm(`Delete this ${p.noun} for good? This cannot be undone.`)) return;
    setError(null);
    try {
      await api(`/content/${p.kind}/${r.id}`, { method: 'DELETE' });
      setOpen(null);
      list.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete.');
    }
  }

  const allowed = (r: Record_) =>
    (p.transitions ?? []).filter(
      (t) => (!t.from || t.from.includes(r.status)) && (!t.needs || p.can(t.needs)),
    );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{p.title}</h1>
          <p>{p.description}</p>
        </div>
        {writable && (
          <button type="button" className="btn" onClick={() => setOpen('new')}>
            New {p.noun}
          </button>
        )}
      </div>
      {(list.error || error) && (
        <p className="notice bad" role="alert" style={{ marginBottom: 14 }}>
          {error ?? list.error}
        </p>
      )}
      <section className="card" aria-label={p.title}>
        <div className="toolbar">
          <label className="sr-only" htmlFor="res-search">
            Search {p.title}
          </label>
          <input
            id="res-search"
            className="input"
            type="search"
            placeholder="Search"
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label>
            <span className="sr-only">Statuses</span>
            <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              {p.statuses.map((s) => (
                <option key={s} value={s}>
                  {humanise(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {rows.length === 0 ? (
          <Empty title={list.items ? 'Nothing here yet' : 'Loading…'}>
            {list.items ? p.emptyText : null}
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {p.columns.map((c) => (
                    <th key={c.header} scope="col">
                      {c.header}
                    </th>
                  ))}
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => setOpen({ mode: 'view', id: r.id })}
                    onKeyDown={(e) => e.key === 'Enter' && setOpen({ mode: 'view', id: r.id })}
                  >
                    {p.columns.map((c) => (
                      <td key={c.header}>{c.render(r)}</td>
                    ))}
                    <td>
                      <Badge tone={p.tone(r.status)}>{humanise(r.status)}</Badge>
                    </td>
                    <td className="cell-sub">{formatDateTime(r.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {current && open !== 'new' && open?.mode === 'view' && (
        <Detail
          record={current}
          p={p}
          writable={writable}
          canDelete={canWrite}
          transitions={allowed(current)}
          close={() => setOpen(null)}
          onMove={(t) => void move(current, t)}
          onDelete={() => void remove(current)}
          onEdit={() => setOpen({ mode: 'edit', id: current.id })}
        />
      )}
      {((current && open !== 'new' && open?.mode === 'edit') || open === 'new') && (
        <FormDrawer
          p={p}
          record={open === 'new' ? null : (current ?? null)}
          close={() => setOpen(null)}
          saved={() => {
            setOpen(null);
            list.reload();
          }}
        />
      )}
    </>
  );
}

function Detail({
  record,
  p,
  writable,
  canDelete,
  transitions,
  close,
  onMove,
  onDelete,
  onEdit,
}: {
  record: Record_;
  p: Props;
  writable: boolean;
  canDelete: boolean;
  transitions: Transition[];
  close: () => void;
  onMove: (t: Transition) => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const first = p.fields[0];
  return (
    <Drawer
      title={String(first ? (record.data[first.name] ?? p.noun) : p.noun)}
      subtitle={`Updated ${formatDateTime(record.updatedAt)}`}
      onClose={close}
      footer={
        <>
          {writable && (
            <button type="button" className="btn" onClick={onEdit}>
              Edit
            </button>
          )}
          {transitions.map((t) => (
            <button
              key={t.status + t.label}
              type="button"
              className="btn ghost"
              onClick={() => onMove(t)}
            >
              {t.label}
            </button>
          ))}
          {p.allowDelete && canDelete && (
            <button type="button" className="btn ghost" onClick={onDelete}>
              Delete
            </button>
          )}
        </>
      }
    >
      <Facts
        rows={[
          [
            'Status',
            <Badge key="s" tone={p.tone(record.status)}>
              {humanise(record.status)}
            </Badge>,
          ],
          ...p.fields.map((f): [string, React.ReactNode] => [
            f.label,
            f.type === 'textarea' ? (
              <div key={f.name} className="message">
                {display(f, record.data[f.name])}
              </div>
            ) : (
              display(f, record.data[f.name])
            ),
          ]),
        ]}
      />
    </Drawer>
  );
}

function FormDrawer({
  p,
  record,
  close,
  saved,
}: {
  p: Props;
  record: Record_ | null;
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugs, setSlugs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      p.fields.filter((f) => f.slugFrom).map((f) => [f.name, String(record?.data[f.name] ?? '')]),
    ),
  );
  const [touched, setTouched] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(p.fields.filter((f) => f.slugFrom).map((f) => [f.name, Boolean(record)])),
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {};
    for (const f of p.fields) {
      const raw =
        f.type === 'countries'
          ? form.getAll(f.name).map(String)
          : String(form.get(f.name) ?? '').trim();
      let value: unknown = raw;
      if (f.type === 'lines')
        value = String(raw)
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
      else if (f.type === 'datetime') value = raw ? new Date(String(raw)).toISOString() : '';
      else if (f.type === 'number' || f.asNumber) value = raw === '' ? '' : Number(raw);
      const empty =
        value === '' ||
        (Array.isArray(value) && value.length === 0 && f.optional && f.type !== 'lines');
      if (empty && f.optional) {
        if (record) data[f.name] = null;
        continue;
      }
      data[f.name] = value;
    }
    setBusy(true);
    setError(null);
    try {
      if (record) await api(`/content/${p.kind}/${record.id}`, { method: 'PATCH', body: { data } });
      else await api(`/content/${p.kind}`, { method: 'POST', body: { data } });
      saved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
      setBusy(false);
    }
  }

  const control = (f: Field) => {
    const value = record?.data[f.name];
    const common = { name: f.name, id: `f-${f.name}`, maxLength: f.max };
    if (f.type === 'textarea')
      return (
        <textarea
          className="input"
          rows={f.rows ?? 4}
          {...common}
          defaultValue={String(value ?? '')}
        />
      );
    if (f.type === 'lines')
      return (
        <textarea
          className="input"
          rows={f.rows ?? 3}
          {...common}
          defaultValue={Array.isArray(value) ? value.join('\n') : ''}
        />
      );
    if (f.type === 'select')
      return (
        <select
          className="select"
          {...common}
          defaultValue={String(value ?? f.options?.[0]?.value ?? '')}
        >
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    if (f.type === 'countries')
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontWeight: 400 }}>
          {COUNTRY_OPTIONS.map((c) => (
            <label key={c.value}>
              <input
                type="checkbox"
                name={f.name}
                value={c.value}
                defaultChecked={Array.isArray(value) ? value.includes(c.value) : c.value === 'in'}
              />{' '}
              {c.label}
            </label>
          ))}
        </div>
      );
    if (f.slugFrom)
      return (
        <input
          className="input"
          {...common}
          value={slugs[f.name] ?? ''}
          onChange={(e) => {
            setTouched((t) => ({ ...t, [f.name]: true }));
            setSlugs((s) => ({ ...s, [f.name]: e.target.value }));
          }}
        />
      );
    const type = f.type === 'datetime' ? 'datetime-local' : (f.type ?? 'text');
    return (
      <input
        className="input"
        type={type === 'url' ? 'url' : type}
        placeholder={f.placeholder}
        {...common}
        onChange={(e) => {
          for (const s of p.fields)
            if (s.slugFrom === f.name && !touched[s.name])
              setSlugs((x) => ({ ...x, [s.name]: slugify(e.target.value) }));
        }}
        defaultValue={f.type === 'datetime' ? toLocalInput(value) : String(value ?? '')}
      />
    );
  };

  return (
    <Drawer
      title={record ? `Edit ${p.noun}` : `New ${p.noun}`}
      subtitle={record ? humanise(record.status) : 'Saved as a draft where there is a draft step'}
      onClose={close}
      footer={
        <>
          <button className="btn" type="submit" form="res-form" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button className="btn ghost" type="button" onClick={close}>
            Cancel
          </button>
        </>
      }
    >
      <form id="res-form" onSubmit={onSubmit} noValidate>
        <div className="two">
          {p.fields.map((f) => (
            <div key={f.name} style={f.half ? undefined : { gridColumn: '1 / -1' }}>
              <label className="field" htmlFor={`f-${f.name}`}>
                {f.label}
                {!f.optional && <span className="sr-only"> (required)</span>}
                {control(f)}
                {f.hint && (
                  <span className="cell-sub" style={{ fontWeight: 400 }}>
                    {f.hint}
                  </span>
                )}
              </label>
            </div>
          ))}
        </div>
        {error && (
          <p className="notice bad" role="alert" style={{ marginTop: 16 }}>
            {error}
          </p>
        )}
      </form>
    </Drawer>
  );
}
