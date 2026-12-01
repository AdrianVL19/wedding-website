import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminInvites, updateAdminInvite } from './api';

const TOKEN_STORAGE_KEY = 'boda_ma_admin_token';

const STATUS_LABELS = {
  confirmado: 'Confirmado',
  parcial: 'Parcial',
  declinado: 'Declinado',
  pendiente: 'Pendiente',
};

const STATUS_BADGE = {
  confirmado: 'bg-emerald-100 text-emerald-900',
  parcial: 'bg-amber-100 text-amber-900',
  declinado: 'bg-rose-100 text-rose-900',
  pendiente: 'bg-slate-200 text-slate-800',
};

function buildEditorGuests(inv) {
  const byId = new Map((inv.rsvp?.asistentes ?? []).map((item) => [item.id, item]));
  const fallback =
    inv.rsvp?.estatus === 'confirmado'
      ? true
      : inv.rsvp?.estatus === 'declinado'
        ? false
        : false;
  return (inv.invitados ?? []).map((guest) => {
    const prev = byId.get(guest.id);
    return {
      id: guest.id,
      nombre: guest.nombre,
      asiste: typeof prev?.asiste === 'boolean' ? prev.asiste : fallback,
      restricciones: prev?.restricciones ?? '',
    };
  });
}

function csvCell(value) {
  const raw = String(value ?? '');
  return `"${raw.replace(/"/g, '""')}"`;
}

