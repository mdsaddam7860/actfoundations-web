import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#14532D', 700: '#15803D' },          // brand emerald
        gold: { DEFAULT: '#D97706', deep: '#B45309' },           // warm amber accent (deep = AA text on cream)
        terracotta: { DEFAULT: '#B45309', bright: '#D97706', dark: '#92400E' }, // donation CTAs
        sand: { DEFAULT: '#FAF8F5', 2: '#F2ECE1' },              // cream canvas / sand surface
        line: '#E7E0D4',                                         // warm borders
        ink: { DEFAULT: '#1C1917', 2: '#292524' },
        slate: { warm: '#57534E' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
