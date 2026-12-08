# Minimal UI references for `template/shortdrama`

Checked 2026-12-08. Scope is this fork only (`jmwasky-creative/maccms10`), theme `template/shortdrama`.

This note is about layout, type, color, spacing, cards, and the chrome of home / list / detail. It is a research brief for a later CSS pass. It does not change the theme.

The player stays. Playback still goes through `{$player_data}{$player_js}` in `html/vod/play.html` and `html/vod/player.html`, inside `.sd-stage` / `.MacPlayer`. Nothing below is a player engine, a player skin pack, or a reason to swap DPlayer, Video.js, or the MacCMS player shell.

There is no docs index in this branch. Design-side companion: `docs/theme-design-guide.md`. That guide's Twig starter tokens (`--st-*`) belong to `template/starter`. `shortdrama` is a classic ThinkPHP theme (`info.ini` has `parent = default`). Its tokens are the `--sd-*` variables in `template/shortdrama/skin/sd.css`.

## Executive recommendation

Keep the phone shell and restyle it toward 简约大气: near-black canvas, warm off-white type, one quiet accent, poster-first rails, and a full-bleed hero. The information architecture is already the right one for a short-drama phone site (sticky top, category chips, horizontal poster rails, 3-column catalog, bottom tab, episode grid, detail with a play button). The current paint is what feels busy: hot pink `#ff4d6a` plus gold `#ffb020`, filled chips, a boxed gradient hero, and an 18px title.

Do that as a token and class pass in `skin/sd.css`, then one markup change to the hero on the home and detail templates. A later pass can stop after the CSS and still look calmer. The hero change is the piece that makes the page feel atmospheric rather than like a settings card.

No surveyed project is a drop-in stylesheet for this theme. The two best visual references are MIT and still SPAs (Nuxt Movies, Seerr). Copy their proportions and restraint into the existing `--sd-*` variables. Do not vendor their Vue/React trees, do not add Tailwind or UnoCSS, and do not load DM Sans or any other remote font. The theme guide already rules out external font CDNs; the system CJK stack in `sd.css` stays.

Chinese short-drama UniApp templates match the tab map (剧场 / 追剧 / 我的) and show the loud orange-on-black tab this theme should move away from. They publish no license file. Use them as a look-at-the-chrome reference only.

## Where the theme stands

`skin/sd.css` is the whole phone chrome (about 280 lines). Home is `html/index/index.html`. Catalog is `html/vod/sd_catalog.html` (used by type and show). Detail is `html/vod/detail.html`. Cards are `html/public/sd_card.html`. Inherited member pages are squeezed into the same 480px column by `skin/sd-frame.css`.

| Token today | Value | What it does on screen |
|---|---|---|
| `--sd-bg` | `#07080d` | Page inside the phone column |
| `--sd-card` | `#1a1d27` | Chips, search, menus, paging |
| `--sd-fg` / `--sd-muted` | `#f5f6f8` / `#9aa1b2` | Text |
| `--sd-accent` | `#ff4d6a` | Play button, active chip, active episode, comment submit |
| `--sd-accent-2` | `#ffb020` | Uppercase kicker on the hero |
| `--sd-radius` | `14px` | Hero, menus |
| `--sd-max` | `480px` | Phone column. Keep. |

Rails are 112px wide, posters are 2:3 with a 12px radius, the catalog is 3 columns, the hero is a two-column card (118px poster + text) on a pink-to-ink gradient. That is a compact app card, not a still that fills the width.

## Shortlist

Ranked for fit to a server-rendered, phone-first, 简约大气 drama catalog. "Reusable" means patterns to redraw in `sd.css`. It does not mean copying source.

