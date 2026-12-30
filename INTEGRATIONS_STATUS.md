# School Axis ERP — Feature and Integration Status

This guide distinguishes the source-code features included in this ZIP from integrations that still need provider accounts, hardware, configuration or acceptance testing.

## Implemented in source (deployment and role testing required)

- English first-run language default; language picker contains English plus the 22 Eighth Schedule languages. Translations are partial and missing text falls back to its source/English string.
- Firebase phone OTP login for school users and Super Admin. A Super Admin custom claim is required for the separate Super Admin portal.
- School provisioning, Principal account assignment, school status control, user account creation/activation/deactivation and session revocation.
- Principal can create Teacher accounts and deactivate/reactivate them. Login recovery is registered-phone OTP; there is no readable password field or password store.
- Super Admin `View School`: view profile, all school user accounts and module counts; browse/edit/delete records in all server-allowlisted module collections; edit the school profile; view the recent audit log. The record browser returns at most the latest 100 rows per collection per request.
- 31 allowlisted school collections with role-checked Cloud Function operations and audit logging.
- Admission CRM, admissions record, GR/APAAR/UDISE+ student profile, certificates/ID card records and Principal student promotion.
- Fee heads, installments, invoices, payment entries, discounts/concession/late-fee fields, Razorpay checkout for fee invoices, digital receipt records and expenses.
- Razorpay monthly/yearly school and student subscription checkout. Server checks HMAC signature and captured payment status; verified orders extend expiry once. Signed webhook is idempotent by order ID.
- Attendance records, exam schedules, hall tickets, marks, report cards, timetable/proxy records, homework, quiz questions, notices, parent messages and school rules.
- Transport route/stop records and manual one-time GPS coordinate capture from an authorized driver's browser.
- HR/staff, salary/payroll records, leave requests/approval status, library catalogue/loans, inventory, visitors/gate passes.
- School website with published pages, gallery, careers, rules, notices and public admission enquiry submission.
- CSV exports for fee and expense data to prepare a Tally import; no direct Tally sync.
- Print / Save as PDF actions for relevant record types.

## Not live / requires further implementation or third-party setup

| Requested feature | Current state in this ZIP | Remaining work |
|---|---|---|
| WhatsApp Business follow-up, reminders and bulk alerts | Not connected | Meta Business verification, approved templates, phone-number ID, secure secrets, consent/unsubscribe and delivery/retry logging |
| SMS fee reminders / absence messages | Not connected | DLT registration, approved sender/template IDs, provider credentials and delivery tests |
| Push notifications | Not connected | FCM web push/VAPID configuration, device tokens, permission and notification service |
| Online public admission with document upload and application-fee payment | Public enquiry form + staff admission records / protected signed-in uploads | Parent OTP application workflow, anonymous-safe upload flow, application fee order/verification, status notifications |
| Automatic fee calculations, installment creation, late fee and sibling/RTE rules | Manual fields and invoice records | School fee policy engine, due-date scheduler, concession eligibility and reconciliation tests |
| Bulk one-click attendance and automatic parent alert | Attendance records can be entered | Class rosters, bulk submission, daily close workflow and SMS/WhatsApp provider |
| Biometric / RFID attendance | Not connected | Compatible device, vendor protocol/SDK, secure bridge and UID matching |
| Automatic board-specific report-card calculations | Mark/report-card records and print layouts | Board/class-wise grading schema, weightage, remarks and school validation |
| Student online quiz attempt and auto-scoring | MCQ questions can be stored | Student attempt UI, timing, attempt limit, server scoring and result review |
| Continuous bus GPS and stop-arrival 5-minute alerts | Manual one-time GPS coordinate capture only | Driver background-location app, live stream, geofence, parent consent and alert provider |
| Direct Tally integration | CSV exports only | Target Tally format/API, test company, mapping and reconciliation |
| Payroll auto-calculation from attendance and leave | Staff, leave and payroll records | Salary policies, CL/SL/LWP balance, deductions, tax/statutory setup and payslip review |
| Barcode scanner integration | Barcode fields exist | Camera/scanner support, ISBN lookup, device testing and issue/return workflow automation |
| Native Android/iOS apps | Installable responsive PWA | Separate native build, signing, device testing and store publishing |
| Official digitally signed certificates | Printable certificate records | Approved templates, serial numbering, authorized signature and verification process |

## Security notes

- Super Admin may administer user accounts and view/edit school records but cannot view old passwords. Passwords are not stored. All roles sign in with phone OTP.
- The Super Admin school viewer excludes password/secret/token-like fields and writes view/edit/delete events to the school's audit log.
- Database module records are not directly readable or writable from the browser; Cloud Functions enforce tenant and role checks. Still test the rules and every role in the Firebase Emulator before production.
- Protected uploads accept image/PDF files under 10 MB using school-specific Storage paths. Do not upload Aadhaar or sensitive documents unless there is a lawful need and strict access/retention controls.
- Keep Razorpay Secret, webhook secret, service account JSON, SMS/WhatsApp provider secrets and OTPs out of HTML, ZIP and public Git repositories.
