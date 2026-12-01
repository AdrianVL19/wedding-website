import React, { useState, useEffect, useCallback, useRef } from "react";
import RsvpForm from "./RsvpForm";

/* ────────────────────────────────────────────────────────────────
   Majo & Adrián — 05.02.2028 · Finca San Pedro, Temixco Morelos
   Assets esperados en /public/assets/ (ver README de assets)
──────────────────────────────────────────────────────────────── */

const A = {
  heroFinca: "/assets/hero_finca_blue.png",
  monogramWhite: "/assets/monogram_white.png",
  finca: "/assets/finca_blueprint.png",
  viaje: "/assets/viaje.png",
  alojamiento: "/assets/alojamiento.png",
  alojamientoVenue: "/assets/alojamiento_venue.jpg",
  hotelHosteriaLasQuintas: "/assets/hotel_hosteria_las_quintas.png",
  hotelHuayacan: "/assets/hotel_huayacan.png",
  hotelFiestaInn: "/assets/hotel_fiesta_inn.png",
  clima: "/assets/clima.png",
  ellas: "/assets/ellas.png",
  ellos: "/assets/ellos.png",
  sobre: "/assets/sobre_invitacion.png",
  giftArrow: "/assets/gift_arrow.png",
  sinEnvolturasLogo: "/assets/sin_envolturas_logo.png",
};

const NEARBY_HOTELS = [
  {
    id: "hosteria-las-quintas",
    name: "Hostería Las Quintas Cuernavaca",
    img: A.hotelHosteriaLasQuintas,
    alt: "Ilustración a tinta azul de Hostería Las Quintas Cuernavaca",
    listLabel: "Hostería Las Quintas Cuernavaca (a unos 20 minutos de la finca)",
    description:
      "En Cuernavaca, a unos 20 minutos de la finca. Hotel tradicional de estilo colonial rodeado de jardines, con albercas climatizadas y spa.",
  },
  {
    id: "huayacan",
    name: "Hotel Huayacán",
    img: A.hotelHuayacan,
    alt: "Ilustración a tinta azul de Hotel Huayacán",
    listLabel: "Hotel Huayacán (en Jiutepec, a unos 25 minutos de la finca)",
    description:
      "En Jiutepec, a unos 25 minutos de la finca. Hotel boutique de piedra con jardines amplios y alberca para descansar el fin de semana.",
  },
  {
    id: "fiesta-inn",
    name: "Fiesta Inn Cuernavaca",
    img: A.hotelFiestaInn,
    alt: "Ilustración a tinta azul de Fiesta Inn Cuernavaca",
    listLabel: "Fiesta Inn Cuernavaca (a unos 15 minutos de la finca)",
    description:
      "Sobre la carretera México-Acapulco, a unos 15 minutos de la finca. Cuenta con alberca, restaurante y salida directa hacia Temixco.",
  },
];

const WEDDING_DATE = new Date("2028-02-05T15:00:00-06:00");
const GIFT_REGISTRY_URL =
  "https://sinenvolturas.com/mariajosedelatorreadrianvilla/regalos";
const WHATSAPP_LINK = "https://wa.link/rsw4re";

const NAV = [
  { id: "venue", label: "Venue" },
  { id: "hospedaje", label: "Hospedaje" },
  { id: "regalos", label: "Mesa de regalos" },
  { id: "rsvp-form", label: "RSVP" },
  { id: "vestimenta", label: "Vestimenta" },
  { id: "faq", label: "FAQ" },
];

