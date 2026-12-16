export default defineNuxtConfig({
  ssr: false,
  devtools: { enabled: false },
  compatibilityDate: '2025-03-01',
  css: ['~/assets/main.scss'],
  runtimeConfig: { public: { apiBase: 'http://127.0.0.1:4000' } },
  app: { head: { title: 'LexiApp | Workspace', link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }], meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }] } }
})
