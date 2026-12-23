# Hosting

For same-origin HTTPS staging, backup verification and rollback, see the [release rehearsal](RELEASE.md).

The website runs on [Vercel](https://vercel.com). FastAPI runs on [Render Free](https://render.com/docs/free) and connects to [Neon Free](https://neon.com/pricing) over TLS. Check each dashboard for usage limits. The API can take about a minute to wake after 15 minutes of inactivity. Use Google accounts for the hosted editor.

Visitors only ever talk to the website's own address. [vercel.json](../frontend/vercel.json) passes `/api` on to Render and sends every other address, such as `/events`, to the React app. So the site needs no environment variables in Vercel, and the API needs no list of allowed sites.

## Set up once

1. Create a dedicated free PostgreSQL project in [Neon](https://console.neon.tech/). Choose **Connect** and copy the direct PostgreSQL URL with SSL enabled. Keep it private.
2. In [Render](https://dashboard.render.com/), choose **New → Blueprint** and connect this repository on main. Review the free plan in [render.yaml](../render.yaml), supply the URL as `DATABASE_URL` and deploy. The startup command migrates the database and seeds the six pages.
3. Check `/api/health` on the new service. If its address is not the one in [vercel.json](../frontend/vercel.json), change it there.
4. In Vercel, import this repository and set **Root Directory** to `frontend`. Vercel reads the rest from vercel.json. The project is named `mujnexus`, so the site opens at [mujnexus.vercel.app](https://mujnexus.vercel.app).
5. Add the site's address to Google sign-in, as described below.

After that, Vercel publishes every push to main and builds a preview for every pull request. A preview reads the live API. Google sign-in does not work on it, because its address is not registered. Render does not deploy by itself: choose **Manual Deploy → Deploy latest commit** after a backend change, before the website that needs it goes live.

### Change the address

1. In Vercel, open the project's **Settings → Domains** and add the new address.
2. Add it to the Google client's authorized JavaScript origins, or nobody can sign in to the editor.
3. Update the address in the README, SECURITY.md and the share tags in `frontend/index.html`.

## Verify publishing

Open [Events](https://mujnexus.vercel.app/events) and [the editor](https://mujnexus.vercel.app/admin). Add a temporary entry, publish and switch back to Events. Visible pages check every 30 seconds and refresh when their tab becomes visible. Remove the test entry and sign out.

If the API fails, visitors retain the last loaded content or see starter copy on first load. To undo a bad release, open the last good deployment in Vercel and choose **Instant Rollback**, then revert the change on main. To pause edits on the API, follow [editor recovery](#editor-recovery-and-throttling).

## Google sign-in and access

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure branding, support email and an external audience in a club-controlled project. While in testing, add approved accounts as test users where required. Create a Web application client with the authorized JavaScript origin `https://mujnexus.vercel.app`. Use the origin only. Optionally add `http://localhost:5173` for development. No paid API or client secret is needed.
2. In Render Environment, set `GOOGLE_CLIENT_ID` to the web client ID and `SUPER_ADMIN_EMAIL` to the owner's exact verified Gmail or Google Workspace address. Remove the old ADMIN_TOKEN when deploying the new version. Existing Blueprints require manual values for these variables. Never commit personal addresses, credentials or database URLs.
3. Deploy the backend and frontend together. Check /api/admin/config returns the expected client ID. Sign in as the owner, then open **Access & logs**. Add a Google email, select a role and save. Share the editor link directly. No invitation email is sent.
4. Admins can publish all pages. Editors can publish selected pages. Viewers can preview only. Only the owner can change membership or review the last 100 sign-ins, sign-outs, grants, removals and page revisions. The log records the actor and target, without storing full page snapshots. The owner cannot be removed from this panel.
5. Verify a second account can edit only its assigned pages. Changing or removing a role revokes its existing sessions. Sessions expire in one hour and stay in browser memory. Reloading requires signing in again. On owner recovery, change SUPER_ADMIN_EMAIL in Render, restart, then remove the old viewer record. Back up Neon before migration. Downgrading revision 003 drops membership, session and audit history.

### Editor recovery and throttling

Shared environments require Google. Keep ALLOW_LOCAL_TOKEN unset and remove ADMIN_TOKEN.

1. To pause editing, set `EDITOR_READ_ONLY=1` on the backend and restart all instances. Keep the Google and database settings in place. Wait for the old instances to drain. The API blocks publishing, membership changes, login and logout with HTTP 503, including requests from existing sessions. Public pages, images and health checks remain available.
2. Confirm `/api/health` returns 200, `/api/admin/config` reports `read_only: true` and the editor displays the pause message. The [same-origin staging service](RELEASE.md) also skips automatic migrations during a pause. The public API still runs migrations at startup.
3. A pause does not revoke sessions. For an account incident, have the database operator invalidate existing logins with `DELETE FROM sessions;` on the intended database before reopening. If the owner loses Google access, verify the replacement identity independently and change SUPER_ADMIN_EMAIL.
4. Set `EDITOR_READ_ONLY=0` and restart. Verify the old session is rejected if revoked, then sign in as owner and review Access & logs. Remove the previous owner’s membership if ownership changed. For a changed Google subject, remove and re-grant the member after verifying their account.

Revision 004 allows ten Google sign-in attempts per client IP in the minute starting with the first attempt. Workers share PostgreSQL counters keyed by a hash of the address. Failed verifications count too. A 429 response supplies Retry-After in seconds. Clients on a shared network can share the limit. Only trust forwarded addresses from a verified proxy. Check independent limits from two networks on staging. Downgrading to 003 discards only throttle counters.

Revision 005 stores event, project and team fields beside each entry. Existing entries keep their text and photos. Deploy the backend before the frontend, because the new editor needs `/api/admin/pages`. Back up first: downgrading to 004 drops these fields and makes archived entries public again.

Revision 006 adds the `page_media` table for event clips and photos. Deploy the backend before the frontend again, because publishing Events now uploads to `/api/pages/events/media`. The editor's browser shortens a clip to 15 seconds, removes its sound and shrinks it before upload. The API accepts files up to 6 MB and 120 MB in total, which leaves room in Neon's free storage. Files that no event uses are deleted at the next publish once they are an hour old. Downgrading to 005 deletes every clip and event photo, so back up first.
