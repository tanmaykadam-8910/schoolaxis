# School Axis — GO DIGITAL | फीचर मॅट्रिक्स

ही फाईल ZIP मधील कोडमध्ये प्रत्यक्ष समाविष्ट असलेले मॉड्यूल आणि अजून बाह्य सेवा/विशेष चाचणी लागणारे भाग वेगळे दाखवते.

## भाषा, ब्रँडिंग आणि प्रवेश
- Default language: English. Language picker मध्ये English आणि भारताच्या आठव्या अनुसूचीतील २२ भाषा आहेत. भाषांतर सर्व स्क्रीनसाठी पूर्ण नाही; उपलब्ध नसलेला मजकूर English/source मध्ये दिसेल.
- School Axis / GO DIGITAL branding, responsive PWA, Principal/Teacher/Student/Parent/Accountant/Clerk/Librarian/Driver portals.
- Phone OTP login; password कुणालाही दिसत नाही. Password साठवले जात नाहीत.
- Super Admin साठी वेगळे `super-admin.html`; Firebase custom claim आवश्यक.
- Principal Teacher accounts तयार, deactivate आणि reactivate करू शकतो.
- Super Admin View School मधून profile, users, module counts, module records पाहता/बदलता/काढता येतात; अलीकडील 100 records per collection; audit log उपलब्ध.

## मॉड्यूल्स

| विभाग | ZIP मध्ये उपलब्ध | मर्यादा / पुढील काम |
|---|---|---|
| Admission & Student Lifecycle | Enquiry CRM, admission records, signed-in staff document upload, GR/APAAR/UDISE+ profile fields, class promotion, LC/TC/bonafide/character/ID-card print records | Public admission हे सध्या enquiry form आहे; पालकांसाठी पूर्ण public application, anonymous document upload आणि application-fee checkout अजून नाही |
| Fees & Finance | Fee heads, installments, invoice, discount/RTE/sibling/scholarship/late-fee fields, payment entries, Razorpay invoice checkout, receipt records, expenses, CSV export | Fee calculation/installment scheduler/automatic late-fee policy/manual reconciliation अजून पूर्ण नाही; Tally direct sync नाही |
| Attendance | Student/staff attendance records, dashboard summary | पूर्ण class roster bulk-attendance UI आणि अनुपस्थिती SMS/WhatsApp alert नाही |
| Exam & Results | Exam schedule, hall ticket, marks, report-card records, print-to-PDF | CBSE/State Board grading formula शाळेने configure व verify करणे आवश्यक; auto board calculation नाही |
| Academics & LMS | Timetable, basic clash warning, proxy-teacher records, homework/files/YouTube link fields, MCQ question records | Online timed quiz attempt आणि auto-grading अजून नाही; timetable clash check basic आहे |
| Parent/Teacher/Principal | Role-specific responsive portal and permissions; Principal dashboard summary | Native Android/iOS apps नाहीत; हा installable PWA आहे |
| Communication | Notices and parent-message records, published website notices | WhatsApp Business, SMS/DLT आणि FCM push provider जोडलेले नाहीत |
| Transport | Routes, stops, driver records, driver browser one-time GPS capture | Background live GPS, map stream, geofence आणि 5-minute stop alert नाही |
| HR & Payroll | Staff, leave request/approval status, payroll records and print | Attendance/CL/SL/LWP वरून automatic salary calculation नाही |
| Library & Inventory | Book catalogue, barcode fields, loans/returns/fine fields, inventory, visitor/gate-pass records | Hardware barcode scanner workflow/device tests बाकी |
| Security & Administration | Role-based server permission checks, tenant-specific server data, audit logging, Storage/Database Rules | Daily scheduled backup/restore automation configure केलेले नाही; Emulator/security review बाकी |
| School Website | Published pages, notices, rules, gallery, job openings and admission enquiry | Website enquiry पुढील admission workflow कडे automatic रूपांतरण आणि public uploads बाकी |

## पेमेंट आणि subscription
- Razorpay school/student monthly/yearly subscription checkout आणि fee invoice checkout चे backend functions समाविष्ट.
- Backend signature + captured status verify करतो; webhook signature verification व order-id idempotency आहे.
- Verified payment नंतरच subscription expiry / invoice balance update होते.
- Razorpay Key ID आणि Dealer contact Super Admin settings मधून save करता येतात. Secret आणि Webhook Secret Firebase Secret Manager मध्येच ठेवायचे.
- Live payment चालू करण्यापूर्वी Test Mode, webhook आणि duplicate-event tests आवश्यक.

## Super Admin वापरणे
1. Deploy झाल्यावर `https://YOUR-DOMAIN/super-admin.html` उघडा.
2. सुरुवातीला Owner च्या mobile ला `functions/set-super-admin.js` ने एकदाच `super_admin` custom claim द्या. तपशील `PAYMENTS_AND_SUPER_ADMIN_SETUP_MR.md` मध्ये आहेत.
3. Registered mobile वर OTP ने login करा.
4. शाळेच्या यादीत `View School` दाबा. School profile JSON, user list, प्रत्येक module ची count, module records व audit log दिसतात.
5. Module निवडून record edit/save/delete करता येतो. प्रत्येक बदल audit log मध्ये नोंदला जातो.

## प्रॉडक्शनपूर्वी आवश्यक
- Firebase Auth Phone, RTDB, Storage, Cloud Functions deploy व Emulator/Rules Playground tests.
- Razorpay Test Mode, Webhook आणि renewal/fee reconciliation tests.
- WhatsApp/SMS/FCM credentials, consent, unsubscribe आणि delivery retry.
- RFID/biometric vendor hardware/bridge; continuous bus GPS साठी driver app/background location permission.
- Scheduled backups आणि restore drill; school privacy notice, data retention, restricted Aadhaar access व independent security review.
- Live deployment किंवा provider/hardware test या ZIP निर्मितीत केलेले नाही.
