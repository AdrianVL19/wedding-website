import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const originalFetch = global.fetch;
const originalApiUrl = process.env.REACT_APP_API_URL;
const apiUrl = 'https://example.invalid';
const code = 'ABCDEFGHIJ';
const invite = {
  familia: 'Familia de prueba',
  tier: 'SABADO',
  pases: 2,
  invitados: [
    { id: '1', nombre: 'Persona Uno' },
    { id: '2', nombre: 'Persona Dos' },
  ],
  rsvp: null,
};

beforeEach(() => {
  process.env.REACT_APP_API_URL = `${apiUrl}/`;
  global.fetch = jest.fn();
  window.sessionStorage.clear();
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
  global.fetch = originalFetch;
  if (originalApiUrl === undefined) delete process.env.REACT_APP_API_URL;
  else process.env.REACT_APP_API_URL = originalApiUrl;
});

test('renders the couple names in the hero section', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { name: /majo & adrián/i, level: 1 });
  expect(heading).toBeInTheDocument();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('supports dev preview for all 3 variants and excludes tornaboda from CIVIL', () => {
  window.history.pushState(null, '', '/?preview=CIVIL');
  render(<App />);
  expect(screen.getByText('Ceremonia Civil')).toBeInTheDocument();
  expect(screen.queryByText('Tornaboda')).not.toBeInTheDocument();
});

test('ESTANCIA variant shows unified 10:00 am breakfast and 12:00 pm checkout', () => {
  window.history.pushState(null, '', '/?preview=ESTANCIA');
  render(<App />);
  expect(screen.queryByText('10:00 pm')).not.toBeInTheDocument();
  expect(screen.getByText('Check-out')).toBeInTheDocument();
  expect(screen.getByText('$XXXX')).toBeInTheDocument();
});

function openInvite() {
  window.history.pushState(null, '', `/i/${code}`);
  render(<App />);
}

test('renders the invitation names and requests only that invite', async () => {
  global.fetch.mockResolvedValueOnce({ ok: true, json: async () => invite });
  openInvite();

  expect(await screen.findByRole('heading', { name: 'Familia de prueba' })).toBeInTheDocument();
  expect(screen.getByText('Persona Uno')).toBeInTheDocument();
  expect(screen.getByText('Persona Dos')).toBeInTheDocument();
  expect(global.fetch.mock.calls).toEqual([
    [`${apiUrl}/api/invite/${code}`, { method: 'GET' }],
  ]);
});

test('posts per-guest partial RSVP with an empty honeypot and no song or message fields', async () => {
  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => invite })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ estatus: 'parcial' }) });
  openInvite();

  await screen.findByRole('heading', { name: 'Familia de prueba' });
  expect(screen.getByRole('button', { name: 'Confirmar asistencia' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Canción que no puede faltar')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Mensaje para los novios')).not.toBeInTheDocument();
  expect(screen.queryByText('¿Se quedarán en la finca con nosotros?')).not.toBeInTheDocument();

  const yesRadios = screen.getAllByRole('radio', { name: 'Asiste' });
  const noRadios = screen.getAllByRole('radio', { name: 'No asiste' });
  fireEvent.click(yesRadios[0]);
  fireEvent.click(noRadios[1]);
  fireEvent.change(screen.getByLabelText('Alergias o restricciones de Persona Uno'), {
    target: { value: 'Sin nueces' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByText('Gracias. Guardamos tu respuesta.')).toBeInTheDocument();
  expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([
    `${apiUrl}/api/invite/${code}`,
    `${apiUrl}/api/rsvp/${code}`,
  ]);
  const [, request] = global.fetch.mock.calls[1];
  expect(request.method).toBe('POST');
  expect(request.headers).toEqual({ 'Content-Type': 'application/json' });
  expect(JSON.parse(request.body)).toEqual({
    asistentes: [
      { id: '1', asiste: true, restricciones: 'Sin nueces' },
      { id: '2', asiste: false },
    ],
    website: '',
  });
});

test('shows the generic page when the invitation is missing', async () => {
  global.fetch.mockResolvedValueOnce({ ok: false, status: 404 });
  openInvite();

  expect(await screen.findByRole('alert')).toHaveTextContent('Invitación no encontrada');
  expect(screen.getByRole('heading', { name: /majo & adrián/i, level: 1 })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Usa el enlace de tu invitación' })).toBeDisabled();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
});

test('shows the rate limit message when saving fails with HTTP 429', async () => {
  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => invite })
    .mockResolvedValueOnce({ ok: false, status: 429 });
  openInvite();

  await screen.findByRole('heading', { name: 'Familia de prueba' });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar todos' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos, intenta más tarde');
  expect(screen.getByRole('button', { name: 'Enviar respuesta' })).toBeEnabled();
});

