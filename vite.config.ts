import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// GitHub Pages 하위 경로 배포를 위해 상대 경로 사용 (HashRouter와 함께)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