| Rank | Project | License | Stack | Why it is here | Risk |
|---|---|---|---|---|---|
| 1 | [Nuxt Movies](https://github.com/nuxt/movies) | MIT | Nuxt, Vue, UnoCSS, TypeScript | Quiet dark cinema page | SPA. Remote fonts. |
| 2 | [Seerr](https://github.com/seerr-team/seerr) | MIT | Next.js, React, Tailwind | Dark poster wall and detail type | SPA. Desktop-first hover. |
| 3 | [Streamyfin](https://github.com/streamyfin/streamyfin) | MPL-2.0 | Expo, React Native, NativeWind | Phone and TV media chrome | Native app. Own player. |
| 4 | [Jellyfin Vue](https://github.com/jellyfin/jellyfin-vue) | GPL-3.0 | Vue 3 | Cleaner library client | Copyleft. Experimental. |
| 5 | [PeerTube](https://github.com/Chocobozzz/PeerTube) | AGPL-3.0 | TypeScript, Sass variables | Calm theme system | Wrong layout. Copyleft. |
| 6 | [MediaCMS](https://github.com/mediacms-io/mediacms) | AGPL-3.0 | Django templates + React | Full video CMS, light and dark | Portal thumbs, not posters. |
| 7 | Playlet, FastShort | No license file | UniApp / Vue | Short-drama tab map | Do not copy source. Loud accent. |
| 8 | [HyperUI](https://github.com/markmead/hyperui) | MIT | HTML + Tailwind v4 | Copy-paste HTML patterns | Generic. Needs Tailwind. |

### 1. Nuxt Movies

- Repo: https://github.com/nuxt/movies
- Demo: https://movies.nuxt.space
- License: MIT
- Stack: Nuxt, Vue 3, UnoCSS, TypeScript, TMDB for metadata

Visual character: this is the 简约大气 web reference. `app.vue` sets the page to `#111` with white text and `color-scheme: dark`. `unocss.config.ts` uses a single primary, `#40c1ad`, and keeps chrome quiet: links sit at 50% opacity until hover, tabs are uppercase with wide tracking and 20% opacity until active, borders are `gray-400` at 20%. The official template is a TMDB browser with view transitions between poster and title. The page lets the still and the title carry the design.

Reusable here: the canvas color, the single accent used rarely, low-contrast chrome, hairline borders, large title on a dark field, horizontal poster rails. The teal itself is a demo product color. For drama, swap it for the warm metal in the token section below.

Leave behind: the Nuxt app, view transitions, UnoCSS, and `presetWebFonts` (DM Sans, DM Serif Display, DM Mono are loaded remotely).

### 2. Seerr

- Repo: https://github.com/seerr-team/seerr (successor of Overseerr and Jellyseerr)
- Site: https://seerr.dev
- License: MIT
- Stack: Next.js, React, TypeScript, Tailwind

Visual character: the best open dark media-discovery chrome. `src/styles/globals.css` puts the body on Tailwind `bg-gray-900` (`#111827`). The sidebar fades from `#1f2937` to `#131928`. Titles are bold gray-300 at `text-xl` / `sm:text-2xl`; overviews are gray-400 at `text-sm` / `sm:text-base`; the tagline is italic gray-400. Posters are 2:3, `w-32` (128px) on a phone, `rounded` then `md:rounded-lg`, with a soft shadow. Vertical card grids use `minmax(9.375rem, 1fr)` and `gap-4`. Section rhythm is `mt-6` / `mb-10`. Motion is `duration-150` and `duration-300`. Accent actions are indigo (`indigo-500` / `indigo-600`). Detail is a full-bleed backdrop (`.media-page`) with the poster and a large title over it.

Reusable here: poster radius and shadow, section title scale, muted overview, backdrop detail header, 150ms color fades, hiding scrollbars on rails (`.hide-scrollbar`). Map those ideas onto `.sd-poster`, `.sd-h`, `.sd-blurb`, `.sd-hero`.

Leave behind: the React tree, hover `scale-105` (it fights a touch UI), indigo as the drama accent, and the request-management screens.

### 3. Streamyfin

- Repo: https://github.com/streamyfin/streamyfin
- Site: https://streamyfin.app/
- License: MPL-2.0
- Stack: Expo, React Native, NativeWind, Jellyfin SDK

Visual character: a current phone-and-TV client for a media library. Home is poster rails and a dark tab shell, which is the same skeleton as `shortdrama`, drawn with more air and less chrome than a promo short-drama app. MPL-2.0 is file-level copyleft: modified MPL files stay MPL. That only matters if someone vendors the source. This pass should not.

Reusable here: phone density — a small set of rails, a quiet tab bar, posters larger than the surrounding labels. Look at screenshots. Do not port components.

Leave behind: the app itself, and its player. Streamyfin plays through MPV. `shortdrama` keeps `.MacPlayer`.

### 4. Jellyfin Vue

- Repo: https://github.com/jellyfin/jellyfin-vue
- Docs: https://jellyfin.org/docs/general/clients/jellyfin-vue/
- License: GPL-3.0
- Stack: Vue 3

Visual character: an experimental alternative to the main Jellyfin web client. It is the cleaner of the two library UIs: fewer panels, poster grids, a detail page, an episode list. The production client, [jellyfin-web](https://github.com/jellyfin/jellyfin-web) (GPL-2.0), is the one most people have used and it is denser. Vue is the one worth looking at for restraint. The project states it is not a replacement for jellyfin-web and has no stable release; builds track `master`.

Reusable here: the idea of a library grid and an episode list that stay visually secondary to the poster. GPL-3.0 means vendoring the client would pull this theme under GPL-3.0. Redraw the pattern. Do not copy the source.

### 5. PeerTube

- Repo: https://github.com/Chocobozzz/PeerTube
- Site: https://joinpeertube.org
- License: AGPL-3.0 (confirmed from the repo `LICENSE`)
- Stack: TypeScript client, Sass

Visual character: v7 (December 2024) replaced the old black-and-orange default with a calmer light/beige theme and a dark/brown theme, and moved theming onto CSS variables (`client/src/sass`, documented for plugins as overrides of `--bg`, `--fg`, `--primary`, and an `--is-dark` flag). That is the right engineering lesson and a useful "calm over loud accent" lesson. The layout is a 16:9 community video site with a sidebar. It is not a portrait short-drama phone column, so it ranks below the poster-wall references.

Reusable here: theme by overriding a short variable list; keep one accent; let a later skin be a variable override on top of `sd.css`. AGPL-3.0 applies if the PeerTube client is incorporated. Do not copy its Sass. Write new variables in `sd.css`.

### 6. MediaCMS

- Repo: https://github.com/mediacms-io/mediacms
- Demo: https://demo.mediacms.io
- License: AGPL-3.0
- Stack: Django templates plus a React layer loaded by those templates

Visual character: an actual open video CMS, with home, listing, detail, search, light and dark. The front end is page templates plus per-page CSS, which is structurally close to MacCMS. The look is a competent portal: 16:9 thumbs, category lists, a functional header. It reads as a media library, not as a premium drama phone app.

Reusable here: confirmation that a CMS theme should stay server-rendered HTML plus a page stylesheet. The React pieces are islands inside Django templates, the same split `shortdrama` already has (ThinkPHP HTML + `sd.css` + small page scripts).

Leave behind: the portal layout, the AGPL codebase, and its video.js player.

### 7. Playlet and FastShort

These are the open short-drama app shells. They rank low for 简约大气 and high as a check on information architecture.

**Playlet (宫悦短剧)** — https://github.com/gaojianghua/Playlet — UniApp (Vue). No `LICENSE` file in the repository root as of this check. Treat it as all rights reserved. Tabs in `pages.json`: 影院, 追剧, 推荐, 我的. Tab bar background `#111`, inactive `#888888`, selected `#EE7623`. Page chrome is light (`#F8F8F8`). That orange selected tab is the commercial short-drama accent: one loud color on every tab stop.

**FastShort** — https://github.com/romejiang/fastshort — Vue / UniApp monorepo, H5 demo at https://h5.fastshort.top. No `LICENSE` file in the repository root. The README describes a full ReelShort-style product (vertical feed, accounts, payments, its own player). Look at the public H5 chrome if it is up. Do not clone the repo into this tree, and do not take its player.

Reusable here: the page list `shortdrama` already covers (home rails, catalog, detail, follow, profile, search). Confirmation that a filled, saturated tab accent is what makes these apps feel promotional. `shortdrama` should keep the five-tab shell and drop the saturated fill.

### 8. HyperUI

- Repo: https://github.com/markmead/hyperui
- Site: https://hyperui.dev
- License: MIT
- Stack: static HTML using Tailwind CSS v4

Visual character: a general marketing and application kit (buttons, page headers, empty states, tabs, pagination, a Media group). It is clean and accessible. It is not cinematic. It is the only shortlist item whose unit of reuse is HTML rather than a component framework.

Reusable here: empty-state and page-header spacing, if a later pass needs them. Translate the spacing into `sd.css` rules. Installing Tailwind v4 into this theme to paste HyperUI markup is a larger change than the restyle itself, and the utilities would not match the `--sd-*` set.

## Style tokens to aim for

These values are a distillation for `shortdrama`, written as a drop-in replacement for the `:root` block in `skin/sd.css`. They are not copied from one project.

- Canvas from Nuxt Movies (`#111`) and Seerr (`#111827`), shifted slightly warm so posters separate from the page.
- Type scale from Seerr's detail header (title around 24–32px, overview 14–16px muted) brought down to a 480px column.
- One accent. Nuxt's teal and Seerr's indigo are product colors. Playlet's `#EE7623` and the current `#ff4d6a` / `#ffb020` pair are promo colors. A warm metal used only on the play button reads quieter and more expensive on a dark phone page.
- Hairline borders from Nuxt's `gray-400/20` and the existing `--sd-line`.
- Motion from Seerr's 150ms, with hover-scale removed for touch.

```css
:root {
  --sd-bg: #101114;
  --sd-sheet: #17181d;
  --sd-card: #1c1d24;
  --sd-fg: #f3f1ec;
  --sd-muted: #9b978f;
  --sd-line: rgba(243, 241, 236, 0.10);
  --sd-accent: #d7c4a3;
  --sd-accent-ink: #1a140c;
  --sd-danger: #e35d6a;
  --sd-max: 480px;
  --sd-tab: 58px;
  --sd-radius: 12px;
  --sd-radius-sm: 8px;
  --sd-gap: 28px;
  --sd-pad: 16px;
  --sd-ease: 180ms ease;
  color-scheme: dark;
}
```

### Color

| Role | Target | Use |
|---|---|---|
| Page | `--sd-bg` `#101114` | `.sd-app` only. The player stage stays `#000`. |
| Raised surface | `--sd-sheet` / `--sd-card` | Sheets, inputs, menus. Rails and chips do not each need a filled card. |
| Text | `#f3f1ec` / `#9b978f` | Warm paper and warm gray. Cool blue-gray (`#9aa1b2`) is what makes the current UI feel like a dashboard. |
| Line | 10% warm white | Dividers and ghost buttons. |
| Accent | `#d7c4a3` with ink `#1a140c` | The play button and the selected episode. Text on the accent is ink, because the metal is light. |
| Danger | `#e35d6a` | Form errors only. Split this off the brand color so a mistake is not the same pink as "Play". |
| Second accent | remove `--sd-accent-2` | The gold kicker goes away. Section labels use `--sd-muted`. |

Active chips and the active tab use full `--sd-fg` and a hairline. They do not fill with the accent. One filled control per screen is the play button.

### Type

Keep the stack already in `sd.css`:

`-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft JhengHei", sans-serif`

| Style | Size / weight / line-height | Where |
|---|---|---|
| Hero / detail title | 26px / 600 / 1.2 | `.sd-hero h2`, and the new full-bleed title |
| Section title | 15px / 600 / 1.3, tracking `0.01em` | `.sd-h h2` |
| Card title | 13px / 500 / 1.35, 2-line clamp | `.sd-card h3` (already close) |
| Body / blurb | 15px / 400 / 1.6 | `.sd-blurb` |
| Meta, tab, badge | 12px / 500 | `.sd-muted`, `.sd-tab`, `.sd-badge` |
| Kicker | 12px / 500, muted, no uppercase, no gold | `.sd-kicker` |

### Radius, space, motion

- Poster radius 12px. Sheet top radius 16px. Episode cells and badges use `--sd-radius-sm` (8px). Ghost and icon buttons stay pills.
- Page padding 16px. Space between a section head and the next head: 28px (`--sd-gap`). Rail gap 12px. Poster width on a rail: 120px (up from 112px) so the title has a wider measure. Catalog stays 3 columns; gap `12px 10px`.
- Poster shadow: `0 8px 24px rgba(0, 0, 0, 0.28)`. No border on the poster.
- Transitions: color, background, opacity, 180ms ease. Pressed state on touch: opacity 0.86. No scale-up.
- `@media (prefers-reduced-motion: reduce)` sets the duration to 0ms.

### Hero

The boxed `.sd-hero` (grid, 118px poster, gradient card, gold kicker) is the main thing working against 简约大气. On home and detail, make the latest title a full-bleed 2:3 (or a 16:9 still if `vod_pic_slide` is present) with a bottom scrim:

`linear-gradient(180deg, rgba(16,17,20,0) 40%, rgba(16,17,20,0.92) 100%)`

Title, one line of blurb, and the play button sit in the scrim. The same MacCMS fields (`vod_name`, `vod_blurb`, `vod_pic`, `mac_url_vod_play`) stay. Category chips move below the hero, drawn as hairline pills.

## What to change, and what to leave alone

A later theme PR, in this order. Stop after step 1 if the schedule is tight; the page will already be quieter.

1. **`template/shortdrama/skin/sd.css`** — replace the `:root` block with the tokens above. Restyle `.sd-chip`, `.sd-h`, `.sd-kicker`, `.sd-btn`, `.sd-btn-ghost`, `.sd-tab a.is-on`, `.sd-eps`, `.sd-badge`, `.sd-blurb`, `.sd-user-card`. Point `.sd-btn` color at `--sd-accent-ink`. Delete the gold kicker treatment.
2. **`template/shortdrama/skin/sd-frame.css`** — the inherited member pages hardcode `background: #07080d`. Point that at the same `#101114` so VIP / orders / history match the column. Leave the layout overrides (hide desktop header, 480px cap) as they are.
3. **`html/index/index.html` and `html/vod/detail.html`** — replace the boxed `.sd-hero` with the full-bleed figure. Keep the existing tags and the favorite button on detail.
4. **Optional token retint, same CSS file** — `.sd-dock` text and the idle dock buttons can use `--sd-fg`, `--sd-muted`, and a 14% white fill. Selected dock state can use the metal accent. Do not move, resize, or rebuild the dock.

Leave these alone:

| Path | Why it stays |
|---|---|
| `html/vod/play.html`, `html/vod/player.html` | Player mount. `{$player_data}{$player_js}` and the inline player document stay. |
| `.sd-stage .MacPlayer`, `.sd-stage iframe`, `.sd-stage video` in `sd.css` | Absolute fill of the existing player. Geometry stays. |
| `asset/js/vod-play-*.js`, `asset/css/vod-play-fullscreen.css` | Playback, progress, fullscreen, failover. |
| `asset/js/sd.js` and the other page scripts | Behavior, not paint. |
| `html/public/sd_tab.html`, `sd_top.html`, `sd_card.html` | Structure is already right. Card title clamp is CSS. |
| `html/vod/sd_catalog.html` | 3-column grid and chips. CSS restyles them. |
| Inherited `asset/css/public-head-early.css` and the default-theme pile | Inherited member chrome. `sd-frame.css` only constrains it. |
| `info.ini` `parent = default` | This theme is not a Twig starter child. |

`.sd-gate` (copyright, lock, VIP wall) is CMS chrome drawn on top of the stage. Its buttons already use `.sd-btn`, so step 1 restyles them. The stage background stays black.

## Explicit non-goals

- Replacing, wrapping, or re-skinning the player engine. A later dock color tweak is the only player-adjacent change, and it is optional.
- Adopting Nuxt, Vue, React, UniApp, Tailwind, or UnoCSS for this theme.
- Loading fonts, icon fonts, or CSS from a CDN.
- Copying source from GPL, AGPL, MPL, or unlicensed repositories into `template/shortdrama`.
- Replacing MacCMS, or retargeting `shortdrama` onto MediaCMS, PeerTube, Jellyfin, or a short-drama UniApp backend.
- Adding crawlers, source aggregators, or third-party stream lists. Those projects were excluded on purpose.
- Restyling other themes (`default`, `starter`, `phub`, `twigspike`) in the same PR.
- A light theme. The phone column stays dark. PeerTube's beige theme is a reference for calmness, not a palette to switch on.

## Looked at, and not shortlisted

| Project | Why it is not a reference |
|---|---|
| [aleksilassila/reiverr](https://github.com/aleksilassila/reiverr) | AGPL-3.0. Current line is a TV app with a built-in torrent client. Wrong dependency, and out of scope for a style note. |
| [iBicha/playlet](https://github.com/iBicha/playlet) | Different project. AGPL YouTube client for TV. The name collides with 宫悦短剧. |
| `template-theme/maccms10-mytheme-*` | Commercial MacCMS packs. README requires a domain license and does not ship the HTML. |
| [helloqyg/MettShort](https://github.com/helloqyg/MettShort) | Apache-2.0 badge, README says it is an old dump of a paid product. License story is not clean enough to copy. |
| [ssanii-001/vignette-video](https://github.com/ssanii-001/vignette-video) | Apache-2.0 badge, README restricts use to personal study and forbids resale. |
| [maodajie/mojiu](https://github.com/maodajie/mojiu) | MPL-2.0, vfed-family portal. Colorful and dense, opposite of this direction. |
| [OsGits/CnpT3](https://github.com/OsGits/CnpT3) | README says MIT, GitHub lists Apache-2.0. No meaningful adoption. Not a base to fork. |
| 单刀 `dandaox005` (Apache-2.0, dandao.io) | A real small MacCMS HTML/CSS theme, but it is a link directory: rainbow chips, friend-link grid. Useful as proof that a MacCMS skin can be one CSS file. Wrong picture. |
| Tutorial "Netflix clone" repos and stream aggregators | Mixed or missing licenses, and several exist to play unlicensed sources. Nuxt Movies and Seerr already cover the cinematic layout without that. |
| Aceternity UI and paid Tailwind UI kits | Not a permissive drop-in. Motion-heavy landings fight 简约. |

## Next pass

Implement steps 1–3 in `template/shortdrama` only. Verify home, catalog, detail, and one inherited member page in a phone viewport. Open the play page and confirm the stage still fills with the existing player and the dock still opens the episode sheet. This document is the spec for that pass.
