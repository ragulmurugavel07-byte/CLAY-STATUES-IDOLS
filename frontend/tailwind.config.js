import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        clay: {
          50: '#fdf8f3',
          100: '#f9ecdf',
          200: '#f1d5bb',
          300: '#e6b78e',
          400: '#da9262',
          500: '#d07545',
          600: '#c25a31',
          700: '#a24227',
          800: '#843625',
          900: '#6d2f22',
          950: '#3b150e',
        },
        earth: {
          50: '#faf7f2',
          100: '#f2ece1',
          200: '#e5d8c3',
          300: '#d3bc9c',
          400: '#c09c74',
          500: '#b08459',
          600: '#9d6c48',
          700: '#82553c',
          800: '#6a4635',
          900: '#573a2d',
          950: '#301e17',
        },
        gold: {
          100: '#fdf3d7',
          200: '#f9e3a9',
          300: '#f4cf75',
          400: '#eeb947',
          500: '#e3a128',
          600: '#c67d1e',
          700: '#a35a1c',
          800: '#86471d',
          900: '#703a1c',
        },
        cream: '#fdfaf4',
      },
      fontFamily: {
        display: ['"Marcellus"', 'serif'],
        body: ['"Nunito Sans"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(109, 47, 34, 0.15)',
        'card-hover': '0 12px 40px -8px rgba(109, 47, 34, 0.28)',
      },
      backgroundImage: {
        'cream-texture':
          'radial-gradient(circle at 20% 30%, rgba(218, 146, 98, 0.06) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(238, 185, 71, 0.07) 0%, transparent 50%)',
      },
    },
  },
  plugins: [],
};
