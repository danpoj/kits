import { cn } from '@/lib/utils'

/**
 * The kits mark: a 12×12 pixel-art leaf on its stem, midrib half-tone, drawn the same way as the card's stat icons.
 * `#` is a solid pixel, `+` a half-opacity pixel and `.` empty; one string per row.
 * app/icon.svg is the same grid, so redraw both together.
 */
// prettier-ignore
const LOGO = [
  '...........#',
  '......#####.',
  '.....####+#.',
  '....####+##.',
  '....###+###.',
  '....##+####.',
  '....#+####..',
  '....#####...',
  '...#........',
  '..#.........',
  '.#..........',
  '#...........',
] as const

export function Logo({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <svg
      viewBox='0 0 12 12'
      fill='currentColor'
      shapeRendering='crispEdges'
      aria-hidden
      className={cn('size-5', className)}
      {...props}
    >
      {LOGO.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fillOpacity={c === '+' ? 0.45 : undefined} />
          )
        )
      )}
    </svg>
  )
}
