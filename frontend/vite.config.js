import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The proxy lets you use relative paths like /api/auth/login in the app.
// In Docker/Kubernetes the NGINX ingress takes over this routing role.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/api/products': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
      '/api/cart': {
        target: 'http://localhost:3003',
        changeOrigin: true,
      },
      '/api/orders': {
        target: 'http://localhost:3003',
        changeOrigin: true,
      },
    },
  },
})
