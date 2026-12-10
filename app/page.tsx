import { CardPlayground } from '@/components/card-playground'

export const metadata = { title: 'GitHub Card · kits' }

export default function Page() {
  return (
    <main className='mx-auto flex max-w-6xl flex-col gap-10 p-6 pt-4 pb-12'>
      <CardPlayground />
    </main>
  )
}
