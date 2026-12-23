# Delivery plan

Track completion by closed issues in [GitHub milestones](https://github.com/Nexus-Web-Development/nexus-web/milestones). Use the issue assignee for ownership and a draft PR to show work in progress. At each team check-in, report merged issues, open reviews, blockers and the next demo. Set dates once the club agrees on launch timing.

## 1. Backend foundation

[Issue #1](https://github.com/Nexus-Web-Development/nexus-web/issues/1) covers the initial migration, page API, admin editor and CI. Demonstrate an edit, reload the public page, restart FastAPI and confirm the edit persists. Verify an outdated revision cannot replace it.

### Page contract

`GET /api/pages/{slug}` returns a page. Send the complete edited object to `PUT /api/pages/{slug}` with `Authorization: Bearer <token>`. Use the returned version for the next save.

```json
{
  "title": "Events",
  "description": "Upcoming workshops and talks",
  "items": ["Open lab", "Guest lecture"],
  "version": 1
}
```

Titles allow 120 characters and descriptions 3,000. Both are required. Up to 100 nonempty plain-text entries of 500 characters each are supported. An empty list clears entries.

For Team, Events and Projects, `images` contains image IDs aligned with the `items` array. An empty array means there are no images. Send a numeric ID to retain an image, a data URL to upload one or `null` to clear it. Only existing IDs from this page are accepted. Use `GET /api/images/{id}` to display the WebP. Saving replaces the list and deletes unused images in the same transaction. Previously downloaded images may remain cached for a day.

Events also have a clip and up to eight photos. Send each file on its own to `POST /api/pages/events/media` with its `Content-Type`, then put the returned `id` in the entry's `video` or `photos`. `GET /api/media/{id}` serves it and supports byte ranges, which Safari needs for video.

Handle 401 for invalid credentials, 404 for unknown pages, 409 for stale edits, 422 for invalid fields and 503 for disabled writes.

## 2. Public pages and structured data

[Frontend milestone](https://github.com/Nexus-Web-Development/nexus-web/milestone/2) can proceed alongside backend work. Start with the fallback data. Agree on the next schema before implementing detailed cards.

| Issue | Route | API slug | Demo |
| --- | --- | --- | --- |
| #2 | / | home | Navigate to events, projects and team |
| #3 | /about | about | Read the club mission and activities |
| #4 | /team | team | Browse roles and profiles |
| #5 | /events | events | Distinguish upcoming and past events in Jaipur time |
| #6 | /projects | projects | Follow project links and check status |
| #7 | /contact | contact | Reach verified club channels |

## 3. Backend team and release

[Backend 2](https://github.com/Nexus-Web-Development/nexus-web/milestone/3) starts after the foundation merges. Suggested split for two or three people follows.

| Owner | Work | Acceptance |
| --- | --- | --- |
| Backend lead | #8 schema, migrations and API review | Preserve existing entries and test typed event, project and member records |
| Second developer | #10 accounts and history | Demonstrate login, revocation and edit attribution |
| Third developer or lead after #8 | #9 editor forms with page owners | Create, reorder, edit and archive records from the browser |
| Team | #11 staging and launch | Verify HTTPS, backups, restore and public routes |

Before launch, serve the built frontend with SPA routing and forward /api to FastAPI on the same origin. Use managed database credentials and a private database network. Back up data before migrations. Test recovery in isolation and document the previous application version. Confirm permission to publish member names and photos.

## Repository settings

A repository admin should update the existing main ruleset after the first green run. Require one approving review, resolved threads and the **Frontend** and **Backend and browser tests** checks. Keep force pushes and branch deletion blocked.
