import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Em desenvolvimento, o Vite repassa /api para a API (no docker-compose ela fica na porta 3001).
// Em produção quem faz esse repasse é o nginx (ver nginx.conf).
const ENDERECO_DA_API = process.env.VITE_ENDERECO_DA_API ?? "http://localhost:3001";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { "/api": { target: ENDERECO_DA_API, changeOrigin: true } },
  },
  preview: {
    port: 4173,
    proxy: { "/api": { target: ENDERECO_DA_API, changeOrigin: true } },
  },
});
