import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { cacheLife } from 'next/cache'
import { ImageResponse } from 'next/og'

import { BACK, FRONT } from '@/components/logo'

export const alt = 'KITS — a GitHub profile card you can drop into any README'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const TAGLINE = 'A GitHub profile card for any README.'
const URL_TEXT = 'kits.danpoj.site'

/** Geist as TrueType (Google Fonts serves TTF to a client without a user agent), subset to the glyphs drawn here. */
async function loadGeist(family: 'Geist' | 'Geist Mono', weight: number, text: string) {
  'use cache'
  cacheLife('max')
  const params = new URLSearchParams({ family: `${family}:wght@${weight}`, text })
  const css = await (await fetch(`https://fonts.googleapis.com/css2?${params}`)).text()
  const src = css.match(/src:\s*url\((.+?)\)\s*format\('(?:opentype|truetype)'\)/)?.[1]
  if (!src) throw new Error(`no TrueType file for ${family} ${weight}`)
  return (await fetch(src)).arrayBuffer()
}

export default async function Image() {
  const [grid, wordmark, tagline, mono] = await Promise.all([
    readFile(join(process.cwd(), 'public/grid.svg')),
    loadGeist('Geist', 600, 'KITS'),
    loadGeist('Geist', 400, TAGLINE),
    loadGeist('Geist Mono', 400, URL_TEXT),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0a0a0a',
          backgroundImage: `url(data:image/svg+xml;base64,${grid.toString('base64')})`,
          backgroundSize: '100px 100px',
          backgroundPosition: '50px 15px',
        }}
      >
        {/* Fade the grid out toward the edges so the mark sits in a pool of light. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            backgroundImage:
              'radial-gradient(ellipse 60% 70% at 50% 46%, rgba(10,10,10,0) 0%, rgba(10,10,10,0.75) 55%, #0a0a0a 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 75,
            left: 450,
            width: 300,
            height: 300,
            display: 'flex',
            borderRadius: 9999,
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 70%)',
          }}
        />

        <svg width='104' height='104' viewBox='0 0 200 200' fill='none'>
          <path d={BACK} fill='#e5e5e5' />
          <path d={FRONT} fill='#ffffff' />
        </svg>
        <div
          style={{
            marginTop: 28,
            fontFamily: 'Geist',
            fontWeight: 600,
            fontSize: 72,
            letterSpacing: '-0.04em',
            color: '#fafafa',
          }}
        >
          KITS
        </div>
        <div
          style={{
            marginTop: 12,
            fontFamily: 'Geist',
            fontWeight: 400,
            fontSize: 30,
            letterSpacing: '-0.01em',
            color: 'rgba(250,250,250,0.5)',
          }}
        >
          {TAGLINE}
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 48,
            fontFamily: 'Geist Mono',
            fontSize: 20,
            letterSpacing: '0.02em',
            color: 'rgba(250,250,250,0.32)',
          }}
        >
          {URL_TEXT}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Geist', data: wordmark, weight: 600, style: 'normal' },
        { name: 'Geist', data: tagline, weight: 400, style: 'normal' },
        { name: 'Geist Mono', data: mono, weight: 400, style: 'normal' },
      ],
    }
  )
}
