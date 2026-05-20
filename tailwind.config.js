/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        engine: {
          bg: '#05070c',
          panel: '#0b111c',
          card: '#101827',
          border: '#1f2a3d',
          muted: '#8ea0b8',
          green: '#22c55e',
          red: '#ef4444',
          amber: '#f59e0b',
          blue: '#38bdf8'
        }
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(56, 189, 248, 0.16), 0 24px 80px rgba(0, 0, 0, 0.38)'
      }
    }
  },
  plugins: []
};
