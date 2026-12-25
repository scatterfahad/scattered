import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative base works identically on localhost, GitHub Pages (/scatterfahad/), and future .com domains
  base: process.env.VITE_BASE_PATH || './',
});
