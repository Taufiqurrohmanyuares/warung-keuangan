/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        income: 'var(--br)',
        expense: 'var(--rd)',
        surface: 'var(--card)',
        primary: {
          DEFAULT: 'var(--br)',
          light: 'var(--so)',
          dark: 'var(--dk)',
        },
        brand: {
          DEFAULT: 'var(--br)',
          dark: 'var(--dk)',
          gold: 'var(--gd)',
        },
        bg: 'var(--bg)',
        card: 'var(--card)',
        ink: 'var(--ink)',
        mu: 'var(--mu)',
        ln: 'var(--ln)',
        br: 'var(--br)',
        dk: 'var(--dk)',
        gd: 'var(--gd)',
        so: 'var(--so)',
        rd: 'var(--rd)',
        rs: 'var(--rs)',
        am: 'var(--am)',
        lavender: 'var(--bg)',
        muted: 'var(--mu)',
        borderc: 'var(--ln)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
    },
  },
  plugins: [],
}