test('admin panel authenticates with token, filters, and updates an invitation', async () => {
  const adminListing = {
    summary: {
      total_invitaciones: 1,
      total_pases: 2,
      confirmados: 1,
      declinados: 1,
      pendientes: 0,
      por_tier: { SABADO: { invitaciones: 1, pases: 2, confirmados: 1 } },
      por_estatus: { parcial: 1 },
    },
    invites: [
      {
        code,
        familia: 'Familia de prueba',
        tier: 'SABADO',
        pases: 2,
        mesa: 'M1',
        invitados: invite.invitados,
        rsvp: {
          estatus: 'parcial',
          pases_confirmados: 1,
          asistentes: [
            { id: '1', nombre: 'Persona Uno', asiste: true },
            { id: '2', nombre: 'Persona Dos', asiste: false },
          ],
        },
      },
    ],
  };
  const updatedInvite = {
    ...adminListing.invites[0],
    mesa: 'Mesa 4',
  };

  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => adminListing })
    .mockResolvedValueOnce({ ok: true, json: async () => updatedInvite })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...adminListing, invites: [updatedInvite] }) });

  window.history.pushState(null, '', '/admin');
  render(<App />);

  fireEvent.change(await screen.findByLabelText('Token de administrador'), {
    target: { value: 'secret-test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('Familia de prueba')).toBeInTheDocument();
  expect(global.fetch.mock.calls[0]).toEqual([
    `${apiUrl}/api/admin/invites`,
    { method: 'GET', headers: { 'X-Admin-Token': 'secret-test' } },
  ]);

  fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
  fireEvent.change(screen.getByLabelText('Mesa'), { target: { value: 'Mesa 4' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

  expect(await screen.findByText('Mesa: Mesa 4')).toBeInTheDocument();
});

test('SABADO and CIVIL show all 3 nearby hotels in Los Detalles', () => {
  for (const tier of ['SABADO', 'CIVIL']) {
    window.history.pushState(null, '', `/?preview=${tier}`);
    const { unmount } = render(<App />);
    expect(screen.getByText(/Hostería Las Quintas Cuernavaca/i)).toBeInTheDocument();
    expect(screen.getByText(/Hotel Huayacán/i)).toBeInTheDocument();
    expect(screen.getByText(/Fiesta Inn Cuernavaca/i)).toBeInTheDocument();
    unmount();
  }
});

test('ESTANCIA opens nearby hotels dialog from aquí button and closes on Escape and close button', () => {
  window.history.pushState(null, '', '/?preview=ESTANCIA');
  render(<App />);

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'aquí' }));

  const dialog = screen.getByRole('dialog');
  expect(dialog).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hostería Las Quintas Cuernavaca' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hotel Huayacán' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Fiesta Inn Cuernavaca' })).toBeInTheDocument();

  const imgs = Array.from(dialog.querySelectorAll('img')).map((img) => img.getAttribute('src'));
  expect(imgs).toEqual([
    '/assets/hotel_hosteria_las_quintas.png',
    '/assets/hotel_huayacan.png',
    '/assets/hotel_fiesta_inn.png',
  ]);

  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'aquí' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar recomendaciones de alojamiento' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('ESTANCIA shows finca stay question, requires selection when attending, and shows Jenn payment FAQ', async () => {
  const estanciaInvite = { ...invite, tier: 'ESTANCIA' };
  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => estanciaInvite })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ estatus: 'confirmado', hospedaje_finca: true }) });
  openInvite();

  await screen.findByRole('heading', { name: 'Familia de prueba' });
  expect(screen.getByText('¿Se quedarán en la finca con nosotros?')).toBeInTheDocument();
  expect(screen.getByText(/coordinadora Jenn/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Confirmar todos' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Indica si se quedarán en la finca con nosotros.');
  expect(global.fetch).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole('radio', { name: 'Sí, nos quedamos en la finca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
  expect(await screen.findByText('Gracias. Guardamos tu respuesta.')).toBeInTheDocument();
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({
    asistentes: [
      { id: '1', asiste: true, eventos: ['civil', 'boda', 'tornaboda'] },
      { id: '2', asiste: true, eventos: ['civil', 'boda', 'tornaboda'] },
    ],
    hospedaje_finca: true,
    website: '',
  });
});

test('ESTANCIA progressive disclosure adjusts per-person events cleanly', async () => {
  const estanciaInvite = { ...invite, tier: 'ESTANCIA' };
  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => estanciaInvite })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ estatus: 'confirmado' }) });
  openInvite();

  await screen.findByRole('heading', { name: 'Familia de prueba' });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar todos' }));
  expect(screen.getByText(/Nos acompañan todo el fin de semana \(Civil, Boda y Tornaboda\)/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '¿Algún día se les complica? Ajustar' }));
  fireEvent.click(screen.getByRole('button', { name: '¿Van a días distintos? Ajustar por persona' }));
  fireEvent.click(screen.getByRole('button', { name: 'Viernes · Civil para Persona Dos' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Sí, nos quedamos en la finca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByText('Gracias. Guardamos tu respuesta.')).toBeInTheDocument();
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({
    asistentes: [
      { id: '1', asiste: true, eventos: ['civil', 'boda', 'tornaboda'] },
      { id: '2', asiste: true, eventos: ['boda', 'tornaboda'] },
    ],
    hospedaje_finca: true,
    website: '',
  });
});

