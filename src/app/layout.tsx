import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Seazone 360° — Visualizador de Empreendimentos',
  description: 'Visualizador interativo 360° de empreendimentos imobiliários',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className="font-body bg-ink text-sand min-h-screen">
        {children}
      </body>
    </html>
  )
}
