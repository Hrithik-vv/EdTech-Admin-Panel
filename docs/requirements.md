# Build the EdTech Admin Panel and student website

Act as the full-stack developer responsible for implementing and testing this project. Work in the available repository. Read this whole brief before editing. The workbook requirements and test cases are included below so you can work without an Excel attachment.

## Start here

1. Inspect the repository, local instructions, branches, uncommitted changes, package manifests, existing apps, database models, environment examples and tests. Preserve existing work and follow compatible conventions. If the repository is empty, initialise it. Never overwrite unrelated changes or use production data for tests.
2. Map the current implementation to the 20 entries under Pages and T01–T40. Identify what works, what is partial and what is missing. Show a short plan, then begin implementation in the same session. Continue through all phases as far as the environment allows. Do not stop after generating a scaffold.
3. Use the requirements below as acceptance criteria. Keep the public interface simple. Implement real database-backed actions, validation, permissions and error states. No hardcoded dashboard totals, simulated saves, placeholder links or client-only access checks.
4. Keep a progress file in docs/progress.md with date, task, affected files, actual checks, results, blockers and next action. On resuming, inspect the code and this file before continuing. Never claim a test passed without running it.
5. Prepare deployment instructions for the internship team. Do not deploy, send real email to users, push changes remotely or change live data without explicit approval.

## Scope and interpretation

The project has one developer, a start date of 18 December 2026 and a target end date of 28 December 2026. The execution sheet lists 15 tasks without individual target dates. Treat those as work items. Verify actual progress before estimating remaining effort. Flag risks early and preserve time for QA. The overview mentions seven main components without naming the groups. Use all 20 listed items, including reusable navigation elements. Do not invent seven additional screens.

The detailed feature rules, permission matrix and expected test results below govern behaviour. The technical choices in this introduction are recommendations where the workbook leaves a decision open. Record material decisions. If a conflict affects privacy or data loss, use the narrower permission and flag it.

- Staff and students have separate sign-in entry points. Share form controls and backend logic. General Help is public. My Tickets and lesson resources require the correct student account.
- Start with staff-created student accounts and direct enrolment without payment. Leave self-registration, payments, quizzes, certificates and live classes outside this release unless separately approved.
- Keep the five listed roles fixed. The Super Admin can assign staff roles. Do not let a regular Admin promote anyone. Use the explicit RBAC table for every operation. A role's access to a ticket or course does not grant access to unrelated records.
- Preserve read-only lesson access for existing students after archival. A hidden category prevents new discovery and enrolment but retains existing access to published lessons. Use stable module IDs for both progress and FAQs.
- Treat a saved unfinished draft as five slots with some incomplete fields. Reject a payload with missing, extra or duplicate module positions. Report exactly which slots need work when publishing.
- The Dev QA sheet refers to a Bug Log. This workbook has no Bug Log tab. Maintain docs/bugs.md with ID, test ID, severity, steps, expected and actual results, owner, build, status, evidence and retest result.

## Suggested stack for a new repository

Use React, Vite and TypeScript for both interfaces, React Router for routes, Tailwind CSS with shared CSS variables for themes, Node.js and Express for the API, MongoDB and Mongoose for storage. Use npm workspaces, shared validation schemas, React Hook Form and a query cache if useful. Use the existing stack when it already meets the requirements. Avoid unnecessary dependencies.

Suggested folders

- apps/admin — staff entry point, staff login, dashboard, management forms and reports
- apps/public — public catalogue, student login, learning, Help and My Tickets
- apps/api — authentication, permissions, validation, business logic, database, storage and email adapters
- packages/ui — accessible shared controls, theme variables and component examples
- packages/contracts — safe request and response types, validation and named permissions
- tests/e2e — browser journeys for both apps
- docs — progress, requirements coverage, bug log, setup and deployment

Give each app an independent development command, environment file, build command and output folder. Suggested local ports are 5173 for admin, 5174 for public and 5000 for API. Provide root scripts for dev, dev:admin, dev:public, dev:api, build:admin, build:public, build:api, lint, typecheck, test, test:e2e and seed:dev. Document the actual commands. Ensure a clean install with the lockfile works. Use separate test storage and an idempotent development seed.

## Build order and demo checkpoints

Follow the Execution Plan and run the matching cases as each feature becomes available. Repeat any checks that depend on later work.

1. Foundation. Start both apps independently, connect them to one health endpoint and establish shared controls, layouts and themes. Demonstrate theme persistence and mobile navigation.
2. Accounts. Implement login, setup links, recovery, logout, blocking, roles, ownership and audit logging. Seed one Super Admin, one Admin, two instructors, one agent and two students so cross-account tests are possible. Use local-only credentials outside source control.
3. First complete course journey. Create Web Development and HTML Basics. Fill four slots and show the publishing error. Complete the fifth, publish, refresh the public site and show the outline. Enrol a student, complete two lessons, reload and confirm 40%. Reorder modules and verify progress follows IDs.
4. Complete the remaining student and staff workflows. Add the three FAQ scopes, tickets, alerts, feedback, ratings, dashboard, profile, settings and reports. Verify a second student cannot access the first student's records.
5. Regression and handoff. Run the full test matrix, fix failures, repeat affected cases and rehearse separate builds and rollback in an isolated environment. Leave unavailable external checks marked Blocked or Not run. Provide a short demo script and known issues.

