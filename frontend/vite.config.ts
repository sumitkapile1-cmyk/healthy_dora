import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // वेबसाइटवरून /api ला आलेल्या विनंत्या आपल्या बॅकएंडकडे पाठवतो
    proxy: { '/api': 'http://localhost:5000' },
  },
});