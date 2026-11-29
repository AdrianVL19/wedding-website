import { lazy, Suspense, useEffect, useState } from 'react';
import WeddingWebsite from './WeddingWebsite';
import { getInvite, saveRsvp } from './api';

const AdminPanel = lazy(() => import('./AdminPanel'));
const PREVIEW_TIERS = new Set(['ESTANCIA', 'CIVIL', 'SABADO']);

function App() {
  const path = window.location.pathname;
  if (/^\/admin(?:\/.*)?$/.test(path)) {
    return (
      <Suspense fallback={<p role="status" className="p-6 text-center">Cargando panel…</p>}>
        <AdminPanel />
      </Suspense>
    );
  }

  const code = path.match(/^\/i\/([A-Z2-7]{10})\/?$/)?.[1];
  if (!code) {
    const preview =
      process.env.NODE_ENV !== 'production'
        ? new URLSearchParams(window.location.search).get('preview')?.toUpperCase()
        : null;
    const guestTier = PREVIEW_TIERS.has(preview) ? preview : 'ESTANCIA';
    return <WeddingWebsite guestTier={guestTier} />;
  }

  return <InvitePage key={code} code={code} />;
}

function InvitePage({ code }) {
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    getInvite(code).then(
      (data) => { if (active) setInvite(data); },
      (err) => { if (active) setError(err); },
    );
    return () => { active = false; };
  }, [code]);

  if (invite) {
    return (
      <WeddingWebsite
        guestTier={invite.tier}
        invite={invite}
        onSaveRsvp={(payload) => saveRsvp(code, payload)}
      />
    );
  }

  const errorMessage = {
    404: 'Invitación no encontrada',
    429: 'Demasiados intentos, intenta más tarde',
  }[error?.status] ?? 'No pudimos cargar tu invitación. Intenta de nuevo.';

  return (
    <>
      {error ? (
        <p role="alert" className="bg-paper px-6 py-3 text-center text-ink">{errorMessage}</p>
      ) : (
        <p role="status" className="bg-paper px-6 py-3 text-center text-ink">Cargando tu invitación…</p>
      )}
      <WeddingWebsite guestTier="ESTANCIA" />
    </>
  );
}

export default App;
