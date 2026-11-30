import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api/* được chuyển sang backend Spring Boot (cổng 8080), nên không vướng CORS khi chạy dev.
// Đặt lại Origin = localhost để mở bằng link công khai / IP Wi-Fi vẫn đăng nhập được
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:8080', headers: { origin: 'http://localhost:5173' } } }
  }
})
