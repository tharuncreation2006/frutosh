/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090b',
        charcoal: '#141418',
        gold: {
          DEFAULT: '#d4af37',
          light: '#f6e27a',
          warm: '#f5c518',
          dark: '#9e7f1b',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Playfair Display', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
