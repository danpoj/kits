'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'

/** Tools listed on the right of the header. Add new ones here. */
const links = [{ href: '/card', label: 'Card' }]

export function SiteNav() {
  const pathname = usePathname()

  return (
    <div className='flex h-12 items-center justify-between gap-6'>
      <div className='flex items-center gap-2.5'>
        <a href='https://github.com/danpoj' target='_blank' rel='noreferrer' aria-label='danpoj on GitHub'>
          <Logo className='size-[18px]' />
        </a>
        <span aria-hidden className='text-lg font-light text-muted-foreground/60'>
          /
        </span>
        <Link href='/' className='text-[15px] font-semibold tracking-tight'>
          KITS
        </Link>
      </div>
      <nav className='flex items-center gap-6'>
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'text-sm text-muted-foreground transition-colors hover:text-foreground',
                active && 'text-foreground'
              )}
            >
              {link.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
