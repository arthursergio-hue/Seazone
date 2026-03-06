import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0B1926',
        ink2: '#0F2030',
        ink3: '#162840',
        ocean: '#0D5F80',
        wave: '#15A0CC',
        wave2: '#1EC8F5',
        sand: '#F0E6D0',
        coral: '#E05C3A',
        gold: '#C8963C',
        mint: '#27B67A',
        avail: '#27B67A',
        reserv: '#C8963C',
        sold: '#E05C3A',
      },
      fontFamily: {
        display: ['Cormorant Garamond', 'serif'],
        body: ['Outfit', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
