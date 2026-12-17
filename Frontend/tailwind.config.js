/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050a14',
          900: '#070f1d',
          850: '#0a1526',
          800: '#0d1a2e',
        },
        card: '#0c1728',
        line: '#1d2c44',
        electric: '#38bdf8',
        teal: '#2dd4bf',
      },
      boxShadow: {
        card: '0 24px 60px -32px rgba(2, 6, 23, 0.95)',
        glow: '0 0 0 1px rgba(56, 189, 248, 0.35), 0 20px 50px -24px rgba(56, 189, 248, 0.55)',
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
