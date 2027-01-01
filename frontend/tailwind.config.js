/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#09291F',
        deep: '#0B3528',
        botanical: '#123F30',
        cream: '#F7F3E8',
        beige: '#E9DFC9',
        gold: '#D6B45C',
        champagne: '#E6CA82',
        ink: '#211F19',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
