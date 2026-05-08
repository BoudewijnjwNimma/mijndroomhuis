import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          green:      '#388A6B',
          dark:       '#30342D',
          muted:      '#555C51',
          terracotta: '#894732',
          sand:       '#E7DDD9',
          blue:       '#3A768B',
          lightblue:  '#DDE4E8',
          lightgreen: '#E3EBE0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
