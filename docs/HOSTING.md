# Team preview on GitHub Pages

For same-origin HTTPS staging, backup verification and rollback, see the [release rehearsal](RELEASE.md).

React runs on GitHub Pages. FastAPI runs on [Render Free](https://render.com/docs/free) and connects to [Neon Free](https://neon.com/pricing) over TLS. Check both dashboards for usage limits. The API can take about a minute to wake after 15 minutes of inactivity. Use sample data for review. Use Google accounts for the hosted editor.

## Set up once after merging

1. Create a dedicated free PostgreSQL project in [Neon](https://console.neon.tech/). Choose **Connect** and copy the direct PostgreSQL URL with SSL enabled. Keep it private.
2. In [Render](https://dashboard.render.com/), choose **New → Blueprint** and connect this repository on main. Review the free plan in [render.yaml](../render.yaml), supply the URL as `DATABASE_URL` and deploy. The startup command migrates the database and seeds the six pages. Local demonstration entries stay local.
3. Check `/api/health` on the new HTTPS service. Copy only the public origin, such as `https://your-service.onrender.com`. Set the Google configuration below before deployment.
4. A repository admin selects **GitHub Actions** in [Pages settings](https://github.com/Nexus-Web-Development/nexus-web/settings/pages). Add the public origin as the repository **variable** `VITE_API_URL` in [Actions variables](https://github.com/Nexus-Web-Development/nexus-web/settings/variables/actions). Never put database credentials or tokens in the frontend.
5. Run [CI](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml) manually on main. Future pushes to main publish after tests pass. If the Pages domain changes, update Render's `FRONTEND_ORIGIN` to the new HTTPS origin without any path or trailing slash.

## Verify publishing

Open [Events](https://nexus-web-development.github.io/nexus-web/#/events) and [the editor](https://nexus-web-development.github.io/nexus-web/#/admin). Add a temporary entry, publish and switch back to Events. Visible pages check every 30 seconds and refresh when their tab becomes visible. Remove the test entry and sign out.

If the API fails, visitors retain the last loaded content or see starter copy on first load. A missing API URL disables editing. To restore the static preview, remove the variable and rerun CI on main. To pause edits on the API, follow [editor recovery](#editor-recovery-and-throttling).

## Google sign-in and access

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure branding, support email and an external audience in a club-controlled project. While in testing, add approved accounts as test users where required. Create a Web application client with the authorized JavaScript origin `https://nexus-web-development.github.io`. Use the origin only. Optionally add `http://localhost:5173` for development. No paid API or client secret is needed.
2. In Render Environment, set `GOOGLE_CLIENT_ID` to the web client ID and `SUPER_ADMIN_EMAIL` to the owner's exact verified Gmail or Google Workspace address. Remove the old ADMIN_TOKEN when deploying the new version. Existing Blueprints require manual values for these variables. Never commit personal addresses, credentials or database URLs.
3. Deploy the backend and frontend together. Check /api/admin/config returns the expected client ID. Sign in as the owner, then open **Access & logs**. Add a Google email, select a role and save. Share the editor link directly. No invitation email is sent.
4. Admins can publish all pages. Editors can publish selected pages. Viewers can preview only. Only the owner can change membership or review the last 100 sign-ins, sign-outs, grants, removals and page revisions. The log records the actor and target, without storing full page snapshots. The owner cannot be removed from this panel.
5. Verify a second account can edit only its assigned pages. Changing or removing a role revokes its existing sessions. Sessions expire in one hour and stay in browser memory. Reloading requires signing in again. On owner recovery, change SUPER_ADMIN_EMAIL in Render, restart, then remove the old viewer record. Back up Neon before migration. Downgrading revision 003 drops membership, session and audit history.

### Editor recovery and throttling

Shared environments require Google. Keep ALLOW_LOCAL_TOKEN unset and remove ADMIN_TOKEN.

1. To pause editing, set `EDITOR_READ_ONLY=1` on the backend and restart all instances. Keep the Google and database settings in place. Wait for the old instances to drain. The API blocks publishing, membership changes, login and logout with HTTP 503, including requests from existing sessions. Public pages, images and health checks remain available.
2. Confirm `/api/health` returns 200, `/api/admin/config` reports `read_only: true` and the editor displays the pause message. The [same-origin staging service](RELEASE.md) also skips automatic migrations during a pause. The separate Pages preview API still runs migrations at startup.
3. A pause does not revoke sessions. For an account incident, have the database operator invalidate existing logins with `DELETE FROM sessions;` on the intended database before reopening. If the owner loses Google access, verify the replacement identity independently and change SUPER_ADMIN_EMAIL.
4. Set `EDITOR_READ_ONLY=0` and restart. Verify the old session is rejected if revoked, then sign in as owner and review Access & logs. Remove the previous owner’s membership if ownership changed. For a changed Google subject, remove and re-grant the member after verifying their account.

Revision 004 allows ten Google sign-in attempts per client IP in the minute starting with the first attempt. Workers share PostgreSQL counters keyed by a hash of the address. Failed verifications count too. A 429 response supplies Retry-After in seconds. Clients on a shared network can share the limit. Only trust forwarded addresses from a verified proxy. Check independent limits from two networks on staging. Downgrading to 003 discards only throttle counters.

Revision 005 stores event, project and team fields beside each entry. Existing entries keep their text and photos. Deploy the backend before the frontend, because the new editor needs `/api/admin/pages`. Back up first: downgrading to 004 drops these fields and makes archived entries public again.

Revision 006 adds the `page_media` table for event clips and photos. Deploy the backend before the frontend again, because publishing Events now uploads to `/api/pages/events/media`. The editor's browser shortens a clip to 15 seconds, removes its sound and shrinks it before upload. The API accepts files up to 6 MB and 120 MB in total, which leaves room in Neon's free storage. Files that no event uses are deleted at the next publish once they are an hour old. Downgrading to 005 deletes every clip and event photo, so back up first.
