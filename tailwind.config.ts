import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx,mdx}', './src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--paper) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        yellow: {
          DEFAULT: 'rgb(var(--yellow) / <alpha-value>)',
          deep: 'rgb(var(--yellow-deep) / <alpha-value>)',
          ink: 'rgb(var(--gold-ink) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
          faint: 'rgb(var(--ink-faint) / <alpha-value>)',
        },
        line: 'rgb(var(--line) / <alpha-value>)',
        forest: {
          DEFAULT: 'rgb(var(--forest) / <alpha-value>)',
          deep: 'rgb(var(--forest-deep) / <alpha-value>)',
        },
        cream: 'rgb(var(--cream) / <alpha-value>)',
        rust: 'rgb(var(--rust) / <alpha-value>)',
        // Shop panels: colours named after what they look like.
        market: {
          ground: '#F5F7F3',
          pista: '#DDE7DA',
          wheat: '#E9DDC0',
          haldi: '#E3BC62',
          maida: '#FBF4DC',
          geru: '#F3DED3',
          rajma: '#6E2B25',
          // The Club's own page: warm where the shop is cool.
          linen: '#FAEEE3',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        heading: ['var(--font-heading)', 'Poppins', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        deva: ['var(--font-deva)', 'serif'],
      },
      maxWidth: { container: '1200px', measure: '65ch' },
      // The type scale. Six sizes, nothing in between. Line heights sit on the 8px grid.
      fontSize: {
        note: ['0.875rem', { lineHeight: '1.25rem' }],
        copy: ['1rem', { lineHeight: '1.5rem' }],
        lead: ['1.25rem', { lineHeight: '2rem' }],
        title: ['1.5rem', { lineHeight: '2rem' }],
        head: ['clamp(2.25rem, 1.4rem + 2.2vw, 4rem)', { lineHeight: '1.05' }],
        poster: ['clamp(3rem, 5.6vw, 7rem)', { lineHeight: '0.98' }],
      },
      letterSpacing: { eyebrow: '0.16em' },
      // One radius scale (shape-consistency lock): media + cards share `card`,
      // small chips use `chip`, interactive pills are fully round.
      borderRadius: { chip: '0.625rem', media: '1.25rem', card: '1.5rem' },
      // Elevation scale, warm-tinted, soft. No decorative glow.
      boxShadow: {
        sm: '0 1px 2px rgba(31,27,18,.06)',
        md: '0 8px 24px -10px rgba(31,27,18,.14)',
        lg: '0 24px 60px -24px rgba(31,27,18,.22)',
        media: '0 36px 70px -44px rgba(28,25,18,.55)',
        panel: '0 44px 90px -52px rgba(28,25,18,.55)',
      },
      transitionTimingFunction: { brand: 'cubic-bezier(.16,1,.3,1)' },
    },
  },
  plugins: [],
};

export default config;
