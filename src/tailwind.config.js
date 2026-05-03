/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        winblue: {
          DEFAULT: '#FF3300', // Harsh brutalist red/orange
          light: '#FF5522',
          glow: 'rgba(255,51,0,0.5)',
        },
        surface: {
          DEFAULT: '#F4F4F0', // Off-white brutalist paper
          deep: '#E5E5E5',    // Light gray background
          card: '#FFFFFF',    // Pure white cards
        },
        border: {
          subtle: '#000000', // Hard black borders
          dim: 'rgba(0,0,0,0.2)',
        },
      },
      fontFamily: {
        sans: ['Oswald', 'sans-serif'],
        body: ['Outfit', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
      },
      backgroundImage: {
        'win-gradient': 'none',
      },
      animation: {
        'pulse-slow': 'pulse 2s steps(2, end) infinite', // Stiff animation
      },
      boxShadow: {
        'brutal': '4px 4px 0px 0px rgba(0,0,0,1)',
        'brutal-hover': '2px 2px 0px 0px rgba(0,0,0,1)',
      },
      safelist: [
        'opacity-0',
        'opacity-100',
        'translate-x-0',
        '-translate-x-full',
      ],
    },
  },
  plugins: [],
}
