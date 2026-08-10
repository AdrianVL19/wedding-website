/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // Paleta de colores personalizada
      colors: {
        cream: {
          50: '#FFFBF7',
          100: '#F5F1EB',
          200: '#E8E4DD',
          300: '#DDD9D0',
        },
        gold: {
          300: '#E8D5B7',
          400: '#D4AF37',
          500: '#C9A961',
          600: '#A08860',
          700: '#8B7355',
        },
        brown: {
          900: '#3E3B37',
          800: '#545050',
          700: '#6B6965',
        },
      },

      // Tipografía mejorada
      fontFamily: {
        serif: [
          'Merriweather',
          'Georgia',
          'serif'
        ],
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ],
      },

      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1' }],
        '6xl': ['3.75rem', { lineHeight: '1' }],
        '7xl': ['4.5rem', { lineHeight: '1' }],
      },

      fontWeight: {
        light: '300',
        normal: '400',
        semibold: '600',
        bold: '700',
      },

      // Espaciado personalizado
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
      },

      // Sombras elegantes
      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'base': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'md': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        'elegant': '0 8px 16px rgba(62, 59, 55, 0.15)',
        'gold': '0 4px 12px rgba(212, 175, 55, 0.25)',
      },

      // Gradientes personalizados
      backgroundImage: {
        'gradient-gold': 'linear-gradient(135deg, #D4AF37 0%, #A08860 100%)',
        'gradient-cream': 'linear-gradient(135deg, #F5F1EB 0%, #E8E4DD 100%)',
        'gradient-dark': 'linear-gradient(135deg, #3E3B37 0%, #545050 100%)',
        'gradient-wedding': 'linear-gradient(180deg, rgba(212, 175, 55, 0.8) 0%, rgba(255, 255, 255, 0.3) 100%)',
      },

      // Border radius personalizado
      borderRadius: {
        'none': '0',
        'sm': '0.25rem',
        'base': '0.375rem',
        'md': '0.5rem',
        'lg': '0.75rem',
        'xl': '1rem',
        'full': '9999px',
        'elegant': '8px',
      },

      // Transiciones suaves
      transitionTimingFunction: {
        'elegant': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },

      // Animaciones personalizadas
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-gold': 'pulseGold 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 3s ease-in-out infinite',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': {
            opacity: '0',
            transform: 'translateY(10px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        pulseGold: {
          '0%, 100%': {
            boxShadow: '0 0 0 0 rgba(212, 175, 55, 0.7)',
          },
          '50%': {
            boxShadow: '0 0 0 10px rgba(212, 175, 55, 0)',
          },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
      },

      // Z-index personalizado
      zIndex: {
        '0': '0',
        '10': '10',
        '20': '20',
        '30': '30',
        '40': '40',
        '50': '50',
        'nav': '100',
        'modal': '200',
        'tooltip': '300',
      },

      // Breakpoints adicionales
      screens: {
        'xs': '320px',
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1536px',
        'touch': { raw: '(hover: none)' },
        'hover': { raw: '(hover: hover)' },
      },

      // Ancho máximo personalizado
      maxWidth: {
        'xs': '20rem',
        'sm': '24rem',
        'md': '28rem',
        'lg': '32rem',
        'xl': '36rem',
        '2xl': '42rem',
        '3xl': '48rem',
        '4xl': '56rem',
        '5xl': '64rem',
        '6xl': '72rem',
        '7xl': '80rem',
      },

      // Altura personalizada
      height: {
        'screen-nav': 'calc(100vh - 4rem)',
        'screen-safe': 'calc(100vh - env(safe-area-inset-bottom))',
      },

      // Aspectos de ratio
      aspectRatio: {
        'auto': 'auto',
        'square': '1 / 1',
        'video': '16 / 9',
        'photo': '3 / 2',
      },
    },
  },

  plugins: [
    // Plugin para estilos elegantes adicionales
    function ({ addComponents, theme }) {
      const components = {
        // Card elegante
        '.card-elegant': {
          '@apply bg-white rounded-lg shadow-elegant hover:shadow-lg transition-shadow': {},
        },

        // Botón principal
        '.btn-primary': {
          '@apply px-6 py-3 bg-gold-400 text-white font-semibold rounded-lg hover:bg-gold-600 transition-colors': {},
        },

        // Botón secundario
        '.btn-secondary': {
          '@apply px-6 py-3 bg-cream-100 text-brown-900 font-semibold rounded-lg hover:bg-cream-200 transition-colors': {},
        },

        // Texto elegante
        '.text-elegant': {
          '@apply font-serif text-brown-900': {},
        },

        // Divisor decorativo
        '.divider-gold': {
          '@apply h-0.5 bg-gradient-gold rounded-full': {},
        },

        // Sección
        '.section-padding': {
          '@apply py-16 md:py-20 lg:py-24': {},
        },

        // Contenedor principal
        '.container-elegant': {
          '@apply max-w-6xl mx-auto px-4 md:px-8': {},
        },

        // Encabezado de sección
        '.section-heading': {
          '@apply text-3xl md:text-4xl font-serif font-bold text-brown-900 text-center mb-12': {},
        },

        // Subencabezado
        '.section-subheading': {
          '@apply text-lg md:text-xl text-brown-700 text-center mb-6': {},
        },

        // Hover effect elegante
        '.hover-lift': {
          '@apply hover:shadow-lg hover:-translate-y-1 transition-all duration-300': {},
        },

        // Efecto de brillo
        '.shimmer': {
          '@apply relative overflow-hidden before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white before:to-transparent before:animate-pulse': {},
        },
      };

      addComponents(components);
    },
  ],
};
