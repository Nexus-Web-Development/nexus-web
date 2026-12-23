# Release rehearsal and sign-off

**Launch pending.** The local run uses disposable data. The hosted checks and a named reviewer are still required.

## Local restore and browser checks

Use PostgreSQL 17 with matching client tools, a disposable cluster on 127.0.0.1, and a local role with CREATEDB. Create an empty database named `nexus_test`. Set `PGUSER`, `PGPORT` and a private password file for this cluster. In `frontend/`, run `npm ci` and `npm run build`. Install Chrome. In `backend/`, run `uv sync --locked` and activate the virtual environment.

Run this in Bash from `backend/` with no other writers. Leave the service and connection overrides unset so all commands use the same cluster.

```bash
set -eu
unset PGSERVICE PGHOSTADDR GOOGLE_CLIENT_ID FRONTEND_ORIGIN RENDER STAGING_URL EDITOR_READ_ONLY
export PGHOST=127.0.0.1 PYTHON_DOTENV_DISABLED=1
export DATABASE_URL="postgresql://127.0.0.1:$PGPORT/nexus_test"
python -m alembic upgrade head
python -m pytest -q
target=$(python restore_drill.py)
echo "Restored to $target"
export DATABASE_URL="postgresql://127.0.0.1:$PGPORT/$target"
export ALLOW_LOCAL_TOKEN=1
export ADMIN_TOKEN=$(openssl rand -hex 32)
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -keyout .venv/local.key -out .venv/local.crt -days 1 -subj /CN=localhost -addext 'subjectAltName=IP:127.0.0.1'
cd ../frontend
npx playwright test --config=playwright.release.js
```

The [restore script](../backend/restore_drill.py) makes a temporary custom archive, restores it into a new database and checks schema revision, pages, image bytes, members and activity. Sessions and login counters must be empty. The local browser suite accepts the self-signed certificate on the loopback server. It edits only the restored copy. Check that original public content and images match after rollback. Page versions and audit history advance. Retire the disposable cluster after review.

## Hosted rehearsal

1. Record the previous commit, migration revision and deployment ID. Freeze edits. Take an encrypted, access-controlled backup before migration. Restore it into a separate restricted database using compatible PostgreSQL tools and direct TLS connections. Exclude session and throttle data as in the local script. Compare the data, record the restore duration and confirm old sessions cannot be used. Never connect a shared preview to live data.
2. Use [render.staging.yaml](../render.staging.yaml) for a separate manual deployment of the reviewed commit. The public site on Vercel stays independent. Render terminates HTTPS and redirects HTTP. FastAPI serves the Vite build and API under the same origin. Verify database network restrictions and supply the isolated Neon TLS URL as DATABASE_URL through managed settings. Set SUPER_ADMIN_EMAIL and GOOGLE_CLIENT_ID there and register the exact HTTPS origin with Google. Leave ADMIN_TOKEN, ALLOW_LOCAL_TOKEN and FRONTEND_ORIGIN unset. Never put database credentials in a Vite variable.
3. From `frontend/`, set `STAGING_URL` to the HTTPS origin without a trailing slash and run `npx playwright test --config=playwright.release.js`. In this mode the suite validates TLS, HTTP redirection, direct page loads, the legacy redirect, API responses and login configuration. It skips writes and uses no editor credentials.
4. With two approved Google accounts and approved test data, grant Events only. Publish a temporary change and verify the public view and exact actor/revision. Republish the original. Check denied edits elsewhere, logout, removal and old-session rejection. Confirm distinct client addresses from two networks before trusting a proxy configuration. If every login shares one proxy address, block launch until the trusted proxy boundary is configured.
5. If checks fail, [pause editing](HOSTING.md#editor-recovery-and-throttling). Check that the previous deployment blocks writes, passes health checks and serves public pages before returning traffic to it. Older builds may ignore `EDITOR_READ_ONLY`. For incompatible schemas, restore to a separate database, invalidate restored sessions, reconcile intervening edits and switch managed credentials only after review. Keep the source intact.

### Startup and emergency checks

The staging command runs `python -m staging` before Uvicorn. Missing managed settings, a development token, cross-origin configuration, or invalid port or pause values abort startup before Alembic runs. Fix settings and retry. Never remove GOOGLE_CLIENT_ID to pause writes.

On an already migrated database, set `EDITOR_READ_ONLY=1` and restart all staging instances. The service skips migrations and serves the current schema. With STAGING_URL set, run `EDITOR_READ_ONLY=1 npx playwright test --config=playwright.release.js` from `frontend/` to verify the paused service without edits. Confirm a previously signed-in editor cannot publish. Check the backup and pending migrations before resuming. Set `EDITOR_READ_ONLY=0`, restart and repeat the normal smoke checks. Normal startup applies pending migrations.

## Launch record

| Evidence | Status |
| --- | --- |
| Local baseline 802e709 and migration 003 → 004 → 003 → 004 | Passed |
| Local restore including sample image, member and audit row | Passed |
| Local HTTPS routes, admin edits, rollback and previous backend reads | Passed |
| Hosted URL, commit, TLS, private database access and managed settings | Pending |
| Hosted backup ID, restore duration, previous deployment ID and rollback result | Pending |
| Google accounts, proxy checks and permission to publish names and images | Pending |
| Reviewer, date and explicit launch decision | Pending |
