/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#5B0A22',
        deep: '#3D0516',
        botanical: '#731430',
        cream: '#FBF2F0',
        beige: '#F3DFDC',
        gold: '#D6B45C',
        champagne: '#F4C9C7',
        ink: '#241A18',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