## Implementation ideas

### Screens and navigation

Use a compact staff sidebar, top bar, searchable tables and forms. Link dashboard counts to the same queries used by the corresponding lists. Use one course editor with Details, Modules and Preview sections, a count such as “4 of 5 modules ready” and clear Save draft and Publish actions. On mobile, use a drawer and stack fields vertically.

Suggested admin routes include /login, /forgot-password, /reset-password, /dashboard, /users, /roles, /categories, /courses, /courses/new, /courses/:id/edit, /courses/:id/preview, /faqs, /tickets, /tickets/:id, /feedback, /ratings, /profile, /settings, /reports and /activity. Put assigned progress inside course details. Keep notifications in the navbar.

Suggested public routes include /courses, /courses/:id, /login, /forgot-password, /reset-password, /my-courses, /learn/:courseId/:moduleId, /help, /my-tickets and /my-tickets/:id. Put reviews and private feedback in distinct forms on the course page. Restore the intended course after login. Never expose lesson bodies, storage paths or internal notes in public responses.

### Data design

- Users carry a normalised unique email, password hash, role, status and profile fields. Keep session and single-use account tokens separate. Audit sensitive changes without credentials.
- Categories have a unique normalised name and active flag. Courses carry an ID, status, instructor, category, draft and published version. Enforce title uniqueness within category. Store stable module IDs, positions, type and resource references in each revision. Publish a complete snapshot atomically. Keep the previous public version intact if validation fails.
- Enrolments have a unique student/course pair, enrolment timestamp, distinct completed module IDs and first completion timestamp. Calculate progress as completed distinct modules divided by five. Never increment progress twice on retries.
- FAQs carry scope, question, answer, order, visibility and applicable course/module IDs. Validate scope and parent relationships on every write. Filter access before search.
- Tickets link a student, optional course/module, assignee, status and priority. Record timestamped replies, staff-only notes and state changes. Keep notification read status per recipient.
- Store private feedback separately from public reviews. Enforce one rating per student/course. Calculate counts and averages from visible ratings only. Store moderation reasons privately.
- Keep settings, audit events and release configuration separate. For reports, use the event dates specified below, document the reporting time zone and use the same filtered query for screen and CSV.

### API and QA

Group API routes under /api/auth, /api/admin, /api/public and /api/me. Use public reads for published information, staff operations for authorised management and student operations scoped to the authenticated user. Validate inputs on the server, return field-level errors and use consistent HTTP status codes. Protect files with the same permissions as lessons. Avoid stale public content after publication or hiding.

Use a maintained password-hashing library, server-side session storage, appropriate cookie and CSRF controls, explicit allowed origins, request limits and expiring single-use reset links. Invalidate access on blocking, role changes, password reset and logout. Use a local mail catcher during development. Verify uploaded file type, size and ownership. Keep secrets out of client builds, logs and example configuration.

Use unit tests for module rules, permissions and aggregates, API integration tests against an isolated database and browser tests for the two interfaces. Suggested tools are Vitest, Supertest and Playwright. Map each T ID to a test file or documented manual procedure. Record the command, date, build and result. For missing credentials or external infrastructure, report the exact unverified step. Do not silently skip checks.

## Workbook requirements

The following sections preserve the supplied feature rules, sample courses, execution tasks and acceptance tests. Status cells represent the planning baseline. Verify current implementation separately.


## Pages

| Sl. No. | Page | Area | What the user can do |
| --- | --- | --- | --- |
| 01 | Login and reset | Shared | Sign in, recover a password or sign out. |
| 02 | Dashboard | Staff | Open the lists behind the counts for the current role. |
| 03 | Users and roles | Administration | Create accounts, update permissions and block access. |
| 04 | Categories | Administration | Add, rename, hide and restore categories. |
| 05 | Courses | Staff | Search by title and filter by category, instructor or status. |
| 06 | Add or edit course | Staff | Save details, fill the five modules and preview the course. |
| 07 | FAQs | Administration | Manage general, course and module FAQs. |
| 08 | Ticket inbox | Support | Assign requests, reply and follow up. |
| 09 | Feedback and ratings | Staff | Review private suggestions and moderate public reviews. |
| 10 | Course catalogue | Public | Search and filter published courses. |
| 11 | Course details | Public | Read the summary, module titles, FAQs and reviews. |
| 12 | My Courses | Student | Enrol, continue learning and see completed courses. |
| 13 | Module viewer | Student | Read module FAQs, open content and mark the module complete. |
| 14 | Help and My Tickets | Student | Search FAQs, raise a ticket and read replies. |
| 15 | Rate or give feedback | Student | Post a course review or send a private suggestion. |
| 16 | Admin Navbar | Staff | Open notifications, profile and logout from any staff page. |
| 17 | Admin Sidebar | Staff | Navigate to permitted sections on desktop or mobile. |
| 18 | Admin Profile | Staff | Update personal details and change a password. |
| 19 | Settings | Super Admin | Manage the site name, support email and notification preferences. |
| 20 | Reports | Administration | Filter enrolments, completions, tickets and ratings. Export the results. |

