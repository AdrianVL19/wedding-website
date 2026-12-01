import { useMemo, useState } from 'react';

export const SEATING_LAYOUT = [
  { id: 'Mesa 1', label: 'Mesa 1 · Novios', shortLabel: 'Mesa 1', shape: 'head', capacity: 12, coupleSeats: 2, x: 600, y: 95 },
  { id: 'Mesa 2', label: 'Mesa 2', shortLabel: 'Mesa 2', shape: 'round', capacity: 10, x: 145, y: 225 },
  { id: 'Mesa 3', label: 'Mesa 3', shortLabel: 'Mesa 3', shape: 'rect', capacity: 10, x: 345, y: 295 },
  { id: 'Mesa 4', label: 'Mesa 4', shortLabel: 'Mesa 4', shape: 'round', capacity: 10, x: 145, y: 395 },
  { id: 'Mesa 5', label: 'Mesa 5', shortLabel: 'Mesa 5', shape: 'round', capacity: 8, x: 345, y: 495 },
  { id: 'Mesa 7', label: 'Mesa 7', shortLabel: 'Mesa 7', shape: 'rect', capacity: 10, x: 145, y: 595 },
  { id: 'Mesa 6', label: 'Mesa 6', shortLabel: 'Mesa 6', shape: 'round', capacity: 8, x: 345, y: 675 },
  { id: 'Mesa 8', label: 'Mesa 8', shortLabel: 'Mesa 8', shape: 'round', capacity: 8, x: 145, y: 805 },
  { id: 'Mesa 18', label: 'Mesa 18', shortLabel: 'Mesa 18', shape: 'round', capacity: 8, x: 345, y: 835 },
  { id: 'Mesa 16', label: 'Mesa 16', shortLabel: 'Mesa 16', shape: 'rect', capacity: 10, x: 835, y: 285 },
  { id: 'Mesa 9', label: 'Mesa 9', shortLabel: 'Mesa 9', shape: 'round', capacity: 10, x: 1035, y: 225 },
  { id: 'Mesa 10', label: 'Mesa 10', shortLabel: 'Mesa 10', shape: 'round', capacity: 8, x: 1035, y: 395 },
  { id: 'Mesa 12', label: 'Mesa 12', shortLabel: 'Mesa 12', shape: 'round', capacity: 8, x: 865, y: 495 },
  { id: 'Mesa 15', label: 'Mesa 15', shortLabel: 'Mesa 15', shape: 'round', capacity: 8, x: 1045, y: 555 },
  { id: 'Mesa 14', label: 'Mesa 14', shortLabel: 'Mesa 14', shape: 'rect', capacity: 10, x: 905, y: 685 },
  { id: 'Mesa 13', label: 'Mesa 13', shortLabel: 'Mesa 13', shape: 'rect', capacity: 10, x: 1075, y: 805 },
  { id: 'Mesa 11', label: 'Mesa 11', shortLabel: 'Mesa 11', shape: 'round', capacity: 8, x: 855, y: 885 },
  { id: 'Mesa 17', label: 'Mesa 17', shortLabel: 'Mesa 17', shape: 'round', capacity: 8, x: 1015, y: 1005 },
];

const TABLE_IDS = new Set(SEATING_LAYOUT.map((t) => t.id));

const SEAT_FILL = {
  couple: '#d4af37',
  confirmed: '#10b981',
  sentPending: '#3b82f6',
  unsentPending: '#f59e0b',
  simWaitlist: '#8b5cf6',
  overflow: '#e11d48',
  free: '#f8fafc',
};

const TABLE_STATUS_STYLE = {
  sobrecupo: { badge: 'bg-rose-100 text-rose-900', stroke: '#e11d48', bg: '#fff1f2' },
  completa: { badge: 'bg-emerald-100 text-emerald-900', stroke: '#059669', bg: '#ecfdf5' },
  waitlist_only: { badge: 'bg-violet-100 text-violet-900', stroke: '#7c3aed', bg: '#f5f3ff' },
  con_espacio: { badge: 'bg-amber-100 text-amber-900', stroke: '#2a3e56', bg: '#fefce8' },
};

