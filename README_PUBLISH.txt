SCHOOL AXIS ERP — GO DIGITAL
============================
Default language: English. The selector includes 22 Scheduled languages of India; translation coverage is partial. School Axis branding is applied throughout.

WHAT THIS ZIP CONTAINS
----------------------
- Responsive PWA school portal: index.html
- Super Admin portal: super-admin.html
- Public school website: website.html?school=SCHOOL_ID
- Online admission application: admission.html?school=SCHOOL_ID
- Super Admin service setup: integrations-admin.html
- 32 server-side ERP collections and Firebase Cloud Functions.
- Parent Family Email Login: one verified email can open multiple linked children/classes across schools; includes Switch Child and Remember Me.
- Razorpay subscription, fee-invoice and admission-application payment flows with server verification.
- Fee installment invoice generation, concession calculations, daily late-fee maintenance and reminders.
- Class roster attendance, absence alerts, FCM, MSG91 SMS and WhatsApp template dispatch source; consent-based admission CRM follow-up at 09:00 IST.
- Timed quiz session, server-side auto-grading, report-card generation, payroll calculation.
- Driver GPS live updates (foreground browser), parent location lookup and approximate 5-minute stop alerts.
- RFID attendance webhook with device-specific key, timestamp and per-event nonce.
- Daily scheduled compressed Cloud Storage backups (30-day retention) and Super Admin backup status.
- Library/barcode fields and browser BarcodeDetector support where the device supports it; CSV and draft Tally XML exports.
- Capacitor Android/iOS wrapper source starter in mobile/ (not a built APK/IPA).
- Marathi integration, deployment, payroll, RFID, backup/restore and feature status guides.

PORTALS
-------
- index.html: Principal, Teacher, Student, Parent, Accountant, Clerk, Librarian and Driver portal.
- super-admin.html: separate Super Admin portal; requires Firebase custom claim role=super_admin.
- integrations-admin.html: Super Admin-only integration configuration, RFID device registration and backup status.
- website.html?school=SCHOOL_ID: dynamic school website.
- admission.html?school=SCHOOL_ID: public admission form with optional private document upload and optional application fee checkout.

DEPLOY FIREBASE BACKEND
-----------------------
1. Extract ZIP and open terminal in the project folder.
2. Install Firebase CLI, sign in and select the project:
   firebase login
   firebase use schoolaxis8910
3. Enable Firebase Authentication -> Phone and Email/Password; add your Hosting domain under Authorized domains; enable Realtime Database and Cloud Storage.
4. Install Functions dependencies and run syntax checks:
   cd functions
   npm install
   npm run check
   cd ..
5. Add all required secrets using the Firebase CLI (it prompts for each value):
   firebase functions:secrets:set RAZORPAY_KEY_SECRET
   firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET
   firebase functions:secrets:set MSG91_AUTH_KEY
   firebase functions:secrets:set MSG91_TEMPLATE_ID
   firebase functions:secrets:set MSG91_SENDER_ID
   firebase functions:secrets:set META_WA_ACCESS_TOKEN
6. To connect family accounts, see `FAMILY_ACCOUNT_SETUP_MR.md`. Enter the same verified Parent Email in every sibling's Student Profile. For existing records, run `migrate-parent-email-links.cmd` once from a trusted owner PC.
7. On a trusted owner PC, run `connect-super-admin.cmd`; it assigns the Super Admin custom claim and creates the first username `tanmay` with a randomly generated one-time password printed only in the trusted local terminal. Change this temporary password immediately after first login. This requires the local service-account JSON path; never upload that file.
8. Deploy all Firebase resources:
   firebase deploy --only functions,hosting,database,storage
9. Open:
   School portal: https://YOUR_HOSTING_DOMAIN/index.html
   Super Admin: https://YOUR_HOSTING_DOMAIN/super-admin.html
   Integrations: https://YOUR_HOSTING_DOMAIN/integrations-admin.html
   Website: https://YOUR_HOSTING_DOMAIN/website.html?school=SCHOOL_ID
   Online admission: https://YOUR_HOSTING_DOMAIN/admission.html?school=SCHOOL_ID

