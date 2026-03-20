import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: '3D Builder — Cinematic Website Generator',
  description: 'Generate scroll-reactive, cinematic websites from a prompt. Powered by AI.',
  keywords: ['website builder', '3D', 'AI', 'cinematic', 'web generator'],
  openGraph: {
    title: '3D Builder',
    description: 'Generate cinematic websites from a prompt',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
