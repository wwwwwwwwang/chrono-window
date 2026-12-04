import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 配置 Vite 插件：React 与 Tailwind CSS v4
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
