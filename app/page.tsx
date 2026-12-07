import Link from 'next/link'

export default function Page() {
  return (
    <main className='mx-auto flex max-w-3xl flex-col gap-6 p-6 py-12'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold'>kits</h1>
        <p className='text-sm text-muted-foreground'>Demos of README decorations served from /api</p>
      </header>
      <ul className='flex flex-col divide-y rounded-lg border'>
        <li>
          <Link href='/badge' className='flex flex-col gap-1 p-4 transition-colors hover:bg-muted/50'>
            <span className='font-medium'>Badge</span>
            <span className='text-sm text-muted-foreground'>Static badges from query parameters</span>
          </Link>
        </li>
        <li>
          <Link href='/card' className='flex flex-col gap-1 p-4 transition-colors hover:bg-muted/50'>
            <span className='font-medium'>Card</span>
            <span className='text-sm text-muted-foreground'>GitHub profile stats card with a live editor</span>
          </Link>
        </li>
      </ul>
    </main>
  )
}