## Interfaces

- **Admin Panel** — Build a staff app with its own login, navigation and build command. Staff manage content, users and support according to RBAC. A student session cannot open staff pages or call staff actions.
- **Public Interface** — Build a separate site for visitors and students. Guests browse courses and Help. Signed-in students can enrol, study, ask for support and rate courses.
- **Shared data** — Use one API for both interfaces. Staff save changes through protected actions. Public pages fetch published information. Check enrolment before returning lesson content.
- **Example journey** — Publish HTML Basics in Admin and open the public catalogue. A visitor sees the course and its five titles. An enrolled student sees the lesson and its module FAQs. Staff notes remain private.
- **Release process** — Give each app its own build output, environment settings and deployment instructions. The internship team can update one interface while the other continues to use the existing API.

## RBAC

| Permission | Super Admin | Admin | Instructor | Support Agent | Student |
| --- | --- | --- | --- | --- | --- |
| Manage staff and roles | Yes | No | No | No | No |
| Create or block students | Yes | Yes | No | No | No |
| Manage categories | Yes | Yes | No | No | No |
| Create course drafts | Yes | Yes | Own drafts | No | No |
| Edit modules and preview | All courses | All courses | Assigned courses | No | No |
| Assign instructors | Yes | Yes | No | No | No |
| Publish or archive | Yes | Yes | No | No | No |
| Manage all three FAQ types | Yes | Yes | No | No | No |
| Manage support tickets | All tickets | All tickets | No | All tickets | Own requests only |
| Read private feedback | All | All | No | All | Own only |
| Moderate public reviews | Yes | Yes | No | No | No |
| View student progress | All | All | Assigned courses | No | Own only |
| Enrol and track learning | No | No | No | No | Own only |
| Submit ratings or feedback | No | No | No | No | Enrolled courses |
| View activity log | Yes | Yes | No | No | No |
| Use staff navigation | Yes | Yes | Yes | Yes | No |
| Edit staff profile | Own only | Own only | Own only | Own only | No |
| Manage site settings | Yes | No | No | No | No |
| View and export reports | Yes | Yes | No | No | No |

## Components

- **Before coding** — Check the shared component list before creating a new control. Reuse the existing control if it fits. Document any new inputs, actions and examples beside the component.
- **Shared controls** — Use Button, TextField, Select, Dialog and Alert in both apps. Support keyboard use, labels, disabled states, validation and pending submissions in one place.
- **Page layouts** — Keep AdminLayout and PublicLayout separate. The admin layout owns staff navigation. The public layout owns the student header. Both use ThemeSwitch.
- **Lists** — Use DataTable for staff lists and CourseCard for the public catalogue. Pass records and actions from the page. Show loading, empty, error and retry states consistently.
- **Course editor** — Reuse ModuleEditor for each of the five module positions. Pass the module ID, position and content. The course form handles ordering and the server checks the final count.
- **FAQ display** — Reuse FAQList in Help, course details and the lesson viewer. Pass only authorised questions for that page. Keep the expand, collapse and search behaviour consistent.
- **Review** — Change the shared button style once and check the login and course forms. Verify both apps in both themes. Keep data fetching and permission checks outside display components.

## Design System

- **Shared styles** — Define named colours, spacing, typography and focus styles once. Use the same names in both apps. Components take colours from the selected theme.
- **Light theme** — Use background #F8FAFC, surface #FFFFFF, text #0F172A and accent #1D4ED8. Use white labels on blue primary buttons. Check forms, tables, menus, links and dialogs.
- **Dark theme** — Use background #0F172A, surface #1E293B, text #F8FAFC and accent #93C5FD. Use dark labels on pale blue buttons. Avoid white panels left behind when switching themes.
- **Text and spacing** — Start with 16 px body text, 24 px page titles and a spacing scale of 4, 8, 12, 16 and 24 px. Keep forms and tables readable on phones. Allow long course titles and error messages to wrap.
- **Theme choice** — Use the device preference on first visit. Offer Light and Dark in both headers and login screens. Apply changes immediately without clearing a form. Remember the choice locally for each interface. Use Light if the device gives no preference.
- **Interaction states** — Check default, hover, focus, disabled, loading, success and error states. Show a visible keyboard focus outline. Pair status colours with text. Keep labels and messages readable in both themes.

## Login