INTEGRATION CONFIGURATION
-------------------------
- Razorpay: use Test Mode first; Super Admin sets public Key ID and rates; secrets are Functions secrets; register the deployed payment webhook and verify signature events.
- Push: Firebase Console -> Project Settings -> Cloud Messaging -> Web Push certificates; create VAPID key and save its public part in integrations-admin.html. Users must permit notifications per device.
- SMS: set the MSG91 secret values above; use the school's DLT-registered template, Sender ID and variable order. Admission enquiries/applications must have a follow-up date and explicit SMS/WhatsApp opt-in.
- WhatsApp: set Meta Cloud API access token secret; in integrations-admin.html set Phone Number ID, approved two-variable body template, language and Graph API version.
- Admission fee: configure `applicationFeeAmount` in the school profile. Public form uploads go to a private Storage location; staff receive short-lived signed document links.
- RFID: register each device in integrations-admin.html, copy the one-time device key into the trusted vendor bridge, and use RFID_BRIDGE_PROTOCOL_MR.md.
- Transport: create a busRoutes record with the assigned driver UID and valid stopsJson coordinates; set routeId in linked student profiles. Driver must keep the portal in foreground for browser GPS updates.
- Backup: dailyCloudBackup requires Functions Scheduler and private Storage access; check status in integrations-admin.html and follow BACKUP_RESTORE_MR.md for a controlled restore drill.

ANDROID / IOS WRAPPER SOURCE
----------------------------
Open the `mobile` folder in a terminal, run `npm install`, then `npm run android:add` or `npm run ios:add`. Android requires Android Studio. iOS requires macOS and Xcode. See README_MOBILE_APPS_MR.md. This ZIP does not contain native project folders or a signed APK/IPA.

SECURITY / HONEST LIMITATIONS
-----------------------------
- School Portal roles sign in with the Gmail + Password registered by the school. Principal Gmail is set by Super Admin; Class Teacher Gmail and one or more assigned classes are set by Principal. Teacher login shows connected classes and student counts, then Open Class / Switch Class. Student, Accountant, Clerk, Librarian and Driver accounts are created with Gmail by Super Admin. Parents create a verified Gmail + Password Family account and see only Student Profiles explicitly linked by the school using Parent Email. Forgot Password sends a reset link to the registered Gmail. Super Admin owner login/recovery is separate and may use owner Phone OTP. Passwords are never stored in plaintext or shown to Super Admin.
- External providers and hardware are not connected by merely extracting this ZIP. Set credentials, get provider approval/consent and perform end-to-end tests.
- Browser GPS only runs while the page is active; background tracking requires native plugin wiring and OS permissions. Stop ETA is a straight-line approximation, not road navigation.
- RFID webhook protocol and sample sender are included; no specific reader SDK/hardware is bundled.
- Tally export is CSV/draft XML; there is no direct Tally API sync.
- Payroll draft uses attendance + approved LWP unique weekdays, but CL/SL policy, overtime, PF, ESI, professional tax and statutory deductions require accountant-approved rules.
- Report-card default grades must be configured/verified for the specific board and school.
- Native app source starter is included; signed APK/IPA, store setup, native push/background GPS bridging and store approvals are not included.
- Backups are scheduled source code; production schedule/bucket billing and restore tests must be completed before relying on them.
- Functions syntax/static checks are not a substitute for Firebase Emulator, provider sandbox, hardware or production security tests.

Do not use real student records until Firebase Email/Password (and Super Admin Phone OTP if enabled), custom claims, Functions, Database/Storage rules, payment test flow and role permissions have been deployed and validated. Store only necessary personal data and apply the school's privacy, retention and access policies.


