import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'panel-bg': '#0e0e1a',
        'panel-surface': '#161626',
        'panel-border': '#22223a',
        'panel-hover': '#1e1e35',
        'panel-accent': '#e09156',
        'panel-accent-blue': '#5b82f5',
        'panel-text': '#c9c9d7',
        'panel-muted': '#5e5e78',
        'module-bg': '#141428',
        'module-header': '#1a1a38',
        'module-border': '#282848',
      },
    },
  },
  plugins: [],
} satisfies Config;
