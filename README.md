<div align="center">

<img src="assets/nexus-transparent.svg" width="310" alt="Nexus · Research, Space, Technology">

# Nexus Space-Tech Club

**Manipal University Jaipur**

Explore student projects, meet the team and find the next club event.

[![CI](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-101522?logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-101522?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-101522?logo=postgresql&logoColor=68caff)

[Quick start](#frontend-quick-start) · [Hosting](docs/HOSTING.md) · [Contribute](CONTRIBUTING.md) · [Contact us](#contact-us)

</div>

## From the editor to the website

Club editors can publish updates to Home, About Us, Team, Events, Projects and Contact without changing code. Each save checks the page revision to protect another editor’s changes.

<details>
<summary>Watch an Events update in the local demo</summary>
<br>
<img src="assets/editor.gif" width="800" alt="An editor adds two sample events, publishes and opens the updated public page">
</details>

## Project guide

[Project plan](docs/PLAN.md) · [Milestones](https://github.com/Nexus-Web-Development/nexus-web/milestones) · [Contributing](CONTRIBUTING.md) · [CI runs](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml)

| Directory | Responsibility |
| --- | --- |
| `frontend/src/pages` | Home, About Us, Team, Events, Projects, Contact and the editor |
| `frontend/src/components` | Shared layout, navigation and page rendering |
| `frontend/src/lib/content.js` | Public API client and offline starter copy |
| `backend` | FastAPI routes, Alembic migrations and PostgreSQL tests |
| `.github` | PR checks, dependency updates and contribution templates |

## Frontend quick start

Use Node.js 24 with npm. From the repository root run

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The public pages use starter copy if the API is unavailable. The editor requires the backend. The old `/missions` URL redirects to `/projects`.

## Run the API and database

Install uv and Docker with Compose. In a separate terminal at the repository root run

```sh
docker compose up -d --wait db
cd backend
uv sync --locked
cp -n .env.example .env
uv run alembic upgrade head
uv run uvicorn main:app --reload
```

Alternatively, point `DATABASE_URL` in `backend/.env` at a dedicated local PostgreSQL database before migrating. The Compose database listens on loopback port 5432 and keeps data in a named volume. Stop it with `docker compose down` from the root.

Check [database health](http://127.0.0.1:8000/api/health) and [interactive API docs](http://127.0.0.1:8000/docs). Vite forwards `/api` to port 8000.

## Edit content locally

1. Generate a token with `openssl rand -hex 32`. Set `ADMIN_TOKEN` in `backend/.env` to that value and restart FastAPI. Missing or short tokens disable writes.
2. Open [the editor](http://localhost:5173/admin), select a page and change the title, description or ordered text entries. On Team, Projects and Events, choose **Add entry**, enter a name or caption and select a JPG, PNG or WebP photo up to 10 MB. Use **Replace image** or **Remove image** to update it. Other pages use one text entry per line.
3. Enter the token and choose **Publish changes**. Open the public page to verify it. Clear the token when done. Unsaved changes are lost when switching pages.
4. If another editor published first, copy your changes, reload and reconcile them with the latest revision.

Published photos are public. Obtain permission before uploading member portraits. Photos are compressed to WebP and stored with the page in PostgreSQL. If a batch is too large, publish a few photos at a time. Public reads are open and writes require a bearer token. Keep it out of Git, screenshots and Vite variables. Use this setup for development. Individual accounts, additional structured fields and release checks are tracked in [Backend 2](https://github.com/Nexus-Web-Development/nexus-web/milestone/3).

## Review frontend changes

**Before merge**, open the PR's **Checks** tab, follow the CI run to its summary and download the **frontend-screenshots** artifact. It contains desktop and mobile captures of all six public pages for 14 days.

**After merge**, the [GitHub Pages preview](https://nexus-web-development.github.io/nexus-web/) updates when both CI jobs pass on main and Pages is enabled. Share links such as [Events](https://nexus-web-development.github.io/nexus-web/#/events). The default preview uses starter content. [Connect a hosted API](docs/HOSTING.md) to enable the editor and live updates. PR screenshots always use sample data.

For initial setup, a repository admin selects **Settings → Pages → Build and deployment → Source → GitHub Actions**. Once this workflow is on main, use **Actions → CI → Run workflow → main** for the first deployment if needed.

To reproduce the preview locally, run the following from `frontend/` after `npm ci`.

```sh
npm run build:pages
python3 -m http.server 4173 --bind 127.0.0.1 -d dist/pages
```

Open [the local static preview](http://127.0.0.1:4173/nexus-web/). With Chrome installed, run `node tests/pages.mjs` in another frontend terminal to check routes and generate screenshots.

## Contributors

<a href="https://github.com/Nexus-Web-Development/nexus-web/graphs/contributors"><img src="https://contrib.rocks/image?repo=Nexus-Web-Development/nexus-web" alt="GitHub contributors to Nexus"></a>

## Contact us

[![Instagram](https://img.shields.io/badge/Instagram-nexus__muj-101522?logo=instagram&logoColor=white&labelColor=AE306E)](https://www.instagram.com/nexus_muj/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Nexus%20MUJ-101522?labelColor=0A66C2)](https://www.linkedin.com/company/nexus-manipal-jaipur/home/)
[![Discord](https://img.shields.io/badge/Discord-Join%20the%20club-101522?logo=discord&logoColor=white&labelColor=5865F2)](https://discord.gg/wuuAewDnq8)
