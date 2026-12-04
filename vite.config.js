import { defineConfig } from 'vite'
import svgr from "vite-plugin-svgr";
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), svgr()],
  assetsInclude: ['**/*.glb', '**/*.gltf'],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-redux', '@reduxjs/toolkit'],
          'canvas-vendor': ['fabric', 'fabricjs-react'],
          'ui-vendor': ['react-bootstrap', 'bootstrap', 'lucide-react'],
        },
      },
    },
  },
})
