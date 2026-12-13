/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          background: 'var(--app-bg)',
          surface: 'var(--surface-card)',
          muted: 'var(--surface-muted)',
          border: 'var(--border-default)',
          text: 'var(--text-primary)',
          subtle: 'var(--text-muted)',
          accent: 'var(--accent-primary)',
        },
        slate: {
          950: '#020617',
          925: '#070d1f',
        },
        electric: {
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(14, 165, 233, 0.28)',
      },
    },
  },
  plugins: [],
};
