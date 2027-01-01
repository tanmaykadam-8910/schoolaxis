# Teacher Gmail + Connected Classes — School Axis

## Login flow
1. Principal opens **Manage Teacher Accounts**.
2. Principal enters teacher name, teacher Gmail and assigned classes (example: `5-A, 6-B`).
3. The backend creates/assigns the teacher Firebase account and school role. The portal sends a password setup/reset email to that Gmail.
4. Teacher opens the email link, sets a password, verifies the Gmail address, then signs in using only the school-registered Gmail + password.
5. The server returns only classes assigned to that teacher. The teacher sees the connected class count and selects **Open Class**.
6. The top bar **Switch Class** button returns to the connected class list. The server re-checks the assignment before opening a class.

## Temporary Demo Mode
- Login screen: click **More options · Demo** and choose **Try Demo Mode (Sample Only)**.
- Connected classes screen: choose **Open Demo Class (Sample Only)**.
- Demo mode signs out of the live Firebase account and uses sample data only. Live school records are not read or modified; write actions are disabled.

## Important
- Only a Gmail address added by the school Principal can receive a teacher role and assigned classes.
- If a teacher has no connected classes, ask the Principal to add/update the Gmail and class assignments.
- Firebase Email/Password provider and email templates must be enabled in the Firebase Console.
- This source build must be deployed to HTTPS Hosting for Firebase Authentication to work.
