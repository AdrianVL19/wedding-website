import { useMemo, useState } from 'react';

const errorMessages = {
  400: 'Revisa los datos de tu confirmación e intenta de nuevo.',
  404: 'Invitación no encontrada',
  429: 'Demasiados intentos, intenta más tarde',
};

const TIER_EVENTS = {
  ESTANCIA: [
    { id: 'civil', label: 'Viernes · Civil', shortLabel: 'Civil' },
    { id: 'boda', label: 'Sábado · Boda', shortLabel: 'Boda' },
    { id: 'tornaboda', label: 'Domingo · Tornaboda', shortLabel: 'Tornaboda' },
  ],
  CIVIL: [
    { id: 'civil', label: 'Viernes · Civil', shortLabel: 'Civil' },
    { id: 'boda', label: 'Sábado · Boda', shortLabel: 'Boda' },
  ],
  SABADO: [],
};

function getDefaultEventIds(tier) {
  return (TIER_EVENTS[tier] ?? []).map((ev) => ev.id);
}

function formatEventNames(ids, tierEvents) {
  const names = tierEvents
    .filter((ev) => ids.includes(ev.id))
    .map((ev) => ev.shortLabel);
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

const inputClass =
  'mt-1 w-full rounded border border-[#1e3a62]/30 bg-white px-3 py-2 text-[#1e3a62]';

function normalizeGuests(invitados, existingRsvp, tier) {
  const byId = new Map((existingRsvp?.asistentes ?? []).map((item) => [item.id, item]));
  const defaultEvents = getDefaultEventIds(tier);
  const fallbackState =
    existingRsvp?.estatus === 'confirmado'
      ? true
      : existingRsvp?.estatus === 'declinado'
        ? false
        : null;

  return (invitados ?? []).map((guest, index) => {
    const id = typeof guest === 'string' ? `g${index + 1}` : String(guest.id ?? `g${index + 1}`);
    const nombre = typeof guest === 'string' ? guest : guest.nombre;
    const prev = byId.get(id);
    const asiste = typeof prev?.asiste === 'boolean' ? prev.asiste : fallbackState;
    let eventos = [];
    if (defaultEvents.length > 0) {
      if (Array.isArray(prev?.eventos)) {
        const filtered = defaultEvents.filter((evId) => prev.eventos.includes(evId));
        eventos = filtered.length > 0 || asiste === false ? filtered : [...defaultEvents];
      } else {
        eventos = [...defaultEvents];
      }
    }
    return {
      id,
      nombre,
      asiste,
      restricciones: prev?.restricciones ?? (index === 0 ? existingRsvp?.restricciones ?? '' : ''),
      eventos,
    };
  });
}

export default function RsvpForm({ invite, onSaveRsvp }) {
  const { familia, invitados, pases, rsvp, tier } = invite;
  const isEstancia = tier === 'ESTANCIA';
  const tierEvents = useMemo(() => TIER_EVENTS[tier] ?? [], [tier]);
  const defaultEventIds = useMemo(() => tierEvents.map((ev) => ev.id), [tierEvents]);

  const [guests, setGuests] = useState(() => normalizeGuests(invitados, rsvp, tier));
  const [hospedajeFinca, setHospedajeFinca] = useState(
    typeof rsvp?.hospedaje_finca === 'boolean' ? rsvp.hospedaje_finca : null,
  );
  const [showEventAdjust, setShowEventAdjust] = useState(() => {
    if (tierEvents.length === 0) return false;
    const initial = normalizeGuests(invitados, rsvp, tier).filter((g) => g.asiste === true);
    return initial.some((g) => g.eventos.length < tierEvents.length);
  });
  const [adjustPerGuest, setAdjustPerGuest] = useState(() => {
    if (tierEvents.length === 0) return false;
    const initial = normalizeGuests(invitados, rsvp, tier).filter((g) => g.asiste === true);
    return initial.length > 1 && new Set(initial.map((g) => g.eventos.join(','))).size > 1;
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const confirmedGuests = useMemo(
    () => guests.filter((guest) => guest.asiste === true),
    [guests],
  );
  const confirmedCount = confirmedGuests.length;
  const allDeclined = guests.length > 0 && guests.every((guest) => guest.asiste === false);

  const eventSummary = useMemo(() => {
    if (tierEvents.length === 0 || confirmedGuests.length === 0) return '';
    const singular = confirmedGuests.length === 1;
    const keys = confirmedGuests.map((g) => g.eventos.join(','));
    const sameSelection = new Set(keys).size === 1;
    if (sameSelection && confirmedGuests[0].eventos.length === tierEvents.length) {
      if (tier === 'ESTANCIA') {
        return singular
          ? '✓ Nos acompañas todo el fin de semana (Civil, Boda y Tornaboda)'
          : '✓ Nos acompañan todo el fin de semana (Civil, Boda y Tornaboda)';
      }
      return singular
        ? '✓ Nos acompañas ambos días (Civil y Boda)'
        : '✓ Nos acompañan ambos días (Civil y Boda)';
    }
    if (sameSelection && confirmedGuests[0].eventos.length > 0) {
      return `✓ Eventos confirmados: ${formatEventNames(confirmedGuests[0].eventos, tierEvents)}`;
    }
    return '✓ Asistencia por evento ajustada por persona';
  }, [confirmedGuests, tier, tierEvents]);

  function setGuestAttendance(id, asiste) {
    setGuests((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const eventos =
          asiste && defaultEventIds.length > 0 && g.eventos.length === 0
            ? [...defaultEventIds]
            : g.eventos;
        return { ...g, asiste, eventos };
      }),
    );
  }

  function setGuestRestrictions(id, restricciones) {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, restricciones } : g)));
  }

  function markAll(asiste) {
    setGuests((prev) =>
      prev.map((g) => ({
        ...g,
        asiste,
        eventos:
          asiste && defaultEventIds.length > 0 && g.eventos.length === 0
            ? [...defaultEventIds]
            : g.eventos,
      })),
    );
  }

  function toggleGroupEvent(eventId) {
    setGuests((prev) => {
      const active = prev.filter((g) => g.asiste === true);
      const currentlyAll = active.length > 0 && active.every((g) => g.eventos.includes(eventId));
      return prev.map((g) => {
        if (g.asiste !== true) return g;
        const nextSet = new Set(g.eventos);
        if (currentlyAll) nextSet.delete(eventId);
        else nextSet.add(eventId);
        return { ...g, eventos: defaultEventIds.filter((id) => nextSet.has(id)) };
      });
    });
  }

  function toggleGuestEvent(guestId, eventId) {
    setGuests((prev) =>
      prev.map((g) => {
        if (g.id !== guestId) return g;
        const nextSet = new Set(g.eventos);
        if (nextSet.has(eventId)) nextSet.delete(eventId);
        else nextSet.add(eventId);
        return { ...g, eventos: defaultEventIds.filter((id) => nextSet.has(id)) };
      }),
    );
  }

  function applySameDaysToAll() {
    setGuests((prev) => {
      const union = new Set();
      for (const g of prev) {
        if (g.asiste === true) {
          for (const ev of g.eventos) union.add(ev);
        }
      }
      const synced =
        union.size > 0 ? defaultEventIds.filter((id) => union.has(id)) : [...defaultEventIds];
      return prev.map((g) => (g.asiste === true ? { ...g, eventos: [...synced] } : g));
    });
    setAdjustPerGuest(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    if (guests.some((g) => g.asiste === null)) {
      setError('Selecciona si asiste o no cada integrante de la invitación.');
      return;
    }

    if (tierEvents.length > 0) {
      const emptyGuest = guests.find((g) => g.asiste === true && g.eventos.length === 0);
      if (emptyGuest) {
        setShowEventAdjust(true);
        setError(`Selecciona al menos un evento para ${emptyGuest.nombre} o márcalo como No asiste.`);
        return;
      }
    }

    if (isEstancia && confirmedCount > 0 && hospedajeFinca === null) {
      setError('Indica si se quedarán en la finca con nosotros.');
      return;
    }

    const form = new FormData(event.currentTarget);
    const payload = {
      asistentes: guests.map((g) => {
        const entry = { id: g.id, asiste: g.asiste };
        const cleanNotes = g.restricciones.trim();
        if (cleanNotes) entry.restricciones = cleanNotes;
        if (tierEvents.length > 0 && g.asiste === true) {
          entry.eventos = g.eventos;
        }
        return entry;
      }),
      website: form.get('website') ?? '',
    };
    if (isEstancia) {
      payload.hospedaje_finca = confirmedCount > 0 ? hospedajeFinca : false;
    }

    setSubmitting(true);
    setSaved(false);
    setError('');
    try {
      await onSaveRsvp(payload);
      setSaved(true);
    } catch (err) {
      setError(errorMessages[err?.status] ?? 'No pudimos guardar tu confirmación. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      aria-label="Confirmar asistencia"
      onSubmit={handleSubmit}
      className="body-text w-full max-w-2xl rounded-lg bg-paper p-6 text-ink md:p-8"
    >
      <h2 className="text-center text-2xl">{familia}</h2>
      <p className="mt-1 text-center text-sm opacity-80">
        {confirmedCount} de {pases} {pases === 1 ? 'pase confirmado' : 'pases confirmados'}
      </p>

      <fieldset disabled={submitting || !onSaveRsvp} className="mt-5 space-y-5">
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => markAll(true)}
            className="rounded-full border border-[#1e3a62]/40 px-4 py-1.5 text-sm hover:bg-white"
          >
            Confirmar todos
          </button>
          <button
            type="button"
            onClick={() => markAll(false)}
            className="rounded-full border border-[#1e3a62]/40 px-4 py-1.5 text-sm hover:bg-white"
          >
            No podremos asistir
          </button>
        </div>

        <div className="space-y-3">
          {guests.map((guest) => (
            <div
              key={guest.id}
              className="rounded border border-[#1e3a62]/20 bg-white/80 p-4"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-semibold text-[#1e3a62]">{guest.nombre}</span>
                <div className="flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name={`asiste-${guest.id}`}
                      checked={guest.asiste === true}
                      onChange={() => setGuestAttendance(guest.id, true)}
                      required
                    />
                    Asiste
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name={`asiste-${guest.id}`}
                      checked={guest.asiste === false}
                      onChange={() => setGuestAttendance(guest.id, false)}
                      required
                    />
                    No asiste
                  </label>
                </div>
              </div>

              <label className="mt-3 block text-sm">
                Alergias o restricciones de {guest.nombre}
                <input
                  type="text"
                  maxLength={200}
                  value={guest.restricciones}
                  onChange={(e) => setGuestRestrictions(guest.id, e.target.value)}
                  placeholder="Opcional (ej. vegetariano, sin nueces)"
                  className={inputClass}
                />
              </label>
            </div>
          ))}
        </div>

        {tierEvents.length > 0 && confirmedCount > 0 && (
          <div className="rounded border border-[#1e3a62]/20 bg-white/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#1e3a62]">{eventSummary}</p>
              <button
                type="button"
                onClick={() => setShowEventAdjust((prev) => !prev)}
                className="text-xs text-[#1e3a62]/75 underline underline-offset-2 hover:text-[#1e3a62]"
              >
                {showEventAdjust
                  ? 'Listo'
                  : confirmedCount === 1
                    ? '¿Algún día se te complica? Ajustar'
                    : '¿Algún día se les complica? Ajustar'}
              </button>
            </div>

            {showEventAdjust && (
              <div className="mt-3 space-y-3 border-t border-[#1e3a62]/15 pt-3">
                {confirmedCount === 1 || !adjustPerGuest ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {tierEvents.map((ev) => {
                        const active = confirmedGuests.every((g) => g.eventos.includes(ev.id));
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleGroupEvent(ev.id)}
                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#2a3e56] bg-[#2a3e56] text-white'
                                : 'border-[#1e3a62]/30 bg-white text-[#1e3a62] hover:bg-slate-50'
                            }`}
                          >
                            {active ? '✓ ' : ''}{ev.label}
                          </button>
                        );
                      })}
                    </div>
                    {confirmedCount > 1 && (
                      <button
                        type="button"
                        onClick={() => setAdjustPerGuest(true)}
                        className="text-xs text-[#1e3a62]/75 underline underline-offset-2 hover:text-[#1e3a62]"
                      >
                        ¿Van a días distintos? Ajustar por persona
                      </button>
                    )}
                  </>
                ) : (
                  <div className="space-y-2.5">
                    {confirmedGuests.map((guest) => (
                      <div
                        key={guest.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#f6f6f5]/80 px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-[#1e3a62]">{guest.nombre}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {tierEvents.map((ev) => {
                            const active = guest.eventos.includes(ev.id);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                aria-pressed={active}
                                aria-label={`${ev.label} para ${guest.nombre}`}
                                onClick={() => toggleGuestEvent(guest.id, ev.id)}
                                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? 'border-[#2a3e56] bg-[#2a3e56] text-white'
                                    : 'border-[#1e3a62]/30 bg-white text-[#1e3a62] hover:bg-slate-50'
                                }`}
                              >
                                {active ? '✓ ' : ''}{ev.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={applySameDaysToAll}
                      className="text-xs text-[#1e3a62]/75 underline underline-offset-2 hover:text-[#1e3a62]"
                    >
                      Aplicar los mismos días a todos
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {isEstancia && (
          <fieldset
            disabled={submitting || !onSaveRsvp || allDeclined}
            className="rounded border border-[#1e3a62]/20 bg-white/80 p-4 disabled:opacity-55"
          >
            <legend className="font-semibold text-[#1e3a62]">
              ¿Se quedarán en la finca con nosotros?
            </legend>
            <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="hospedaje-finca"
                  checked={hospedajeFinca === true}
                  onChange={() => setHospedajeFinca(true)}
                  required={confirmedCount > 0}
                />
                Sí, nos quedamos en la finca
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="hospedaje-finca"
                  checked={hospedajeFinca === false}
                  onChange={() => setHospedajeFinca(false)}
                  required={confirmedCount > 0}
                />
                No, nos hospedaremos por nuestra cuenta
              </label>
            </div>
          </fieldset>
        )}

        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="text-center">
          <button type="submit" className="rsvp-btn w-full !min-w-0 !px-3 disabled:opacity-60">
            {submitting ? 'Guardando…' : 'Enviar respuesta'}
          </button>
        </div>
      </fieldset>

      {saved && <p role="status" className="mt-4 text-center">Gracias. Guardamos tu respuesta.</p>}
      {error && <p role="alert" className="mt-4 text-center">{error}</p>}
    </form>
  );
}