- **Sign in** — Enter an email and password. Use Show password if needed. Check both fields. Send staff to their dashboard and students to My Courses.
- **Invalid login** — Leave a field empty or enter the wrong password. Highlight missing fields. For incorrect credentials, show “Email or password is incorrect.”
- **Repeated attempts** — Submit several failed attempts. Temporarily limit retries and tell the user when to try again.
- **Forgot password** — Enter an email and select Send reset link. Show the same confirmation for any address. Send a single-use link to a registered account.
- **New password** — Enter and confirm the new password. Reject mismatches and expired or used links. After a successful reset, end existing sessions and return to login.
- **Blocked account** — Block a signed-in user from Users. End access on the next request. Keep their saved work and progress.
- **Logout or expiry** — Log out or open a protected page after the session expires. Return to login. The Back button must not restore access to private data.

## Users and Dashboard

- **Dashboard** — Open the staff home page. Admins see student, course, enrolment and unresolved ticket counts. Select a count to open its filtered list.
- **Other roles** — Sign in as an instructor or support agent. Instructors see assigned courses and progress. Support agents see their ticket queue and new feedback.
- **User list** — Search by name or email. Filter by status and role. Show name, email, role and account status. Show a clear empty result and a Reset filters button.
- **Add user** — Enter a name, unique email and role. Send an account setup link. Admins can create students. Only a Super Admin can add staff. Reject duplicate emails regardless of case.
- **Role change** — Select a user and change their role. Apply permissions on the next request. Prevent removal or blocking of the last active Super Admin.
- **Access check** — Open a restricted page or submit an action directly. Check role and record ownership on the server. Deny unauthorised changes even if the menu is hidden.
- **Activity log** — Change a role, block a user or publish a course. Record who acted, what changed, the affected record and the time. Keep passwords and reset links out of the log.

## Admin Navbar

- **Header** — Open any staff page. Show the site name, page title, notifications and signed-in user’s name and role. Select the site name to return to the staff dashboard.
- **Notifications** — A student replies to an assigned ticket. If staff alerts are enabled, notify the assigned agent. Show the unread count and open the ticket when selected.
- **Read status** — Open an alert or choose Mark all as read. Update only this user’s unread count. Show “No new notifications” when the list is empty.
- **Account menu** — Select the user’s name. Show My Profile and Log out. Close the menu when the user presses Escape or clicks outside it.
- **Small screens** — Open the panel on a phone. Keep the menu button, notifications and account menu accessible. Shorten long page titles without hiding the controls.
- **Theme** — Select Light or Dark in the navbar. Apply the choice to every admin page. Keep the preference after refresh.

## Admin Sidebar

- **Menu items** — Sign in as Super Admin. Show Dashboard, Users, Roles, Categories, Courses, FAQs, Tickets, Feedback and Ratings, Reports, Activity Log and Settings.
- **Role access** — Sign in as Admin, Instructor or Support Agent. Admins have no Roles or Settings link. Instructors see Dashboard and Courses. Support agents see Dashboard, Tickets and Feedback.
- **Current page** — Open Add Course or edit an existing course. Keep Courses highlighted. Refreshing the page preserves the selected section.
- **Collapse menu** — Collapse the desktop sidebar and expand it again. Keep links usable with keyboard focus and readable labels. Remember the preference for that account.
- **Mobile drawer** — Tap Menu on a small screen. Open the sidebar over the page. Close it on selection, Escape or a tap outside. Return focus to Menu when dismissed.
- **Permission change** — A Super Admin removes access while a page is open. On the next request, deny the action, refresh the available links and offer a return to the dashboard.

## Admin Profile

- **View profile** — Choose My Profile from the account menu. Show the signed-in staff member’s name, email, role and optional profile photo. Use initials if no photo exists.
- **Edit details** — Change the display name or replace the photo. Require a non-empty name. Accept JPG or PNG images. If an upload fails, keep the previous photo and offer Retry.
- **Protected fields** — Try to edit the account email, role or status from the profile. Keep these fields read-only. Reject attempts to change them through the profile form on the server.
- **Save or cancel** — Choose Save changes or Cancel. After a successful save, update the navbar and profile. Cancel restores the last saved details.
- **Change password** — Enter the current password and type the new password twice. Reject an incorrect current password or mismatched entries. On success, end existing sessions and ask the user to sign in again.

## Settings

- **Access** — Open Settings as Super Admin. Load the current site preferences. Deny other roles access to the page and to the save action.
- **Site name** — Update the name shown in the header. Require a non-empty name. After saving, show it in the staff and student headers on refresh.
- **Support email** — Enter the address students should use for help. Check the email format. Show the saved address on the Help page alongside Create ticket.
- **Ticket alerts** — Switch staff alerts for new student replies on or off. Apply the change to future notifications. Keep previous alerts, student messages and ticket history intact.
- **Save settings** — Review the changes and select Save or Cancel. Save all valid changes together. Cancel leaves the current settings in place. Record the staff member, changes and time in the activity log.
- **Save failure** — Try saving an invalid email or interrupt the connection. Keep the previous settings active. Identify the field to correct or offer Retry without clearing the form.

## Reports

