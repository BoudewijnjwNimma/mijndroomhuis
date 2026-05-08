import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Mijndroomhuis – Koopadvies Spaanse vakantiewoningen',
  description:
    'Krijg binnen 30 seconden juridisch-financieel koopadvies voor Spaanse vakantiewoningen voor short-term rental.',
  openGraph: {
    title: 'Mijndroomhuis',
    description: 'Koopadvies voor Spaanse vakantiewoningen binnen 30 seconden',
    locale: 'nl_NL',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="nl">
      <body className="min-h-screen bg-brand-lightgreen">{children}</body>
    </html>
  )
}
