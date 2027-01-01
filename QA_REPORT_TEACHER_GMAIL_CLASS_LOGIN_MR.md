# School Axis — Teacher Gmail / Connected Classes QA Report

## Requested login flow implemented

1. School Portal sign-in accepts the Gmail address registered by the school and its password.
2. The Principal adds a Class Teacher from **Manage Teacher Accounts**, enters the Teacher Gmail and one or more class/divisions (for example `5-A, 6-B`), and sends a Firebase password setup/reset link.
3. After verified Gmail/password sign-in, a Class Teacher sees the number of connected classes and a card for each assigned class, including its connected student count.
4. **Open Class** re-queries the connected-class endpoint before opening, so a stale/unassigned class cannot be selected from an old screen.
5. **Switch Class** returns to the connected class picker. Server-side functions check each requested class against the teacher's current assignment.
6. **Try Demo Mode** is available inside **More options** on the login screen and on the connected-class picker. Demo Mode signs out any live Firebase user first, uses sample records, and blocks client-side saves/deletes and live-only student/advanced actions.
7. Forgot Password sends a reset link to the Gmail address entered on the sign-in screen.

## Additional corrections

- Report-card generation now checks the teacher's full `classTeacherFor` assignment list instead of only a legacy single `classDiv` field.
- A school-account access failure is no longer incorrectly sent to Parent Profile discovery when the Firebase token already has a school role/claim.
- Demo Mode is isolated from authenticated live sessions; returning to live classes requires signing in again.
- Service worker cache version incremented to `schoolaxis-pwa-v23`.

## Checks executed in this build environment

- `functions/npm run check`: passed for `index.js`, `extended.js`, Super Admin setup and migration scripts.
- JavaScript syntax audit: passed for root, Functions and mobile web bundle scripts.
- Inline HTML JavaScript syntax audit: passed.
- HTML audit: 10 HTML files checked; no duplicate IDs; local script/style/icon references found.
- JSON audit: passed for JSON files in project.
- `mobile/sync-web.cjs`: completed; 19 assets copied to `mobile/web-dist`.
- Feature-source checks: Gmail validation, connected-class endpoint, class switch, both demo buttons, live-session sign-out before demo, and server revalidation before opening a class all present.
- ZIP archive test: run when producing the downloadable package.

## Not verified in this environment

- Actual Firebase Email/Password sign-in, email verification, password-reset delivery, Cloud Functions deployment and connected class data in the user's Firebase project.
- Live class records, concurrent data access, or Android/iOS device testing.

Before live use: enable Firebase Authentication Email/Password, configure the Hosting authorized domain, deploy Functions/Hosting/Database/Storage rules, add Teacher Gmail accounts and class assignments, then test a Teacher Gmail account with at least two assigned classes. Do not use real student data until Firebase Emulator/security and live role tests pass.
