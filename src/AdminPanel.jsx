import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminInvites, updateAdminInvite } from './api';
import SeatingMap from './SeatingMap';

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

const LIST_STATUS_BADGE = {
  Must: 'bg-[#2a3e56] text-white',
  Want: 'bg-amber-100 text-amber-900',
  'Wait List': 'bg-violet-100 text-violet-900',
};

const TEST_CODES = new Set(['TESTEST222', 'TESTCIV222', 'TESTSAB222']);

const TIER_DEFAULT_EVENTS = {
  ESTANCIA: ['civil', 'boda', 'tornaboda'],
  CIVIL: ['civil', 'boda'],
  SABADO: [],
};

const EVENT_SHORT_LABELS = {
  civil: 'Civil',
  boda: 'Boda',
  tornaboda: 'Torna',
};

function isTestInvite(inv) {
  return Boolean(inv?.es_prueba || TEST_CODES.has(inv?.code));
}

function getEffectiveGuestEvents(guestReply, tier) {
  const tierDefault = TIER_DEFAULT_EVENTS[tier] ?? [];
  if (tierDefault.length === 0) return [];
  if (Array.isArray(guestReply?.eventos) && guestReply.eventos.length > 0) {
    return tierDefault.filter((ev) => guestReply.eventos.includes(ev));
  }
  return [...tierDefault];
}

export function buildWhatsAppMessage(inv, origin) {
  const scope = inv.tier === 'ESTANCIA' ? 'del fin de semana' : 'del evento';
  const link = `${origin}/i/${inv.code}`;
  if (inv.pases === 1) {
    const guestName = inv.invitados?.[0]?.nombre || inv.familia;
    return [
      `Hola ${guestName},`,
      '',
      'Nos dará mucho gusto que nos acompañes en nuestra boda el sábado 5 de febrero de 2028 en Finca San Pedro, Temixco, Morelos.',
      '',
      `Aquí puedes consultar los detalles ${scope} y confirmar tu asistencia (1 pase asignado):`,
      link,
      '',
      'Agradecemos tu confirmación antes del 1 de noviembre de 2027. ¡Nos encantará celebrar contigo!',
      'Majo y Adrián',
    ].join('\n');
  }
  return [
    `Hola ${inv.familia},`,
    '',
    'Nos dará mucho gusto que nos acompañen en nuestra boda el sábado 5 de febrero de 2028 en Finca San Pedro, Temixco, Morelos.',
    '',
    `Aquí pueden consultar los detalles ${scope} y confirmar su asistencia (${inv.pases} pases asignados):`,
    link,
    '',
    'Agradecemos su confirmación antes del 1 de noviembre de 2027. ¡Nos encantará celebrar con ustedes!',
    'Majo y Adrián',
  ].join('\n');
}

