'use client'

import { IconBrandGithub, IconMoon, IconSun } from '@tabler/icons-react'
import Link from 'next/link'
import { useTheme } from 'next-themes'

import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'

export function SiteNav() {
  const { resolvedTheme, setTheme } = useTheme()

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
      <div className='flex items-center gap-1'>
        <Button
          variant='ghost'
          size='icon-sm'
          nativeButton={false}
          render={<a href='https://github.com/danpoj/kits' target='_blank' rel='noreferrer' />}
          aria-label='Source on GitHub'
        >
          <IconBrandGithub />
        </Button>
        <Button
          variant='ghost'
          size='icon-sm'
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label='Toggle theme'
        >
          {/* Both icons render so the server markup matches; CSS picks one by theme. */}
          <IconSun className='hidden dark:block' />
          <IconMoon className='dark:hidden' />
        </Button>
      </div>
    </div>
  )
}