- **Open reports** — Sign in as Admin or Super Admin and select Reports. Choose Enrolments, Completions, Support Tickets or Ratings. Restrict both report data and downloads to these roles.
- **Filter records** — Select a start and end date. Optionally filter by category or course. Include both dates. Reject an end date before the start date. Clear filters restores all records.
- **Enrolments** — Choose Enrolments and group by course. Count each student once per course using the enrolment date. A student enrolled in two courses counts once in each.
- **Completions** — Choose Completions for the same period. Count students who first finished all five modules during the period, even if they enrolled earlier. Revisiting a lesson adds no completion.
- **Support tickets** — Choose Support Tickets and filter by status. Group tickets created during the period by current status. Include general tickets when no course filter is applied.
- **Ratings** — Choose Ratings for a course. Show the count and average of visible scores by original submission date. Display “No ratings yet” when none qualify.
- **Export CSV** — Apply filters and select Export CSV. Download the same grouped rows and column headings shown on screen. Exclude student emails, private feedback and ticket messages.
- **No results** — Choose a period with no matching data. Show “No records found”, disable export and offer Clear filters. If loading fails, show Retry.

## Categories

- **Add category** — Enter a name and optional description. Select Active or Inactive. Save the category. Only active categories can be selected for new courses.
- **Duplicate name** — Enter “design” after saving “Design”. Ignore spaces at either end and differences in case. Ask for another name.
- **Edit** — Rename a category that has courses. Keep the linked courses. Show the new name in the catalogue and filters.
- **Deactivate** — Confirm after reviewing the number of linked courses. Hide the category and its courses from browsing and new enrolments. Existing students keep access to published lessons.
- **Restore** — Activate the category again. Show its published courses again. Drafts and archived courses stay hidden.
- **Delete** — Try to remove a category with linked courses. List the affected courses. Require reassignment before deletion. Confirm before deleting an empty category.

## Course Creation

- **Course list** — Search by title or filter by category, instructor and status. Show the course title, category, instructor, completed module count, status and available actions.
- **Create draft** — Choose an active category and enter a title. Save a draft with five empty slots. Reject a duplicate title within the same category. Assign instructor-created drafts to their creator.
- **Course details** — Add a summary, level and instructor. Optionally add a cover image. Require the summary, level and active instructor before publishing. Use a default cover if none is supplied.
- **Module content** — Enter a title and choose text, video link or PDF for each slot. Require non-empty text, a valid video URL or a successful PDF upload. Show errors beside the affected module.
- **Order** — Move a module up or down. Renumber positions 1 to 5 and preserve each module’s ID. Reject duplicate positions and any sixth module.
- **Preview** — Open the course before publishing. Show the student layout with all five titles. Flag unfinished slots and keep the preview restricted to authorised staff.
- **Publish** — An admin selects Publish. Check the course fields, active category and exactly five complete modules on the server. If a slot is incomplete, name it and keep the draft.
- **Edit live content** — Save a change to a published course. Keep the current version visible while editing. Publish the revised version only after all checks pass. Preserve progress by module ID.
- **Archive** — Confirm removal from the catalogue. Prevent new enrolments. For the demo, existing students retain read access and saved progress. Restore to draft for review before republishing.
- **Delete draft** — Remove a draft that has never been published. Ask for confirmation. Keep published course history and enrolments by archiving instead.

## Sample Courses

| Category | Course | Module 1 | Module 2 | Module 3 | Module 4 | Module 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Web Development | HTML Basics | Page structure | Headings and paragraphs | Links and images | Forms and labels | Build a profile page |
| Web Development | CSS Basics | Selectors | Colours and fonts | Box model | Flexbox | Style a profile page |
| Design | UI Fundamentals | Visual hierarchy | Spacing | Typography | Colour contrast | Design a login form |
| Data Analysis | Excel Basics | Enter data | Sort and filter | Write formulas | Create charts | Build a sales report |

## Student Frontend

- **Browse** — Open the catalogue as a guest. Show published courses in active categories. Each card shows the cover, title, category, level and average rating.
- **Search** — Search by title and choose a category. Apply both filters together. If nothing matches, show “No courses found” and Clear filters.
- **Course details** — Open a course. Show the summary, instructor, five module titles in order, course FAQs and visible reviews. Keep lesson resources private.
- **Enrol** — Select Enrol while signed out. Ask the student to sign in and return to the selected course. Confirm enrolment once. Replace Enrol with Continue.
- **My Courses** — Open an enrolled course. Show progress and the next unfinished module. If the list is empty, offer Browse courses.
- **Learn** — Open a module and select Mark complete. Save completion once per module. Two completed modules show 40%. All five show Completed. Allow students to revisit lessons.
- **Unavailable resource** — Open a video or PDF that fails to load. Offer Retry and Report issue with the course and module filled in. Keep the last saved progress.
- **Hidden course** — Open an old link to an archived course as a new visitor. Show “Course unavailable” and a link to the catalogue. Existing students can read the archived lessons from My Courses.
- **Network error** — A list or save request fails. Show loading while waiting. On failure, preserve form entries and offer Retry. Show success only after the server confirms the save.
- **Module FAQs** — Expand a question below the lesson content. Show only published questions for this module. Offer Report issue with the correct course and module selected.
- **Public header** — Use Courses, Help, My Courses or the theme switch. Keep staff navigation out of the public header. Ask guests to sign in for My Courses. Save the selected theme.

