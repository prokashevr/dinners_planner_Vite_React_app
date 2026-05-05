import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: [
                'favicon.svg',
                'icons/apple-touch-icon.png',
                'icons/icon-192.png',
                'icons/icon-512.png',
                'icons/icon-maskable.png',
            ],
            manifest: {
                name: 'Weekly Dinner Planner',
                short_name: 'Dinners',
                description: 'Generate a weekly dinner plan from your recipe library.',
                display: 'standalone',
                start_url: '/',
                scope: '/',
                background_color: '#fdf8f1',
                theme_color: '#fdf8f1',
                orientation: 'portrait',
                icons: [
                    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                    { src: 'icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
                navigateFallback: '/index.html',
            },
        }),
    ],
});
