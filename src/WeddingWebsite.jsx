import React, { useState } from 'react';
import { Menu, X, MapPin, Clock, Users, Gift, FileText, MessageSquare } from 'lucide-react';

const WeddingWebsite = () => {
  const [activeNav, setActiveNav] = useState('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Navigation items
  const navItems = [
    { id: 'inicio', label: 'Inicio', href: '#inicio' },
    { id: 'venue', label: 'Venue', href: '#venue' },
    { id: 'hospedaje', label: 'Hospedaje', href: '#hospedaje' },
    { id: 'vestimenta', label: 'Vestimenta', href: '#vestimenta' },
    { id: 'itinerario', label: 'Itinerario', href: '#itinerario' },
    { id: 'regalos', label: 'Mesa de Regalos', href: '#regalos' },
    { id: 'faq', label: 'FAQ', href: '#faq' },
  ];

  const handleNavClick = (id) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  // Styling constants
  const colors = {
    cream: '#F5F1EB',
    gold: '#D4AF37',
    darkGold: '#A08860',
    darkBrown: '#3E3B37',
    lightText: '#6B6965',
    white: '#FFFFFF',
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB]">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#FFFFFF] shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            {/* Logo/Brand */}
            <div className="flex items-center gap-2">
              <div className="text-2xl font-serif font-bold text-[#D4AF37]">
                Majo & Adrián
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex gap-8 items-center">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`text-sm font-medium transition-colors ${
                    activeNav === item.id
                      ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
                      : 'text-[#3E3B37] hover:text-[#D4AF37]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 hover:bg-[#F5F1EB] rounded"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6 text-[#3E3B37]" />
              ) : (
                <Menu className="w-6 h-6 text-[#3E3B37]" />
              )}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 border-t border-[#E8E4DD]">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`block w-full text-left px-4 py-2 text-sm font-medium transition-colors ${
                    activeNav === item.id
                      ? 'text-[#D4AF37] bg-[#F5F1EB]'
                      : 'text-[#3E3B37] hover:bg-[#F5F1EB]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* INICIO / Hero Section */}
      <section id="inicio" className="py-20 px-4 lg:py-32">
        <div className="max-w-4xl mx-auto text-center">
          {/* Date */}
          <div className="mb-8">
            <p className="text-6xl md:text-7xl font-serif font-bold text-[#D4AF37] tracking-wide">
              05
            </p>
            <p className="text-2xl md:text-3xl font-serif font-bold text-[#3E3B37] mt-2">
              Febrero
            </p>
            <p className="text-xl text-[#D4AF37] font-semibold">2028</p>
          </div>

          {/* Names */}
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-[#3E3B37] mb-6">
            Majo & Adrián
          </h1>

          {/* Tagline */}
          <p className="text-lg md:text-xl text-[#6B6965] leading-relaxed mb-12 max-w-2xl mx-auto font-light">
            Hay momentos en la vida que son inolvidables, y compartirlos con las personas que más
            amamos los hace eternos.
          </p>

          {/* Parents */}
          <div className="mb-12 space-y-3 text-[#6B6965]">
            <p className="text-sm md:text-base">
              <span className="font-semibold">Marie-Thérêse López</span> y{' '}
              <span className="font-semibold">Francisco Mario Villa</span>
            </p>
            <p className="text-sm md:text-base">
              <span className="font-semibold">Ingrid María Hernández</span> y{' '}
              <span className="font-semibold">Francisco José De la Torre</span>
            </p>
            <p className="text-sm md:text-base font-serif italic mt-4">
              Celebramos el matrimonio de nuestros hijos
            </p>
          </div>

          {/* CTA Button */}
          <button className="px-8 py-3 md:py-4 bg-[#D4AF37] text-[#FFFFFF] font-semibold rounded hover:bg-[#A08860] transition-colors text-sm md:text-base">
            RSVP - Confirma tu asistencia
          </button>
        </div>
      </section>

      {/* VENUE Section */}
      <section id="venue" className="py-20 px-4 bg-[#FFFFFF]">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-8 text-center">
            Venue
          </h2>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Event Details */}
            <div className="space-y-6">
              <div>
                <div className="flex items-start gap-3 mb-4">
                  <Clock className="w-6 h-6 text-[#D4AF37] flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-[#3E3B37] mb-2">Fecha & Hora</h3>
                    <p className="text-[#6B6965]">
                      Sábado, 5 de Febrero del 2028
                      <br />
                      <span className="font-semibold">15:00 hrs</span>
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-6 h-6 text-[#D4AF37] flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-[#3E3B37] mb-2">Ubicación</h3>
                    <a
                      href="https://www.google.com/maps/place/Finca+San+Pedro"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D4AF37] hover:text-[#A08860] underline"
                    >
                      Finca San Pedro, Temixco Morelos
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Countdown */}
            <div className="bg-[#F5F1EB] p-8 rounded-lg border-l-4 border-[#D4AF37]">
              <h3 className="font-serif text-2xl font-bold text-[#3E3B37] mb-4 text-center">
                Faltan:
              </h3>
              <div className="grid grid-cols-4 gap-2 text-center mb-4">
                {[
                  { label: 'Días', value: '563' },
                  { label: 'Horas', value: '18' },
                  { label: 'Minutos', value: '42' },
                  { label: 'Segundos', value: '15' },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-2xl font-bold text-[#D4AF37]">{item.value}</p>
                    <p className="text-xs text-[#6B6965]">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-center text-[#3E3B37] font-semibold">
                para celebrar nuestro para siempre
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOSPEDAJE Section */}
      <section id="hospedaje" className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-8 text-center">
            Hospedaje
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Climate Card */}
            <div className="bg-[#FFFFFF] p-8 rounded-lg shadow-sm">
              <h3 className="font-semibold text-[#3E3B37] mb-4 text-lg">Clima</h3>
              <p className="text-[#6B6965] text-sm leading-relaxed">
                Temixco nos recibirá con un clima espectacular. Durante la ceremonia se esperan
                unos 28°C pero durante la noche la temperatura puede bajar a 13°C.
              </p>
              <p className="text-xs text-[#A08860] mt-4 font-semibold">💡 Tip: Lleva algo ligero</p>
            </div>

            {/* Travel Card */}
            <div className="bg-[#FFFFFF] p-8 rounded-lg shadow-sm">
              <h3 className="font-semibold text-[#3E3B37] mb-4 text-lg">Viaje</h3>
              <p className="text-[#6B6965] text-sm leading-relaxed">
                Nuestra boda se llevará a cabo en el hermoso municipio de Temixco, Morelos. Cerca
                de Cuernavaca (15 min) y a 1.5 hrs de CDMX.
              </p>
              <p className="text-xs text-[#A08860] mt-4 font-semibold">🚗 Muy accesible</p>
            </div>

            {/* Lodging Card */}
            <div className="bg-[#FFFFFF] p-8 rounded-lg shadow-sm">
              <h3 className="font-semibold text-[#3E3B37] mb-4 text-lg">Alojamiento</h3>
              <p className="text-[#6B6965] text-sm leading-relaxed">
                Hotel Finca del Sol (cercano a la finca) ofrece excelentes tarifas.
              </p>
              <p className="text-xs text-[#A08860] mt-4 font-semibold">⚠️ Reserva con anticipación</p>
            </div>
          </div>
        </div>
      </section>

      {/* ITINERARIO Section */}
      <section id="itinerario" className="py-20 px-4 bg-[#FFFFFF]">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-12 text-center">
            Itinerario
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Friday */}
            <div>
              <h3 className="text-xl font-serif font-bold text-[#D4AF37] mb-6 pb-3 border-b-2 border-[#D4AF37]">
                Viernes
              </h3>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">1:00 pm</span>
                  <span className="text-[#6B6965]">Instálate y ponte cómodo</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">5:00 pm</span>
                  <span className="text-[#6B6965]">Ceremonia Civil</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">6:30 pm</span>
                  <span className="text-[#6B6965]">Cena</span>
                </li>
              </ul>
            </div>

            {/* Saturday */}
            <div>
              <h3 className="text-xl font-serif font-bold text-[#D4AF37] mb-6 pb-3 border-b-2 border-[#D4AF37]">
                Sábado
              </h3>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">10:00 am</span>
                  <span className="text-[#6B6965]">Desayuno</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">2:30 pm</span>
                  <span className="text-[#6B6965]">Acomodo</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">3:00 pm</span>
                  <span className="text-[#6B6965]">Ceremonia Religiosa</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">4:00 pm</span>
                  <span className="text-[#6B6965]">Cóctel</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">5:00 pm</span>
                  <span className="text-[#6B6965]">Recepción</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">2:00 am</span>
                  <span className="text-[#6B6965]">Despedida</span>
                </li>
              </ul>
            </div>

            {/* Sunday */}
            <div>
              <h3 className="text-xl font-serif font-bold text-[#D4AF37] mb-6 pb-3 border-b-2 border-[#D4AF37]">
                Domingo
              </h3>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">12:00 pm</span>
                  <span className="text-[#6B6965]">Desayuno</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#D4AF37] font-bold">3:00 pm</span>
                  <span className="text-[#6B6965]">Tornaboda</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* VESTIMENTA Section */}
      <section id="vestimenta" className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-12 text-center">
            Vestimenta
          </h2>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Mujeres */}
            <div className="bg-[#FFFFFF] p-8 rounded-lg">
              <h3 className="text-2xl font-serif font-bold text-[#D4AF37] mb-6">Para Ellas</h3>
              <div className="space-y-4">
                <div>
                  <p className="font-semibold text-[#3E3B37] mb-2">Vestido Formal</p>
                  <p className="text-[#6B6965] text-sm">
                    Vestido largo formal. Te recomendamos llevar algo ligero para cubrirte cuando
                    refresque.
                  </p>
                </div>
                <div className="bg-[#F5F1EB] p-4 rounded border-l-4 border-[#D4AF37]">
                  <p className="text-sm text-[#3E3B37] font-semibold">⚠️ Evitar:</p>
                  <p className="text-sm text-[#6B6965]">Colores blanco, rojo y negro</p>
                </div>
              </div>
            </div>

            {/* Hombres */}
            <div className="bg-[#FFFFFF] p-8 rounded-lg">
              <h3 className="text-2xl font-serif font-bold text-[#D4AF37] mb-6">Para Ellos</h3>
              <div className="space-y-4">
                <div>
                  <p className="font-semibold text-[#3E3B37] mb-2">Guayabera o Traje</p>
                  <p className="text-[#6B6965] text-sm">
                    Guayabera de manga larga con pantalón de vestir y mocasines, o traje (corbata
                    opcional).
                  </p>
                </div>
                <div className="bg-[#F5F1EB] p-4 rounded border-l-4 border-[#D4AF37]">
                  <p className="text-sm text-[#3E3B37] font-semibold">⚠️ Evitar:</p>
                  <p className="text-sm text-[#6B6965]">Jeans, shorts, tenis o sandalias</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* REGALOS Section */}
      <section id="regalos" className="py-20 px-4 bg-[#FFFFFF]">
        <div className="max-w-4xl mx-auto text-center">
          <Gift className="w-16 h-16 text-[#D4AF37] mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-6">
            Mesa de Regalos
          </h2>
          <p className="text-lg text-[#6B6965] mb-8">
            Tu presencia es el mejor regalo. Si deseas obsequiarnos algo, aquí encontrarás nuestras
            opciones favoritas.
          </p>
          <button className="px-8 py-3 bg-[#D4AF37] text-[#FFFFFF] font-semibold rounded hover:bg-[#A08860] transition-colors">
            Ver Mesa de Regalos
          </button>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#3E3B37] mb-12 text-center">
            Preguntas Frecuentes
          </h2>

          <div className="space-y-6">
            {[
              {
                q: '¿Puedo llevar a un acompañante?',
                a: 'Por favor, confirma en tu RSVP el número de asistentes. Nos encantaría contar con tus acompañantes.',
              },
              {
                q: '¿Hay estacionamiento disponible?',
                a: 'Sí, la finca cuenta con amplio estacionamiento para nuestros invitados.',
              },
              {
                q: '¿Puedo confirmar mi asistencia después de la fecha límite?',
                a: 'Nos encantaría tu presencia. Contáctanos directamente si tienes dudas.',
              },
              {
                q: '¿Hay opciones vegetarianas o veganas?',
                a: 'Por supuesto. Indícalo en tu RSVP y nos aseguraremos de tener opciones para ti.',
              },
            ].map((item, index) => (
              <div key={index} className="bg-[#FFFFFF] p-6 rounded-lg">
                <h3 className="font-semibold text-[#3E3B37] mb-3 text-lg">{item.q}</h3>
                <p className="text-[#6B6965]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#3E3B37] text-[#F5F1EB] py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-2xl font-serif font-bold text-[#D4AF37] mb-4">Majo & Adrián</h3>
          <p className="text-sm mb-4">
            Te invitamos a compartir este momento especial en nuestras vidas.
          </p>
          <p className="text-xs text-[#A08860]">
            © 2028 Majo & Adrián | Todos los derechos reservados
          </p>
          <div className="mt-6 flex justify-center gap-6">
            <a
              href="mailto:contacto@majoyadrian.com"
              className="text-[#D4AF37] hover:text-[#F5F1EB] transition-colors flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              Contacto
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WeddingWebsite;
