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
  const { familia, invitados, pases, rsvp } = invite;
  const [guests, setGuests] = useState(() => normalizeGuests(invitados, rsvp));
  const [cancion, setCancion] = useState(rsvp?.cancion ?? '');
  const [mensaje, setMensaje] = useState(rsvp?.mensaje ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const confirmedCount = useMemo(
    () => guests.filter((guest) => guest.asiste === true).length,
    [guests],
  );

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
    const cleanSong = cancion.trim();
    const cleanMessage = mensaje.trim();
    if (cleanSong) payload.cancion = cleanSong;
    if (cleanMessage) payload.mensaje = cleanMessage;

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

        <label className="block">
          Canción que no puede faltar
          <input
            type="text"
            name="cancion"
            maxLength={120}
            value={cancion}
            onChange={(e) => setCancion(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block">
          Mensaje para los novios
          <textarea
            name="mensaje"
            rows="2"
            maxLength={500}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            className={inputClass}
          />
        </label>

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
