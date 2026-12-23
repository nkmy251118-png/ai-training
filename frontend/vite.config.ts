import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vite（開発サーバーとビルド）の設定
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 5173 番が使われているときは、別の番号に変えずにエラーで止める（開く URL を固定するため）
    strictPort: true,
    // /api へのアクセスをバックエンド（Spring Boot）に転送する。
    // ブラウザからは同じアドレスに見えるので、CORS の設定がいらない。
    // バックエンドは 127.0.0.1 だけで待ち受けるため、localhost ではなく 127.0.0.1 と書く
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
})
