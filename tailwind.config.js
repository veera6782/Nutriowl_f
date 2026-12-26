/** @type {import('tailwindcss').Config} */
module.exports = {
  // Hover styles only on devices that can hover, so they don't stick after a tap on phones.
  future: { hoverOnlyWhenSupported: true },
  // Dark theme: html.dark (see src/theme/ThemeContext.jsx and src/styles/dark.css).
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8FAF5',
        'green-primary': '#4CAF50',
        'green-dark': '#2E5E3E'
      },
      borderRadius: {
        '2xl': '24px',
        '3xl': '28px'
      }
    }
  },
  plugins: []
}
