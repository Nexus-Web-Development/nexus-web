# Security policy

## Supported versions

Only the current `main` branch is supported. It is what runs on [the website](https://mujnexus.vercel.app) and the hosted API. Fixes are not backported to older commits.

## Reporting a vulnerability

Do not open a public issue, pull request or discussion for a suspected vulnerability.

Report it privately through [GitHub's vulnerability reporting](https://github.com/Nexus-Web-Development/nexus-web/security/advisories/new) for this repository. If that form is unavailable, message the club maintainers directly and ask for a private channel before sharing details.

Include:

- what is affected (page, API route, workflow or dependency)
- steps to reproduce, with the smallest example you can
- the impact you expect, such as data exposure or unauthorised edits
- any suggested fix

Never include real credentials, tokens, database URLs or members' personal information in a report. Use placeholders.

## What to expect

Maintainers are student volunteers, so timelines are best effort:

- acknowledgement within 7 days
- an assessment and plan within 14 days
- a fix, or mitigation such as disabling editing, as soon as practical

We will credit reporters in the advisory unless they prefer not to be named.

## Scope

In scope:

- the React frontend in `frontend/`
- the FastAPI backend in `backend/`, including sign-in, page access and publishing
- GitHub Actions workflows and deployment configuration in this repository

Out of scope:

- third-party services themselves (GitHub, Vercel, Render, Neon, Google)
- denial of service against the free hosting tiers
- reports from automated scanners without a demonstrated impact
- social engineering of club members

## Handling secrets

Credentials live only in the hosting dashboards and local `.env` files, never in the repository or the frontend build. If a secret is exposed, rotate it at the provider first, then remove it from history if needed. See [docs/HOSTING.md](docs/HOSTING.md) for how write access can be disabled quickly.