/* ── Utilidades de scroll ─────────────────────────────────────── */
const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (el && typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

/* ── Enlace "Inicio" que aparece en cada sección ──────────────── */
function InicioLink({ tone = "light" }) {
  return (
    <button
      onClick={() => scrollToId("inicio")}
      className={`absolute right-6 top-5 z-20 text-[0.95rem] underline underline-offset-4 transition-opacity hover:opacity-60 md:right-10 ${
        tone === "light" ? "text-paper" : "text-blue"
      }`}
      style={{ fontFamily: "var(--font-body)" }}
    >
      Inicio
    </button>
  );
}

/* ── Banda de título de sección ───────────────────────────────── */
function SectionBanner({ title, id }) {
  return (
    <div id={id} className="relative w-full bg-ink px-6 py-4 md:px-14 md:py-6">
      <InicioLink tone="light" />
      <h2
        className="text-paper leading-[0.95]"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(2.75rem, 7vw, 5.5rem)",
          fontWeight: 400,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/* ── Icono de ubicación (inline, sin dependencias) ────────────── */
const PinIcon = ({ className = "" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 22s7-6.13 7-11a7 7 0 1 0-14 0c0 4.87 7 11 7 11Z"
      stroke="currentColor"
      strokeWidth="1.1"
    />
    <circle cx="12" cy="11" r="2.4" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

/* ── Cuenta regresiva ─────────────────────────────────────────── */
function useCountdown(target) {
  const calc = useCallback(() => {
    const diff = target.getTime() - Date.now();
    if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0, done: true };
    return {
      d: Math.floor(diff / 86400000),
      h: Math.floor(diff / 3600000) % 24,
      m: Math.floor(diff / 60000) % 60,
      s: Math.floor(diff / 1000) % 60,
      done: false,
    };
  }, [target]);

  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
  }, [calc]);
  return t;
}

function Countdown() {
  const { d, h, m, s, done } = useCountdown(WEDDING_DATE);
  const pad = (n) => String(n).padStart(2, "0");

  if (done) {
    return (
      <p
        className="text-center text-blue"
        style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.5rem,4vw,2.5rem)" }}
      >
        Hoy celebramos nuestro para siempre
      </p>
    );
  }

  const units = [
    { v: d, label: "Días" },
    { v: pad(h), label: "Horas" },
    { v: pad(m), label: "Minutos" },
    { v: pad(s), label: "Segundos" },
  ];

  return (
    <div className="flex flex-col gap-5 text-center">
          <p
            className="text-blue tracking-[0.25em]"
            style={{ fontFamily: "var(--font-body)", fontSize: "clamp(0.95rem,1.6vw,1.15rem)" }}
          >
            Faltan:
          </p>
    
          <div
            className="flex items-baseline justify-between text-blue"
            style={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 400,
              fontSize: "clamp(2.4rem, 6vw, 4rem)",
            }}
          >
            {units.map((u, i) => (
              <React.Fragment key={u.label}>
                <span className="flex flex-col items-center">
                  <span className="tabular-nums leading-none">{u.v}</span>
                  <span
                    className="mt-1 text-blue/80"
                    style={{
                      fontFamily: "var(--font-body)",
                      fontSize: "clamp(0.7rem,1.1vw,0.95rem)",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {u.label}
                  </span>
                </span>
                {i < units.length - 1 && (
                  <span className="leading-none opacity-70" aria-hidden="true">
                    
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
    
          <p
            className="text-blue tracking-[0.25em]"
            style={{ fontFamily: "var(--font-body)", fontSize: "clamp(0.95rem,1.6vw,1.15rem)" }}
          >
            para celebrar nuestro para siempre
          </p>
        </div>
  );
}

/* ── Sobre + invitación ───────────────────────────────────────── */
function InvitationEnvelope() {
  return (
    <img
      src={A.sobre}
      alt="Invitación de boda de Majo y Adrián dentro de un sobre azul marino: Ingrid María Hernández y Francisco José De la Torre, Marie-Thérèse López y Francisco Mario Villa celebran el matrimonio de sus hijos el 05.02.2028"
      className="mx-auto block w-full max-w-[620px]"
    />
  );
}

/* ── Tarjeta de detalle con ilustración ───────────────────────── */
function DetailCard({ img, title, children, alt }) {
  return (
    <article className="flex flex-col">
      <div className="flex h-[190px] items-end justify-center md:h-[230px]">
        <img src={img} alt={alt} className="max-h-full w-auto object-contain" loading="lazy" />
      </div>
      <h3
        className="mt-5 text-center text-blue"
        style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.6rem,2.4vw,2.15rem)", fontWeight: 400 }}
      >
        {title}
      </h3>
      <div className="body-text mt-4 text-justify">{children}</div>
    </article>
  );
}

/* ── Itinerario ───────────────────────────────────────────────── */
// El tipo de invitación determina el itinerario.
const ITINERARY_BY_TIER = {
  ESTANCIA: [
    {
      day: "Viernes",
      items: [
        { time: "2:00 pm", label: "Instálate y ponte cómodo" },
        { time: "5:00 pm", label: "Ceremonia Civil" },
        { time: "6:30 pm", label: "Cena" },
      ],
    },
    {
      day: "Sábado",
      items: [
        { time: "10:00 am", label: "Desayuno" },
        { time: "2:30 pm", label: "Acomodo" },
        { time: "3:00 pm", label: "Ceremonia Religiosa" },
        { time: "4:00 pm", label: "Coctel" },
        { time: "5:00 pm", label: "Recepción" },
        { time: "2:00 am", label: "Despedida" },
      ],
    },
    {
      day: "Domingo",
      items: [
        { time: "12:00 pm", label: "Desayuno" },
        { time: "3:00 pm", label: "Tornaboda" },
      ],
    },
    {
      day: "Lunes",
      items: [
        { time: "10:00 am", label: "Desayuno" },
        { time: "12:00 pm", label: "Check-out" },
      ],
    },
  ],

  CIVIL: [
    {
      day: "Viernes",
      items: [
        { time: "5:00 pm", label: "Ceremonia Civil" },
        { time: "6:30 pm", label: "Cena" },
      ],
    },
    {
      day: "Sábado",
      items: [
        { time: "2:30 pm", label: "Acomodo" },
        { time: "3:00 pm", label: "Ceremonia Religiosa" },
        { time: "4:00 pm", label: "Coctel" },
        { time: "5:00 pm", label: "Recepción" },
        { time: "2:00 am", label: "Despedida" },
      ],
    },
  ],

  SABADO: [
    {
      day: "Sábado",
      items: [
        { time: "2:30 pm", label: "Acomodo" },
        { time: "3:00 pm", label: "Ceremonia Religiosa" },
        { time: "4:00 pm", label: "Coctel" },
        { time: "5:00 pm", label: "Recepción" },
        { time: "2:00 am", label: "Despedida" },
      ],
    },
  ],
};

function ItineraryColumn({ day, items }) {
  return (
    <div>
      <h3
        className="border-b border-blue/40 pb-2 text-blue"
        style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.5rem,2.2vw,2rem)", fontWeight: 400 }}
      >
        {day}
      </h3>
      <ul className="mt-6 space-y-6">
        {items.map((it) => (
          <li key={it.time + it.label}>
            <p
              className="italic text-blue"
              style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1.05rem" }}
            >
              {it.time}
            </p>
            <p className="body-text">{it.label}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}


/* ── Mesa de regalos ──────────────────────────────────────────── */
const GIFT_STEPS = [
  {
    title: "Explora",
    body: "Ingresa a nuestra plataforma y descubre las experiencias que planeamos para el viaje.",
  },
  {
    title: "Elige",
    body: "Selecciona la actividad o el detalle con el que te gustaría consentirnos (una cena, un tour, un brindis).",
  },
  {
    title: "Regala",
    body: "Aporta de forma fácil y segura desde donde estés.",
  },
];

/* ── FAQ ──────────────────────────────────────────────────────── */
// Contenido real, en el mismo orden del mockup (izquierda→derecha,
// arriba→abajo). La fecha límite de RSVP (1 de noviembre 2027) queda fijada
// aquí — es el mismo dato que faltaba para el campo rsvpDeadline del lado
// de AWS.
const FAQS_NUEVAS = [
  {
    q: "¿Cuál es la fecha límite para confirmar asistencia?",
    a: "Agradecemos confirmar tu asistencia antes del 1 de noviembre 2027. Si no recibimos tu confirmación para esa fecha, entenderemos que no podrás acompañarnos y te extrañaremos mucho.",
  },
  {
    q: "¿Puedo llevar un acompañante o niños?",
    a: "Amamos a sus pequeños, pero para esta ocasión hemos planeado un evento exclusivo para adultos. Debido al cupo limitado, los pases están asignados específicamente a las personas nombradas en tu invitación.",
  },
  {
    q: "¿Cómo estará el clima y qué ropa debo llevar?",
    a: "Por la tarde el clima es muy agradable, pero al anochecer suele refrescar. Te sugerimos revisar nuestra sección de Vestimenta y traer una prenda ligera para cubrirte por la noche.",
  },
  {
    q: "¿Hay estacionamiento en la finca?",
    a: "Sí, la finca cuenta con servicio de valet parking incluido para tu comodidad.",
  },
  {
    q: "¿Qué hago si tengo restricciones alimentarias o alergias?",
    a: "Al momento de confirmar tu asistencia en la web, podrás indicarnos si tienes alguna alergia o preferencia alimentaria para tomarlo en cuenta en el menú.",
  },
  {
    q: "¿Qué tipo de calzado es recomendable?",
    a: "Puedes asistir con el calzado de tu preferencia. Si deseas llevar tacones, siéntete libre de elegir los que más te gusten, ya que el lugar no cuenta con pasto ni piso irregular. Lo importante es tu comodidad para disfrutar y bailar todo el fin de semana.",
  },
  {
    q: "¿Podemos tomar fotos durante la ceremonia?",
    a: (
    <>
      Nos encantaría que vivieran la ceremonia sin pantallas de por medio — nuestro fotógrafo se encargará de capturar cada momento.
      <br />Durante la recepción, ¡tomen todas las fotos que quieran!
    </>
  )
  },
  {
    q: "¿La ceremonia y la fiesta son en el mismo lugar?",
    a: "Sí. Todo ocurre dentro de Finca San Pedro, así que no tendrás que moverte entre sedes.",
  },
  {
    q: "¿Tienes alguna otra duda?",
    a: "Si hay algo más en lo que podamos ayudarte o tienes alguna duda específica, no dudes en escribirnos directamente. ¡Estamos felices de ayudarte!",
    link: { href: "https://wa.link/rsw4re", label: "Escríbenos por WhatsApp" },
  },
];

const FAQ_ESTANCIA_PAGO = {
  q: "¿Cómo se realiza el pago de la estancia en la finca?",
  a: "En breve nuestra coordinadora Jenn se pondrá en contacto con ustedes para compartirles los detalles del pago.",
};

const FAQS = [...FAQS_NUEVAS];

const WhatsAppIcon = ({ className = "" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M17.6 6.32A7.85 7.85 0 0 0 12.05 4c-4.37 0-7.93 3.56-7.93 7.93 0 1.4.37 2.76 1.06 3.96L4 20l4.2-1.1a7.9 7.9 0 0 0 3.85 1h.01c4.37 0 7.93-3.56 7.93-7.93a7.88 7.88 0 0 0-2.4-5.65Zm-5.55 12.2h-.01a6.6 6.6 0 0 1-3.36-.92l-.24-.14-2.5.65.67-2.44-.16-.25a6.58 6.58 0 0 1-1.01-3.5c0-3.64 2.97-6.6 6.61-6.6a6.58 6.58 0 0 1 6.6 6.6c0 3.64-2.97 6.6-6.6 6.6Zm3.62-4.94c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.44.1-.13.19-.5.64-.62.78-.11.13-.23.15-.42.05-.2-.1-.83-.31-1.58-.98-.58-.52-.98-1.16-1.09-1.36-.11-.19-.01-.3.09-.4.09-.09.2-.23.3-.35.1-.11.13-.19.2-.32.06-.13.03-.24-.02-.34-.05-.1-.44-1.06-.6-1.45-.16-.38-.32-.33-.44-.33h-.37c-.13 0-.34.05-.52.24-.18.19-.68.66-.68 1.62s.7 1.88.79 2.01c.1.13 1.37 2.09 3.32 2.93.46.2.83.32 1.11.41.47.15.89.13 1.23.08.37-.06 1.17-.48 1.34-.94.16-.46.16-.86.11-.94-.05-.08-.18-.13-.38-.23Z"
      fill="currentColor"
    />
  </svg>
);

/** Enlace de WhatsApp reutilizable — misma pieza en la tarjeta de FAQ y en
 * el cierre de la sección. `tabIndex` explícito porque en la tarjeta
 * volteable no debe ser alcanzable por teclado mientras está oculto. */
function WhatsAppLink({ href = WHATSAPP_LINK, label, tabIndex, className = "", onClick }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`whatsapp-link ${className}`}
      tabIndex={tabIndex}
      onClick={onClick}
    >
      <WhatsAppIcon className="h-5 w-5" />
      {label}
    </a>
  );
}

function FaqFlipCard({ q, a, link, index }) {
  const [flipped, setFlipped] = useState(false);
  const isDark = index % 2 === 1;
  const toggle = () => setFlipped((v) => !v);

  return (
    <div
      className="faq-flip"
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={flipped ? `Respuesta: ${a}` : `Pregunta: ${q}. Toca para ver la respuesta.`}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <div className={`faq-flip__inner ${flipped ? "is-flipped" : ""}`}>
        {/* Frente = sobre cerrado, con la pestaña triangular */}
        <div
          className={`faq-flip__face faq-flip__face--front ${
            isDark ? "faq-flip__face--dark" : "faq-flip__face--light"
          }`}
          aria-hidden={flipped}
        >
          <p className="faq-flip__q">{q}</p>
          <span className="faq-flip__hint">Toca para ver la respuesta</span>
        </div>

        {/* Reverso = la carta abierta, sin pestaña */}
        <div
          className={`faq-flip__face faq-flip__face--back ${
            isDark ? "faq-flip__face--dark" : "faq-flip__face--light"
          }`}
          aria-hidden={!flipped}
        >
          <p className="faq-flip__a">{a}</p>
          {link && (
            <WhatsAppLink
              href={link.href}
              label={link.label}
              tabIndex={flipped ? 0 : -1}
              className="mt-4"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Modal de hoteles cercanos (solo Estancia) ────────────────── */
function NearbyHotelsModal({ open, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="hotels-modal__backdrop fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nearby-hotels-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-sm bg-paper shadow-2xl"
      >
        <div className="relative w-full bg-ink px-6 py-4 md:px-12 md:py-5">
          <h2
            id="nearby-hotels-title"
            className="pr-12 text-paper leading-[0.95]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 5vw, 3.6rem)",
              fontWeight: 400,
            }}
          >
            Recomendaciones de Alojamiento
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar recomendaciones de alojamiento"
            className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-paper transition-opacity hover:opacity-70 md:right-8"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="bg-paper px-6 py-10 md:px-12 md:py-12">
          <p className="body-text mx-auto mb-10 max-w-3xl text-center">
            Alrededor de la finca hay varias opciones cercanas para hospedarse durante el fin de
            semana:
          </p>

          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3 md:gap-10">
            {NEARBY_HOTELS.map((hotel) => (
              <DetailCard key={hotel.id} img={hotel.img} title={hotel.name} alt={hotel.alt}>
                <p>{hotel.description}</p>
              </DetailCard>
            ))}
          </div>

          <p className="body-note mt-10 text-center">
            Nota: les sugerimos reservar con anticipación para asegurar su disponibilidad.
          </p>
        </div>
      </div>
    </div>
  );
}

// La API de invitaciones indica qué detalles mostrar a cada familia.
export default function WeddingWebsite({ guestTier = "ESTANCIA", invite, onSaveRsvp }) {
  const stayingAtVenue = guestTier === "ESTANCIA";
  const itinerary = ITINERARY_BY_TIER[guestTier] ?? ITINERARY_BY_TIER.ESTANCIA;
  const faqs = stayingAtVenue
    ? [...FAQS.slice(0, -1), FAQ_ESTANCIA_PAGO, FAQS[FAQS.length - 1]]
    : FAQS;
  const [menuOpen, setMenuOpen] = useState(false);
  const [hotelsModalOpen, setHotelsModalOpen] = useState(false);

  const go = (id) => {
    setMenuOpen(false);
    scrollToId(id);
  };

  return (
    <div className="wedding-root min-h-screen bg-white">
      <StyleSheet />

      {/* ══ HERO ══════════════════════════════════════════════ */}
      <header id="inicio" className="relative isolate overflow-hidden">
        <img
          src={A.heroFinca}
          alt="Ilustración a lápiz del jardín de Finca San Pedro"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-ink/25" />

        {/* Navegación desktop */}
        <nav className="relative hidden items-center px-4 pt-8 xl:px-8 lg:flex">
          <ul className="flex flex-1 items-start justify-evenly gap-4">
            {NAV.slice(0, 3).map((n) => (
              <li key={n.id} className="flex-1 text-center">
                <NavLink onClick={() => go(n.id)}>{n.label}</NavLink>
              </li>
            ))}
          </ul>

          <button
            onClick={() => go("inicio")}
            className="mx-4 shrink-0 xl:mx-8"
            aria-label="Volver al inicio"
          >
            <img src={A.monogramWhite} alt="Monograma M&A" className="h-[130px] w-auto" />
          </button>

          <ul className="flex flex-1 items-start justify-evenly gap-4">
            {NAV.slice(3).map((n) => (
              <li key={n.id} className="flex-1 text-center">
                <NavLink onClick={() => go(n.id)}>{n.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Navegación móvil */}
        <div className="relative flex items-center justify-center px-6 pt-6 lg:hidden">
          <img src={A.monogramWhite} alt="Monograma M&A" className="h-[112px] w-auto" />
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            className="absolute right-6 top-6 flex h-11 w-11 flex-col items-center justify-center gap-[6px]"
          >
            <span
              className="block h-px w-7 bg-white transition-transform duration-300"
              style={{ transform: menuOpen ? "translateY(7px) rotate(45deg)" : "none" }}
            />
            <span
              className="block h-px w-7 bg-white transition-opacity duration-200"
              style={{ opacity: menuOpen ? 0 : 1 }}
            />
            <span
              className="block h-px w-7 bg-white transition-transform duration-300"
              style={{ transform: menuOpen ? "translateY(-7px) rotate(-45deg)" : "none" }}
            />
          </button>
        </div>

        {menuOpen && (
          <ul className="relative mt-6 flex flex-col items-center gap-5 pb-2 lg:hidden">
            {NAV.map((n) => (
              <li key={n.id}>
                <NavLink onClick={() => go(n.id)}>{n.label}</NavLink>
              </li>
            ))}
          </ul>
        )}

        {/* Nombres */}
        <div className="relative flex min-h-[58vh] flex-col items-center justify-center px-6 py-20 text-center md:min-h-[62vh]">
          <h1
            className="hero-names text-white"
            style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}
          >
            Majo &amp; Adrián
          </h1>

          <p className="hero-date mt-4 text-white">
            <span>05</span>
            <i />
            <span>02</span>
            <i />
            <span>2028</span>
          </p>
        </div>
      </header>

      {/* Frase */}
      <section className="bg-ink px-6 py-14 md:py-16">
        <p
          className="mx-auto max-w-4xl text-center text-paper"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(1.15rem, 2.2vw, 1.75rem)",
            lineHeight: 1.7,
            letterSpacing: "0.015em",
          }}
        >
          Hay momentos en la vida que son inolvidables, y compartirlos con las personas que más
          amamos los hace eternos.
        </p>
      </section>

      {/* ══ RSVP ══════════════════════════════════════════════ */}
      <section id="rsvp" className="relative bg-white px-6 pb-16 pt-16 md:pb-20">
        <InicioLink tone="dark" />

        <InvitationEnvelope />

        <div className="mt-12 flex flex-col items-center">
          <button
            type="button"
            onClick={() => scrollToId("rsvp-form")}
            className="rsvp-btn"
          >
            Confirmar asistencia
          </button>
        </div>
      </section>

      {/* ══ VENUE / LOS DETALLES ══════════════════════════════ */}
      <SectionBanner id="venue" title="La Cita" />
      <section className="bg-paper px-6 pb-14 pt-4 md:px-14 md:pb-16 md:pt-6">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-16">
          <img
            src={A.finca}
            alt="Ilustración del jardín de Finca San Pedro"
            className="w-full object-contain"
            loading="lazy"
          />

          <div className="space-y-10">
            <div>
              <h3 className="detail-heading">Fecha &amp; Hora</h3>
              <p className="body-text mt-2">
                Sábado 5 de Febrero del 2028
                <br />
                15:00 hrs
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="detail-heading">Venue</h3>
                <PinIcon className="h-7 w-7 shrink-0 text-blue" />
              </div>
              <a
                href="https://www.google.com/maps/place/Finca+San+Pedro+Jard%C3%ADn+Para+Bodas/@18.8522776,-99.2214418,82m"
                target="_blank"
                rel="noopener noreferrer"
                className="body-text mt-1 inline-block underline underline-offset-4 transition-opacity hover:opacity-70"
              >
                Finca San Pedro, Temixco Morelos
              </a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-5xl border-t border-blue/35 pt-8">
          <Countdown />
        </div>
      </section>

      {/* ══ HOSPEDAJE ═════════════════════════════════════════ */}
      <SectionBanner id="hospedaje" title="Los Detalles" />
      <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
        <div
          className={`mx-auto grid gap-12 md:gap-10 ${
            stayingAtVenue ? "max-w-4xl md:grid-cols-2" : "max-w-6xl md:grid-cols-3"
          }`}
        >
          <DetailCard img={A.viaje} title="Viaje" alt="Pareja viajando con maletas">
            Nuestra boda se llevará a cabo en el hermoso municipio de Temixco, Morelos. Para su
            comodidad, nos encontramos muy cerca de Cuernavaca (a unos 15 minutos) y a solo una hora
            y media de la Ciudad de México.
          </DetailCard>

          {!stayingAtVenue && (
            <DetailCard img={A.alojamiento} title="Alojamiento" alt="Pareja acomodando su equipaje">
              Alrededor de la finca hay diversas opciones de alojamiento para que puedan descansar y
              disfrutar al máximo el fin de semana. Les recomendamos especialmente:
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {NEARBY_HOTELS.map((hotel) => (
                  <li key={hotel.id}>{hotel.listLabel}</li>
                ))}
              </ul>
              <p className="mt-4 text-left italic opacity-80">
                Nota: les sugerimos reservar con anticipación para asegurar su disponibilidad.
              </p>
            </DetailCard>
          )}

          <DetailCard img={A.clima} title="Clima" alt="Ilustración isométrica de Temixco">
            Temixco nos recibirá con un clima espectacular. Durante la ceremonia se esperan unos 28°C
            pero durante la noche la temperatura puede bajar a 13°C.
          </DetailCard>
        </div>
      </section>

      {/* ══ ALOJAMIENTO EN EL VENUE — solo Estancia ═══════════ */}
      {stayingAtVenue && (
        <>
          <SectionBanner id="alojamiento" title="Alojamiento" />
          <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
            <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-16">
              <div className="space-y-6">
                <p className="body-text">
                  Dentro de la finca contamos con un número limitado de habitaciones reservadas
                  especialmente para ustedes.
                  <br />
                  Nos encantaría que nos acompañaran a vivir la experiencia completa y compartir
                  juntos todo el fin de semana.
                </p>

                {/* Pendiente de confirmación del venue */}
                <p className="body-text">
                  El costo por habitación por las 3 noches incluye alojamiento y desayuno diario
                  por <strong>$XXXX</strong>.
                </p>

                <div className="pt-2">
                  <p
                    className="body-text"
                    style={{ fontStyle: "italic", fontWeight: 700 }}
                  >
                    Check-in: Viernes 4 de Febrero a las 2:00 pm
                  </p>
                  <p
                    className="body-text"
                    style={{ fontStyle: "italic", fontWeight: 700 }}
                  >
                    Check-out: Lunes 7 de Febrero a las 12:00 pm
                  </p>
                </div>
              </div>

              <img
                src={A.alojamientoVenue}
                alt="Ilustración a lápiz de las habitaciones con balcón y terraza de Finca San Pedro"
                className="w-full rounded-sm object-contain"
                loading="lazy"
              />
            </div>

            <p className="body-note mx-auto mt-10 max-w-4xl text-center">
              Sabemos que cada quien tiene preferencias o necesidades distintas. Si prefieren
              hospedarse en otro sitio, ¡no hay ningún problema! Pueden consultar nuestras
              recomendaciones cercanas{" "}
              <button
                type="button"
                onClick={() => setHotelsModalOpen(true)}
                className="underline underline-offset-4 transition-opacity hover:opacity-70"
              >
                aquí
              </button>
              .
            </p>
          </section>

          <NearbyHotelsModal
            open={hotelsModalOpen}
            onClose={() => setHotelsModalOpen(false)}
          />
        </>
      )}

      {/* ══ ITINERARIO ════════════════════════════════════════ */}
      <SectionBanner id="itinerario" title="Itinerario" />
      <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
        <div
          className={`mx-auto grid gap-12 md:gap-16 ${
            itinerary.length === 1
              ? "max-w-md md:grid-cols-1"
              : itinerary.length === 2
                ? "max-w-3xl md:grid-cols-2"
                : itinerary.length === 3
                  ? "max-w-5xl md:grid-cols-3"
                  : "max-w-6xl md:grid-cols-4"
          }`}
        >
          {itinerary.map((col) => (
            <ItineraryColumn key={col.day} {...col} />
          ))}
        </div>
      </section>

      {/* ══ VESTIMENTA ════════════════════════════════════════ */}
      <SectionBanner id="vestimenta" title="Vestimenta" />
      <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
        <div className="mx-auto grid max-w-5xl gap-14 md:grid-cols-2 md:gap-20">
          <article className="flex flex-col items-center text-center">
            <img src={A.ellas} alt="Boceto de vestido largo formal" className="h-[300px] w-auto object-contain" loading="lazy" />
            <h3 className="dress-heading mt-4">Ellas</h3>
            <p className="body-text mt-5">
              Vestido largo formal.
              <br />
              Te recomendamos llevar algo ligero para cubrirte cuando refresque.
            </p>
            <p className="body-note mt-6">Agradecemos evitar los colores blanco, rojo y negro.</p>
          </article>

          <article className="flex flex-col items-center text-center">
            <img src={A.ellos} alt="Boceto de guayabera con pantalón de vestir" className="h-[300px] w-auto object-contain" loading="lazy" />
            <h3 className="dress-heading mt-4">Ellos</h3>
            <p className="body-text mt-5">
              Guayabera de manga larga con pantalón de vestir y mocasines,
              <br />
              o traje (corbata opcional).
            </p>
            <p className="body-note mt-6">Agradecemos mantener la etiqueta formal evitando jeans, bermudas, tenis o sandalias.</p>
          </article>
        </div>
      </section>

      {/* ══ MESA DE REGALOS ═══════════════════════════════════ */}
      <SectionBanner id="regalos" title="Mesa de Regalos" />
      <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
        <div className="mx-auto max-w-6xl">
          <p className="body-text">
            El mejor regalo para nosotros es contar con su presencia en nuestro gran día. Sin
            embargo, si desean tener un detalle adicional, los invitamos a ayudarnos a crear
            recuerdos inolvidables en nuestra luna de miel.
            <br />
            A través de nuestra mesa de regalos virtual podrán regalarnos experiencias,
            actividades y momentos especiales para este viaje.
          </p>

          <div className="mt-12 grid gap-12 md:grid-cols-[1.3fr_1fr] md:gap-16">
            <div>
              <h3
                className="detail-heading"
                style={{ fontSize: "clamp(1.4rem, 2vw, 1.75rem)" }}
              >
                ¿Cómo funciona?
              </h3>

              <ol className="mt-6 space-y-6">
                {GIFT_STEPS.map((step, i) => (
                  <li key={step.title}>
                    <p
                      className="text-blue"
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "1.2rem",
                        fontWeight: 700,
                      }}
                    >
                      {i + 1}. {step.title}
                    </p>
                    <p className="body-text mt-1">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col justify-center gap-8">
              <div className="grid grid-cols-[1fr_auto] items-center gap-4">
                <img
                  src={A.giftArrow}
                  alt=""
                  className="h-24 w-auto justify-self-end"
                  loading="lazy"
                />
                <p className="body-note text-left" style={{ fontSize: "1.2rem" }}>
                  Da click aquí para ir a nuestra mesa de regalos
                </p>
              </div>
              <a
                href={GIFT_REGISTRY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ir a nuestra mesa de regalos en Sin Envolturas"
                className="inline-block w-full text-center transition-opacity hover:opacity-75"
              >
                <img
                  src={A.sinEnvolturasLogo}
                  alt="Sin Envolturas"
                  className="mx-auto h-14 w-auto"
                  loading="lazy"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ══ FAQ ═══════════════════════════════════════════════ */}
      <SectionBanner id="faq" title="FAQ" />
      <section className="bg-paper px-6 py-14 md:px-14 md:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {faqs.map((f, i) => (
              <FaqFlipCard key={f.q} q={f.q} a={f.a} link={f.link} index={i} />
            ))}
          </div>

        </div>
      </section>

      {/* ══ FORMULARIO RSVP ═══════════════════════════════════ */}
      <SectionBanner id="rsvp-form" title="RSVP" />
      <section className="bg-white px-6 py-16 md:px-14 md:py-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center">
          {invite ? (
            <RsvpForm invite={invite} onSaveRsvp={onSaveRsvp} />
          ) : (
            <button type="button" disabled className="rsvp-btn pointer-events-none opacity-60">
              Usa el enlace de tu invitación
            </button>
          )}
        </div>
      </section>

      {/* ══ FOOTER ════════════════════════════════════════════ */}
      <footer className="bg-ink px-6 py-16 text-center">
        <img src={A.monogramWhite} alt="Monograma M&A" className="mx-auto h-[120px] w-auto" />
        <p
          className="mt-6 text-paper"
          style={{ fontFamily: "var(--font-body)", letterSpacing: "0.3em", fontSize: "0.95rem" }}
        >
          TEMIXCO, MORELOS
        </p>
        <p
          className="mt-3 text-paper/80"
          style={{ fontFamily: "var(--font-body)", letterSpacing: "0.35em", fontSize: "0.85rem" }}
        >
          05 · 02 · 2028
        </p>
      </footer>
    </div>
  );
}

/* ── Link de navegación del hero ──────────────────────────────── */
function NavLink({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="text-white underline underline-offset-[6px] transition-opacity hover:opacity-70"
      style={{
        fontFamily: "var(--font-body)",
        fontSize: "clamp(0.85rem, 1.05vw, 1.05rem)",
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        lineHeight: 1.35,
      }}
    >
      {children}
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════
   ESTILOS — tokens, fuentes y piezas que Tailwind no cubre
══════════════════════════════════════════════════════════════ */
function StyleSheet() {
  return (
    <style>{`
@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..800;1,400..800&family=Noto+Serif+Display:ital,wght@0,300..700;1,400..700&display=swap');

.wedding-root {
  --ink:   #2a3e56;
  --paper: #f6f6f5;
  --blue:  #1e3a62;
  --font-display: 'Noto Serif Display', 'Didot', Georgia, serif;
  --font-body: 'EB Garamond', Georgia, serif;
  scroll-behavior: smooth;
}

.bg-ink   { background-color: var(--ink); }
.bg-paper { background-color: var(--paper); }
.text-ink   { color: var(--ink); }
.text-paper { color: var(--paper); }
.text-blue  { color: var(--blue); }
.bg-ink\\/25 { background-color: rgba(42, 62, 86, 0.25); }
.border-blue\\/40 { border-color: rgba(30, 58, 98, 0.4); }
.border-blue\\/35 { border-color: rgba(30, 58, 98, 0.35); }
.border-blue\\/25 { border-color: rgba(30, 58, 98, 0.25); }
.text-blue\\/80 { color: rgba(30, 58, 98, 0.8); }
.text-paper\\/80 { color: rgba(246, 246, 245, 0.8); }

/* ── Tipografía base ─────────────────────────────────── */
.body-text {
  font-family: var(--font-body);
  color: var(--blue);
  font-size: clamp(1rem, 1.35vw, 1.2rem);
  line-height: 1.65;
  letter-spacing: 0.012em;
}
.body-note {
  font-family: var(--font-body);
  font-style: italic;
  color: var(--blue);
  opacity: 0.85;
  font-size: clamp(0.9rem, 1.15vw, 1.05rem);
}
.detail-heading {
  font-family: var(--font-display);
  font-weight: 400;
  color: var(--blue);
  font-size: clamp(1.8rem, 3vw, 2.6rem);
  line-height: 1.1;
}
.dress-heading {
  font-family: var(--font-display);
  font-weight: 400;
  color: var(--blue);
  font-size: clamp(1.8rem, 3vw, 2.5rem);
}

/* ── Hero ────────────────────────────────────────────── */
.hero-names {
  font-size: clamp(3rem, 11vw, 8.5rem);
  line-height: 1;
  letter-spacing: -0.005em;
  text-shadow: 0 2px 30px rgba(20, 34, 52, 0.28);
}
.hero-date {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.9em;
  font-family: 'EB Garamond', Georgia, serif !important;
  font-weight: 400;
  letter-spacing: 0.42em;
  text-indent: 0.42em;
}
.hero-date { font-size: clamp(0.85rem, 1.5vw, 1.15rem); }
.hero-date i {
  display: block;
  width: 1px;
  height: 1.15em;
  background: currentColor;
  opacity: 0.75;
}

/* ── Botones ─────────────────────────────────────────── */
.rsvp-btn {
  display: inline-block;
  min-width: 300px;
  padding: 0.95rem 3rem;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  text-align: center;
  font-family: var(--font-body);
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  font-size: 1rem;
  box-shadow: 0 14px 26px -18px rgba(30, 58, 98, 0.9);
  transition: transform 0.25s ease, background-color 0.25s ease;
}
.rsvp-btn:hover { background: var(--blue); transform: translateY(-2px); }

/* ── FAQ: tarjetas con forma de sobre ─────────────────── */
.faq-flip {
  perspective: 1400px;
  cursor: pointer;
  border-radius: 12px;
}
.faq-flip__inner {
  position: relative;
  width: 100%;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
}
.faq-flip__inner.is-flipped { transform: rotateY(180deg); }

.faq-flip__face {
  min-height: clamp(190px, 24vw, 240px);
  padding: 1.75rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-radius: 10px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.faq-flip__face--front {
  position: relative;
}
.faq-flip__face--back {
  position: absolute;
  inset: 0;
  transform: rotateY(180deg);
}

.faq-flip__face--light {
  background: #fff;
  border: 1px solid rgba(30, 58, 98, 0.14);
  color: var(--blue);
  box-shadow: 0 10px 30px -12px rgba(30, 58, 98, 0.35);
}
.faq-flip__face--dark {
  background: var(--ink);
  color: var(--paper);
  box-shadow: 0 10px 24px -12px rgba(20, 30, 45, 0.5);
}

.faq-flip__q {
  font-family: var(--font-display);
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  line-height: 1.3;
  text-align: center;
}
.faq-flip__hint {
  margin-top: 1rem;
  font-family: var(--font-body);
  font-style: italic;
  font-size: 0.85rem;
  opacity: 0.7;
  text-align: center;
}
.faq-flip__a {
  font-family: var(--font-body);
  font-size: clamp(1rem, 1.4vw, 1.15rem);
  line-height: 1.6;
}
.whatsapp-link {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  flex-wrap: nowrap;
  gap: 0.5rem;
  font-family: var(--font-body);
  white-space: nowrap;
  text-decoration: underline;
  text-underline-offset: 4px;
  color: inherit;
  transition: opacity 0.2s ease;
}
.whatsapp-link svg { flex-shrink: 0; }
.whatsapp-link:hover { opacity: 0.7; }
.faq-flip:focus-visible .faq-flip__inner { outline: 2px solid var(--blue); outline-offset: 6px; }

/* ── Accesibilidad ───────────────────────────────────── */
.wedding-root :focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}
@media (prefers-reduced-motion: reduce) {
  .wedding-root, .wedding-root * {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}

/* ── Modal hoteles cercanos ──────────────────────────── */
.hotels-modal__backdrop {
  background-color: rgba(42, 62, 86, 0.62);
  backdrop-filter: blur(2px);
}

/* ── Ajustes móviles ─────────────────────────────────── */
@media (max-width: 640px) {
  .rsvp-btn { min-width: 240px; padding: 0.85rem 2rem; }
}
    `}</style>
  );
}
