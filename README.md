<div align="center">

<img src="assets/nexus-transparent.svg" width="260" alt="Nexus: Research, Space, Technology">

# NEXUS MUJ

**The Satellite & Space-Tech Chapter of Manipal University Jaipur**

Fly over our campus, track the space station from Jaipur, meet the team and find the next event.

<a href="https://mujnexus.vercel.app"><img src="https://img.shields.io/badge/%F0%9F%9B%B0%EF%B8%8F%20Visit%20the%20website%20%E2%86%92-36C5F0?style=for-the-badge" height="46" alt="Visit the website"></a>

[mujnexus.vercel.app](https://mujnexus.vercel.app)

[![CI](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml)
![React 18](https://img.shields.io/badge/React_18-101522?logo=react)
![three.js](https://img.shields.io/badge/three.js-101522?logo=threedotjs)
[![Vercel](https://img.shields.io/badge/Vercel-101522?logo=vercel)](https://mujnexus.vercel.app)
![Vite 8](https://img.shields.io/badge/Vite_8-101522?logo=vite)
![FastAPI](https://img.shields.io/badge/FastAPI-101522?logo=fastapi)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL_17-101522?logo=postgresql&logoColor=68caff)
[![MIT license](https://img.shields.io/badge/License-MIT-101522)](LICENSE)

[**Home**](https://mujnexus.vercel.app) · [**About Us**](https://mujnexus.vercel.app/about) · [**Team**](https://mujnexus.vercel.app/team) · [**Events**](https://mujnexus.vercel.app/events) · [**Projects**](https://mujnexus.vercel.app/projects) · [**Contact**](https://mujnexus.vercel.app/contact)

<a href="https://mujnexus.vercel.app"><img src="assets/hero.gif" width="800" alt="The Nexus home page: a satellite above the NEXUS logo, which lights up under the pointer, with Earth on the horizon"></a>

</div>

## Fly over the campus

Scroll, and a satellite scans Manipal University Jaipur into view. The camera drops between the hostels, crosses the highway, enters as the main gate swings open, and ends at the dome after dark. It is all drawn live in the browser from open map data. There is no video.

<div align="center">
<img src="assets/campus.gif" width="800" alt="The campus flight: a scan of light becomes the campus at sunset, the main gate opens, and the dome opens at night">
</div>

<table>
<tr>
<td width="50%"><img src="assets/globe.gif" alt="A globe showing where the International Space Station is"></td>
<td width="50%"><img src="assets/team.gif" alt="Satellites above Earth, one for each club committee"></td>
</tr>
<tr>
<td><b>Live from orbit.</b> Where the International Space Station is now, and how far it is from campus.</td>
<td><b>Our committees.</b> Each one is a satellite. Pick one to see what it does and who runs it.</td>
</tr>
</table>

## Relive our events

A torch follows your pointer over the next event's poster, and a small padlock puzzle opens it. Below, clips and photos from past events turn in a ring you can drag.

<div align="center">
<img src="assets/events.gif" width="720" alt="The Events page: a light moves over the Escape Room poster, then a ring of event clips and photos turns">
</div>

## Every page

<table>
<tr>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app"><img src="assets/page-home.webp" alt="The Home page: a satellite above the NEXUS logo and Earth"></a><br><b><a href="https://mujnexus.vercel.app">Home</a></b><br>The campus flight, a live space station globe, club news and the next event.</td>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app/about"><img src="assets/page-about.webp" alt="The About Us page: students around the lit NEXUS sign"></a><br><b><a href="https://mujnexus.vercel.app/about">About Us</a></b><br>What the club does, what it has achieved and where it is heading.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app/team"><img src="assets/page-team.webp" alt="The Team page: a leaning wall of club photos"></a><br><b><a href="https://mujnexus.vercel.app/team">Team</a></b><br>Leadership, the crew, and every committee as a satellite above Earth.</td>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app/events"><img src="assets/page-events.webp" alt="The Events page: slanted strips of event clips and a poster"></a><br><b><a href="https://mujnexus.vercel.app/events">Events</a></b><br>What is next, clips and photos from past events, and a flight path of the college year.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app/projects"><img src="assets/page-projects.webp" alt="The Projects page: a small satellite before flight"></a><br><b><a href="https://mujnexus.vercel.app/projects">Projects</a></b><br>What members build, and how to pitch an idea.</td>
<td width="50%" valign="top"><a href="https://mujnexus.vercel.app/contact"><img src="assets/page-contact.webp" alt="The Contact page: the lit NEXUS sign over a wet floor"></a><br><b><a href="https://mujnexus.vercel.app/contact">Contact Us</a></b><br>Every club channel, a message form and common questions.</td>
</tr>
</table>

There is also an [editor](#update-the-site-without-code) for club members at `/admin`.

Every page works on phones, by keyboard and with reduced motion. Where 3D is not available, a still image takes its place.

## Update the site without code

[Sign in to the editor](https://mujnexus.vercel.app/admin) with an approved Google account. Events, projects and team members each have their own form with photos, dates and links. Events also take clips and a puzzle. If two people edit the same page, the second is warned before anything is overwritten.

<div align="center">
<img src="assets/editor.webp" width="720" alt="The page editor with an event open: name, start and end, venue, registration link, summary and poster">
</div>

| Role | Can do |
| --- | --- |
| Owner | Everything, plus manage members and see the activity log |
| Admin | Publish any page |
| Editor | Publish the pages they are given |
| Viewer | Preview only |

## How it works

```mermaid
flowchart LR
  V[Visitor] --> W[Website<br>React on Vercel]
  E[Club editor] -->|Google sign-in| W
  W -->|"/api"| A[API<br>FastAPI on Render]
  A --> D[(PostgreSQL<br>on Neon)]
  G[Pull request] --> C[Tests and review] --> M[main] --> W
```

Vercel publishes every change that reaches `main`. It also passes `/api` to Render, so visitors only ever use one address. The [hosting guide](docs/HOSTING.md) has the setup.

If the API is asleep or down, visitors still see the site with its built-in content. On the free plan, the API can take about a minute to wake up.

## Run it on your computer

You need [Node.js 24](https://nodejs.org). This is enough to work on any public page:

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173).

<details>
<summary><b>Run the API and database too</b></summary>
<br>

Install [uv](https://docs.astral.sh/uv/) and Docker with Compose. In a second terminal, from the repository root:

```sh
docker compose up -d --wait db
cd backend
uv sync --locked
cp -n .env.example .env
uv run alembic upgrade head
uv run uvicorn main:app --reload
```

Check [database health](http://127.0.0.1:8000/api/health) and the [interactive API docs](http://127.0.0.1:8000/docs). Vite forwards `/api` to port 8000. The database listens on loopback port 5432 and keeps its data in a named volume; stop it with `docker compose down`. To use another local PostgreSQL, set `DATABASE_URL` in `backend/.env` before migrating.

</details>

<details>
<summary><b>Use the editor locally</b></summary>
<br>

1. Run `openssl rand -hex 32`. In `backend/.env`, set `ADMIN_TOKEN` to the result and `ALLOW_LOCAL_TOKEN=1`, then restart the API. Use this only on your own computer, and keep the token out of Git, screenshots and Vite variables.
2. Open [localhost:5173/admin](http://localhost:5173/admin), enter the token and pick a page.
3. **Archive** hides an entry and keeps its details. **Delete** removes it. **Publish changes** makes your edits public.

Photos can be JPG, PNG or WebP up to 10 MB. Published photos are public, and the photo of an archived entry can still be opened by its direct address, so get permission first and delete any photo that must not be seen.

</details>

<details>
<summary><b>Build and check the published version</b></summary>
<br>

From `frontend/`, with Chrome installed:

```sh
npm run build
npx vite preview --host 127.0.0.1 --port 4173
```

Open [the local copy](http://127.0.0.1:4173/). In another terminal, `node tests/pages.mjs` checks every page and saves screenshots.

</details>

## Contribute

1. Pick an [open issue](https://github.com/Nexus-Web-Development/nexus-web/issues) and read [CONTRIBUTING.md](CONTRIBUTING.md).
2. Building a page? Follow the [UI/UX guide](docs/FRONTEND.md). Home sets the standard.
3. Keep your work in your page's own folder. The header and footer are [shared by every page](docs/FRONTEND.md#building-another-page).
4. Open a pull request. Its checks attach phone and desktop screenshots of every page.

| Folder | What is there |
| --- | --- |
| [`frontend/src/pages`](frontend/src/pages) | One folder for each page, and the editor |
| [`frontend/src/components`](frontend/src/components) | The shared layout and page parts |
| [`backend`](backend) | The API, database migrations and tests |
| [`docs`](docs) | [UI/UX guide](docs/FRONTEND.md), [hosting](docs/HOSTING.md), [release](docs/RELEASE.md) and [plan](docs/PLAN.md) |

Found a security problem? Please [report it privately](SECURITY.md).

## The people behind it

<!-- New contributor? Copy a line and change the GitHub username in all four places. -->
<a href="https://github.com/JayDev-27"><img src="https://github.com/JayDev-27.png?size=128" width="64" height="64" alt="JayDev-27" title="JayDev-27"></a>
<a href="https://github.com/Kaustav5505g"><img src="https://github.com/Kaustav5505g.png?size=128" width="64" height="64" alt="Kaustav5505g" title="Kaustav5505g"></a>
<a href="https://github.com/Arxana04"><img src="https://github.com/Arxana04.png?size=128" width="64" height="64" alt="Arxana04" title="Arxana04"></a>
<a href="https://github.com/lakshya-agrawal254"><img src="https://github.com/lakshya-agrawal254.png?size=128" width="64" height="64" alt="lakshya-agrawal254" title="lakshya-agrawal254"></a>
<a href="https://github.com/SynthReaper"><img src="https://github.com/SynthReaper.png?size=128" width="64" height="64" alt="SynthReaper" title="SynthReaper"></a>
<a href="https://github.com/vivanx27-afk"><img src="https://github.com/vivanx27-afk.png?size=128" width="64" height="64" alt="vivanx27-afk" title="vivanx27-afk"></a>
<a href="https://github.com/Rashmi-builds"><img src="https://github.com/Rashmi-builds.png?size=128" width="64" height="64" alt="Rashmi-builds" title="Rashmi-builds"></a>
<a href="https://github.com/Tejas-Narula"><img src="https://github.com/Tejas-Narula.png?size=128" width="64" height="64" alt="Tejas-Narula" title="Tejas-Narula"></a>

[See everyone's contributions](https://github.com/Nexus-Web-Development/nexus-web/graphs/contributors)

## Say hello

[![Instagram](https://img.shields.io/badge/Instagram-nexus__muj-101522?style=for-the-badge&logo=instagram&logoColor=white&labelColor=AE306E)](https://www.instagram.com/nexus_muj/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Nexus%20MUJ-101522?style=for-the-badge&labelColor=0A66C2)](https://www.linkedin.com/company/nexus-manipal-jaipur/home/)
[![Discord](https://img.shields.io/badge/Discord-Join%20the%20club-101522?style=for-the-badge&logo=discord&logoColor=white&labelColor=5865F2)](https://discord.gg/wuuAewDnq8)

## License and credits

The code is under the [MIT License](LICENSE). The Nexus name and logo, photos of members and events, and third-party images keep their own terms.

Campus map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Space imagery from NASA, ESA and partners; no endorsement implied. Space station position from [Where the ISS at?](https://wheretheiss.at)
