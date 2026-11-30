/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Apple-Keynote Dark Palette
        keynote: {
          bg: '#0b0b0c',
          sub: '#111113',
          card: '#171719',
          surface: '#1c1c1f',
          border: '#29292d',
          text: '#f5f5f5',
          muted: '#a1a1aa',
          orange: '#ff6b35',
          softOrange: '#ff914d',
          fraud: '#ef4444',
          legit: '#22c55e',
        },
        background: '#0b0b0c',
        surface: {
          DEFAULT: '#111113',
          card: '#171719',
          elevated: '#1c1c1f',
          border: '#29292d',
        },
        accent: {
          DEFAULT: '#ff6b35',
          soft: '#ff914d',
        },
        brand: {
          orange: '#ff6b35',
          softOrange: '#ff914d',
          purple: '#8b5cf6',
          indigo: '#6366f1',
          cyan: '#06b6d4',
          pink: '#ec4899',
        },
        fraud: {
          DEFAULT: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.4)',
        },
        legit: {
          DEFAULT: '#22c55e',
          glow: 'rgba(34, 197, 94, 0.4)',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'monospace'],
      },
      boxShadow: {
        'keynote': '0 10px 30px -10px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
        'keynote-orange': '0 0 25px -5px rgba(255, 107, 53, 0.4)',
        'keynote-card': '0 4px 20px -2px rgba(0, 0, 0, 0.6)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      }
    },
  },
  plugins: [],
}
