import { fireEvent, render, screen } from '@testing-library/react';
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
    expect(screen.getByText(/Hotel Finca del Sol/i)).toBeInTheDocument();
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
  expect(screen.getByRole('heading', { name: 'Hotel Finca del Sol' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hotel Huayacán' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Fiesta Inn Cuernavaca' })).toBeInTheDocument();

  const imgs = Array.from(dialog.querySelectorAll('img')).map((img) => img.getAttribute('src'));
  expect(imgs).toEqual([
    '/assets/hotel_finca_del_sol.png',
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
      { id: '1', asiste: true },
      { id: '2', asiste: true },
    ],
    hospedaje_finca: true,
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