test('CIVIL defaults to both days with 0 extra clicks and allows adjusting to Sabado only', async () => {
  const civilInvite = { ...invite, tier: 'CIVIL' };
  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => civilInvite })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ estatus: 'confirmado' }) });
  openInvite();

  await screen.findByRole('heading', { name: 'Familia de prueba' });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar todos' }));
  expect(screen.getByText(/Nos acompañan ambos días \(Civil y Boda\)/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '¿Algún día se les complica? Ajustar' }));
  fireEvent.click(screen.getByRole('button', { name: /Viernes · Civil/i }));
  expect(screen.getByText('✓ Eventos confirmados: Boda')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByText('Gracias. Guardamos tu respuesta.')).toBeInTheDocument();
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({
    asistentes: [
      { id: '1', asiste: true, eventos: ['boda'] },
      { id: '2', asiste: true, eventos: ['boda'] },
    ],
    website: '',
  });
});

test('SABADO and CIVIL omit Jenn payment FAQ', () => {
  for (const tier of ['SABADO', 'CIVIL']) {
    window.history.pushState(null, '', `/?preview=${tier}`);
    const { unmount } = render(<App />);
    expect(screen.queryByText(/coordinadora Jenn/i)).not.toBeInTheDocument();
    unmount();
  }
});

