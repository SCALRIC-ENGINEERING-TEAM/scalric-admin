import { useState } from 'react';
import { api } from '../lib/api';
import { COUNTRY_NAMES, formatDate, humanise } from '../lib/format';
import { useList } from '../lib/useList';
import { Badge, Drawer, Empty } from '../components/ui';

interface Salary {
  currency: string;
  min: number;
  max: number;
  per: 'YEAR' | 'MONTH' | 'HOUR';
}

interface Job {
  id: string;
  slug: string;
  title: string;
  team: string;
  location: string;
  locationCountry: string;
  type: string;
  remote: string;
  salary: Salary | null;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  benefits: string[];
  countries: string[];
  validThrough: string;
  status: 'draft' | 'open' | 'closed';
  datePosted: string | null;
}

const TONE = { draft: 'plain', open: 'ok', closed: 'bad' } as const;
const COUNTRIES = Object.keys(COUNTRY_NAMES);
const TYPES = ['Full time', 'Part time', 'Contract', 'Internship'];
const REMOTE = ['On site', 'Hybrid', 'Remote'];
const lines = (value: string) =>
  value
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

export function Jobs() {
  const list = useList<Job>('/jobs');
  const [editing, setEditing] = useState<Job | 'new' | null>(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  const rows = (list.items ?? []).filter((j) => !filter || j.status === filter);
  const expired = (j: Job) =>
    j.status === 'open' && j.validThrough < new Date().toISOString().slice(0, 10);

  async function setStatus(job: Job, status: Job['status']) {
    setError(null);
    try {
      await api(`/jobs/${job.id}`, { method: 'PATCH', body: { status } });
      list.patch((j) => j.id === job.id, { status });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the role.');
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Jobs</h1>
          <p>Write a role, publish it to the careers pages, close it when it is filled.</p>
        </div>
        <button type="button" className="btn" onClick={() => setEditing('new')}>
          New role
        </button>
      </div>
      {(list.error || error) && (
        <p className="notice bad" role="alert" style={{ marginBottom: 14 }}>
          {error ?? list.error}
        </p>
      )}
      <section className="card" aria-label="Roles">
        <div className="toolbar">
          <label>
            <span className="sr-only">Statuses</span>
            <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              {['draft', 'open', 'closed'].map((s) => (
                <option key={s} value={s}>
                  {humanise(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {rows.length === 0 ? (
          <Empty title={list.items ? 'No roles yet' : 'Loading…'}>
            {list.items ? 'Create a role to start. It stays a draft until you publish it.' : null}
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Where</th>
                  <th scope="col">Status</th>
                  <th scope="col">Closes</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((j) => (
                  <tr key={j.id}>
                    <td>
                      <div className="cell-main">{j.title}</div>
                      <div className="cell-sub">
                        {j.team} · {j.type}
                      </div>
                    </td>
                    <td>
                      {j.location}
                      <div className="cell-sub">{j.remote}</div>
                    </td>
                    <td>
                      <Badge tone={expired(j) ? 'warn' : TONE[j.status]}>
                        {expired(j) ? 'Expired' : humanise(j.status)}
                      </Badge>
                    </td>
                    <td className="cell-sub">{formatDate(j.validThrough)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn ghost" onClick={() => setEditing(j)}>
                        Edit
                      </button>{' '}
                      {j.status === 'open' ? (
                        <button
                          type="button"
                          className="btn ghost"
                          onClick={() => void setStatus(j, 'closed')}
                        >
                          Close
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn ghost"
                          onClick={() => void setStatus(j, 'open')}
                        >
                          {j.status === 'closed' ? 'Reopen' : 'Publish'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {editing && (
        <JobForm
          job={editing === 'new' ? null : editing}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      )}
    </>
  );
}

function JobForm({ job, close, saved }: { job: Job | null; close: () => void; saved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState(job?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(job));
  const [paid, setPaid] = useState(Boolean(job?.salary));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? '').trim();
    const body = {
      slug: text('slug'),
      title: text('title'),
      team: text('team'),
      location: text('location'),
      locationCountry: text('locationCountry'),
      type: text('type'),
      remote: text('remote'),
      countries: form.getAll('countries').map(String),
      validThrough: text('validThrough'),
      summary: text('summary'),
      responsibilities: lines(text('responsibilities')),
      requirements: lines(text('requirements')),
      niceToHave: lines(text('niceToHave')),
      benefits: lines(text('benefits')),
      salary: paid
        ? {
            currency: text('currency').toUpperCase(),
            min: Number(text('min')),
            max: Number(text('max')),
            per: text('per'),
          }
        : null,
    };
    setBusy(true);
    setError(null);
    try {
      if (job) await api(`/jobs/${job.id}`, { method: 'PATCH', body });
      else await api('/jobs', { method: 'POST', body });
      saved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the role.');
      setBusy(false);
    }
  }

  return (
    <Drawer
      title={job ? 'Edit role' : 'New role'}
      subtitle={job ? humanise(job.status) : 'Saved as a draft until you publish it'}
      onClose={close}
      footer={
        <>
          <button className="btn" type="submit" form="job-form" disabled={busy}>
            {busy ? 'Saving…' : 'Save role'}
          </button>
          <button className="btn ghost" type="button" onClick={close}>
            Cancel
          </button>
        </>
      }
    >
      <form id="job-form" onSubmit={onSubmit} noValidate>
        <Field label="Title">
          <input
            className="input"
            name="title"
            required
            maxLength={120}
            defaultValue={job?.title}
            onChange={(e) => !slugTouched && setSlug(slugify(e.target.value))}
          />
        </Field>
        <Field
          label="Address name"
          hint="Lowercase letters, numbers and hyphens. It becomes the page address."
        >
          <input
            className="input"
            name="slug"
            required
            maxLength={80}
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
        </Field>
        <div className="two">
          <Field label="Team">
            <input className="input" name="team" required maxLength={80} defaultValue={job?.team} />
          </Field>
          <Field label="Closes on">
            <input
              className="input"
              name="validThrough"
              type="date"
              required
              defaultValue={job?.validThrough}
            />
          </Field>
        </div>
        <div className="two">
          <Field label="Location">
            <input
              className="input"
              name="location"
              required
              maxLength={120}
              defaultValue={job?.location}
            />
          </Field>
          <Field label="Country of the job">
            <select
              className="select"
              name="locationCountry"
              defaultValue={job?.locationCountry ?? 'in'}
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {COUNTRY_NAMES[c]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="two">
          <Field label="Type">
            <select className="select" name="type" defaultValue={job?.type ?? 'Full time'}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Working pattern">
            <select className="select" name="remote" defaultValue={job?.remote ?? 'Hybrid'}>
              {REMOTE.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0 }}>
          <legend>Show on these country sites</legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontWeight: 400 }}>
            {COUNTRIES.map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  name="countries"
                  value={c}
                  defaultChecked={job?.countries.includes(c) ?? c === 'in'}
                />{' '}
                {COUNTRY_NAMES[c]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label="Summary"
          hint="One short paragraph. It is also the search result description."
        >
          <textarea
            className="input"
            name="summary"
            rows={3}
            required
            maxLength={600}
            defaultValue={job?.summary}
          />
        </Field>
        <Field label="Responsibilities" hint="One per line">
          <textarea
            className="input"
            name="responsibilities"
            rows={4}
            defaultValue={job?.responsibilities.join('\n')}
          />
        </Field>
        <Field label="Requirements" hint="One per line">
          <textarea
            className="input"
            name="requirements"
            rows={4}
            defaultValue={job?.requirements.join('\n')}
          />
        </Field>
        <Field label="Nice to have" hint="One per line, optional">
          <textarea
            className="input"
            name="niceToHave"
            rows={3}
            defaultValue={job?.niceToHave.join('\n')}
          />
        </Field>
        <Field label="Benefits" hint="One per line. List only what is true for this role.">
          <textarea
            className="input"
            name="benefits"
            rows={3}
            defaultValue={job?.benefits.join('\n')}
          />
        </Field>
        <label style={{ display: 'block', marginTop: 16, fontWeight: 600 }}>
          <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />{' '}
          Publish the salary range
        </label>
        {paid && (
          <div className="two">
            <Field label="Currency">
              <input
                className="input"
                name="currency"
                maxLength={3}
                placeholder="INR"
                defaultValue={job?.salary?.currency}
              />
            </Field>
            <Field label="Per">
              <select className="select" name="per" defaultValue={job?.salary?.per ?? 'YEAR'}>
                <option value="YEAR">Year</option>
                <option value="MONTH">Month</option>
                <option value="HOUR">Hour</option>
              </select>
            </Field>
            <Field label="From">
              <input
                className="input"
                name="min"
                type="number"
                min={0}
                defaultValue={job?.salary?.min}
              />
            </Field>
            <Field label="To">
              <input
                className="input"
                name="max"
                type="number"
                min={0}
                defaultValue={job?.salary?.max}
              />
            </Field>
          </div>
        )}
        {error && (
          <p className="notice bad" role="alert" style={{ marginTop: 16 }}>
            {error}
          </p>
        )}
      </form>
    </Drawer>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      {label}
      {children}
      {hint && (
        <span className="cell-sub" style={{ fontWeight: 400 }}>
          {hint}
        </span>
      )}
    </label>
  );
}
