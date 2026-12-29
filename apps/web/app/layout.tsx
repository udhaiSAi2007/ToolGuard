import '@fontsource-variable/inter/index.css'
import './styles.css'
import './responsive.css'
import './mobile.css'
import { Pwa } from '../Pwa'
export const viewport = {
  themeColor: '#0b1011',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}
export const metadata = {
  appleWebApp: { capable: true, title: 'ToolGuard' },
  icons: { apple: '/pwa/apple-180.png' },
  title: 'ToolGuard · AI Agent Firewall',
  description: 'Review, understand and control AI agent tool requests.',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="atmosphere" />
        <Pwa>{children}</Pwa>
      </body>
    </html>
  )
}