function buildEditorGuests(inv) {
  const byId = new Map((inv.rsvp?.asistentes ?? []).map((item) => [item.id, item]));
  const tierDefault = TIER_DEFAULT_EVENTS[inv.tier] ?? [];
  const fallback =
    inv.rsvp?.estatus === 'confirmado'
      ? true
      : inv.rsvp?.estatus === 'declinado'
        ? false
        : false;
  return (inv.invitados ?? []).map((guest) => {
    const prev = byId.get(guest.id);
    const asiste = typeof prev?.asiste === 'boolean' ? prev.asiste : fallback;
    const eventos =
      tierDefault.length === 0
        ? []
        : Array.isArray(prev?.eventos) && prev.eventos.length > 0
          ? tierDefault.filter((ev) => prev.eventos.includes(ev))
          : [...tierDefault];
    return {
      id: guest.id,
      nombre: guest.nombre,
      asiste,
      restricciones: prev?.restricciones ?? '',
      eventos,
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
  const [activeTab, setActiveTab] = useState('lista');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [mesaFilter, setMesaFilter] = useState('ALL');
  const [listStatusFilter, setListStatusFilter] = useState('ALL');
  const [sentFilter, setSentFilter] = useState('ALL');
  const [copiedCode, setCopiedCode] = useState('');
  const [editingCode, setEditingCode] = useState('');
  const [editMesa, setEditMesa] = useState('');
  const [editStatusLista, setEditStatusLista] = useState('');
  const [editEnviado, setEditEnviado] = useState(false);
  const [editGuests, setEditGuests] = useState([]);
  const [editHospedajeFinca, setEditHospedajeFinca] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [cleaningCode, setCleaningCode] = useState('');

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Control RSVP · Majo & Adrián';
    return () => {
      document.title = prevTitle;
    };
  }, []);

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

  const realInvites = useMemo(
    () => (data?.invites ?? []).filter((inv) => !isTestInvite(inv)),
    [data],
  );

  const mesas = useMemo(() => {
    const set = new Set(realInvites.map((inv) => inv.mesa).filter(Boolean));
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }),
    );
  }, [realInvites]);

  const listStatusCounts = useMemo(() => {
    const counts = { Must: 0, Want: 0, 'Wait List': 0 };
    for (const inv of realInvites) {
      const key = inv.status_lista || '';
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [realInvites]);

  const sentCount = useMemo(() => {
    if (typeof data?.summary?.enviadas === 'number') return data.summary.enviadas;
    return realInvites.filter((inv) => inv.enviado).length;
  }, [data, realInvites]);

  const filteredInvites = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data?.invites ?? []).filter((inv) => {
      if (tierFilter !== 'ALL' && inv.tier !== tierFilter) return false;
      const status = inv.rsvp?.estatus ?? 'pendiente';
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (mesaFilter === 'SIN_MESA' && inv.mesa) return false;
      if (mesaFilter !== 'ALL' && mesaFilter !== 'SIN_MESA' && inv.mesa !== mesaFilter) return false;
      if (listStatusFilter !== 'ALL' && (inv.status_lista || '') !== listStatusFilter) return false;
      if (sentFilter === 'ENVIADA' && !inv.enviado) return false;
      if (sentFilter === 'SIN_ENVIAR' && inv.enviado) return false;
      if (!query) return true;
      const guestNames = inv.invitados.map((g) => g.nombre).join(' ').toLowerCase();
      return (
        inv.familia.toLowerCase().includes(query) ||
        inv.code.toLowerCase().includes(query) ||
        guestNames.includes(query)
      );
    });
  }, [data, search, tierFilter, statusFilter, mesaFilter, listStatusFilter, sentFilter]);

  function startEdit(inv) {
    setEditingCode(inv.code);
    setEditMesa(inv.mesa ?? '');
    setEditStatusLista(inv.status_lista ?? '');
    setEditEnviado(Boolean(inv.enviado));
    setEditGuests(buildEditorGuests(inv));
    setEditHospedajeFinca(
      inv.rsvp?.hospedaje_finca === true
        ? 'si'
        : inv.rsvp?.hospedaje_finca === false
          ? 'no'
          : '',
    );
  }

  async function handleQuickUpdate(code, patch) {
    setError('');
    try {
      const updated = await updateAdminInvite(token, code, patch);
      setData((prev) =>
        prev
          ? {
              ...prev,
              invites: prev.invites.map((item) => (item.code === updated.code ? updated : item)),
            }
          : prev,
      );
      loadInvites(token);
      return updated;
    } catch {
      setError('No se pudieron guardar los cambios de la invitación.');
      return null;
    }
  }

  function handleMarkSent(inv) {
    if (!inv.enviado) {
      handleQuickUpdate(inv.code, { enviado: true });
    }
  }

  async function handleCleanTestInvite(code) {
    if (cleaningCode) return;
    setCleaningCode(code);
    setError('');
    try {
      const updated = await updateAdminInvite(token, code, { reset: true });
      if (editingCode === code) setEditingCode('');
      setData((prev) =>
        prev
          ? {
              ...prev,
              invites: prev.invites.map((item) => (item.code === updated.code ? updated : item)),
            }
          : prev,
      );
      loadInvites(token);
    } catch {
      setError('No se pudo limpiar la invitación de prueba.');
    } finally {
      setCleaningCode('');
    }
  }

  function buildWhatsAppHref(inv) {
    return `https://wa.me/?text=${encodeURIComponent(buildWhatsAppMessage(inv, window.location.origin))}`;
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    if (!editingCode || savingEdit) return;
    setSavingEdit(true);
    setError('');
    try {
      const currentInvite = (data?.invites ?? []).find((item) => item.code === editingCode);
      const tierDefault = TIER_DEFAULT_EVENTS[currentInvite?.tier] ?? [];
      if (tierDefault.length > 0) {
        const emptyGuest = editGuests.find((g) => g.asiste && (!g.eventos || g.eventos.length === 0));
        if (emptyGuest) {
          setError(`Selecciona al menos un evento para ${emptyGuest.nombre}.`);
          setSavingEdit(false);
          return;
        }
      }
      const payload = {
        mesa: editMesa.trim(),
        status_lista: editStatusLista,
        enviado: editEnviado,
        asistentes: editGuests.map((g) => {
          const item = { id: g.id, asiste: g.asiste };
          const notes = g.restricciones.trim();
          if (notes) item.restricciones = notes;
          if (tierDefault.length > 0 && g.asiste) {
            item.eventos = g.eventos?.length ? g.eventos : [...tierDefault];
          }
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
    const headers = [
      'Codigo',
      'Familia',
      'Tier',
      'StatusLista',
      'Enviada',
      'Mesa',
      'Estatus',
      'Confirmados',
      'Otorgados',
      'Invitados',
      'HospedajeFinca',
      'Civil',
      'Boda',
      'Tornaboda',
    ];
    const lines = [headers.join(',')];
    for (const inv of filteredInvites.filter((item) => !isTestInvite(item))) {
      const defaultEvents = TIER_DEFAULT_EVENTS[inv.tier]?.length ? TIER_DEFAULT_EVENTS[inv.tier] : ['boda'];
      const eventCounts = { civil: 0, boda: 0, tornaboda: 0 };
      const asistentes = inv.rsvp?.asistentes;
      if (Array.isArray(asistentes)) {
        for (const guest of asistentes) {
          if (guest.asiste === true) {
            const evList =
              Array.isArray(guest.eventos) && guest.eventos.length > 0 ? guest.eventos : defaultEvents;
            for (const ev of evList) {
              if (ev in eventCounts) eventCounts[ev] += 1;
            }
          }
        }
      } else if ((inv.rsvp?.pases_confirmados ?? 0) > 0) {
        for (const ev of defaultEvents) {
          if (ev in eventCounts) eventCounts[ev] += inv.rsvp.pases_confirmados;
        }
      }
      lines.push(
        [
          inv.code,
          inv.familia,
          inv.tier,
          inv.status_lista || '',
          inv.enviado ? 'Sí' : 'No',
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
          eventCounts.civil,
          eventCounts.boda,
          eventCounts.tornaboda,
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
          <section className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {[
                { label: 'Invitaciones', value: summary.total_invitaciones },
                { label: 'Enviadas', value: `${sentCount}/${summary.total_invitaciones}` },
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                {['Must', 'Want', 'Wait List'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveTab('lista');
                      setListStatusFilter((prev) => (prev === key ? 'ALL' : key));
                    }}
                    className={`rounded-full px-3 py-1 transition-opacity hover:opacity-85 ${
                      LIST_STATUS_BADGE[key]
                    } ${listStatusFilter === key ? 'ring-2 ring-[#1e3a62] ring-offset-1' : ''}`}
                  >
                    {key}: {listStatusCounts[key]}
                  </button>
                ))}
                {summary.por_evento && (
                  <div className="ml-1 flex flex-wrap items-center gap-1.5 border-l border-[#1e3a62]/20 pl-3 text-[#1e3a62]">
                    <span className="rounded bg-slate-100 px-2.5 py-1">
                      Civil: {summary.por_evento.civil ?? 0}
                    </span>
                    <span className="rounded bg-slate-100 px-2.5 py-1">
                      Boda: {summary.por_evento.boda ?? 0}
                    </span>
                    <span className="rounded bg-slate-100 px-2.5 py-1">
                      Tornaboda: {summary.por_evento.tornaboda ?? 0}
                    </span>
                  </div>
                )}
              </div>

              <div role="tablist" aria-label="Vistas de administración" className="flex gap-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'lista'}
                  onClick={() => setActiveTab('lista')}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                    activeTab === 'lista'
                      ? 'bg-[#2a3e56] text-white'
                      : 'border border-[#1e3a62]/30 bg-white hover:bg-slate-50'
                  }`}
                >
                  Lista de invitados
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'mapa'}
                  onClick={() => setActiveTab('mapa')}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                    activeTab === 'mapa'
                      ? 'bg-[#2a3e56] text-white'
                      : 'border border-[#1e3a62]/30 bg-white hover:bg-slate-50'
                  }`}
                >
                  Mapa de mesas
                </button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'mapa' ? (
          <SeatingMap
            invites={realInvites}
            onQuickUpdate={handleQuickUpdate}
            onCopyLink={copyInviteLink}
            copiedCode={copiedCode}
            buildWhatsAppHref={buildWhatsAppHref}
            onMarkSent={handleMarkSent}
            statusBadgeClass={STATUS_BADGE}
          />
        ) : (
          <>
            <section className="grid gap-3 rounded-lg bg-white p-4 shadow-sm sm:grid-cols-3 lg:grid-cols-6">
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
                aria-label="Filtrar por prioridad"
                value={listStatusFilter}
                onChange={(e) => setListStatusFilter(e.target.value)}
                className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
              >
                <option value="ALL">Toda la lista</option>
                <option value="Must">Must</option>
                <option value="Want">Want</option>
                <option value="Wait List">Wait List</option>
              </select>
              <select
                aria-label="Filtrar por envío"
                value={sentFilter}
                onChange={(e) => setSentFilter(e.target.value)}
                className="rounded border border-[#1e3a62]/30 px-3 py-2 text-sm"
              >
                <option value="ALL">Todos los envíos</option>
                <option value="ENVIADA">Enviadas</option>
                <option value="SIN_ENVIAR">Sin enviar</option>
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
                const testFlag = isTestInvite(inv);
                const tierDefaultEvents = TIER_DEFAULT_EVENTS[inv.tier] ?? [];

                return (
                  <article
                    key={inv.code}
                    className={`rounded-lg bg-white p-4 shadow-sm ${
                      testFlag ? 'border-2 border-dashed border-[#2a3e56]/40' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold text-[#2a3e56]">{inv.familia}</h2>
                          {testFlag && (
                            <span className="rounded bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-900">
                              Prueba
                            </span>
                          )}
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{inv.code}</span>
                          <span className="rounded bg-[#2a3e56]/10 px-2 py-0.5 text-xs font-medium">{inv.tier}</span>
                          {inv.status_lista && (
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-medium ${
                                LIST_STATUS_BADGE[inv.status_lista] ?? 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {inv.status_lista}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleQuickUpdate(inv.code, { enviado: !inv.enviado })}
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              inv.enviado
                                ? 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {inv.enviado ? 'Enviada' : 'Sin enviar'}
                          </button>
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
                            const diffStatus =
                              guest.status_lista && guest.status_lista !== inv.status_lista
                                ? guest.status_lista
                                : '';
                            const effectiveEvents =
                              reply?.asiste === true ? getEffectiveGuestEvents(reply, inv.tier) : [];
                            const isPartialEvents =
                              tierDefaultEvents.length > 0 &&
                              effectiveEvents.length > 0 &&
                              effectiveEvents.length < tierDefaultEvents.length;
                            const eventTag =
                              effectiveEvents.length > 0
                                ? effectiveEvents.map((ev) => EVENT_SHORT_LABELS[ev] ?? ev).join(' · ')
                                : '';
                            return (
                              <li
                                key={guest.id}
                                className={`rounded border px-2 py-0.5 ${
                                  isPartialEvents
                                    ? 'border-amber-300 bg-amber-50'
                                    : 'border-slate-200'
                                }`}
                              >
                                {mark} {guest.nombre}
                                {diffStatus ? ` · ${diffStatus}` : ''}
                                {eventTag ? ` · ${eventTag}` : ''}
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
                          href={buildWhatsAppHref(inv)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => handleMarkSent(inv)}
                          className="rounded border border-[#1e3a62]/30 px-3 py-1 hover:bg-slate-50"
                        >
                          WhatsApp
                        </a>
                        {testFlag && (
                          <button
                            type="button"
                            onClick={() => handleCleanTestInvite(inv.code)}
                            disabled={cleaningCode === inv.code}
                            className="rounded border border-teal-700/40 bg-teal-50 px-3 py-1 text-teal-900 hover:bg-teal-100 disabled:opacity-50"
                          >
                            {cleaningCode === inv.code ? 'Limpiando…' : 'Clean'}
                          </button>
                        )}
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
                        <div className="grid gap-3 sm:grid-cols-4">
                          <label className="block">
                            Mesa
                            <input
                              type="text"
                              value={editMesa}
                              onChange={(e) => setEditMesa(e.target.value)}
                              className="mt-1 w-full rounded border border-[#1e3a62]/30 px-2 py-1"
                            />
                          </label>
                          <label className="block">
                            Status lista
                            <select
                              value={editStatusLista}
                              onChange={(e) => setEditStatusLista(e.target.value)}
                              className="mt-1 w-full rounded border border-[#1e3a62]/30 px-2 py-1"
                            >
                              <option value="">Sin definir</option>
                              <option value="Must">Must</option>
                              <option value="Want">Want</option>
                              <option value="Wait List">Wait List</option>
                            </select>
                          </label>
                          <label className="flex items-center gap-2 pt-5">
                            <input
                              type="checkbox"
                              checked={editEnviado}
                              onChange={(e) => setEditEnviado(e.target.checked)}
                            />
                            Invitación enviada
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
                                        item.id === guest.id
                                          ? {
                                              ...item,
                                              asiste: e.target.checked,
                                              eventos:
                                                e.target.checked && (!item.eventos || item.eventos.length === 0)
                                                  ? [...tierDefaultEvents]
                                                  : item.eventos,
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                                Asiste
                              </label>
                              {tierDefaultEvents.length > 0 && guest.asiste && (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  {tierDefaultEvents.map((ev) => (
                                    <label key={ev} className="flex items-center gap-1">
                                      <input
                                        type="checkbox"
                                        checked={guest.eventos?.includes(ev) ?? false}
                                        onChange={(e) =>
                                          setEditGuests((prev) =>
                                            prev.map((item) => {
                                              if (item.id !== guest.id) return item;
                                              const nextSet = new Set(item.eventos ?? []);
                                              if (e.target.checked) nextSet.add(ev);
                                              else nextSet.delete(ev);
                                              return {
                                                ...item,
                                                eventos: tierDefaultEvents.filter((id) => nextSet.has(id)),
                                              };
                                            }),
                                          )
                                        }
                                      />
                                      {EVENT_SHORT_LABELS[ev] ?? ev}
                                    </label>
                                  ))}
                                </div>
                              )}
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
          </>
        )}
      </div>
    </main>
  );
}
