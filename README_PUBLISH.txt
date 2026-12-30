SCHOOL AXIS ERP — GO DIGITAL
============================
Responsive, installable school ERP starter with a Firebase backend.
Default language: English. The selector includes English and the 22 languages in India's Eighth Schedule. Translation coverage is partial; untranslated strings fall back to English/source text.
See FEATURES_STATUS_MR.md for the Marathi feature matrix showing what is included and which provider/hardware integrations still need setup.

PORTALS
-------
- index.html: School portal for Principal, Teacher, Student, Parent, Accountant, Clerk, Librarian and Driver.
- super-admin.html: separate Super Admin portal, protected by Firebase phone OTP + a server-issued super_admin custom claim.
- website.html?school=SCHOOL_ID: public school website with published rules, notices, pages, gallery, careers and admission enquiry form.
- PWA manifest + service worker: installable responsive web app on supported browsers. This is not a native Android/iOS store binary.

ERP MODULES INCLUDED (31 SERVER-SIDE COLLECTIONS)
-------------------------------------------------
1. Admission enquiry CRM, admission application records and protected image/PDF uploads (signed-in staff workflows).
2. Student profiles: GR, APAAR, UDISE+, class/division, academic year and history fields; Principal one-click class promotion.
3. Certificates/ID card records: LC/TC, bonafide, character certificate and ID card; browser Print/Save as PDF.
4. Fees: configurable fee heads, installments, invoice records, discount/RTE/sibling/scholarship/late-fee fields, payments and receipts.
5. Razorpay: school/student monthly/yearly subscriptions and parent/student fee invoice checkout. Backend verifies Razorpay signature and captured status before updating subscription expiry or fee invoice/receipt records. Webhook processing is signed and idempotent by order ID.
6. Expenses and CSV exports for mapping into Tally; this is not a direct Tally integration.
7. Student/staff attendance record module and dashboard summary; bulk class attendance flow and notifications still require completion.
8. Exam schedules, hall-ticket records, marks, report-card records and browser Print/Save as PDF.
9. Timetable and proxy-teacher records with a basic class/teacher clash warning.
10. Homework/syllabus, PDF/image attachments, YouTube links and MCQ question records.
11. Notices, parent messages and school rules/regulations; published rules can appear on public website.
12. Bus routes/stops, driver records and one-time browser GPS coordinate capture.
13. Staff/HR, payroll entries and leave requests/approval status records.
14. Library books/barcode fields, book loans/returns/fines, inventory and visitor/gate-pass records.
15. Website pages, gallery items, teacher job openings and public enquiry endpoint.

ROLE AND SCHOOL CONTROL
-----------------------
- Super Admin creates schools and Principal accounts, provisions school users, activates/disables users and revokes sessions.
- Principal can add, deactivate and reactivate Teacher accounts. Deactivation blocks login; reactivation restores access.
- Super Admin → View School opens the selected school's profile, user accounts, module counts and module records. Profile JSON and records can be edited; data access is audit logged. The module explorer shows the latest 100 records per selected collection.
- Principal/Teacher/Student/Parent/Accountant/Clerk/Librarian/Driver permissions are enforced in Cloud Functions. The 31 module collections are blocked from direct browser read/write in Realtime Database Rules.
- Passwords are not stored or viewable by anyone, including Super Admin. All accounts use phone OTP; access recovery is by the registered phone number. Super Admin can disable accounts and revoke sessions but cannot retrieve a user's password.

KEY FILES
---------
- functions/index.js: Cloud Functions, server-side tenant CRUD, role checks, audit log, admissions website calls and Razorpay flows.
- functions/set-super-admin.js: one-time owner claim provisioning.
- erp-modules.js: school portal module interface.
- super-admin-client.js: Super Admin operations and View School editor.
- website.js / website.html: public school website and enquiry form.
- database.rules.json / storage.rules: Realtime Database and Cloud Storage rules.
- language.js: language picker, English first-run default.

DEPLOYMENT
----------
1. Extract the ZIP and open a terminal in the project folder.
2. Install Firebase CLI, sign in and select the project:
   firebase login
   firebase use schoolaxis8910
3. Enable Firebase Authentication → Phone, Realtime Database and Cloud Storage.
4. Install Functions dependencies:
   cd functions
   npm install
   npm run check
   cd ..
5. Provision the owner Super Admin custom claim and set Razorpay secrets as described in PAYMENTS_AND_SUPER_ADMIN_SETUP_MR.md.
6. Deploy:
   firebase deploy --only functions,hosting,database,storage
7. URLs:
   School portal: https://YOUR_HOSTING_DOMAIN/index.html
   Super Admin:  https://YOUR_HOSTING_DOMAIN/super-admin.html
   School website: https://YOUR_HOSTING_DOMAIN/website.html?school=SCHOOL_ID

IMPORTANT PRODUCTION LIMITATIONS
--------------------------------
This is an expanded ERP starter, not a production-certified complete school system. WhatsApp Business, SMS/DLT and FCM push notifications need provider setup and consent handling. Biometric/RFID requires supported hardware and a vendor bridge. Continuous background GPS and automatic 5-minute stop alerts require a driver app, background-location permission and geofencing. Tally direct sync is not included (CSV only). The current public admission form is an enquiry form; full public document-upload/application-fee checkout is not included. Fee discounts/late fees are stored as invoice fields; automatic fee calculation, installment generation and reminders need additional rules/workflows. Attendance is record-based and does not yet provide a complete one-tap class roster submission screen. Quiz questions are stored; timed student attempts/auto-grading are not complete. Report cards need school-specific CBSE/State Board grading rules; no official board formula is assumed. Payroll calculations need salary rules, statutory deductions and approved attendance inputs. Certificates are print layouts, not digitally signed certificates. Native Android/iOS apps are not included; use the PWA only after device testing.

Do not store real student data until Phone Auth, custom claims, Functions, Database/Storage rules and role-based accounts have been deployed and verified with Firebase Emulator / Rules Playground. Restrict access to Aadhaar and other identity records; collect only data that the school legally needs. Apply privacy notices, retention rules, backups and an independent security review before production use.
