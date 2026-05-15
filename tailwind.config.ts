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
          green:      '#1F5C4A',   // deep forest green
          dark:       '#1D1D1B',   // soft charcoal
          muted:      '#6B6459',   // warm muted brown-grey
          terracotta: '#894732',   // warning / do-not-buy
          sand:       '#D8CBB8',   // warm neutral border / hover
          blue:       '#6F8F7B',   // muted sage (neutral accent)
          lightblue:  '#E5EBE7',   // light sage tint
          lightgreen: '#E8EDE8',   // very light forest tint
          cream:      '#F7F4EE',   // warm off-white page background
          card:       '#FBFAF7',   // card surface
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
