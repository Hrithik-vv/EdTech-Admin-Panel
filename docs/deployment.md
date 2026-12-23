# Internship team handoff

## Separate releases

Use a private test environment first. Deploy only the artifacts below. Do not serve the project root, demo launcher, database files, mail outbox, secrets or test accounts. Do not use demo.cjs for hosting.

1. Install Node.js 24 and run `npm ci`. Run `npm test`. Use the default local URLs to test before creating hosted builds. Set up TLS with three origins on the same parent domain so the session cookies work with SameSite=Lax.
2. **API** — Supply runtime variables from .env.example. Set NODE_ENV=production and DEMO=false. Use a fresh, writable persistent DATA_DIR outside the web root, set ADMIN_EMAIL, a unique ADMIN_PASSWORD of at least 12 characters, SMTP_URL and MAIL_FROM. Set ADMIN_URL and PUBLIC_URL to the exact HTTPS origins without trailing slashes. Bind HOST to the appropriate private address behind your proxy. Start `node api/server.js` with the environment injected. Use one instance. Test /api/health. Back up the SQLite database before each release using a consistent snapshot including file data.
3. **Admin** — Set VITE_API_URL to the API origin without /api and VITE_PUBLIC_URL to the public origin in admin/.env.local. Run `npm run build:admin`. Publish only admin/dist at the staff origin. Check a student cannot enter the staff app. Check the new owner can invite staff and create students.
4. **Public** — Set VITE_API_URL in public-site/.env.local. Run `npm run build:public`. Publish only public-site/dist at the public origin. Routes use URL fragments so a lesson link loads the index on refresh. Check the catalogue, enrolment, progress, FAQ visibility and support flow.
5. Test reset and setup links through the actual mail provider. Verify sender identity, delivery, expiry and single use. Check proxy request sizes allow 5 MB files with base64 overhead. Test a valid PDF and supported direct video link in the target browser. Third-party websites may require opening the original link.
6. Archive both successful builds and the API release separately. Run the release checks in requirements.md. Capture URLs, build IDs, browser, owner, date, screenshots and retest results. Use test data only in staging.

## Rollback

If an interface fails, switch its static directory to the previous known working build. Verify login, a nested course link, saved progress and staff access while the other app is still running. If the API is affected, pause writes and restore a compatible API release. Review data compatibility before any database restore to avoid losing new work. Verify both clients again and document the incident.

## Limits to review before public use

The local build is a single-process demonstration. Each update writes one JSON snapshot in SQLite. For larger classes, normalise records, paginate server responses, review account rate limits behind the proxy and move large files to protected object storage. Add a durable email queue, monitoring, file scanning and retention policies before exposing uploads to untrusted users. Confirm accessibility and privacy requirements with the team. No external deployment, SMTP delivery or production security audit is implied.
