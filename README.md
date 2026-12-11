# kits

A GitHub profile card you can drop into any README, with a playground to design it.

**[kits.danpoj.site](https://kits.danpoj.site)**

[![torvalds](https://kits.danpoj.site/api/card/github/torvalds)](https://kits.danpoj.site/?user=torvalds)

The card is an SVG rendered on demand from public GitHub data: name and avatar, a stat grid, the contribution graph, a weekly rhythm chart, top languages, and a pixel duck that lives in the footer and grows with the month's contributions.

## Usage

Open the [playground](https://kits.danpoj.site), enter a username, tweak the card, and copy the embed snippet. Or build the URL yourself:

```md
[![my card](https://kits.danpoj.site/api/card/github/<username>?theme=light&stats=stars,prs,streak)](https://kits.danpoj.site/?user=<username>)
```

### Options

All options are query parameters on `/api/card/github/:user`.

| Parameter | Values | Default |
| --- | --- | --- |
| `stats` | Comma-separated stat keys, in order; empty for none | `contributions,stars,commits,prs,issues,longest,joined` |
| `note` | Free text on the right of the header, up to 200 characters | — |
| `theme` | `dark`, `light` | `dark` |
| `font` | `inter`, `geist`, `plex`, `grotesk`, `manrope`, `dm`, `sora`, `newsreader`, `jetbrains`, `pixel` | `inter` |
| `accent`, `bg`, `text`, `border` | Hex (`#` optional) or a named color such as `blue`, `orange` | theme colors |
| `layout` | `stacked` (label above value), `inline` (label left, value right) | `stacked` |
| `cols` | Stat grid columns, `1`–`4` | `3` |
| `width` | Card width in px, `400`–`800` | `520` |
| `format` | `full` (`12,345`), `compact` (`12.3k`) | `full` |
| `langs` | Number of languages, `2`–`10` | `6` |
| `statGrid`, `avatar`, `graph`, `rhythm`, `languages`, `pet` | Show or hide a section | `true` |
| `icons` | Pixel icons beside stat labels | `true` |
| `hideBorder` | Drop the card border | `false` |
| `animate` | Animations | `true` |

Booleans accept `true`/`false` or `1`/`0`. Invalid options return an error card with the reason instead of a broken image.

### Stats

| Key | Shows |
| --- | --- |
| `contributions` | Everything on the contribution graph |
| `stars` | Stars on own public repos |
| `commits` | Commits in the last year |
| `prs` | Pull requests opened, all time |
| `issues` | Issues opened, all time |
| `longest` | Longest streak in the last year |
| `streak` | Current streak, up to today |
| `joined` | Year the account was created |
| `reviews` | Pull request reviews in the last year |
| `forks` | Forks of own public repos |
| `followers` / `following` | Followers / accounts followed |
| `repos` | Public repos owned |
| `gists` | Gists |
| `discussions` | Discussions started |
| `answers` | Discussion answers marked as accepted |
| `orgs` | Public organization memberships |

### The pet

The duck starts each month as an egg and levels up with that month's contributions: **Egg** (0) → **Hatchling** (1) → **Duckling** (10) → **Duck** (30) → **Cool Duck** (60). It stays happy while you're active and falls asleep after a few idle days.

## API

| Route | Returns |
| --- | --- |
| `GET /api/card/github/:user` | The card as `image/svg+xml` |
| `GET /api/card/github/:user/data` | The profile data as JSON, used by the playground to render previews in the browser |
| `GET /api/card/font/:font` | A card font's `@font-face` CSS with the files inlined |

Profiles are cached for a day and served stale for up to a week while they refresh. Errors are cached for five minutes.

## Development

Requires [Bun](https://bun.sh) and a GitHub token: the GraphQL API has no anonymous access. A fine-grained token with no extra permissions is enough for public data.

```sh
cp .env.example .env   # then set GITHUB_TOKEN
bun install
bun dev
```

Open [localhost:3000](http://localhost:3000). In development the card is never cached, so every reload shows the current rendering.

| Script | Does |
| --- | --- |
| `bun dev` | Start the dev server |
| `bun run build` | Production build |
| `bun run lint` | ESLint |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run format` | Prettier |

### Stack

Next.js 16 (App Router, cache components), React 19, [Hono](https://hono.dev) for the API, Zod for query validation, Tailwind CSS 4 and shadcn/ui on Base UI for the playground.

### Layout

```
app/
  page.tsx                  playground at /
  api/[[...route]]/route.ts hands every /api/* request to Hono
server/
  app.ts                    Hono app
  routes/card.ts            card, data and font routes
  lib/github.ts             GitHub REST client
  lib/card/                 schema, GraphQL data, rendering, fonts, icons, pet
components/
  card-playground.tsx       the playground UI
lib/site.ts                 site host used in card credits and embed links
```
