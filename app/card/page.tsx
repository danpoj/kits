import { CardPlayground } from '@/components/card-playground'

export const metadata = { title: 'GitHub Card · kits' }

export default function Page() {
  return (
    <main className='mx-auto flex max-w-6xl flex-col gap-10 p-6 py-12'>
      <header className='grid gap-6 md:grid-cols-2 md:items-end'>
        <div className='flex flex-col gap-3'>
          <span className='font-mono text-xs tracking-widest text-muted-foreground uppercase'>Kits / Card</span>
          <h1 className='text-3xl font-semibold tracking-tight'>GitHub profile card</h1>
        </div>
        <p className='text-sm text-muted-foreground md:text-right'>
          An SVG card for READMEs, rendered from live GitHub data.
          <br />
          <code className='font-mono text-xs text-foreground'>GET /api/card/github/:user</code>
        </p>
      </header>
      <CardPlayground />
    </main>
  )
}