## FAQs

- **Create** — An Admin or Super Admin enters a question and answer, then selects one of three types. Require both fields. Save as Draft until published. Show a warning if the same question already exists in that group.
- **General** — Select General. Example question is “How do I reset my password?” Clear course and module selections. Publish in Help where guests and students can read it.
- **Course** — Select Course and choose HTML Basics. Example question is “Do I need coding experience?” Require a course. Show the answer on HTML Basics only when the course is publicly available.
- **Module** — Select Module, HTML Basics and Forms and labels. Example question is “How do I connect a label to an input?” Require a module that belongs to the selected course. Show the answer inside that lesson only to students with access.
- **Change scope** — Change the course or switch to General. Clear invalid selections. Reject a mismatched module even if the form is bypassed. Remove the old placement when the edit is published.
- **Reorder** — Move a module or change the display order of its FAQs. Keep questions attached to the module ID. Show FAQs in the saved order within their group.
- **Publish or hide** — Preview, edit, publish or hide an answer. Only published answers appear in the relevant view and search. Hidden questions disappear after refresh.
- **Find help** — Search within Help, a course or a lesson. Search only the questions available in that view. For no matches, offer Create ticket. Guests sign in first.
- **Archived lessons** — Open a module in an archived course. Existing students with read access can still read its published module FAQs. Deny access to other users.

## Support Tickets

- **Raise a ticket** — Choose a topic, enter a subject and describe the problem. Optionally select a course and module. Require a topic, subject and message. Create one Open ticket with a reference number and confirmation.
- **Assign** — Filter the inbox by status, priority or assignee. Select an agent and priority. Show the ticket in the agent’s queue. Move it to In progress when work starts.
- **Reply** — Send a reply or add an internal note. Show replies in My Tickets and notify the student in the app. Keep internal notes visible only to authorised staff.
- **Wait for details** — Ask the student for more information. Set Waiting for student. A student reply returns the issue to In progress.
- **Resolve** — Add a resolution and mark the ticket Resolved. The student can confirm and close the ticket or reopen it with a reason. Reopening returns it to Open with its history.
- **Closed ticket** — Try to reply to a closed ticket. Keep the conversation read-only. Offer a new ticket referencing the old one.
- **Privacy** — Open a ticket belonging to a different student. Deny access to its details and replies. Students can view only their own conversations.

## Feedback and Ratings

- **Private feedback** — An enrolled student selects a course, chooses a topic and enters a suggestion. Require a message. Save it as New in the staff inbox. Show the student a confirmation.
- **Follow-up** — An admin or support agent reviews the suggestion. Move it to In review or Addressed. Keep the message private and separate from public reviews.
- **Course rating** — An enrolled student selects 1 to 5 stars and optionally writes a review. Accept whole stars only. Save one rating per student per course. Reject submissions from users who have not enrolled.
- **Edit rating** — Change an existing rating or remove it. Update the same record or remove it. Refresh the average and count on both the catalogue and course page.
- **Average** — Two students give 4 and 5 stars. Show 4.5 out of 5 from 2 ratings. When no ratings are visible, show “No ratings yet”.
- **Moderation** — An admin hides a review and records a reason. Remove its comment and score from public results. Restore both if the admin reverses the decision. Never change a student’s score.

## Execution Plan

| Task | Work to finish | Developer QA and test IDs | Work status |
| --- | --- | --- | --- |
| Project setup | Create separate admin and public apps, a shared API and sample accounts for each role. | T27. Start each app independently and check the two entry points. | Not started |
| Shared components | Build reusable buttons, fields, alerts, lists and a theme switch. Set colours and spacing for both themes. | T28, T29. Check both apps at phone and desktop widths. Reload each theme. | Not started |
| Login | Build staff and student login, logout, expiry and password recovery. | T01, T02, T30. Check invalid login, used links and expired sessions. | Not started |
| Users and roles | Add account controls, role checks, staff menus and the activity log. | T03, T04, T22, T31. Try direct links and restricted actions. | Not started |
| Categories and drafts | Add category management, course list, draft form and instructor assignment. | T05, T32. Reopen a draft and verify it stays private. | Not started |
| Modules | Build five module slots, file checks, preview, publish and revision history. | T06–T09. Try four, five and six modules. Reorder and republish. | Not started |
| Public catalogue | Connect categories, search, details and archive actions to published data. | T10, T33. Check visibility after editing, hiding and restoring. | Not started |
| Student learning | Build enrolment, My Courses, lesson access and saved progress. | T11, T12, T18, T19. Check repeat clicks and archived lessons. | Not started |
| FAQ management | Add general, course and module FAQs, search, sorting and visibility controls. | T13, T34–T36. Check scope, access, hiding and module order. | Not started |
| Support | Build ticket creation, assignment, replies, alerts, internal notes and reopening. | T14, T15, T21, T37. Use two students and one agent. | Not started |
| Feedback and dashboard | Add private feedback, rating moderation and role-specific totals. | T16, T17, T20. Compare dashboard counts with the lists. | Not started |
| Profile and settings | Connect profile edits, password changes, site name, Help email and staff alerts. | T23, T24, T38. Verify changes from both interfaces. | Not started |
| Reports | Add date and course filters, enrolment and completion counts, ratings, tickets and CSV export. | T25, T26. Compare downloads with filtered rows and check denied access. | Not started |
| Regression and fixes | Run T01–T38 on the release candidate. Fix defects and retest affected workflows. | Repeat the main student and staff journeys in both themes. Record open issues. | Not started |
| Handoff rehearsal | Prepare build steps and configuration examples. Rehearse both builds with the internship team if available. | T39, T40. Verify both builds and rollback in a test environment. Record pending deployment checks. | Not started |

