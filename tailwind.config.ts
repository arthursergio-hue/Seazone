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
        bg: 'var(--bg)',
        bg2: 'var(--bg2)',
        bg3: 'var(--bg3)',
        ocean: 'var(--ocean)',
        wave: 'var(--wave)',
        wave2: 'var(--wave2)',
        text: 'var(--text)',
        text2: 'var(--text2)',
        text3: 'var(--text3)',
        coral: 'var(--coral)',
        gold: 'var(--gold)',
        avail: 'var(--avail)',
        border: 'var(--border)',
      },
      fontFamily: {
        sans: ['Asap', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
