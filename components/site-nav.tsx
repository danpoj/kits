'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Home' },
  { href: '/badge', label: 'Badge' },
  { href: '/card', label: 'Card' },
]

export function SiteNav() {
  const pathname = usePathname()

  return (
    <nav className='flex items-center gap-1'>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground',
            pathname === link.href && 'bg-muted font-medium text-foreground'
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