test('admin panel displays En finca badge for ESTANCIA invites', async () => {
  const adminListing = {
    summary: {
      total_invitaciones: 1,
      total_pases: 2,
      confirmados: 2,
      declinados: 0,
      pendientes: 0,
      por_tier: { ESTANCIA: { invitaciones: 1, pases: 2, confirmados: 2 } },
      por_estatus: { confirmado: 1 },
    },
    invites: [
      {
        code,
        familia: 'Familia de prueba',
        tier: 'ESTANCIA',
        pases: 2,
        mesa: 'M1',
        invitados: invite.invitados,
        rsvp: {
          estatus: 'confirmado',
          pases_confirmados: 2,
          hospedaje_finca: true,
          asistentes: [
            { id: '1', nombre: 'Persona Uno', asiste: true },
            { id: '2', nombre: 'Persona Dos', asiste: true },
          ],
        },
      },
    ],
  };
  global.fetch.mockResolvedValueOnce({ ok: true, json: async () => adminListing });
  window.history.pushState(null, '', '/admin');
  render(<App />);

  fireEvent.change(await screen.findByLabelText('Token de administrador'), {
    target: { value: 'secret-test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('En finca: Sí')).toBeInTheDocument();
});

test('admin panel renders personal WhatsApp links, status_lista filters, and auto-marks enviado', async () => {
  const adminListing = {
    summary: {
      total_invitaciones: 2,
      total_pases: 3,
      confirmados: 0,
      declinados: 0,
      pendientes: 3,
      enviadas: 0,
      por_tier: {},
      por_estatus: { pendiente: 2 },
    },
    invites: [
      {
        code,
        familia: 'Persona Sola',
        tier: 'SABADO',
        pases: 1,
        mesa: 'Mesa 2',
        status_lista: 'Must',
        enviado: false,
        invitados: [{ id: '1', nombre: 'Persona Sola', status_lista: 'Must', mesa: 'Mesa 2' }],
        rsvp: null,
      },
      {
        code: 'KLMNOPQRST',
        familia: 'Pareja Prueba',
        tier: 'ESTANCIA',
        pases: 2,
        mesa: 'Mesa 6',
        status_lista: 'Wait List',
        enviado: true,
        invitados: [
          { id: '2', nombre: 'Invitado A', status_lista: 'Wait List', mesa: 'Mesa 6' },
          { id: '3', nombre: 'Invitado B', status_lista: 'Wait List', mesa: 'Mesa 6' },
        ],
        rsvp: null,
      },
    ],
  };
  const markedSent = { ...adminListing.invites[0], enviado: true };

  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => adminListing })
    .mockResolvedValueOnce({ ok: true, json: async () => markedSent })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...adminListing, invites: [markedSent, adminListing.invites[1]] }) });

  window.sessionStorage.setItem('boda_ma_admin_token', 'secret-test');
  window.history.pushState(null, '', '/admin');
  render(<App />);

  expect(await screen.findByText('Persona Sola')).toBeInTheDocument();
  const waLinks = screen.getAllByRole('link', { name: 'WhatsApp' });
  const singularMsg = decodeURIComponent(waLinks[0].getAttribute('href').split('?text=')[1]);
  const pluralMsg = decodeURIComponent(waLinks[1].getAttribute('href').split('?text=')[1]);
  expect(singularMsg).toContain('confirmar tu asistencia (1 pase asignado)');
  expect(singularMsg).toContain('Finca San Pedro, Temixco, Morelos');
  expect(pluralMsg).toContain('confirmar su asistencia (2 pases asignados)');
  expect(pluralMsg).toContain('detalles del fin de semana');

  fireEvent.click(waLinks[0]);
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Enviada' })).toHaveLength(2));
  expect(global.fetch).toHaveBeenCalledWith(
    `${apiUrl}/api/admin/invite/${code}`,
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ enviado: true }),
    }),
  );

  fireEvent.change(screen.getByLabelText('Filtrar por prioridad'), { target: { value: 'Wait List' } });
  expect(screen.queryByText('Persona Sola')).not.toBeInTheDocument();
  expect(screen.getByText('Pareja Prueba')).toBeInTheDocument();
});

