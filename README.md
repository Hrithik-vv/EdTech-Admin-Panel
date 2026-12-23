# EdTech

Two course applications and one shared API. The admin app runs at http://localhost:5173 and the student site at http://localhost:5174. Open the localhost URLs as written so the cookies and allowed origins match.

## Run the included build

1. Install Node.js 24 or later. Check with `node -v`.
2. Extract the whole ZIP. On Windows double click `Start-Windows.cmd` inside EdTech. On macOS or Linux run `node demo.cjs` from the extracted folder.
3. Keep the terminal open. Wait for “EdTech API ready”. Open both URLs. The built demo runs locally without npm install. Stop it with Ctrl+C.
4. On the staff login page expand Local demo accounts and choose owner. On the public site select Sign in, then Local demo accounts and student. The two sessions can run side by side.

All demo addresses use the password `Studio!2026`. These are synthetic local accounts. Do not expose demo mode to the internet.

| Role | Email |
| --- | --- |
| Super Admin | owner@edtech.test |
| Admin | admin@edtech.test |
| Instructor | instructor@edtech.test |
| Second instructor | faculty@edtech.test |
| Support Agent | support@edtech.test |
| Student | student@edtech.test |
| Second student | learner@edtech.test |

The demo saves edits in demo-data/EdTech.sqlite. Account setup and password reset links are delivered to demo-data/outbox.txt in local mode. Open the newest matching link within 30 minutes. Never share this folder. Stop the app and rename demo-data to start with a fresh sample database while retaining the original.

## First walkthrough

1. In Admin, add a category and a new course. Fill in the details, select an instructor and save the draft.
2. Open Modules. Complete four lessons and try Publish. The missing position is identified. Finish the fifth, preview, publish and refresh the student site.
3. Sign in as a student and enrol. Complete two modules and reload. Progress is 40%. Edit a published module and save a draft in Admin. The public copy stays unchanged until the next publication.
4. Add a general, course and module FAQ. Check Help, course details and the relevant lesson respectively.
5. Report an issue from a lesson. Assign it in the ticket inbox. Test a private note, public resolution and student confirmation. Submit feedback and a rating, then verify the staff views and CSV export.
6. Change the theme in each app and refresh. Use a second student or a private browser window to test ownership.

## Develop from source

Use Node.js 24 and npm. Stop the demo first. Install dependencies with `npm ci`. Run `npm run dev` for both Vite apps and the API. Source mode uses data/ by default. API changes require a server restart. The demo launcher uses the bundled snapshot until you rebuild.

- `npm run dev:admin`, `npm run dev:public` and `npm run dev:api` run separately.
- `npm run build` checks the server syntax and builds both apps. `npm start` serves the builds locally with the source API.
- `npm run bundle` refreshes local-bundle.cjs after server changes. Run it after the frontend build for an updated portable demo.
- `npm test` runs API integration tests in a temporary database. `npx playwright install chromium` then `npm run test:e2e` checks both production builds. Stop other local servers first and use the default local configuration. CHROME_PATH can select an existing Chromium executable.
- The source uses React, Vite, plain JavaScript, Express, Node SQLite, Nodemailer and shared CSS tokens. Data is persisted as one transactional snapshot with separate binary files. Use a single API process. It is intended for the internship demo and small datasets. Plan a normalised database and concurrency review before scaling.

See docs for implementation coverage, test evidence and hosting steps. The supplied workbook is the feature reference. The amber palette supersedes its earlier blue palette. Earlier suggested technology choices in the original brief are optional.