## Dev QA

- **Start of day** — Enter the owner in Execution Plan and review any open defects. Choose the listed test IDs and prepare sample data. Use two students for privacy tests.
- **Check each change** — Run the affected component tests and API checks. Try valid, missing, duplicate and unauthorised inputs. Confirm failed requests leave saved records unchanged. Check both screen messages and stored values.
- **UI review** — Use a narrow phone view and a desktop view in Light and Dark. Navigate with the keyboard. Check menus, forms, tables, loading, empty results and failed saves. Attach a screenshot for layout issues.
- **Record evidence** — Set each result in Test Scenarios. In Execution Plan record the build, actual test date and evidence link or bug ID. Pass requires the expected outcome. Use Fail for a mismatch, Blocked when a dependency prevents testing and Not run for untouched cases.
- **Log and retest** — Create one Bug Log row per defect. Enter steps, expected and actual results, owner and severity. Fix on a new build. Repeat the failing steps and related cases. Close only after a successful retest. Reopen if it fails.
- **End of day** — Update the work and QA columns. Note any blocker, next action and revised date in the last column. Mark Done only when all assigned checks pass. Keep the original target date visible when work slips.
- **Before release** — Repeat the full test set on the candidate build. Prioritise access violations, lost data and blocked login or course flows. Hold release for unresolved critical or high issues, failed required checks or missing evidence. Record lower priority issues for follow-up.

## Deployment

| Stage | Proposed owner | Action | Evidence to record | Status |
| --- | --- | --- | --- | --- |
| Handoff | Developer | Share the release version, setup steps, build commands, example configuration and test summary. | Record the version and links to the instructions. Keep credentials out of the workbook. | Pending |
| API and data | Internship team | Configure the API, database, resource storage, email and permitted origins for both apps. | Verify test accounts, reset links and lesson access in the target environment. | Pending |
| Admin Panel | Internship team | Build the staff app separately. Configure its URL, API address and refresh handling. | Record the admin URL and build version. Check login, role restrictions and publication. | Pending |
| Public Interface | Internship team | Build the student site independently. Configure its URL, API address and course links. | Record the public URL and version. Refresh a course link and check the catalogue. | Pending |
| Live checks | Developer and team | Publish a test course in a controlled environment. Check the five modules, FAQs, tickets and both themes. | Record test results and remove test data. Repeat safe checks on the live URLs after release. | Pending |
| Rollback | Internship team | Keep the last working builds. If a critical check fails, pause rollout and restore the affected version. | Record the restored version. Repeat login, catalogue and course access checks. | Pending |

## Test Scenarios

