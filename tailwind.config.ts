import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#14130f',
        surface: '#1d1b16',
        surface2: '#2a251d',
        line: '#39332767',
        gold: '#e0a63a',
        rust: '#c1666b',
        sage: '#7f9c81',
        teal: '#4c8c86',
        violet: '#9a86c9',
        cream: '#f3ede0',
        muted: '#a89e8c',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'serif'],
        sans: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(18px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.35)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        rise: 'rise 0.6s cubic-bezier(0.16,1,0.3,1) both',
        pop: 'pop 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
      },
    },
  },
  plugins: [],
};

export default config;
