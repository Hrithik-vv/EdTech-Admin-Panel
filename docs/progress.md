# Development record

23 December 2026. Local build 1.0.0. The starting workspace contained planning documents and no application repository. The original 20 entries are mapped below. Use the test index alongside the acceptance criteria in requirements.md. A mapped case indicates the type of evidence available, not a certification of every manual detail.

| Item | Source |
|---|---|
| 01 Login, reset, sign out | shared/ui.jsx and api/server.js |
| 02 Dashboard | admin/main.jsx |
| 03 Accounts and role assignment | admin/manage.jsx and api/server.js |
| 04 Categories | admin/manage.jsx |
| 05 Course list and progress | admin/courses.jsx |
| 06 Course editor and preview | admin/courses.jsx |
| 07 Three types of FAQ | admin/courses.jsx and public-site/main.jsx |
| 08 Ticket inbox | shared/support.jsx |
| 09 Feedback and moderation | shared/support.jsx |
| 10 Catalogue | public-site/main.jsx |
| 11 Course details | public-site/main.jsx |
| 12 My courses | public-site/main.jsx |
| 13 Lesson viewer | public-site/main.jsx |
| 14 Help and My Tickets | public-site/main.jsx and shared/support.jsx |
| 15 Rating and private feedback | public-site/main.jsx |
| 16 Admin navbar | admin/main.jsx and shared/ui.jsx |
| 17 Admin sidebar | admin/main.jsx |
| 18 Staff profile | admin/manage.jsx |
| 19 Site settings | admin/manage.jsx |
| 20 Reports and CSV | admin/manage.jsx and shared/rules.js |

## Local evidence

API denotes assertions in tests/api.test.js. Browser denotes Chromium checks in tests/browser.js or the separate local release rehearsal. Partial cases require additional checks before sign-off.

| Test | Evidence and remaining checks |
|---|---|
| T01 | API accepts valid login and rejects wrong password. Browser signs in. |
| T02 | API exercises reset, reused and expired links through the local outbox. Check real email delivery separately. |
| T03 | API invalidates a blocked student's existing session. |
| T04 | API denies publication by Support and editing by a different instructor. |
| T05 | API rejects duplicate category across case and spaces. |
| T06 | API and browser reject incomplete publication. |
| T07 | Browser publishes five lessons and finds the course on the student site. |
| T08 | API rejects six slots and duplicate positions. |
| T09 | API preserves completion IDs on reorder. Check the full preview visually. |
| T10 | API denies enrolment after hiding a category and restores access on activation. |
| T11 | API rejects guest enrolment, hides lesson bodies and deduplicates repeat enrolments. |
| T12 | Browser reloads at 40%. API confirms completion after five modules. |
| T13 | API tests course FAQ visibility and hiding. Partial. Check a second course in the UI. |
| T14 | API tests notes, resolve, reopen and close. Browser confirms public replies and closure. |
| T15 | API rejects another student's reply and excludes private notes. |
| T16 | API verifies private feedback in the staff inbox and absent from guest data. |
| T17 | API verifies the rating averages and moderation. |
| T18 | Browser tests no search results, broken media, Retry and Report issue. |
| T19 | API tests archival, retained lesson access and read-only status. |
| T20 | API tests queue count. Partial. Reconcile the dashboard link manually. |
| T21 | API tests agent notification and mark read. Partial. Check the visual badge manually. |
| T22 | Browser checks two instructor menu entries and denied Settings on mobile. |
| T23 | API verifies a profile edit and rejects role changes through the profile form. |
| T24 | API rejects invalid mail and accepts valid settings. Check Help after a real mailbox change. |
| T25 | API tests two enrolments and one completion. Browser verifies an enrolment CSV. Check all report types with real exports. |
| T26 | API withholds progress data from agents. Partial. CSV is built locally. Check empty filter state and download controls. |
| T27 | Separate builds, two URLs, isolated sessions and role checks tested locally. |
| T28 | Browser submits the login form twice and observes one request. Check both forms with assistive technology. |
| T29 | Browser verifies dark theme after refresh on both interfaces and mobile width. Review contrast and keyboard navigation on target devices. |
| T30 | API tests logout and expiration. Check browser history behaviour on target browsers. |
| T31 | API verifies the audit entry after blocking. Check additional event types manually. |
| T32 | API checks student isolation of draft records. Browser reopens a new draft. |
| T33 | API verifies saved draft changes stay private until republication. |
| T34 | API tests general FAQ visibility and hide. |
| T35 | API tests access to a module-level FAQ. Partial. Repeat a reorder with an existing FAQ. |
| T36 | API tests invalid module and cleared scope. Check cross-course changes in the form. |
| T37 | API checks alerts disabled while replies remain enabled. |
| T38 | API verifies site name persistence and denies regular Admin settings updates. Check both headers after a fresh edit. |
| T39 | Both frontends built locally. Tested bundled launcher in an isolated directory, including lesson refresh. Hosted deployment pending. |
| T40 | See local rehearsal evidence. Production rollback requires a deployed release and an agreed staging environment. |

## Remaining sign-off

Run outstanding manual steps in both themes, test external email, confirm video provider and PDF rendering on target browsers, and perform hosted staging and production checks with the internship team. No live credentials were used.
