/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wine: { DEFAULT: '#722F37', dark: '#521f27', light: '#a0414d' },
        gold: { DEFAULT: '#C8A951', dark: '#a88b3d', light: '#d4b96a' },
        cream: { DEFAULT: '#FDF6E3', dark: '#f5ecd0' },
        charcoal: '#2d2d2d',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Lato"', 'system-ui', 'sans-serif'],
        script: ['"Dancing Script"', 'cursive'],
      },
      backgroundImage: {
        'gradient-wine': 'linear-gradient(160deg,rgba(0,0,0,.72) 0%,rgba(114,47,55,.38) 50%,rgba(0,0,0,.78) 100%)',
      },
    },
  },
  plugins: [],
}
