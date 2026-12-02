import { features } from './features/registry';

/** Application shell. Screens are added feature by feature under `src/features/`. */
export function App() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
      <h1>Scalric Admin</h1>
      <p style={{ color: 'var(--color-muted)' }}>
        Setup complete. Feature screens are built one at a time, behind login and multi-factor
        authentication.
      </p>
      <ul style={{ padding: 0, listStyle: 'none', display: 'grid', gap: 12 }}>
        {features.map((feature) => (
          <li
            key={feature.id}
            style={{
              background: '#fff',
              border: '1px solid var(--color-line)',
              borderRadius: 12,
              padding: 16,
            }}
          >
            <strong>{feature.label}</strong>
            <div style={{ color: 'var(--color-muted)' }}>{feature.description}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
