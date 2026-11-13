import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api/* được chuyển sang backend Spring Boot (cổng 8080), nên không vướng CORS khi chạy dev
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' }
  }
})
