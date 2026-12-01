/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        lavender: {
          50: '#FAF8FF',
          100: '#F3EEFF',
          200: '#E9DFFF',
          300: '#D8C4FF',
          400: '#B894FF',
          500: '#935EFF',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
      },
      boxShadow: {
        'glass-light':
          '0 16px 40px -16px rgba(109, 40, 217, 0.12), 0 4px 14px -4px rgba(15, 23, 42, 0.04)',
        'glass-hover':
          '0 22px 48px -16px rgba(124, 58, 237, 0.18), 0 6px 18px -4px rgba(15, 23, 42, 0.05)',
        'purple-btn':
          '0 10px 26px -6px rgba(124, 58, 237, 0.42), 0 4px 10px -2px rgba(109, 40, 217, 0.2)',
      },
    },
  },
  plugins: [],
};
