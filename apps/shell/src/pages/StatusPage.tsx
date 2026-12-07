import { useEffect, useState, useSyncExternalStore } from 'react';
import { CONTRACT_VERSION } from '@novamarket/contracts';
import { remoteLoader } from '../infrastructure/platform';
import type { Manifest, RemoteHealth, RemoteName } from '../infrastructure/remote-loader';

const OWNERS: Record<RemoteName, { domain: string; team: string }> = {
  catalog: { domain: 'Descubrimiento de productos', team: 'Equipo Catálogo' },
  cart: { domain: 'Compra y checkout', team: 'Equipo Checkout' },
  account: { domain: 'Identidad y postventa', team: 'Equipo Clientes' },
};

let cachedSnapshot: RemoteHealth[] = [];
function getSnapshot() {
  const next = remoteLoader.getHealth();
  if (JSON.stringify(next) !== JSON.stringify(cachedSnapshot)) cachedSnapshot = next;
  return cachedSnapshot;
}

/** Página de observabilidad: qué remotos están cargados, versión, framework y latencia. */
export function StatusPage() {
  const health = useSyncExternalStore(remoteLoader.onHealthChange, getSnapshot);
  const [manifest, setManifest] = useState<Manifest | null>(null);

  useEffect(() => {
    remoteLoader.getManifest().then(setManifest, () => setManifest(null));
    // Precarga todos los remotos para reportar su estado.
    (['catalog', 'cart', 'account'] as const).forEach((r) => remoteLoader.load(r).catch(() => {}));
  }, []);

  const rows = (Object.keys(OWNERS) as RemoteName[]).map((name) => ({
    name,
    ...OWNERS[name],
    framework: manifest?.remotes[name]?.framework ?? '—',
    ...health.find((h) => h.name === name),
  }));

  return (
    <section className="shell-page">
      <h1>Estado de la plataforma</h1>
      <p className="shell-muted">
        Ambiente: <strong>{manifest?.environment ?? '…'}</strong> · Versión de contratos:{' '}
        <strong>{CONTRACT_VERSION}</strong> · Shell: <strong>React 19</strong>
      </p>
      <div className="shell-table-wrap">
        <table className="shell-status-table">
          <thead>
            <tr>
              <th scope="col">Microfrontend</th>
              <th scope="col">Dominio / equipo</th>
              <th scope="col">Framework</th>
              <th scope="col">Versión</th>
              <th scope="col">Estado</th>
              <th scope="col">Carga</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">
                  <code>{r.name}</code>
                </th>
                <td>
                  {r.domain}
                  <br />
                  <small className="shell-muted">{r.team}</small>
                </td>
                <td>{r.framework}</td>
                <td>{r.version ?? '—'}</td>
                <td>
                  <span className={`shell-pill shell-pill--${r.status ?? 'idle'}`}>
                    {r.status ?? 'idle'}
                  </span>
                  {r.error && <div className="shell-status-error">{r.error}</div>}
                </td>
                <td>{r.loadTimeMs != null ? `${r.loadTimeMs} ms` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