function resolveGuestReply(guest, inv) {
  const byId = new Map((inv.rsvp?.asistentes ?? []).map((item) => [item.id, item]));
  const reply = byId.get(guest.id);
  if (typeof reply?.asiste === 'boolean') return reply.asiste;
  if (inv.rsvp?.estatus === 'confirmado') return true;
  if (inv.rsvp?.estatus === 'declinado') return false;
  return null;
}

function resolveTableStats(tableDef, invites, mode) {
  const activeSeats = [];
  const waitlistInvites = [];
  const activeInvitesMap = new Map();
  let confirmed = 0;
  let declined = 0;
  let sentPending = 0;
  let unsentPending = 0;
  let waitlistPeople = 0;

  for (const inv of invites) {
    const invGuestsAtTable = [];
    const wlGuestsAtTable = [];

    for (const guest of inv.invitados ?? []) {
      const gMesa = guest.mesa || inv.mesa || '';
      if (gMesa !== tableDef.id) continue;

      const gStatus = guest.status_lista || inv.status_lista || 'Must';
      const asiste = resolveGuestReply(guest, inv);

      if (asiste === false) {
        declined += 1;
        continue;
      }

      if (gStatus === 'Wait List' && asiste !== true) {
        waitlistPeople += 1;
        wlGuestsAtTable.push({ guest, status: gStatus, asiste });
        continue;
      }

      const seatKind =
        asiste === true
          ? 'confirmed'
          : inv.enviado
            ? 'sentPending'
            : 'unsentPending';

      if (asiste === true) confirmed += 1;
      else if (inv.enviado) sentPending += 1;
      else unsentPending += 1;

      const seatObj = {
        id: `${inv.code}-${guest.id}`,
        name: guest.nombre,
        kind: seatKind,
        statusLista: gStatus,
        code: inv.code,
      };
      activeSeats.push(seatObj);
      invGuestsAtTable.push(seatObj);
    }

    if (invGuestsAtTable.length > 0) {
      activeInvitesMap.set(inv.code, { inv, guestsHere: invGuestsAtTable });
    }
    if (wlGuestsAtTable.length > 0) {
      waitlistInvites.push({ inv, guestsHere: wlGuestsAtTable });
    }
  }

  let displayedSeats =
    mode === 'confirmed'
      ? activeSeats.filter((s) => s.kind === 'confirmed')
      : [...activeSeats];

  let simulatedCount = 0;
  if (mode === 'simulate') {
    let openSlots = Math.max(0, tableDef.capacity - displayedSeats.length);
    for (const entry of waitlistInvites) {
      if (entry.guestsHere.length <= openSlots) {
        for (const item of entry.guestsHere) {
          displayedSeats.push({
            id: `${entry.inv.code}-${item.guest.id}-wl`,
            name: item.guest.nombre,
            kind: 'simWaitlist',
            statusLista: 'Wait List',
            code: entry.inv.code,
          });
          simulatedCount += 1;
          openSlots -= 1;
        }
      }
    }
  }

  const occupied = displayedSeats.length;
  const freeSeats = Math.max(0, tableDef.capacity - occupied);
  const overflow = Math.max(0, occupied - tableDef.capacity);

  let statusKey = 'con_espacio';
  let statusText = `${freeSeats} ${freeSeats === 1 ? 'libre' : 'libres'}`;
  if (overflow > 0) {
    statusKey = 'sobrecupo';
    statusText = `Sobrecupo +${overflow}`;
  } else if (occupied === tableDef.capacity) {
    statusKey = 'completa';
    statusText = 'Completa';
  } else if (occupied === 0 && waitlistPeople > 0) {
    statusKey = 'waitlist_only';
    statusText = 'Solo WL';
  }

  return {
    ...tableDef,
    displayedSeats,
    activeInvites: Array.from(activeInvitesMap.values()),
    waitlistInvites,
    occupied,
    freeSeats,
    overflow,
    confirmed,
    declined,
    sentPending,
    unsentPending,
    waitlistPeople,
    simulatedCount,
    statusKey,
    statusText,
  };
}

