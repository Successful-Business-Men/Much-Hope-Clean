// Tailwind CSS 4 runs as a PostCSS plugin. Only src/styles/site.css imports
// it, so the older CSS-module pages are unaffected.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
