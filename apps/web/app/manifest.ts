import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    scope: '/',
    name: 'ToolGuard',
    short_name: 'ToolGuard',
    description: 'Review agent actions, approve requests and chat with your AI.',
    start_url: '/desk',
    display: 'standalone',
    theme_color: '#0b1011',
    background_color: '#0b1011',
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'AI Chat', url: '/desk#AI%20Chat' },
      { name: 'Approval Queue', url: '/desk#Approval%20Queue' },
    ],
  }
}
