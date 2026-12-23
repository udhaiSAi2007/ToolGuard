import '@fontsource-variable/inter/index.css'
import './styles.css'
import './responsive.css'
export const metadata = {
  title: 'ToolGuard · AI Agent Firewall',
  description: 'Review, understand and control AI agent tool requests.',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="atmosphere" />
        {children}
      </body>
    </html>
  )
}
