/* eslint-disable @next/next/no-img-element -- badges are SVGs served by our own API */

/** `path` is appended to /api/badge */
type Demo = { title: string; path: string }

const sections: { title: string; demos: Demo[] }[] = [
  {
    title: 'Static · Basic',
    demos: [
      { title: 'build', path: '?label=build&message=passing&color=brightgreen' },
      { title: 'version', path: '?label=version&message=v1.2.3&color=orange' },
      { title: 'license', path: '?label=license&message=MIT&color=blue' },
      { title: 'coverage', path: '?label=coverage&message=98%25&color=green' },
      { title: 'message only', path: '?message=PRs%20welcome&color=ff69b4' },
    ],
  },
  {
    title: 'Static · flat-square',
    demos: [
      { title: 'build', path: '?label=build&message=failing&color=red&style=flat-square' },
      { title: 'status', path: '?label=status&message=beta&color=yellow&style=flat-square' },
      { title: 'docs', path: '?label=docs&message=latest&color=informational&style=flat-square' },
    ],
  },
  {
    title: 'Static · Colors',
    demos: [
      { title: 'labelColor', path: '?label=next.js&message=16.4&labelColor=000&color=555' },
      { title: 'hex color', path: '?label=hono&message=4.13&labelColor=ff5b11&color=1a1a1a' },
      { title: 'bright background', path: '?label=theme&message=light&color=white' },
      { title: 'named colors', path: '?label=state&message=inactive&color=inactive' },
    ],
  },
  {
    title: 'Static · Unicode',
    demos: [
      {
        title: 'Hangul',
        path: '?label=%EC%83%81%ED%83%9C&message=%EC%A0%95%EC%83%81%20%EC%9A%B4%EC%98%81%20%EC%A4%91&color=yellow',
      },
      { title: 'emoji', path: '?label=stars&message=%E2%AD%90%201.2k&color=blue' },
    ],
  },
  {
    title: 'GitHub · Repository',
    demos: [
      { title: 'stars', path: '/github/stars/honojs/hono' },
      { title: 'forks', path: '/github/forks/honojs/hono' },
      { title: 'license', path: '/github/license/honojs/hono' },
      { title: 'language', path: '/github/language/honojs/hono' },
      { title: 'latest release', path: '/github/release/honojs/hono' },
      { title: 'last commit', path: '/github/last-commit/honojs/hono' },
    ],
  },
  {
    title: 'GitHub · Actions & User',
    demos: [
      { title: 'workflow status', path: '/github/workflow/honojs/hono/ci.yml' },
      { title: 'workflow on a branch', path: '/github/workflow/honojs/hono/ci.yml?branch=main&style=flat-square' },
      { title: 'followers', path: '/github/followers/yusukebe' },
    ],
  },
  {
    title: 'GitHub · Customized',
    demos: [
      { title: 'custom label & color', path: '/github/stars/vercel/next.js?label=%E2%AD%90%20next.js&color=000' },
      { title: 'flat-square', path: '/github/release/vercel/next.js?style=flat-square&labelColor=000' },
    ],
  },
  {
    title: 'Errors',
    demos: [
      { title: 'missing message', path: '?label=build' },
      { title: 'invalid color', path: '?message=hello&color=nope' },
      { title: 'repo not found', path: '/github/stars/honojs/this-repo-does-not-exist' },
    ],
  },
]

export default function Page() {
  return (
    <main className='mx-auto flex max-w-3xl flex-col gap-10 p-6 py-12'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold'>Badge</h1>
        <p className='text-sm text-muted-foreground'>Static and GitHub-powered badges served from /api/badge</p>
      </header>

      {sections.map((section) => (
        <section key={section.title} className='flex flex-col gap-3'>
          <h2 className='text-sm font-medium text-muted-foreground'>{section.title}</h2>
          <ul className='flex flex-col divide-y rounded-lg border'>
            {section.demos.map((demo) => {
              const src = `/api/badge${demo.path}`
              return (
                <li key={demo.path} className='flex flex-col gap-2 p-4'>
                  <div className='flex items-center justify-between gap-4'>
                    <img src={src} alt={demo.title} className='h-5' />
                    <span className='text-xs text-muted-foreground'>{demo.title}</span>
                  </div>
                  <code className='font-mono text-xs break-all text-muted-foreground'>{src}</code>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}