function renderHeadSeats(table, cx, cy) {
  const totalSlots = table.capacity + (table.coupleSeats || 0);
  const startX = cx - 235;
  const step = 470 / (totalSlots - 1);
  const coupleStart = Math.floor(totalSlots / 2) - 1;
  const nodes = [];
  let guestIdx = 0;

  for (let i = 0; i < totalSlots; i += 1) {
    const sx = startX + i * step;
    const sy = cy - 40;
    const isCouple = i === coupleStart || i === coupleStart + 1;
    let fill = SEAT_FILL.free;
    let stroke = '#94a3b8';
    let dash = '2 2';
    let title = 'Lugar libre';

    if (isCouple) {
      fill = SEAT_FILL.couple;
      stroke = '#92400e';
      dash = undefined;
      title = i === coupleStart ? 'Majo' : 'Adrián';
    } else {
      const seat = table.displayedSeats[guestIdx];
      guestIdx += 1;
      if (seat) {
        fill = guestIdx > table.capacity ? SEAT_FILL.overflow : SEAT_FILL[seat.kind];
        stroke = '#1e293b';
        dash = undefined;
        title = seat.name;
      }
    }

    nodes.push(
      <g key={`h-${i}`}>
        <title>{title}</title>
        <rect
          x={sx - 7}
          y={sy - 7}
          width="14"
          height="14"
          rx="3"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
          strokeDasharray={dash}
        />
      </g>,
    );
  }
  return nodes;
}

function renderRoundSeats(table, cx, cy) {
  const count = table.capacity;
  const nodes = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
    const sx = cx + Math.cos(angle) * 49;
    const sy = cy + Math.sin(angle) * 49;
    const seat = table.displayedSeats[i];
    const fill = seat ? SEAT_FILL[seat.kind] : SEAT_FILL.free;
    const stroke = seat ? '#1e293b' : '#94a3b8';

    nodes.push(
      <g key={`r-${i}`}>
        <title>{seat ? seat.name : 'Lugar libre'}</title>
        <circle
          cx={sx}
          cy={sy}
          r="7"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
          strokeDasharray={seat ? undefined : '2 2'}
        />
      </g>,
    );
  }
  return nodes;
}

function renderRectSeats(table, cx, cy) {
  const perSide = Math.ceil(table.capacity / 2);
  const nodes = [];
  for (let i = 0; i < table.capacity; i += 1) {
    const isLeft = i < perSide;
    const row = isLeft ? i : i - perSide;
    const sx = isLeft ? cx - 49 : cx + 35;
    const sy = cy - 56 + row * 25;
    const seat = table.displayedSeats[i];
    const fill = seat ? SEAT_FILL[seat.kind] : SEAT_FILL.free;
    const stroke = seat ? '#1e293b' : '#94a3b8';

    nodes.push(
      <g key={`q-${i}`}>
        <title>{seat ? seat.name : 'Lugar libre'}</title>
        <rect
          x={sx}
          y={sy}
          width="14"
          height="14"
          rx="3"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
          strokeDasharray={seat ? undefined : '2 2'}
        />
      </g>,
    );
  }
  return nodes;
}

