/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#090D14',
        surface: '#111722',
        surfaceLight: '#182030',
        borderMuted: '#222E42',
        cyanPrimary: '#06B6D4',
        cyanHover: '#0891B2',
        tealAccent: '#14B8A6',
        successGreen: '#10B981',
        warningAmber: '#F59E0B',
        criticalRed: '#EF4444',
      }
    },
  },
  plugins: [],
}
