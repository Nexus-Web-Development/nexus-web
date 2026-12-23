# Frontend UI/UX guide

The home page (`frontend/src/pages/home/`) is the quality benchmark for every public page. About Us, Team, Events, Projects and Contact should look like they belong to the same site and reach the same level of polish, accessibility and performance. This guide lists what to reuse, what values to match and what to check before opening a PR.

Open [localhost:5173](http://localhost:5173) and compare your page against Home at 1440×900 and 375×812 while you work.

## The bar

A page is ready when it:

- uses the same colours, type, spacing and buttons as Home (tokens below), not a new palette
- opens with a clear title section (kicker, large heading with the cyan dot, lede)
- shows real club content from the API or `lib/content.js`, never placeholder or invented facts
- works with keyboard only, has visible focus and passes contrast
- respects `prefers-reduced-motion` and stays usable if JavaScript animation or WebGL fails
- has no horizontal scroll at 375 px and no layout shift when images load
- passes `npm run lint`, `npm run format:check`, `npm run build` and `node tests/pages.mjs`

## Look and feel

- **Black, not blue.** Backgrounds are near-black neutrals. Colour comes from photography and small cyan accents.
- **Light from content.** Imagery, glows and the Earth provide light; panels stay subtle (`--panel`, `--line`).
- **Mission-control detail.** Small uppercase mono labels (`.nx-mono`) for metadata, coordinates, counters and captions.
- **Calm motion.** Short reveals as sections enter, hover feedback and one signature interaction per page at most. No scroll-jacking, parallax-heavy scrolling or long pinned sequences.

## Design tokens

Tokens are CSS custom properties on `.nx-home` in [`home.css`](../frontend/src/pages/home/home.css). Use the token names, not raw values.

### Colour

| Token                           | Value                           | Use                                                       |
| ------------------------------- | ------------------------------- | --------------------------------------------------------- |
| `--bg0`                         | `#000000`                       | Hero, campus flight, footer, header backdrop              |
| `--bg`                          | `#050506`                       | Default page background                                   |
| `--bg2` / `--bg3`               | `#0b0b0e` / `#131317`           | Alternating sections, cards                               |
| `--panel`                       | `rgba(255,255,255,.035)`        | Card and panel fill                                       |
| `--line` / `--line2`            | white at 9% / 20%               | Dividers, borders, hover borders                          |
| `--text`                        | `#f4f4f6`                       | Headings and body                                         |
| `--dim`                         | `#a3a3ad`                       | Secondary text, ledes                                     |
| `--faint`                       | `#7d7d88`                       | Captions and credits only, never body copy                |
| `--cyan`                        | `#3cc8ff`                       | Accent: the heading dot, links, focus ring, active states |
| `--blue`, `--violet`            | `#2f6bff`, `#8a6bff`            | Gradients and glows only                                  |
| `--paper`, `--ink`, `--ink-dim` | `#ecebe5`, `#121317`, `#56585f` | Light "editorial" panels such as the Dispatch             |

Keep cyan to accents. A page should not have large cyan or blue areas.

### Type

| Token         | Family                          | Use                                    |
| ------------- | ------------------------------- | -------------------------------------- |
| `--f-display` | Space Grotesk Variable          | Headings and body                      |
| `--f-mono`    | JetBrains Mono Variable         | Labels, metadata, numbers (`.nx-mono`) |
| `--f-serif`   | Instrument Serif (incl. italic) | Occasional editorial emphasis only     |

Every page uses these three families and nothing else. Do not add a font package or load fonts from a CDN.

The fonts are installed with `@fontsource` packages, so no third-party font CDN is needed. `SiteLayout` imports them.

| Element      | Size                              | Notes                                                                                        |
| ------------ | --------------------------------- | -------------------------------------------------------------------------------------------- |
| Section `h2` | `clamp(2.5rem, 6.2vw, 5.8rem)`    | weight 600, line-height .95, tracking −0.045em, end with `<span className="nx-dot">.</span>` |
| Lede         | about 1.15–1.3rem                 | colour `--dim`, max about 54ch                                                               |
| Body         | 16px / 1.55                       |                                                                                              |
| Mono label   | 11.5px, uppercase, tracking .08em | `.nx-mono`                                                                                   |

Use one `h1` per page, then `h2` per section and `h3` inside cards.

### Spacing and layout

- `--gutter`: `clamp(20px, 5vw, 64px)`, the page edge padding
- `.nx-wrap`: centred content column, max 1320px
- `.nx-section`: vertical rhythm `clamp(88px, 12vw, 168px)`
- Grids use `minmax(0, 1fr)` columns so long words never force overflow

Breakpoints used on Home: 1100px (tighten grids), 900px (burger menu, stacked splits), 700px (mobile hero), 560px (single column). Use the same ones.

### Motion

- Easing: `--ease` (`cubic-bezier(.2,.7,.1,1)`); durations 0.3–0.9s
- Entrance: add `data-reveal` and call `useReveal(rootRef)` from `components/fx.jsx`. Elements fade and rise 28px once, then stay visible.
- Stagger with `style={{ "--d": "120ms" }}`, under 400ms total
- Everything must degrade under `prefers-reduced-motion`: Home's global rule collapses durations, and canvas or WebGL loops render one static frame

## Building blocks

Reuse these from `frontend/src/pages/home/` instead of rebuilding them.

| Piece         | Where                                                  | Use it for                                                         |
| ------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| Section head  | `.nx-head`, `.nx-head-split`, `.nx-kicker`, `.nx-lede` | Every section opening: `<span>02</span> Label` kicker, `h2`, lede  |
| Buttons       | `.nx-btn`, `.nx-btn-ghost`, `.nx-btn-small`            | One primary action per view; ghost for secondary                   |
| Tags          | `.nx-tags`                                             | Topic chips on cards                                               |
| `Scramble`    | `components/fx.jsx`                                    | Short mono labels that decode in; one or two per page              |
| `useReveal`   | `components/fx.jsx`                                    | Section entrance animation                                         |
| `IstClock`    | `components/fx.jsx`                                    | Any time shown to visitors (always Jaipur time)                    |
| `NexusSymbol` | `components/NexusSymbol.jsx`                           | The animated orbit logo; never stretch or recolour it              |
| `Wordmark`    | `components/Wordmark.jsx`                              | NEXUS in the logo's own letterforms; do not retype NEXUS in a font |
| `Starfield`   | `components/Starfield.jsx`                             | Subtle background stars for a page hero                            |
| `OrbitRing`   | `components/OrbitRing.jsx`                             | Picture and clip sliders (accessible: drag, arrows, keyboard)      |
| `HomeHeader`  | `components/HomeHeader.jsx`                            | Header with active link, mobile menu and focus handling            |

These are in `frontend/src/components/`:

| Piece         | Use it for                                                   |
| ------------- | ------------------------------------------------------------ |
| `PageHero`    | The opening section: readout row, title, introduction, photo |
| `SectionHead` | The numbered heading of every section                        |
| `JumpLink`    | Links and buttons that scroll within the page                |
| `Clip`        | Silent looping clips that load and play only on screen       |

Heavy pieces (`EarthHorizon`, `LogoMatrix`, `GroundStation`) belong to Home. Other pages should not add another WebGL hero; a photograph with `Starfield` is enough.

The Team page's committee constellation (`pages/team/constellation.js`), Home's live globe (`pages/home/lib/globe.js`) and Home's campus flight (`pages/home/campus/`) are the only three.js scenes. Each loads only when its section is near, draws nothing off screen, lowers its resolution on slow graphics and leaves a still image when WebGL fails, data saver is on or the device has no graphics card (`lib/graphics.js`). Call `canDraw3d()` before adding any other WebGL; drawing it on the processor can freeze the page. Home's hero follows the same rule, with `assets/earth/hero-still.webp` as its still. If its look changes, recapture `assets/earth/constellation.webp` or `assets/earth/globe-still.webp`.

Home's Mission brief (`components/MissionBrief.jsx`) lights its words as they are read. Change the sentence and its pictures in `LINE`. The facts on the hanging pass (`CrewPass.jsx`) come from `clubFile` in `data.js`.

Home's `Ticker` shows the updates that editors write as plain text. It picks artwork and a link from the words (`looks` in `components/Ticker.jsx`): add a line there, and a 216×144 thumbnail, for a new event.

### Page openings

Every page opens on something that belongs to Nexus, not a stock or space agency photo. Team shows real photos of the committee on a leaning wall (`pages/team/TeamWall.jsx`): replace a file in `pages/team/assets/wall/` to change one, 3:2 and at least 1080 px wide. Contact shows the Nexus sign, a still rendered from the logo's own shapes. Its three sizes are in `pages/contact/assets/`, with a portrait one for phones. A picture in a `backdrop` must be positioned absolutely, or it pushes the readout row down.

### Building another page

About Us lives in `pages/about/`. In the editor, choose **About Us** to manage **What we do**, **Achievements** and **Our goals**. Each list has its own order. An entry without a `kind` is an activity, so older text entries still appear under **What we do**. A section disappears when its last entry is archived or deleted.

Events lives in `pages/events/`. Everything it shows comes from the **Events** form in the editor, so never write events into the page. Dates decide what is upcoming (`lib/events.js`, always Jaipur time), and registration opens the link an editor adds. The site has no registration form of its own because the API has nowhere to store one. `#/events?event=<name>` opens one event's briefing.

| Part        | File             | What it shows                                                                                         |
| ----------- | ---------------- | ----------------------------------------------------------------------------------------------------- |
| Hero        | `moments.js`     | Clips and photos of past events, and the poster of the next one                                       |
| Up next     | `NextUp.jsx`     | The next event. Its poster is lit by the pointer (`Torch.jsx`) and an optional puzzle opens a `Lock`  |
| Relive it   | `moments.js`     | `OrbitRing` with up to 12 clips, photos and posters, taken from each event in turn                    |
| Flight path | `FlightPath.jsx` | A college year, July to June, as a ground track. An event with only a month marks the whole month     |
| Briefing    | `Briefing.jsx`   | Everything about one event, with its gallery and recap link                                           |

An event works with a name alone. Its poster, clip, photos, date, puzzle and links are all optional, so check a new design without each of them. Anything that moves by itself must stop for **Pause motion**, for reduced motion and off screen.

The starting events in `lib/content.js` use clips cut from the club's own Instagram reels, without their music. Keep a bundled clip silent, under 10 seconds, at most 960 px on its long side and below 700 KB.

**Phones get pictures, not clips.** `Clip` draws its poster on phones and tablets, and a clip downloads only when the visitor chooses it in a briefing (`onPhone`). `usePhone()` in `lib/phone.js` decides. Use it to give phones a lighter copy of any image above about 150 KB.

**The header and footer are shared.** A page never renders its own, and never styles `.nx-header`, `.nx-footer` or anything inside them. `tests/shell.mjs` compares them on every page, on phone and desktop, and fails if their text, links or look differ.

Every public page renders inside [`SiteLayout`](../frontend/src/components/SiteLayout.jsx). It supplies Home's header, footer, fonts, tokens, skip link, page title and entrance animation. The page itself only renders sections.

```jsx
export default function ExamplePage() {
  const { content, ready } = usePageContent("example");
  return (
    <>
      <PageHero
        page="example"
        label="Short label"
        title={content.title}
        description={content.description}
        readout={["Readout", "One true fact"]}
        photo={photo}
        credit="What it shows · Source"
      >
        <JumpLink className="nx-btn" to="list">
          See the list
        </JumpLink>
      </PageHero>
      <section className="nx-section" id="list" aria-labelledby="list-title">
        <div className="nx-wrap">
          <SectionHead id="list-title" index="01" label="Label" title="Title" />
        </div>
      </section>
    </>
  );
}
```

- Add the page to `pages` in `pages/home/data.js` and a lazy route in `App.jsx`, so visitors only download pages they open.
- Link within a page with `JumpLink`. It moves keyboard focus too, and leaves the address alone.
- Read editor content with `usePageContent(slug)` and `entriesOf(content)`. Wait for `ready` before drawing a list, so old content does not flash, and hold the space with `.nx-page-wait` so nothing jumps. A returning visitor sees the content of the last visit at once, then any update.
- Put styles in one CSS file per page and prefix its classes. Colours and sizes come from the tokens.
- Give an empty list a real section (`.nx-empty`) that tells visitors what to do next.
- Never change `className` through React state on a `data-reveal` element. The animation adds a class of its own.

## Imagery

- Prefer real club photography (events, team, builds). Ask before publishing members' faces or names.
- Team portraits in `pages/team/assets/portraits/` are stock stand-ins from Pexels ([free licence](https://www.pexels.com/license/)). The file name is the photo id: `https://www.pexels.com/photo/<id>/`. They carry `placeholder: true`, which the editor clears when a member's own photo is uploaded. Never describe one as the member.
- Home's hero and globe use NASA's Blue Marble Next Generation (December 2004), Black Marble 2016 and the VIIRS (Suomi NPP) pass of 14 December 2025 from NASA GIBS. The hero's textures cover 29–107° E, 15° S–44° N.
- The Team page Earth was rendered from NASA's 500 m Black Marble 2016 tiles. The constellation's `assets/earth/` textures are crops (17–137° E, 45° S–75° N) of NASA's Blue Marble Next Generation, Black Marble 2016 and the VIIRS (Suomi NPP) pass of 14 December 2025 from NASA GIBS.
- Home's campus is drawn in code. Building outlines, roads and greens in `pages/home/campus/plan.js` come from OpenStreetMap (© OpenStreetMap contributors, ODbL), so keep the credit in that section. Heights and façade details are estimates made from photos, and so are the gates, cars and people; the photos themselves are not in the repo. If the campus's look changes, recapture `pages/home/assets/campus-still.webp` (1600 × 900) with the text hidden.
- Space imagery: NASA images are public domain; credit them in the page or footer ("NASA · ISS Expedition 74"). ESA and others have their own licences; check before use.
- AI-generated images are allowed only for illustrations, must be labelled as such in the credits, and must never depict real members, real events or claimed club hardware.
- Export as WebP, sized for the slot (1200px wide is plenty for cards, 2048px for full-bleed). Keep each image under about 400 KB.
- Always set `alt` (empty `alt=""` for decorative images), `width`/`height` or `aspect-ratio`, and `loading="lazy"` below the fold.
- Store page images in `frontend/src/pages/<page>/assets/` and import them, so Vite fingerprints them.

## Content and voice

- Short, plain sentences. Say what Nexus does, not adjectives about it.
- Facts must be real: department (CSE), established December 2020, faculty coordinator, membership fee. Check with the club before adding numbers.
- Page text that editors manage comes from `usePageContent(slug)` with fallback copy in `lib/content.js`. Event, project and team fields are defined in [`records.py`](../backend/records.py). Design for long and short titles and for an empty list.
- Times are Indian Standard Time; use `IstClock` or format with `Asia/Kolkata`.

## Accessibility checklist

- Skip link to `main`, landmarks (`header`, `main`, `footer`, `nav` with `aria-label`)
- Visible focus: the cyan ring from `:focus-visible`; never `outline: none` without a replacement
- Text contrast at least 4.5:1; `--faint` is for captions only
- Hit targets at least 40×40px on touch
- Menus and dialogs: focus moves in, Escape closes, focus returns, page scroll locks while open (see `HomeHeader`)
- Canvas and decorative SVG get `aria-hidden="true"`; the same information must exist as text
- Carousels: buttons with labels, keyboard arrows, a visible position indicator

## Performance budget

Today the shared bundle is about 69 KB of gzip JS and 13 KB of gzip CSS. Home adds 17 KB of gzip JS, plus three.js when its globe comes near and another 51 KB for the campus flight. Every other page adds 7 KB or less, apart from the Team constellation, which also loads three.js when scrolled to. A new page should add no more than about 15 KB of gzip JS and 15 KB of CSS.

- Give every inline SVG a width and a height in CSS. Safari stretches one without a size across its container, and Chrome does not show the problem
- No new runtime dependencies for effects that CSS or a small component can do
- Animations use `transform` and `opacity`; pause canvas loops off-screen (IntersectionObserver) and in hidden tabs
- Cap canvas pixel ratio at 2 and set a pixel budget; use `createPace` (`pages/home/lib/pace.js`) to lower it on slow devices
- Only `usePageContent` calls the API on an interval, every 30 seconds on a visible tab of the built site

## Before you open a PR

1. Compare with Home at 1440×900, 1024×768 and 375×812. No horizontal scroll.
2. Tab through the page; every control is reachable and visible.
3. Turn on reduced motion in the OS and reload.
4. Block the API (stop the backend) and confirm the fallback copy renders.
5. Run the frontend checks from [CONTRIBUTING.md](../CONTRIBUTING.md) and `node tests/pages.mjs` against `npm run build` and `npx vite preview --port 4173`.
6. Attach desktop and mobile screenshots to the PR and list image sources and licences.
