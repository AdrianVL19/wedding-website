import { useMemo, useState } from 'react';

const errorMessages = {
  400: 'Revisa los datos de tu confirmación e intenta de nuevo.',
  404: 'Invitación no encontrada',
  429: 'Demasiados intentos, intenta más tarde',
};

const inputClass =
  'mt-1 w-full rounded border border-[#1e3a62]/30 bg-white px-3 py-2 text-[#1e3a62]';

function normalizeGuests(invitados, existingRsvp) {
  const byId = new Map((existingRsvp?.asistentes ?? []).map((item) => [item.id, item]));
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
    return {
      id,
      nombre,
      asiste: typeof prev?.asiste === 'boolean' ? prev.asiste : fallbackState,
      restricciones: prev?.restricciones ?? (index === 0 ? existingRsvp?.restricciones ?? '' : ''),
    };
  });
}

export default function RsvpForm({ invite, onSaveRsvp }) {
  const { familia, invitados, pases, rsvp, tier } = invite;
  const isEstancia = tier === 'ESTANCIA';
  const [guests, setGuests] = useState(() => normalizeGuests(invitados, rsvp));
  const [hospedajeFinca, setHospedajeFinca] = useState(
    typeof rsvp?.hospedaje_finca === 'boolean' ? rsvp.hospedaje_finca : null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const confirmedCount = useMemo(
    () => guests.filter((guest) => guest.asiste === true).length,
    [guests],
  );
  const allDeclined = guests.length > 0 && guests.every((guest) => guest.asiste === false);

  function setGuestAttendance(id, asiste) {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, asiste } : g)));
  }

  function setGuestRestrictions(id, restricciones) {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, restricciones } : g)));
  }

  function markAll(asiste) {
    setGuests((prev) => prev.map((g) => ({ ...g, asiste })));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    if (guests.some((g) => g.asiste === null)) {
      setError('Selecciona si asiste o no cada integrante de la invitación.');
      return;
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
