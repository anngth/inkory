import type { Config } from 'tailwindcss';

// Design tokens live in src/index.css (CSS variables + @theme inline).
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
