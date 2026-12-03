import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/') ||
            normalized.includes('/node_modules/react-router/') ||
            normalized.includes('/node_modules/react-router-dom/') ||
            normalized.includes('/node_modules/@remix-run/router/') ||
            normalized.includes('/node_modules/react-helmet-async/') ||
            normalized.includes('/node_modules/lucide-react/')
          ) {
            return 'vendor';
          }
          if (
            normalized.includes('/src/api/') ||
            normalized.includes('/src/utils/format.js') ||
            normalized.includes('/src/utils/constants.js') ||
            normalized.includes('/src/components/ui/FormFields.jsx') ||
            normalized.includes('/src/components/ui/Button.jsx') ||
            normalized.includes('/src/components/ui/DataTable.jsx') ||
            normalized.includes('/src/components/ui/States.jsx') ||
            normalized.includes('/src/components/ui/Modal.jsx') ||
            normalized.includes('/src/components/ui/ConfirmDialog.jsx') ||
            normalized.includes('/src/components/ui/SearchableSelect.jsx') ||
            normalized.includes('/src/components/ui/SearchInput.jsx') ||
            normalized.includes('/src/components/ui/ProgressBar.jsx') ||
            normalized.includes('/src/components/ui/Pagination.jsx') ||
            normalized.includes('/src/components/ui/Card.jsx') ||
            normalized.includes('/src/components/ui/Badge.jsx') ||
            normalized.includes('/src/components/ui/StatCard.jsx') ||
            normalized.includes('/src/components/ui/PageHeader.jsx')
          ) {
            return 'shared';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
});
