# Firebase Security Rules — School Axis

या प्रकल्पात School Portal साठी Firebase Authentication (Email/Password with Gmail), Super Admin owner recovery साठी Phone OTP, Realtime Database, Cloud Storage आणि Cloud Functions वापरले आहेत. सर्व sensitive module data browser मधून थेट वाचता/बदलता येत नाही; संबंधित callable Cloud Functions role व school ID तपासतात.

## Login आणि roles
- School roles: `principal`, `teacher`, `student`, `parent`, `accountant`, `clerk`, `librarian`, `driver`.
- Super Admin claim: `role=super_admin`.
- शाळेच्या users साठी claims मध्ये `role` आणि `schoolId` Cloud Functions / Admin SDK मधून दिले जातात. Browser मधून स्वतःची role बदलता येत नाही.
- Principal आणि Teacher सहित School Portal users नोंदवलेल्या Gmail + Password ने login करतात. Class Teacher चे Gmail Principal ने Manage Teacher Accounts मधून नोंदवलेले असते; login नंतर assigned classes दिसतात.
- Parent स्वतः Gmail + Password account तयार करतो; शाळा त्याच verified email ला मुलांच्या Student Profile मध्ये Parent Email म्हणून जोडते.
- Student/Accountant/Clerk/Librarian/Driver खात्यांसाठी Super Admin च्या account form मध्ये Gmail दिले जाते; setup/reset link पाठवता येतो.
- Super Admin owner portal वेगळे आहे; त्यात Owner Password/Phone OTP recovery ठेवले आहे. कोणाचाही password plain text मध्ये दिसत नाही; Firebase Authentication password verification हाताळते.

## मुख्य Realtime Database paths
```text
schools/{schoolId}/
  profile/                         # school profile + subscription expiry
  users/{firebaseAuthUid}/         # role, name, loginId, active, linkedStudentUid
  students/{firebaseAuthUid}/      # student profile / individual subscription
  modules/{collection}/{recordId}/# ERP records; Cloud Functions only
  auditLog/{auditId}/             # audit events; Cloud Functions only
systemConfig/payment/             # Razorpay Key ID, plans, dealer contact; Functions only
paymentOrders/{razorpayOrderId}/  # payment order state; Functions only
publicRateLimits/{hash}/          # public enquiry rate limit; Functions only
```

`modules` मधील collection list: admissionInquiries, admissions, studentProfiles, certificates, feeStructures, feeInvoices, feePayments, expenses, attendance, examSchedules, hallTickets, examMarks, reportCards, timetables, homework, quizzes, notices, parentMessages, busRoutes, busLocations, staff, payroll, leaveRequests, libraryBooks, libraryLoans, inventoryItems, visitors, websitePages, galleryItems, jobOpenings आणि schoolRules.

## Storage paths
- `schools/{schoolId}/admissions/{uid}/...` — uploader, Principal किंवा Clerk यांना role नुसार access.
- `schools/{schoolId}/teaching/...` — school members read; Principal/Teacher write.
- `schools/{schoolId}/website/...` — public read; Principal/Teacher/Clerk write.
- `schools/{schoolId}/hr/...` — Principal/Accountant only.
- Image/PDF uploads 10 MB मर्यादेत. नियमाबाहेरील files reject होतील.

## Deploy आधी
1. Firebase Console → Authentication → Sign-in method मध्ये Email/Password enable करा. Super Admin owner OTP वापरणार असल्यास Phone provider देखील enable करा.
2. Authentication → Settings → Authorized domains मध्ये deployed Hosting domain जोडा.
3. Realtime Database आणि Cloud Storage तयार असल्याची खात्री करा.
3. `functions/set-super-admin.js` वापरून Owner चा Super Admin claim सुरक्षितपणे provision करा.
4. Razorpay keys Firebase Functions secrets मध्ये ठेवा; guide `PAYMENTS_AND_SUPER_ADMIN_SETUP_MR.md` पहा.
5. Firebase Emulator / Rules Playground मध्ये प्रत्येक role साठी allow/deny tests करा.
6. Deploy:
```bash
firebase login
firebase use schoolaxis8910
firebase deploy --only functions,hosting,database,storage
```

**सूचना:** RTDB rules deploy केल्यानंतर browser ला `modules` path थेट read/write करता येणार नाही. Portal मधील ERP modules callable Functions वापरतात. जुने Attendance/MCQ/Notices/Chat demo tabs अजून स्थानिक browser storage वापरतात; ते server-side ERP modules चा पर्याय नाहीत. Live production data आधी सर्व role tests व backup/restore test करा.

## नवीन ID Card फोटो Storage Path
`storage.rules` मध्ये `schools/{schoolId}/student-profile-photos/{studentRecordId}/{fileName}` साठी authenticated same-school staff image upload rule आहे. Backend `saveStudentProfileSixMonthUpdate` teacher class assignment, विद्यार्थी record, फोटोचा अपेक्षित path आणि Storage object अस्तित्व तपासल्यावरच profile history update करतो. Storage Rules आणि Functions पुन्हा deploy करा.

## QR Token व Store डेटा
ID card tokens आणि Store inventory/orders Realtime Database मध्ये Admin SDK द्वारे लिहिले जातात. Client-side direct read/write नाही; त्यामुळे database rules मध्ये default deny ठेवा. नवीन ID token index साठी `idCardTokens/.indexOn = ["studentRecordId"]` समाविष्ट आहे. Functions deployment नंतरच हे workflows चालतील.
