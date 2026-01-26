import type { MetadataRoute } from 'next'
 
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Asistencia Seguridad',
    short_name: 'Asistencia',
    description: 'Sistema de asistencia rápido y eficiente.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1a1d2d',
    theme_color: '#22c55e',
    icons: [
      {
        src: '/web-app-manifest-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/web-app-manifest-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
