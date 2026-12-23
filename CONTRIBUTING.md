# Contributing to Nexus

Choose an [open issue](https://github.com/Nexus-Web-Development/nexus-web/issues) in the relevant milestone. Assign yourself or comment before starting. Agree on API field names and sample values with the page owner before changing a response.

## Branch and review

```sh
git switch main
git pull --ff-only
git switch -c feat/3-about-page
```

Keep one outcome per PR. Use `feat/`, `fix/`, `docs/` or `chore/` and include the issue number. Start with the [local setup](README.md). Keep public page changes inside that page's folder under `frontend/src/pages`. The header and footer are [shared by every page](docs/FRONTEND.md#building-another-page), so ask the frontend lead before changing them. Public pages follow the [UI/UX guide](docs/FRONTEND.md), with Home as the benchmark; attach desktop and mobile screenshots to visual PRs.

## Run the checks

In `frontend/` run

```sh
npm ci
npm run lint
npm run format:check
npm run build
```

Apply formatting with `npx prettier --write src tests *.js`. Commit package-lock.json with dependency changes.

In `backend/` with a migrated development database run

```sh
uv sync --locked
uv run ruff check .
uv run ruff format --check .
uv run python -m pytest -q
```

Use `uv add` for dependencies and commit uv.lock. For schema changes, create a new revision with `uv run alembic revision -m "describe change"`. Implement upgrade and downgrade, test against disposable data, and document any data loss. Never rewrite a migration that has shipped.

### Browser integration

Use a disposable migrated database. Browser tests write to Events and increment its revision. Stop existing servers on ports 5173 and 8000. With Chrome installed, run from `frontend/`

```sh
DATABASE_URL='postgresql://nexus:local_only@127.0.0.1:5432/nexus' ALLOW_LOCAL_TOKEN=1 ADMIN_TOKEN=$(openssl rand -hex 32) npm test
```

The example assumes your local Compose database is disposable. CI installs Chromium and uses a fresh PostgreSQL service.

## Submit and merge

1. Check `git diff --check` and stage only intended files. Never commit credentials, database exports or private member information.
2. Commit, run `git push -u origin HEAD` and open a PR to `main`. Include `Closes #3` with the correct issue number, verification results and screenshots for visual work. Use a draft for unfinished changes.
3. Request a teammate review. For contract changes involve both page and API owners. Address feedback and wait for **Frontend** and **Backend and browser tests** on the latest commit.
4. After approval, squash merge, verify the linked issue closed and check the milestone. Keep the milestone on the issue to avoid double counting its PR.

For a suspected security problem, follow [SECURITY.md](SECURITY.md). Report it privately and avoid public reproduction details or secrets.

## Branch lifecycle

The two persistent branches are `main` and `backup-main`. Each push to main triggers an Action that advances the backup to the exact commit main pointed to before that push. A single push can contain multiple commits. Leave the backup branch untouched. It covers source code only, so keep separate database backups.

Use a short-lived branch for each PR. Once merged into main, the workflow removes the source branch if it belongs to this repository and has no newer commits. Unmerged work stays intact. Routine Dependabot version PRs are paused to reduce branch clutter. Security updates can still open temporary PRs.

To review the previous push, run `git fetch origin` and `git diff origin/backup-main origin/main`. Restore changes through a reviewed PR, preserving main history.
