/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#000000',
        surface: '#16181C',
        border: '#2F3336',
        accent: '#1D9BF0',
        'accent-hover': '#1A8CD8',
        'text-primary': '#FFFFFF',
        'text-secondary': '#8B98A5',
        online: '#00BA7C',
        offline: '#536471',
      },
      fontFamily: {
        sans: ['Inter_400Regular', 'System'],
        bold: ['Inter_700Bold', 'System'],
      },
    },
  },
  plugins: [],
};
