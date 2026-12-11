**[KITS](https://kits.danpoj.site)** - A GitHub profile card you can drop into any README, with a playground to design it.

[![BM-K](https://kits.danpoj.site/api/card/github/BM-K?graph=false&pet=false&hideBorder=true)](https://kits.danpoj.site/?user=BM-K&graph=false&pet=false&hideBorder=true)

[![poteto](https://kits.danpoj.site/api/card/github/poteto?stats=contributions,stars,commits,issues,joined,reviews,forks,followers,following,repos,gists,discussions,answers,orgs,streak,longest&note=Grok+%40Bot+at+%40SpaceXSI&rhythm=false&theme=light&font=geist&layout=inline&width=560&hideBorder=true)](https://kits.danpoj.site/?user=poteto&stats=contributions,stars,commits,issues,joined,reviews,forks,followers,following,repos,gists,discussions,answers,orgs,streak,longest&note=Grok+%40Bot+at+%40SpaceXSI&rhythm=false&theme=light&font=geist&layout=inline&width=560&hideBorder=true)

The card is an SVG rendered on demand from public GitHub data: name and avatar, a stat grid, the contribution graph, a weekly rhythm chart, top languages, and a pixel duck that lives in the footer and grows with the month's contributions.

## Usage

Open the [playground](https://kits.danpoj.site), enter a username, tweak the card, and copy the embed snippet. Or build the URL yourself:

```md
[![my card](https://kits.danpoj.site/api/card/github/<username>?theme=light&stats=stars,prs,streak)](https://kits.danpoj.site/?user=<username>)
```

### Options

All options are query parameters on `/api/card/github/:user`.

| Parameter                                                   | Values                                                                                           | Default                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `stats`                                                     | Comma-separated stat keys, in order; empty for none                                              | `contributions,stars,commits,prs,issues,longest,joined` |
| `note`                                                      | Free text on the right of the header, up to 200 characters                                       | —                                                       |
| `theme`                                                     | `dark`, `light`                                                                                  | `dark`                                                  |
| `font`                                                      | `inter`, `geist`, `plex`, `grotesk`, `manrope`, `dm`, `sora`, `newsreader`, `jetbrains`, `pixel` | `inter`                                                 |
| `accent`, `bg`, `text`, `border`                            | Hex (`#` optional) or a named color such as `blue`, `orange`                                     | theme colors                                            |
| `layout`                                                    | `stacked` (label above value), `inline` (label left, value right)                                | `stacked`                                               |
| `cols`                                                      | Stat grid columns, `1`–`4`                                                                       | `3`                                                     |
| `width`                                                     | Card width in px, `400`–`800`                                                                    | `520`                                                   |
| `format`                                                    | `full` (`12,345`), `compact` (`12.3k`)                                                           | `full`                                                  |
| `langs`                                                     | Number of languages, `2`–`10`                                                                    | `6`                                                     |
| `statGrid`, `avatar`, `graph`, `rhythm`, `languages`, `pet` | Show or hide a section                                                                           | `true`                                                  |
| `icons`                                                     | Pixel icons beside stat labels                                                                   | `true`                                                  |
| `hideBorder`                                                | Drop the card border                                                                             | `false`                                                 |
| `animate`                                                   | Animations                                                                                       | `true`                                                  |

Booleans accept `true`/`false` or `1`/`0`. Invalid options return an error card with the reason instead of a broken image.

### Stats

| Key                       | Shows                                 |
| ------------------------- | ------------------------------------- |
| `contributions`           | Everything on the contribution graph  |
| `stars`                   | Stars on own public repos             |
| `commits`                 | Commits in the last year              |
| `prs`                     | Pull requests opened, all time        |
| `issues`                  | Issues opened, all time               |
| `longest`                 | Longest streak in the last year       |
| `streak`                  | Current streak, up to today           |
| `joined`                  | Year the account was created          |
| `reviews`                 | Pull request reviews in the last year |
| `forks`                   | Forks of own public repos             |
| `followers` / `following` | Followers / accounts followed         |
| `repos`                   | Public repos owned                    |
| `gists`                   | Gists                                 |
| `discussions`             | Discussions started                   |
| `answers`                 | Discussion answers marked as accepted |
| `orgs`                    | Public organization memberships       |

### The pet

The duck starts each month as an egg and levels up with that month's contributions: **Egg** (0) → **Hatchling** (1) → **Duckling** (10) → **Duck** (30) → **Cool Duck** (60). It stays happy while you're active and falls asleep after a few idle days.

### @_@

Profiles are cached for a day and served stale for up to a week while they refresh. Errors are cached for five minutes.

## License

[MIT](LICENSE)
