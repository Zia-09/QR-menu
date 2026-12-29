/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--brand-color, #C2410C)',
          dark: 'var(--brand-color-dark, #9A3412)',
          light: 'var(--brand-color-light, #FFEDD5)',
        },
        surface: {
          DEFAULT: '#FFFDF9',
          warm: '#FFF8F1',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        urdu: ['"Noto Sans Arabic"', '"Segoe UI"', 'Tahoma', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
