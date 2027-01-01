# School Axis — Gmail Login / Connected Classes QA Report

## Code changes
- Main school login is Gmail + password only. The message explains that the Gmail must be added to the school account by the Principal.
- After verified login, a teacher is routed to the server-generated Connected Classes screen.
- The screen shows the connected class count, class/division, student count and school name.
- Opening a class re-queries the backend; the selected class must still be assigned to that teacher.
- The top-bar Switch Class control returns to the connected class list.
- Temporary Demo Mode is available in Login → More options and also on the Connected Classes screen. Demo mode signs out of the live Firebase user and uses sample data; write operations in the module layer are blocked.
- The duplicate Enter-key listener on the Gmail input was removed. Pressing Enter in the Gmail field moves to Password; Enter in Password submits login.
- Auth-state routing now records the routed UID so a delayed Firebase auth-state callback does not unexpectedly reopen the class picker after a successful class selection.
- The connected-classes screen also displays the school name where available.
- PWA cache was bumped and the mobile web bundle was re-synced.

## Static checks passed
- Node syntax checks for all public JavaScript and Firebase Functions files.
- `npm run check` in `functions/`.
- HTML IDs unique across index, Super Admin, website, admission and integrations pages.
- Local HTML asset references exist.
- Firebase / Storage / Manifest / Capacitor / Functions JSON parses.
- Principal teacher Gmail form is connected to `principalCreateTeacher`.
- Teacher class picker is connected to `teacherGetConnectedClasses`.
- Open Class revalidates the class with the backend.
- Switch Class control exists and is connected.
- Both temporary Demo buttons are connected to the same isolated Demo Mode function.
- Demo write guards are present in ERP modules and student services.
- Duplicate Gmail Enter handler check passed.
- Mobile `web-dist` matches the updated source for key scripts and pages.

## Not live-tested here
- Firebase Email/Password sign-in with an actual school account.
- Password setup/reset email delivery.
- Email verification delivery and click-through.
- Real teacher custom claims and class assignments in the live database.
- Live multi-class switch on a deployed Firebase Hosting domain.

These require deploying the latest Functions/Hosting and using a real Firebase-authenticated Principal and Teacher account. Do not use this ZIP as proof of live Firebase authentication until those deployment tests pass.