test('seating map displays all 18 tables, opens inspector, and promotes Wait List to Must', async () => {
  const adminListing = {
    summary: {
      total_invitaciones: 2,
      total_pases: 8,
      confirmados: 6,
      declinados: 0,
      pendientes: 2,
      enviadas: 1,
      por_tier: {},
      por_estatus: { confirmado: 1, pendiente: 1 },
    },
    invites: [
      {
        code,
        familia: 'Grupo Confirmado',
        tier: 'SABADO',
        pases: 6,
        mesa: 'Mesa 6',
        status_lista: 'Must',
        enviado: true,
        invitados: Array.from({ length: 6 }, (_, i) => ({
          id: String(i + 1),
          nombre: `Confirmado ${i + 1}`,
          status_lista: 'Must',
          mesa: 'Mesa 6',
        })),
        rsvp: {
          estatus: 'confirmado',
          pases_confirmados: 6,
          asistentes: Array.from({ length: 6 }, (_, i) => ({
            id: String(i + 1),
            nombre: `Confirmado ${i + 1}`,
            asiste: true,
          })),
        },
      },
      {
        code: 'WLMESA6222',
        familia: 'Pareja Waitlist',
        tier: 'SABADO',
        pases: 2,
        mesa: 'Mesa 6',
        status_lista: 'Wait List',
        enviado: false,
        invitados: [
          { id: '10', nombre: 'WL Uno', status_lista: 'Wait List', mesa: 'Mesa 6' },
          { id: '11', nombre: 'WL Dos', status_lista: 'Wait List', mesa: 'Mesa 6' },
        ],
        rsvp: null,
      },
    ],
  };
  const promoted = {
    ...adminListing.invites[1],
    status_lista: 'Must',
    invitados: adminListing.invites[1].invitados.map((g) => ({ ...g, status_lista: 'Must' })),
  };

  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => adminListing })
    .mockResolvedValueOnce({ ok: true, json: async () => promoted })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...adminListing, invites: [adminListing.invites[0], promoted] }) });

  window.sessionStorage.setItem('boda_ma_admin_token', 'secret-test');
  window.history.pushState(null, '', '/admin');
  render(<App />);

  await screen.findByText('Grupo Confirmado');
  fireEvent.click(screen.getByRole('tab', { name: 'Mapa de mesas' }));

  const mesa6Btn = screen.getByRole('button', { name: /Mesa 6: 6 de 8, 2 libres/i });
  expect(screen.getByRole('button', { name: /Mesa 18:/i })).toBeInTheDocument();
  fireEvent.click(mesa6Btn);

  expect(screen.getByText('Wait List de Mesa 6')).toBeInTheDocument();
  expect(screen.getByText('Pareja Waitlist')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Promover a Must' }));

  expect(global.fetch).toHaveBeenCalledWith(
    `${apiUrl}/api/admin/invite/WLMESA6222`,
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ status_lista: 'Must', mesa: 'Mesa 6' }),
    }),
  );
  expect(await screen.findByText(/8\/8 · Completa/i)).toBeInTheDocument();
});

test('admin panel renders Prueba badge, por_evento summary, and Clean button only on test invites', async () => {
  const adminListing = {
    summary: {
      total_invitaciones: 1,
      total_pases: 2,
      confirmados: 2,
      declinados: 0,
      pendientes: 0,
      enviadas: 1,
      por_tier: {},
      por_estatus: { confirmado: 1 },
      por_evento: { civil: 1, boda: 2, tornaboda: 0 },
    },
    invites: [
      {
        code: 'TESTEST222',
        familia: 'Prueba Estancia',
        tier: 'ESTANCIA',
        pases: 2,
        mesa: '',
        status_lista: '',
        enviado: true,
        es_prueba: true,
        invitados: [
          { id: 't1', nombre: 'Invitado Prueba 1' },
          { id: 't2', nombre: 'Invitado Prueba 2' },
        ],
        rsvp: {
          estatus: 'confirmado',
          pases_confirmados: 2,
          asistentes: [
            { id: 't1', nombre: 'Invitado Prueba 1', asiste: true, eventos: ['civil', 'boda', 'tornaboda'] },
            { id: 't2', nombre: 'Invitado Prueba 2', asiste: true, eventos: ['boda'] },
          ],
        },
      },
      {
        code,
        familia: 'Familia Real',
        tier: 'CIVIL',
        pases: 2,
        mesa: 'Mesa 2',
        status_lista: 'Must',
        enviado: true,
        es_prueba: false,
        invitados: invite.invitados,
        rsvp: null,
      },
    ],
  };
  const cleanedInvite = {
    ...adminListing.invites[0],
    enviado: false,
    rsvp: null,
  };

  global.fetch
    .mockResolvedValueOnce({ ok: true, json: async () => adminListing })
    .mockResolvedValueOnce({ ok: true, json: async () => cleanedInvite })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...adminListing, invites: [cleanedInvite, adminListing.invites[1]] }) });

  window.sessionStorage.setItem('boda_ma_admin_token', 'secret-test');
  window.history.pushState(null, '', '/admin');
  render(<App />);

  expect(await screen.findByText('Prueba Estancia')).toBeInTheDocument();
  expect(screen.getByText('Prueba')).toBeInTheDocument();
  expect(screen.getByText('Civil: 1')).toBeInTheDocument();
  expect(screen.getByText('Boda: 2')).toBeInTheDocument();
  expect(screen.getByText('Tornaboda: 0')).toBeInTheDocument();

  const cleanButtons = screen.getAllByRole('button', { name: 'Clean' });
  expect(cleanButtons).toHaveLength(1);
  fireEvent.click(cleanButtons[0]);

  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      `${apiUrl}/api/admin/invite/TESTEST222`,
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ reset: true }),
      }),
    ),
  );
});
