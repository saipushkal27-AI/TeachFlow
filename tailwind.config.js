/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#087B61',
          dark: '#075C49',
          light: '#0A9677',
          mint: '#E8F6EF',
          soft: '#F0F9F5',
        },
        navy: {
          DEFAULT: '#0F172A',
          muted: '#1E293B',
          light: '#334155',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          bg: '#F6F8FC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 10px -2px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.03)',
        'card': '0 4px 20px -2px rgba(8, 123, 97, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
        'elevated': '0 12px 30px -4px rgba(8, 123, 97, 0.12), 0 4px 12px -2px rgba(0, 0, 0, 0.06)',
      }
    },
  },
  plugins: [],
}
