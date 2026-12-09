import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 使用相对路径，产物在根路径（Netlify/Vercel）和子路径（GitHub Pages）下都能正常加载
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
})
