import { CardPlayground } from '@/components/card-playground'

export const metadata = { title: 'GitHub Card · kits' }

export default function Page() {
  return (
    <main className='mx-auto flex max-w-6xl flex-col gap-10 p-2 pt-1 pb-6 sm:p-6 sm:pt-4 sm:pb-12'>
      <CardPlayground />
    </main>
  )
}