| ID | Area | What to try | Expected result | Result |
| --- | --- | --- | --- | --- |
| T01 | Login | Sign in with a wrong password, then with a valid one. | The first attempt fails. The second opens the correct home page. | Not run |
| T02 | Recovery | Use a reset link twice and try an expired link. | Only the first valid use succeeds. | Not run |
| T03 | Access | Block a signed-in account and refresh. | Protected content is unavailable. | Not run |
| T04 | RBAC | Try to publish as Support Agent and edit another instructor’s draft as Instructor. | Both actions fail and the course stays unchanged. | Not run |
| T05 | Categories | Create Design twice with different capitalisation. | Only one category exists. | Not run |
| T06 | Draft | Fill four modules and leave the fifth empty. Try to publish. | The error identifies module 5. Students cannot see the draft. | Not run |
| T07 | Publish | Complete the last slot and publish HTML Basics. | The course appears under Web Development with five titles in order. | Not run |
| T08 | Module limit | Submit six modules or reuse position 3. | Reject both saves. Keep the last valid course intact. | Not run |
| T09 | Editing | Reorder two modules and preview before republishing. | Students see the old order until publication. Progress follows the same module. | Not run |
| T10 | Visibility | Hide a category and restore it. | Courses disappear from search and return only if published. | Not run |
| T11 | Enrolment | Open a lesson as a guest, then sign in and click Enrol twice. | Guest access fails. The student gets one enrolment. | Not run |
| T12 | Progress | Complete two modules, refresh, then finish all five. | Progress stays at 40% after refresh and reaches 100% at completion. | Not run |
| T13 | FAQ | Publish a course FAQ, verify it in two courses, then hide it. | Only the selected course shows it. Hiding removes it. | Not run |
| T14 | Tickets | Raise a ticket, add a staff note, reply, resolve, reopen and close after a second resolution. | The thread retains all replies. The student never sees the internal note. | Not run |
| T15 | Privacy | Use a second student account to open the first student’s ticket. | The second student cannot read or change it. | Not run |
| T16 | Feedback | Submit a private suggestion and check the public page. | The staff inbox receives it. The public page shows no suggestion. | Not run |
| T17 | Ratings | Rate 4 and 5 from two accounts. Change 4 to 3, then hide the 3-star review. | The average moves from 4.5 to 4.0 to 5.0. One rating remains visible. | Not run |
| T18 | Errors | Search for a missing title and simulate a failed lesson load. | Search offers Clear filters. The lesson offers Retry and Report issue. | Not run |
| T19 | Archive | Archive a course and try it as a new visitor and an existing student. | New enrolment is unavailable. The existing student can still read the material. | Not run |
| T20 | Dashboard | Create an Open ticket and compare the dashboard with the inbox. | The unresolved count increases by one and opens the matching list. | Not run |
| T21 | Admin Navbar | Reply to an assigned ticket with staff alerts enabled. Open the alert as the agent. | The correct thread opens and the unread count falls by one. | Not run |
| T22 | Admin Sidebar | Open the menu as an instructor on a phone. Try a direct link to Settings. | Only Dashboard and Courses appear. Settings access is denied. | Not run |
| T23 | Admin Profile | Change the display name and sign in again. Try to edit the role. | The navbar retains the new name. The role stays unchanged. | Not run |
| T24 | Settings | Save an invalid support email, then a valid one as Super Admin. | The invalid save leaves the old value intact. Help shows the valid address after refresh. | Not run |
| T25 | Reports | Filter one course with two enrolments and one completion in the period. Export each report. | The CSV totals match the screen. The reports show two enrolments and one completion. | Not run |
| T26 | Report access | Try to download a report as Support Agent. Then choose an empty period as Admin. | The agent is denied. The admin sees no records and export is disabled. | Not run |
| T27 | Interfaces | Start each app separately. Try the admin URL with a student account. | Each app loads independently. The student cannot access staff data. | Not run |
| T28 | Components | Use shared fields and buttons on both login forms. Submit twice with a slow connection. | Labels and validation match. Only one request is pending per form. | Not run |
| T29 | Themes | Switch themes in both apps, refresh and check phone and desktop views using the keyboard. | Each app remembers its choice. Text, focus and errors remain visible. | Not run |
| T30 | Session | Log out, use Back and reopen a protected URL after expiry. | Private information stays hidden and login is required. | Not run |
| T31 | Activity log | Change a role as Super Admin and check the log. | The entry identifies the actor, change and time without passwords. | Not run |
| T32 | Draft | Save a draft and reopen it. Search for it as a guest. | Staff see the draft. Public results exclude it. | Not run |
| T33 | Publication | Edit a live course title, save a draft, then republish. | The public title changes only after publication and refresh. | Not run |
| T34 | General FAQ | Publish a general answer, find it as a guest and then hide it. | Help shows it only while published. It is absent from course FAQ lists. | Not run |
| T35 | Module FAQ | Add a question to module 2, move it to position 4 and check with an unenrolled account. | The question follows the module ID. Other modules and unenrolled users cannot access it. | Not run |
| T36 | FAQ validation | Select a module from another course. Then change the FAQ to General. | Reject the mismatch. General clears both course and module fields. | Not run |
| T37 | Ticket alerts | Turn off staff alerts and add a student reply. | The reply remains in the ticket. No new staff alert appears. | Not run |
| T38 | Settings | Change the site name and reload both headers. Try as a regular Admin. | Both headers show the saved name. Only Super Admin can change it. | Not run |
| T39 | Build rehearsal | Build and start each app from the handoff instructions. Reload a nested link in each. | Both builds use the intended API. Admin pages stay protected and student links load. | Not run |
| T40 | Rollback rehearsal | In a test environment restore the previous public build and repeat login and course access. | The previous version works. The admin app stays available and progress is intact. | Not run |

## Final deliverables

Deliver the working repository, setup guide, environment templates, development seed, independent build commands, component examples, automated tests, manual QA evidence, bug log and separate deployment instructions. Include a coverage table for all 20 items and T01–T40. At completion report what runs, what was tested, what remains and exactly how to reproduce the main demo. Do not mark the release ready until required checks have passed.