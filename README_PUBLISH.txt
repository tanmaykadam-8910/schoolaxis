SCHOOL AXIS ERP — GO DIGITAL
============================

School management starter portal for Principal, Teacher, Student and Super Admin.

BRANDING
- School Axis logo/wordmark is used in the portal and Super Admin pages.
- Brand tagline: GO DIGITAL.
- `school-axis-logo.webp`, `icon-192.webp`, `icon-512.webp` are based on the logo supplied for this update.

PACKAGE FILES
- index.html — Principal / Teacher / Student portal
- super-admin.html — Super Admin portal
- firebase-init.js — Firebase Web App initialization + optional Analytics
- language.js — Indian language selector (22 Eighth Schedule languages) and UI strings
- firebase.json / .firebaserc — Firebase CLI project configuration
- database.rules.json — Realtime Database access rules
- storage.rules — Cloud Storage access rules
- FIREBASE_RULES_GUIDE_MR.md — rules, custom-claims and deployment guide
- SCHOOL_RULES_TEMPLATE_MR_EN.md — school discipline rules template
- manifest.json / service-worker.js — installable PWA and cache
- school-axis-logo.webp / icon-192.webp / icon-512.webp — logo assets
- QA_REPORT.txt — checks run for this package

LANGUAGE SUPPORT
The selector includes all 22 languages in the Eighth Schedule: Assamese, Bengali,
Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam,
Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu,
and Urdu. Current fixed UI labels are translated where entries exist; labels not
translated in a language fall back to their source text. User-entered names, notices,
MCQ content and messages are not machine-translated.

CURRENT FUNCTIONAL STATUS — READ BEFORE REAL USE
- The demo portal's login and records still use browser localStorage. It does NOT yet
  synchronize data between devices/users through Firebase Realtime Database.
- Firebase App and optional Analytics are initialized; Database and Storage data
  operations are not yet wired into the portal.
- Included Firebase rules require Firebase Authentication custom claims `schoolId`
  and `role`. They will deny access until such claims/authentication are correctly
  implemented. Read FIREBASE_RULES_GUIDE_MR.md before deploying rules.
- Demo login checks are client-side and are not production security.
- The payment button is a demonstration; it does not initiate or verify a real payment.
- Bus location is a simulation, not live GPS tracking.
- Attendance is a demo display, not a full attendance workflow.

DEPLOY
1. Extract the ZIP to a folder.
2. Install Firebase CLI and sign in: `firebase login`.
3. Confirm the selected Firebase project: `firebase use schoolaxis8910`.
4. Host the site: `firebase deploy --only hosting`.
5. Do not deploy Database/Storage rules until Authentication and custom claims are
   implemented, paths are checked, and rules are tested. See FIREBASE_RULES_GUIDE_MR.md.

This is a demo/starter package, not a production-certified school ERP.