SDK versions in this package
----------------------------
Cloud Functions runtime: Node.js 22
firebase-admin: ^14.7.0
firebase-functions: ^7.4.1
Capacitor wrapper source: 8.7.x (Android/iOS starter only; no signed APK/IPA included)

Before live use, install Functions dependencies in the functions folder, deploy Realtime Database and Storage rules, configure Functions secrets, enable Email/Password and Super Admin Phone OTP as required, configure FCM, connect the required WhatsApp/SMS/Razorpay accounts and run sandbox/emulator tests. Hardware integrations require a compatible RFID reader and vendor bridge.


SUPER ADMIN PHONE OTP SETUP
---------------------------
1. See OTP_SETUP_GUIDE_MR.md for Firebase Phone provider, India (+91) SMS region policy, authorized domains and billing checks.
2. On a trusted Windows owner computer, run connect-super-admin.cmd once. It asks for the owner phone and local service-account JSON path. Never upload that JSON.
3. Deploy Hosting and Functions, then open /super-admin.html on HTTPS and use the same phone for OTP.
4. If OTP delivery fails, follow the exact Firebase error guidance in the portal and OTP_SETUP_GUIDE_MR.md.
5. The first Super Admin credentials created by the setup script are Login ID `tanmay` and temporary Password `8910`. A new password (minimum 8 characters with letters and numbers) is mandatory on first username/password login.
6. For existing school users, run `node migrate-login-ids.js` from the `functions` folder with the trusted service-account credential. They can then sign in by mobile OTP and set their own password.

Student ID Cards / QR / Six-Month Updates / Store
------------------------------------------------
- Student ID & Profile tab is visible to Principal, Teacher and Clerk roles.
- Assign teachers a Class Teacher for value in Manage Teacher Accounts (comma separated, e.g. 5-A, 6-B). Existing teacher assignments can be updated in the Staff module using the teacher UID record.
- Search by student name and/or class; generate/print a unique QR ID card. Reissue revokes the previous QR. QR scan must happen inside authenticated staff portal.
- Load Due Student Profiles; the Principal or assigned Class Teacher enters height, weight and a fresh photo every six calendar months.
- Photo upload path requires Firebase Storage rules in storage.rules. Deploy the Storage rules with the rest of the project.
- School Store defaults CLOSED. Principal/Clerk/Librarian adds stock and opens the store. Students/Teachers can see availability and place pickup orders only while the store and their device are online. Backend transaction prevents overselling.
- Camera QR scan requires HTTPS, permission and a current Chromium browser supporting BarcodeDetector. Name/Class search is the fallback.
- Run the Firebase Emulator rules checks, privacy review, revoked-QR tests, photo upload tests, inventory race/closed-store tests and restore tests before production.


Student profile photo signed URL setup
-------------------------------------
Student profile photos are no longer directly readable by Class Teachers from Firebase Storage.
The callable `getStudentProfilePhotoUrl` checks the teacher's assigned class and returns a 60-second signed URL.
If signed URL generation fails, grant the Cloud Functions runtime service account the
`roles/iam.serviceAccountTokenCreator` role on itself in Google Cloud IAM, then redeploy Functions.
After deploying the single-current-QR token-pointer update, reissue any ID cards printed by older builds.


LOGIN UPDATE — GMAIL + CONNECTED CLASSES
---------------------------------------
- Principal Gmail is added by Super Admin in Add / Edit School. A password setup/reset link is sent when required.
- Principal adds each Class Teacher with a Gmail address and comma-separated class assignments (e.g. 5-A, 6-B).
- Teacher signs in using that registered Gmail and password. The app shows assigned classes and student counts.
- Teacher selects Open Class and can use Switch Class to move only among assigned classes.
- Demo Mode is available in More options and on the connected-class screen. It signs out of any live Firebase session first, uses sample data only and is read-only.
- Enable Firebase Authentication Email/Password, set authorised Hosting domains, deploy Cloud Functions and Hosting. Email verification is required.
- See TEACHER_GMAIL_CLASS_LOGIN_MR.md for the full Marathi setup steps.
