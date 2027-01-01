SCHOOL AXIS — SECURITY & RELIABILITY AUDIT FIXES
================================================

IMPORTANT DATABASE NOTE
----------------------
This project uses Firebase Realtime Database (RTDB) for school data. The source does not use Cloud Firestore. `firestore.rules` is therefore deny-all by design. Do not move data into Firestore without a separate collection schema and rules review.

RTDB SECURITY
-------------
- `database.rules.json` is default-deny for every browser/client read and write. All RTDB operations must use the authenticated HTTPS Callable Functions in `functions/`.
- Storage student profile photo uploads no longer allow direct teacher writes. Teachers obtain a 5-minute signed upload URL only after the callable checks school membership, class assignment and selected class.
- `requireSchoolMember` and `requireSuperAdmin` now re-check disabled status, current custom claims and revoked sessions.
- Parent/student create operations can no longer spoof owner/student IDs. Parent/student edits are restricted to safe fields and cannot approve leave or change payment/status fields.
- Teachers can update only their own leave requests; they cannot edit another teacher's leave request.
- QR lookup no longer returns raw private photo storage paths/URLs.

VALIDATION / DATA QUALITY
-------------------------
- Server-side non-negative numeric checks are applied to fees, payments, expenses, marks, inventory, quantity, payroll and profile measurement fields.
- Invoice due amount is recomputed from amount minus paid amount when the invoice is saved.
- GR No, invoice No and library ISBN/barcode unique-index reservations are created for new/updated records. Existing records require the one-time migration described below to populate uniqueness indexes.

READ COST / SPARK NOTES
-----------------------
- General module list calls are capped at the latest 200 records, and dashboard data windows are bounded.
- Student count is cached in `schools/{schoolId}/metrics/studentCount`, with a one-time lazy bootstrap on the first dashboard request.
- Teacher class counts and ID-card name/class search use indexed fields and bounded queries. Existing student profiles require the one-time search/index migration to backfill `studentNameLower`, `grNoLower`, `classDivLower` and unique indexes.
- Super Admin school list now reads a compact `systemConfig/schoolDirectory` index rather than downloading the entire `/schools` tree. Existing schools need the one-time migration to build this directory.
- This is not a guarantee of Spark-only deployment: this build uses Cloud Functions (including scheduled functions), Razorpay and background jobs. Confirm the current Firebase billing requirements before deploying; usage and scheduled jobs can incur charges.

SECRETS
-------
- The Firebase Web API key in `firebase-init.js` and `firebase-messaging-sw.js` is a public client configuration value, not a service-account credential. Restrict it to the required APIs and allowed web referrers in Google Cloud Console.
- No service-account private key or Razorpay/Meta/MSG91 secret should be placed in the ZIP or Hosting public directory. Keep provider secrets in Firebase Functions Secret Manager.
- Super Admin bootstrap no longer embeds the weak `8910` password. It generates a random one-time password locally and prints it only in the trusted setup terminal. Change it immediately after first login.
- Hosting now ignores project docs, setup scripts, rules files and temporary/debug files.

STORAGE CORS
------------
Signed photo upload URLs require the bucket CORS configuration in `storage-cors.json`. Apply from a trusted administrator terminal with the Google Cloud Storage CLI. Use the exact deployed Hosting/Capacitor origins for your environment.

LIVE TESTS NOT PERFORMED
-----------------------
No credentials or access to the actual Firebase Console were provided. Rules, authentication, billing and Storage CORS still need deployment and Firebase Emulator/live tests before student data is loaded.


SECOND-PASS QA FIXES (2027-01-01)
--------------------------------
- Fixed a ReferenceError in teacher leave-request creation (an undefined `existing`/`recordId` check was in the create path).
- Teachers can update only their own leave requests; teacher updates now preserve ownership identity fields on all modules.
- Fixed stale/incorrect student count handling for inactive, deleted and reactivated student profiles.
- Fixed the student index query for six-month due dates by denormalizing `physicalProfileNextDueAt` and indexing it.
- Teacher connected-class counts and teacher record lists now use indexed class queries rather than scanning every student's record.
- Fee maintenance now includes older overdue invoices and reminders up to three days ahead; admission follow-ups process the oldest due records first.
- Signed photo uploads are issued only when a six-month profile update is due; saved photo metadata is checked for size and content type.
- Fixed unique-index revalidation for unchanged keys and added rollback cleanup on failed writes.
- Added server validation for required positive invoice/payment/expense amounts, payroll arithmetic bounds, and library copy counts.
- Form submit now uses `reportValidity()`, non-negative number inputs, a duplicate-submit lock, disabled button and save progress text.
- Added indexes used by login ID UID lookup; changed Super Admin bootstrap usage text to remove the old example password.