export default function SeatingMap({
  invites,
  onQuickUpdate,
  onCopyLink,
  copiedCode,
  buildWhatsAppHref,
  onMarkSent,
  statusBadgeClass,
}) {
  const [viewMode, setViewMode] = useState('planned');
  const [selectedTableId, setSelectedTableId] = useState('Mesa 1');
  const [busyCode, setBusyCode] = useState('');

  const { tables, unassignedInvites, unassignedWaitlist } = useMemo(() => {
    const computed = SEATING_LAYOUT.map((def) => resolveTableStats(def, invites, viewMode));
    const noTable = [];
    const noTableWl = [];
    for (const inv of invites) {
      const m = inv.mesa || '';
      if (!m || !TABLE_IDS.has(m)) {
        noTable.push(inv);
        if ((inv.status_lista || '') === 'Wait List') {
          noTableWl.push(inv);
        }
      }
    }
    return { tables: computed, unassignedInvites: noTable, unassignedWaitlist: noTableWl };
  }, [invites, viewMode]);

  const totals = useMemo(() => {
    let capacity = 0;
    let occupied = 0;
    let full = 0;
    let open = 0;
    let over = 0;
    let waitlistTotal = 0;
    for (const t of tables) {
      capacity += t.capacity;
      occupied += t.occupied;
      waitlistTotal += t.waitlistPeople;
      if (t.statusKey === 'sobrecupo') over += 1;
      else if (t.statusKey === 'completa') full += 1;
      else open += 1;
    }
    return { capacity, occupied, free: Math.max(0, capacity - occupied), full, open, over, waitlistTotal };
  }, [tables]);

  const selectedTable =
    selectedTableId === 'SIN_MESA'
      ? null
      : tables.find((t) => t.id === selectedTableId) ?? tables[0];

  async function runQuick(code, patch) {
    setBusyCode(code);
    try {
      await onQuickUpdate(code, patch);
    } finally {
      setBusyCode('');
    }
  }

  return (
    <section aria-label="Mapa de mesas y sillas" className="space-y-4">
      {/* Controles y resumen del plano */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'planned', label: 'Planeada (Must + Want)' },
            { id: 'confirmed', label: 'Confirmados (RSVP)' },
            { id: 'simulate', label: 'Simular + Wait List' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                viewMode === mode.id
                  ? 'bg-[#2a3e56] text-white'
                  : 'border border-[#1e3a62]/30 bg-white text-[#1e3a62] hover:bg-slate-50'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded bg-slate-100 px-2.5 py-1">
            Ocupación: {totals.occupied}/{totals.capacity} ({totals.free} libres)
          </span>
          <span className="rounded bg-emerald-100 px-2.5 py-1 text-emerald-900">
            Completas: {totals.full}
          </span>
          <span className="rounded bg-amber-100 px-2.5 py-1 text-amber-900">
            Con espacio: {totals.open}
          </span>
          <span className="rounded bg-rose-100 px-2.5 py-1 text-rose-900">
            Sobrecupo: {totals.over}
          </span>
          <span className="rounded bg-violet-100 px-2.5 py-1 text-violet-900">
            Wait List en mesas: {totals.waitlistTotal}
          </span>
          {unassignedInvites.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedTableId('SIN_MESA')}
              className={`rounded px-2.5 py-1 ${
                selectedTableId === 'SIN_MESA'
                  ? 'bg-[#2a3e56] text-white'
                  : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
              }`}
            >
              Sin mesa: {unassignedInvites.length}
            </button>
          )}
        </div>
      </div>

      {/* Leyenda de sillas */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg bg-white px-4 py-2.5 text-xs shadow-sm">
        {[
          { color: SEAT_FILL.confirmed, label: 'Confirmado' },
          { color: SEAT_FILL.sentPending, label: 'Enviada (sin resp.)' },
          { color: SEAT_FILL.unsentPending, label: 'Sin enviar' },
          { color: SEAT_FILL.simWaitlist, label: 'Wait List (simulada)' },
          { color: SEAT_FILL.overflow, label: 'Sobrecupo' },
          { color: SEAT_FILL.couple, label: 'Novios (M&A)' },
        ].map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full border border-slate-700"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border border-dashed border-slate-400 bg-slate-50" />
          Libre
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Plano interactivo SVG */}
        <div className="overflow-x-auto rounded-lg bg-white p-4 shadow-sm">
          <svg
            viewBox="0 0 1200 1120"
            className="mx-auto h-auto w-full min-w-[660px]"
            role="img"
            aria-label="Plano interactivo de mesas"
          >
            <rect x="4" y="4" width="1192" height="1112" rx="14" fill="#fbfbfa" stroke="#e2e8f0" />

            {tables.map((table) => {
              const isSelected = selectedTable?.id === table.id;
              const style = TABLE_STATUS_STYLE[table.statusKey];
              const strokeColor = isSelected ? '#1e3a62' : style.stroke;
              const strokeWidth = isSelected ? 3 : 1.8;

              return (
                <g
                  key={table.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${table.label}: ${table.occupied} de ${table.capacity}, ${table.statusText}`}
                  onClick={() => setSelectedTableId(table.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedTableId(table.id);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {table.shape === 'head' && (
                    <>
                      {renderHeadSeats(table, table.x, table.y)}
                      <rect
                        x={table.x - 270}
                        y={table.y - 26}
                        width="540"
                        height="52"
                        rx="8"
                        fill={style.bg}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    </>
                  )}

                  {table.shape === 'round' && (
                    <>
                      {renderRoundSeats(table, table.x, table.y)}
                      <circle
                        cx={table.x}
                        cy={table.y}
                        r="36"
                        fill={style.bg}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    </>
                  )}

                  {table.shape === 'rect' && (
                    <>
                      {renderRectSeats(table, table.x, table.y)}
                      <rect
                        x={table.x - 34}
                        y={table.y - 68}
                        width="68"
                        height="136"
                        rx="8"
                        fill={style.bg}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    </>
                  )}

                  <text
                    x={table.x}
                    y={table.y - 4}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#1e3a62"
                  >
                    {table.shortLabel}
                  </text>
                  <text
                    x={table.x}
                    y={table.y + 12}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#334155"
                  >
                    {table.occupied}/{table.capacity}
                    {table.waitlistPeople > 0 ? ` · WL ${table.waitlistPeople}` : ''}
                  </text>

                  {table.waitlistPeople > 0 && table.freeSeats > 0 && (
                    <g>
                      <rect
                        x={table.x - 38}
                        y={table.y + (table.shape === 'rect' ? 76 : 58)}
                        width="76"
                        height="18"
                        rx="9"
                        fill="#7c3aed"
                      />
                      <text
                        x={table.x}
                        y={table.y + (table.shape === 'rect' ? 88 : 70)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        {table.freeSeats} p/ WL
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Cabina DJ / Pista */}
            <circle cx="570" cy="965" r="18" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.5" />
            <text x="570" y="970" textAnchor="middle" fontSize="15" fill="#4f46e5">
              ♫
            </text>
            <rect
              x="340"
              y="1010"
              width="460"
              height="48"
              rx="8"
              fill="#f1f5f9"
              stroke="#94a3b8"
              strokeWidth="1.4"
            />
            <text x="570" y="1039" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569">
              Cabina DJ
            </text>
          </svg>
        </div>

        {/* Panel inspector de mesa */}
        <aside className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
          {selectedTableId === 'SIN_MESA' ? (
            <>
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#2a3e56]">Invitaciones sin mesa</h2>
                  <p className="text-xs text-[#1e3a62]/70">{unassignedInvites.length} grupos por asignar</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTableId('Mesa 1')}
                  className="text-xs underline"
                >
                  Ver Mesa 1
                </button>
              </div>
              <div className="max-h-[70vh] space-y-2 overflow-y-auto">
                {unassignedInvites.map((inv) => (
                  <div key={inv.code} className="rounded border border-slate-200 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#2a3e56]">{inv.familia}</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs">{inv.pases} pases</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Asignar mesa a ${inv.familia}`}
                        value={inv.mesa || ''}
                        disabled={busyCode === inv.code}
                        onChange={(e) => runQuick(inv.code, { mesa: e.target.value })}
                        className="rounded border border-[#1e3a62]/30 px-2 py-1 text-xs"
                      >
                        <option value="">Sin mesa</option>
                        {SEATING_LAYOUT.map((t) => (
                          <option key={t.id} value={t.id}>{t.id}</option>
                        ))}
                      </select>
                      {inv.status_lista === 'Wait List' && (
                        <span className="rounded bg-violet-100 px-2 py-0.5 text-xs text-violet-900">
                          Wait List
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            selectedTable && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                  <div>
                    <h2 className="text-xl font-semibold text-[#2a3e56]">{selectedTable.label}</h2>
                    <p className="text-xs text-[#1e3a62]/75">
                      {selectedTable.shape === 'head'
                        ? 'Mesa principal (12 lugares + Majo & Adrián)'
                        : selectedTable.shape === 'rect'
                          ? `Mesa rectangular · ${selectedTable.capacity} lugares`
                          : `Mesa redonda · ${selectedTable.capacity} lugares`}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2.5 py-1 text-xs font-semibold ${
                      TABLE_STATUS_STYLE[selectedTable.statusKey].badge
                    }`}
                  >
                    {selectedTable.occupied}/{selectedTable.capacity} · {selectedTable.statusText}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded bg-emerald-50 p-2">
                    <p className="text-emerald-800">Confirmados</p>
                    <p className="text-base font-semibold text-emerald-950">{selectedTable.confirmed}</p>
                  </div>
                  <div className="rounded bg-blue-50 p-2">
                    <p className="text-blue-800">Enviados</p>
                    <p className="text-base font-semibold text-blue-950">{selectedTable.sentPending}</p>
                  </div>
                  <div className="rounded bg-amber-50 p-2">
                    <p className="text-amber-800">Sin enviar</p>
                    <p className="text-base font-semibold text-amber-950">{selectedTable.unsentPending}</p>
                  </div>
                  <div className="rounded bg-rose-50 p-2">
                    <p className="text-rose-800">Declinados</p>
                    <p className="text-base font-semibold text-rose-950">{selectedTable.declined}</p>
                  </div>
                  <div className="rounded bg-slate-100 p-2">
                    <p className="text-slate-700">Libres</p>
                    <p className="text-base font-semibold text-slate-900">{selectedTable.freeSeats}</p>
                  </div>
                  <div className="rounded bg-violet-50 p-2">
                    <p className="text-violet-800">Wait List</p>
                    <p className="text-base font-semibold text-violet-950">{selectedTable.waitlistPeople}</p>
                  </div>
                </div>

                {/* Invitados activos de la mesa */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#2a3e56]">
                    Asignados (Must / Want)
                  </h3>
                  {selectedTable.activeInvites.length === 0 ? (
                    <p className="text-xs text-[#1e3a62]/70">Sin invitados Must o Want en esta mesa.</p>
                  ) : (
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                      {selectedTable.activeInvites.map(({ inv, guestsHere }) => {
                        const rsvpStatus = inv.rsvp?.estatus ?? 'pendiente';
                        return (
                          <div key={inv.code} className="rounded border border-slate-200 p-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="font-semibold text-[#2a3e56]">{inv.familia}</span>
                              <div className="flex flex-wrap gap-1">
                                <span className={`rounded px-1.5 py-0.5 ${statusBadgeClass[rsvpStatus]}`}>
                                  {rsvpStatus}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 ${
                                    inv.enviado ? 'bg-blue-100 text-blue-900' : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {inv.enviado ? 'Enviada' : 'Sin enviar'}
                                </span>
                              </div>
                            </div>
                            <p className="mt-1 text-[#1e3a62]/80">
                              {guestsHere.map((g) => g.name).join(', ')}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onCopyLink(inv.code)}
                                className="rounded border border-[#1e3a62]/30 px-2 py-0.5 hover:bg-slate-50"
                              >
                                {copiedCode === inv.code ? 'Copiado' : 'Copiar link'}
                              </button>
                              <a
                                href={buildWhatsAppHref(inv)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => onMarkSent(inv)}
                                className="rounded border border-[#1e3a62]/30 px-2 py-0.5 hover:bg-slate-50"
                              >
                                WhatsApp
                              </a>
                              <select
                                aria-label={`Mover mesa de ${inv.familia}`}
                                value={inv.mesa || ''}
                                disabled={busyCode === inv.code}
                                onChange={(e) => runQuick(inv.code, { mesa: e.target.value })}
                                className="rounded border border-[#1e3a62]/30 px-1.5 py-0.5"
                              >
                                <option value="">Sin mesa</option>
                                {SEATING_LAYOUT.map((t) => (
                                  <option key={t.id} value={t.id}>{t.id}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Wait List dinámica */}
                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-violet-900">
                      Wait List de {selectedTable.shortLabel}
                    </h3>
                    {selectedTable.freeSeats > 0 && (
                      <span className="rounded bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-900">
                        {selectedTable.freeSeats} {selectedTable.freeSeats === 1 ? 'lugar disponible' : 'lugares disponibles'}
                      </span>
                    )}
                  </div>

                  {selectedTable.waitlistInvites.length === 0 ? (
                    <p className="text-xs text-[#1e3a62]/70">
                      No hay invitados en Wait List asignados a esta mesa.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedTable.waitlistInvites.map(({ inv, guestsHere }) => {
                        const fits = guestsHere.length <= selectedTable.freeSeats;
                        return (
                          <div
                            key={inv.code}
                            className="rounded border border-violet-200 bg-violet-50/50 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-violet-950">{inv.familia}</span>
                              <span className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-900">
                                {guestsHere.length} {guestsHere.length === 1 ? 'lugar' : 'lugares'} · {fits ? 'Cabe en mesa' : 'Falta espacio'}
                              </span>
                            </div>
                            <p className="mt-1 text-violet-900/80">
                              {guestsHere.map((item) => item.guest.nombre).join(', ')}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={busyCode === inv.code}
                                onClick={() =>
                                  runQuick(inv.code, {
                                    status_lista: 'Must',
                                    mesa: selectedTable.id,
                                  })
                                }
                                className="rounded bg-violet-700 px-2.5 py-1 font-medium text-white hover:bg-violet-800 disabled:opacity-50"
                              >
                                Promover a Must
                              </button>
                              <a
                                href={buildWhatsAppHref(inv)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => onMarkSent(inv)}
                                className="rounded border border-violet-300 bg-white px-2 py-1 hover:bg-violet-50"
                              >
                                WhatsApp
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedTable.freeSeats > 0 && unassignedWaitlist.length > 0 && (
                    <div className="pt-2">
                      <p className="mb-1.5 text-xs font-medium text-[#1e3a62]/80">
                        Wait List sin mesa que caben aquí:
                      </p>
                      <div className="space-y-1.5">
                        {unassignedWaitlist
                          .filter((inv) => inv.pases <= selectedTable.freeSeats)
                          .map((inv) => (
                            <div
                              key={inv.code}
                              className="flex items-center justify-between gap-2 rounded border border-dashed border-violet-300 px-2.5 py-1.5 text-xs"
                            >
                              <span>
                                {inv.familia} ({inv.pases})
                              </span>
                              <button
                                type="button"
                                disabled={busyCode === inv.code}
                                onClick={() =>
                                  runQuick(inv.code, {
                                    status_lista: 'Must',
                                    mesa: selectedTable.id,
                                  })
                                }
                                className="rounded bg-violet-700 px-2 py-0.5 text-white hover:bg-violet-800"
                              >
                                Asignar aquí
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </aside>
      </div>
    </section>
  );
}
