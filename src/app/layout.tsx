import type { Metadata, Viewport } from 'next'
import '../style.css'

export const viewport: Viewport = { themeColor: '#10100f' }
export const metadata: Metadata = {
  title: 'Biggie vs Tupac — Who you got?',
  icons: {
    icon: [32, 192, 512].map(size => ({ url: '/vs-' + size + '.png', sizes: size + 'x' + size })),
    apple: '/vs-180.png',
  },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const photos = process.env.NODE_ENV === 'development' && process.env.LOCAL_PORTRAITS
  return <html lang="en"><body>
    {photos && <style>{`:root{--biggie:url(${photos}/biggie.jpg);--tupac:url(${photos}/tupac.jpg)}`}</style>}
    {children}
  </body></html>
}