export default function AdminPanel() {
  const [token, setToken] = useState(() => window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? '');
  const [tokenInput, setTokenInput] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [mesaFilter, setMesaFilter] = useState('ALL');
  const [copiedCode, setCopiedCode] = useState('');
  const [editingCode, setEditingCode] = useState('');
  const [editMesa, setEditMesa] = useState('');
  const [editGuests, setEditGuests] = useState([]);
  const [editHospedajeFinca, setEditHospedajeFinca] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadInvites = useCallback(async (activeToken) => {
    if (!activeToken) return;
    setLoading(true);
    setError('');
    try {
      const payload = await getAdminInvites(activeToken);
      setData(payload);
    } catch (err) {
      if (err?.status === 403) {
        window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
        setData(null);
        setError('Token inválido o sin autorización.');
      } else {
        setError('No se pudo cargar el control RSVP.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) loadInvites(token);
  }, [token, loadInvites]);

  function handleLogin(event) {
    event.preventDefault();
    const clean = tokenInput.trim();
    if (!clean) return;
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, clean);
    setToken(clean);
    setTokenInput('');
  }

  function handleLogout() {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setData(null);
    setEditingCode('');
    setError('');
  }

  const mesas = useMemo(() => {
    const set = new Set((data?.invites ?? []).map((inv) => inv.mesa).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data]);

  const filteredInvites = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data?.invites ?? []).filter((inv) => {
      if (tierFilter !== 'ALL' && inv.tier !== tierFilter) return false;
      const status = inv.rsvp?.estatus ?? 'pendiente';
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (mesaFilter === 'SIN_MESA' && inv.mesa) return false;
      if (mesaFilter !== 'ALL' && mesaFilter !== 'SIN_MESA' && inv.mesa !== mesaFilter) return false;
      if (!query) return true;
      const guestNames = inv.invitados.map((g) => g.nombre).join(' ').toLowerCase();
      return (
        inv.familia.toLowerCase().includes(query) ||
        inv.code.toLowerCase().includes(query) ||
        guestNames.includes(query)
      );
    });
  }, [data, search, tierFilter, statusFilter, mesaFilter]);

  function startEdit(inv) {
    setEditingCode(inv.code);
    setEditMesa(inv.mesa ?? '');
    setEditGuests(buildEditorGuests(inv));
    setEditHospedajeFinca(
      inv.rsvp?.hospedaje_finca === true
        ? 'si'
        : inv.rsvp?.hospedaje_finca === false
          ? 'no'
          : '',
    );
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    if (!editingCode || savingEdit) return;
    setSavingEdit(true);
    setError('');
    try {
      const currentInvite = (data?.invites ?? []).find((item) => item.code === editingCode);
      const payload = {
        mesa: editMesa.trim(),
        asistentes: editGuests.map((g) => {
          const item = { id: g.id, asiste: g.asiste };
          const notes = g.restricciones.trim();
          if (notes) item.restricciones = notes;
          return item;
        }),
      };
      if (currentInvite?.tier === 'ESTANCIA' && editHospedajeFinca !== '') {
        payload.hospedaje_finca = editHospedajeFinca === 'si';
      }
      const updated = await updateAdminInvite(token, editingCode, payload);
      setData((prev) =>
        prev
          ? {
              ...prev,
              invites: prev.invites.map((item) => (item.code === updated.code ? updated : item)),
            }
          : prev,
      );
      setEditingCode('');
      loadInvites(token);
    } catch {
      setError('No se pudieron guardar los cambios de la invitación.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function copyInviteLink(code) {
    const link = `${window.location.origin}/i/${code}`;
    try {
      await navigator.clipboard?.writeText(link);
    } catch {
      // Clipboard fallback is non-blocking.
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  }

  function exportCsv() {
    const headers = ['Codigo', 'Familia', 'Tier', 'Mesa', 'Estatus', 'Confirmados', 'Otorgados', 'Invitados', 'HospedajeFinca'];
    const lines = [headers.join(',')];
    for (const inv of filteredInvites) {
      lines.push(
        [
          inv.code,
          inv.familia,
          inv.tier,
          inv.mesa || '',
          inv.rsvp?.estatus ?? 'pendiente',
          inv.rsvp?.pases_confirmados ?? 0,
          inv.pases,
          inv.invitados.map((g) => g.nombre).join(' | '),
          inv.rsvp?.hospedaje_finca === true
            ? 'Sí'
            : inv.rsvp?.hospedaje_finca === false
              ? 'No'
              : '',
        ]
          .map(csvCell)
          .join(','),
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rsvp-boda-ma.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-[#f6f6f5] px-6 py-16 text-[#1e3a62]">
        <section className="mx-auto max-w-md rounded-lg bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold text-[#2a3e56]">Control RSVP · Majo &amp; Adrián</h1>
          <p className="mt-2 text-sm text-[#1e3a62]/80">
            Ingresa el token de administración para consultar y editar confirmaciones.
          </p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Token de administrador
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                required
                className="mt-1 w-full rounded border border-[#1e3a62]/30 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-full bg-[#2a3e56] px-4 py-2.5 text-white hover:bg-[#1e3a62]"
            >
              Entrar
            </button>
          </form>
          {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
        </section>
      </main>
    );
  }

  const summary = data?.summary;

  return (
    <main className="min-h-screen bg-[#f6f6f5] px-4 py-8 text-[#1e3a62] md:px-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e3a62]/20 pb-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#2a3e56]">Control RSVP · Majo &amp; Adrián</h1>
            <p className="text-sm text-[#1e3a62]/75">05.02.2028 · Finca San Pedro, Temixco</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadInvites(token)}
              className="rounded border border-[#1e3a62]/30 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              Actualizar
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!filteredInvites.length}
              className="rounded border border-[#1e3a62]/30 bg-white px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded bg-[#2a3e56] px-3 py-1.5 text-sm text-white hover:bg-[#1e3a62]"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {error && <p role="alert" className="rounded bg-rose-100 px-4 py-2 text-sm text-rose-900">{error}</p>}
        {loading && !data && <p role="status">Cargando invitaciones…</p>}

        {summary && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Invitaciones', value: summary.total_invitaciones },
              { label: 'Pases totales', value: summary.total_pases },
              { label: 'Confirmados', value: summary.confirmados },
              { label: 'Declinados', value: summary.declinados },
              { label: 'Pendientes', value: summary.pendientes },
            ].map((card) => (
              <div key={card.label} className="rounded-lg bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wider text-[#1e3a62]/70">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold text-[#2a3e56]">{card.value}</p>
              </div>
            ))}
          </section>
        )}

        <section className="grid gap-3 rounded-lg bg-white p-4 shadow-sm sm:grid-cols-4">
          <input
            type="search"
            aria-label="Buscar invitado o familia"
            placeholder="Buscar familia, invitado o código…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
          />
          <select
            aria-label="Filtrar por variante"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
          >
            <option value="ALL">Todas las variantes</option>
            <option value="ESTANCIA">ESTANCIA</option>
            <option value="CIVIL">CIVIL</option>
            <option value="SABADO">SABADO</option>
          </select>
          <select
            aria-label="Filtrar por estatus"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
          >
            <option value="ALL">Todos los estatus</option>
            <option value="confirmado">Confirmado</option>
            <option value="parcial">Parcial</option>
            <option value="declinado">Declinado</option>
            <option value="pendiente">Pendiente</option>
          </select>
          <select
            aria-label="Filtrar por mesa"
            value={mesaFilter}
            onChange={(e) => setMesaFilter(e.target.value)}
            className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
          >
            <option value="ALL">Todas las mesas</option>
            <option value="SIN_MESA">Sin mesa</option>
            {mesas.map((mesa) => (
              <option key={mesa} value={mesa}>{mesa}</option>
            ))}
          </select>
        </section>

        <section className="space-y-3">
          {filteredInvites.map((inv) => {
            const status = inv.rsvp?.estatus ?? 'pendiente';
            const confirmed = inv.rsvp?.pases_confirmados ?? 0;
            const byId = new Map((inv.rsvp?.asistentes ?? []).map((item) => [item.id, item]));
            const shareText = encodeURIComponent(
              `¡Hola! Te compartimos la invitación a nuestra boda (Majo & Adrián): ${window.location.origin}/i/${inv.code}`,
            );

            return (
              <article key={inv.code} className="rounded-lg bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-[#2a3e56]">{inv.familia}</h2>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{inv.code}</span>
                      <span className="rounded bg-[#2a3e56]/10 px-2 py-0.5 text-xs font-medium">{inv.tier}</span>
                      {inv.mesa && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs">Mesa: {inv.mesa}</span>
                      )}
                      <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}>
                        {STATUS_LABELS[status] ?? status} ({confirmed}/{inv.pases})
                      </span>
                      {inv.tier === 'ESTANCIA' && typeof inv.rsvp?.hospedaje_finca === 'boolean' && (
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            inv.rsvp.hospedaje_finca
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {inv.rsvp.hospedaje_finca ? 'En finca: Sí' : 'En finca: No'}
                        </span>
                      )}
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                      {inv.invitados.map((guest) => {
                        const reply = byId.get(guest.id);
                        const mark =
                          reply?.asiste === true ? '✓' : reply?.asiste === false ? '✗' : '•';
                        return (
                          <li key={guest.id} className="rounded border border-slate-200 px-2 py-0.5">
                            {mark} {guest.nombre}
                            {reply?.restricciones ? ` (${reply.restricciones})` : ''}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="flex flex-wrap gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => copyInviteLink(inv.code)}
                      className="rounded border border-[#1e3a62]/30 px-3 py-1 hover:bg-slate-50"
                    >
                      {copiedCode === inv.code ? 'Copiado' : 'Copiar link'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${shareText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded border border-[#1e3a62]/30 px-3 py-1 hover:bg-slate-50"
                    >
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => (editingCode === inv.code ? setEditingCode('') : startEdit(inv))}
                      className="rounded bg-[#2a3e56] px-3 py-1 text-white hover:bg-[#1e3a62]"
                    >
                      {editingCode === inv.code ? 'Cancelar' : 'Editar'}
                    </button>
                  </div>
                </div>

                {editingCode === inv.code && (
                  <form onSubmit={handleSaveEdit} className="mt-4 space-y-3 border-t pt-4 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        Mesa
                        <input
                          type="text"
                          value={editMesa}
                          onChange={(e) => setEditMesa(e.target.value)}
                          className="mt-1 w-full rounded border border-[#1e3a62]/30 px-2 py-1"
                        />
                      </label>
                      {inv.tier === 'ESTANCIA' && (
                        <label className="block">
                          ¿Se queda en la finca?
                          <select
                            value={editHospedajeFinca}
                            onChange={(e) => setEditHospedajeFinca(e.target.value)}
                            className="mt-1 w-full rounded border border-[#1e3a62]/30 px-2 py-1"
                          >
                            <option value="">Sin definir</option>
                            <option value="si">Sí</option>
                            <option value="no">No</option>
                          </select>
                        </label>
                      )}
                    </div>

                    <div className="space-y-2">
                      {editGuests.map((guest) => (
                        <div key={guest.id} className="flex flex-wrap items-center gap-3 rounded bg-[#f6f6f5] p-2">
                          <span className="min-w-[160px] font-medium">{guest.nombre}</span>
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={guest.asiste}
                              onChange={(e) =>
                                setEditGuests((prev) =>
                                  prev.map((item) =>
                                    item.id === guest.id ? { ...item, asiste: e.target.checked } : item,
                                  ),
                                )
                              }
                            />
                            Asiste
                          </label>
                          <input
                            type="text"
                            placeholder="Restricciones"
                            value={guest.restricciones}
                            onChange={(e) =>
                              setEditGuests((prev) =>
                                prev.map((item) =>
                                  item.id === guest.id
                                    ? { ...item, restricciones: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className="flex-1 rounded border border-[#1e3a62]/30 bg-white px-2 py-1"
                          />
                        </div>
                      ))}
                    </div>

                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="rounded bg-[#1e3a62] px-4 py-1.5 text-white disabled:opacity-60"
                    >
                      {savingEdit ? 'Guardando…' : 'Guardar cambios'}
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
