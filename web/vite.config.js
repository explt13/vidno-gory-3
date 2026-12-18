import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// в разработке /api проксируется на локальный backend,
// в Docker то же самое делает nginx (см. nginx.conf)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': process.env.API_URL || 'http://localhost:3000',
    },
  },
});
