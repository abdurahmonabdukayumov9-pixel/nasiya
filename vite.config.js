import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Dev rejimida /api so'rovlari backendga (3000-port) yo'naltiriladi
export default defineConfig({ plugins: [react()], server: { port: 5173, proxy: { "/api": "http://localhost:3000" } } });
