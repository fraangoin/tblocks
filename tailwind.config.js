/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1E1E1E',
        secondary: '#2C2C2C',
        background: '#121212',
        app: '#2C2C2C',
        accent: '#FF6347',
        text: '#E0E0E0',
        border: '#3A3A3A',
        link: '#0066CC',
        'link-hover': '#0052A3',
        'slot-empty': 'rgba(30, 30, 30, 0.5)',
        'slot-highlight': 'rgba(255, 99, 71, 0.1)',
        'sidebar-highlight': 'rgba(255, 0, 0, 0.1)',
        acciones: {
          50: '#ECFEFF',
          100: '#CDFAFF', 
          300: '#67E8F9',
          500: '#0C6380',  // Main
          600: '#0A5770',  // Hover
          700: '#084A5F',  // Pressed
          900: '#164E63',
        },
        elementos: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          300: '#C4B5FD', 
          500: '#6B46C1',  // Main
          600: '#5D3CA8',  // Hover
          700: '#553C9A',  // Pressed
          900: '#3B2864',
        },
        esperas: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          300: '#D1D5DB',
          500: '#4B5563',  // Main
          600: '#374151',  // Hover  
          700: '#1F2937',  // Pressed
          900: '#111827',
        },
        slate: {
          700: '#334155',
          900: '#0F172A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
        arial: ['Arial', 'sans-serif'],
      },
      height: {
        'screen-app': 'calc(100vh - 2*10px - 2*1.5rem)',
        'sidebar': 'calc(100vh - 3*10px - 4*1.5rem)',
      },
    },
  },
  plugins: [],
}