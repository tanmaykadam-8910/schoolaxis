# School Axis — Security & QA Audit Report

**Audit date:** 1 January 2027 (final static re-check)  
**Source:** `SchoolAxis_Gmail_Class_Demo_Final.zip` (latest Gmail/Class/Demo build)  
**Result:** Static source checks passed after fixes. Live Firebase production checks were not possible from this workspace.

## Architecture verified

- The current ERP data store is **Firebase Realtime Database (RTDB)**, not Firestore.
- `database.rules.json` denies client `.read` and `.write` at the root. Browser ERP data operations go through callable Cloud Functions using the Admin SDK.
- `firestore.rules` is deny-all because no application Firestore data access was found in the current source.
- `storage.rules` applies same-school claims and role restrictions, validates image/PDF MIME types and sizes, and denies unmatched paths.
- Cloud Functions derive school scope from validated auth claims and active school membership; callers do not get to select another school for ordinary school operations.
- Teacher read/write paths re-check assigned class. Parent family sessions require verified Gmail and a current student email-link mapping. Super Admin functions require the `super_admin` custom claim.

## Bugs and weaknesses fixed in this audit

1. Student and parent class-scoped result queries could show class-targeted shared material from another class. Student/parent queries now use the linked student's class where the module supports class scoping, and class-targeted shared rows are filtered against that class.
2. Student/parent profile API responses could include legacy/direct height, weight, six-month update timestamps, profile history or private photo path fields. These are now removed from those role responses.
3. Student account profile class is now loaded from the student's own school profile path and returned as a trusted class field; it is not accepted from a caller-supplied request parameter.
4. Session-revocation message incorrectly directed Gmail users to Phone OTP; it now tells them to use registered Gmail + password.
5. Store catalogue reads are now split into bounded settings/items/orders queries; parent/student orders are filtered by indexed requester UID, and manager order reads are capped at 100.
6. Bus-location authorization now checks the student profile directly and with an indexed UID query instead of downloading all student profiles.
7. RFID attendance resolves card IDs through indexed, capped queries and rejects duplicate assignments. RTDB indexes were added for store order, RFID and bus lookups.
8. Existing audit fixes retained: strict calendar-date validation; non-negative numeric and required-field validation; unique indexes for duplicate-prone records; idempotent bulk attendance; atomic fee-installment reservation; public enquiry phone/IP rate limiting; RFID timestamp/nonce replay protection; safe image/PDF upload MIME restrictions; ID-card XSS-safe output and popup handling; store closed/offline transaction checks; bounded list queries and mobile CSS.

## Security answers

### 1. Are database rules locked?

**Yes at source level:** RTDB root `.read:false` and `.write:false`; Firestore is deny-all. This prevents direct Firebase client SDK access to database records. It does not by itself secure Admin SDK Cloud Functions; those functions must enforce identity, role, school and record ownership. The audit found those checks in the main school CRUD and sensitive ID/profile flows.

### 2. Are API keys or secrets public?

- The Firebase Web API key is present in browser config and the Messaging service worker. This is expected for Firebase web apps and is not an Admin/service-account secret. It should still be restricted by allowed HTTP referrers and the required APIs in Google Cloud Console.
- Static scan found no Razorpay live secret, MSG91 auth secret, Meta access token, service-account private-key block, or private credential JSON in the audited source tree.
- App Check is **not integrated/enforced** in this build. Enable it after configuring the web provider and testing all existing clients; do not enforce it before clients send valid App Check tokens.

### 3. Can one school's Principal see another school's data?

Ordinary school calls use the authenticated `schoolId` claim and active membership record as their path scope. Teacher queries additionally verify class assignment; parent queries are checked against a verified email-to-student link. Cross-school inspection is reserved to Super Admin functions. A full production proof still requires two real test schools and negative access tests in Firebase Emulator/production staging.

### Storage scope note

The `teaching/` Storage path is readable by authenticated members of the same school for shared educational materials. It is not currently class-partitioned at the Storage path/rule level. Do not place confidential class-only, HR or assessment answer-key files in that shared path. HR files use the restricted HR path; sensitive student profile photos use the restricted photo path and short-lived signed URLs.

## Spark plan / read-cost note

- Lists are capped (typically 200 in portal views; bounded server operations use explicit caps). Teacher/student/parent class filtering and indexed fields reduce broad reads. Dashboard metrics use bounded date queries and cached counters.
- This is not a Spark-only deployment: Cloud Functions (especially scheduled functions), Cloud Scheduler and server-side integrations require a billing-enabled Firebase plan in production. Review billing and budget alerts before deployment.

## Static checks executed

- `npm --prefix functions run check` — PASS.
- `node security-smoke-check.cjs` — 16/16 static checks pass, including bounded store reads, indexed bus/RFID lookups and duplicate RFID rejection.
- `node --check` across 29 JavaScript/CommonJS files — PASS.
- JSON parse across project JSON files — PASS.
- HTML: 5 pages checked; 0 duplicate IDs; 0 missing local script sources; 4 inline scripts passed syntax check — PASS.
- Mobile wrapper web assets synchronized (19 files) — PASS.
- Secret-pattern scan (excluding the expected public Firebase browser key) — no private secret pattern found.
- RTDB root deny, Firestore deny-all and Storage catch-all deny confirmed by source inspection.

## Not performed / required before real student data

- No access to the owner's live Firebase Console, Auth users, billing account, Storage bucket or secrets was available.
- Firebase Emulator rules tests, actual cross-school negative requests, real Gmail/OTP, Razorpay sandbox, push/SMS/WhatsApp, QR camera, file upload/download and concurrent store-order tests were not run.
- Firebase rules compiler/deploy was not run from this workspace.
- Static checks are not a guarantee of zero crashes or production security. Deploy to a staging project, run `SECURITY_TEST_CHECKLIST_MR.md`, then use production only after pass.
