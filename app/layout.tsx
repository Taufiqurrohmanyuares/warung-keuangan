import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'WarungPOS',
  description: 'Sistem kasir dan pembukuan harian untuk warung dan usaha kecil',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('warungpos_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t)}var a=localStorage.getItem('warungpos_accent');if(a&&a!=='emerald'){document.documentElement.setAttribute('data-accent',a)}}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans bg-bg text-ink antialiased">{children}</body>
    </html>
  )
}