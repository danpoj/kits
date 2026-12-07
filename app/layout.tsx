import { Geist_Mono, Inter } from 'next/font/google'

import { SiteNav } from '@/components/site-nav'
import { ThemeProvider } from '@/components/theme-provider'
import { cn } from '@/lib/utils'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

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
    <html lang='en' suppressHydrationWarning className={cn(fontMono.variable, 'font-sans', inter.variable)}>
      <body>
        <ThemeProvider>
          <header className='border-b'>
            <div className='mx-auto flex max-w-3xl items-center px-6 py-3'>
              <SiteNav />
            </div>
          </header>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
