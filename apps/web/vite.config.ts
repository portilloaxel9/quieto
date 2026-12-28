import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    // Instalable y sin conexión: la app entera queda en el teléfono y abre sin internet.
    // Compañía y la cuenta necesitan red; todo lo demás (Descansar, Soltar, Ayuda, Mi plan) no.
    VitePWA({
      manifest: false, // usamos public/manifest.webmanifest
      registerType: "autoUpdate",
      injectRegister: "script", // un archivo propio: la CSP no permite scripts en línea
      workbox: {
        // Solo woff2 (todos los navegadores que corren quieto lo leen) y sin la imagen para compartir: precarga más liviana.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
        globIgnores: ["**/og.jpg", "**/conoce/**", "**/borrar-cuenta.html", "**/privacidad.html", "**/conoce.html", "**/respirar-ansiedad.html", "**/no-puedo-dormir.html", "**/soltar-lo-que-pesa.html", "**/me-siento-solo.html", "**/lineas-de-ayuda.html"],
        navigateFallback: "/index.html",
        // Páginas estáticas (como /privacidad) se abren tal cual, no como la app.
        navigateFallbackDenylist: [/^\/privacidad/, /^\/borrar-cuenta/, /^\/conoce/, /^\/respirar-ansiedad/, /^\/no-puedo-dormir/, /^\/soltar-lo-que-pesa/, /^\/me-siento-solo/, /^\/lineas-de-ayuda/, /^\/robots\.txt/, /^\/sitemap\.xml/],
        // El aviso opcional de carta (push) vive en su propio archivo.
        importScripts: ["/push-sw.js"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
