import { Geist, Geist_Mono } from 'next/font/google'

import { SiteNav } from '@/components/site-nav'
import { ThemeProvider } from '@/components/theme-provider'
import { cn } from '@/lib/utils'
import './globals.css'

const fontSans = Geist({ subsets: ['latin'], variable: '--font-sans' })

const fontMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang='en'
      suppressHydrationWarning
      className={cn(fontSans.variable, fontMono.variable, 'font-sans text-lg', 'overscroll-none')}
    >
      <body>
        <ThemeProvider>
          <header className='px-5'>
            <SiteNav />
          </header>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
