# School Axis — Super Admin, Razorpay आणि OTP सेटअप

## School Portal Login / Password
- Principal, Class Teacher, Student, Accountant, Clerk, Librarian आणि Driver हे School Portal मध्ये शाळेने नोंदवलेल्या Gmail + Password ने login करतात.
- Principal चे Gmail Super Admin च्या Add / Edit School form मधून जोडले जाते. नवीन/पासवर्ड नसलेल्या Principal account ला password setup/reset link पाठवला जातो.
- Class Teacher चे Gmail Principal `Manage Teacher Accounts` मधून जोडतो आणि एक किंवा अधिक classes assign करतो. Login नंतर connected classes व student count दिसतात; `Open Class` आणि `Switch Class` वापरता येतात.
- Student/Accountant/Clerk/Librarian/Driver चे Gmail Super Admin `Create Student / Staff Gmail Login` मधून नोंदवतो. Teacher साठी हा generic form वापरू नका; Teacher ला Principal ने class assignment सह जोडावे.
- Parent स्वतः Gmail + Password account `More options → Create Parent Account` मधून तयार करतो. शाळेने प्रत्येक मुलाच्या Student Profile मध्ये हाच Parent Email नोंदवणे आवश्यक आहे; एका Gmail ला अनेक मुले जोडता येतात.
- `Forgot password?` वापरल्यास reset link संबंधित Gmail वर पाठवली जाते. Firebase Authentication password verification सांभाळते; Super Admin ला जुना password दिसत नाही.
- Login screen आणि connected class picker मध्ये Temporary Demo Mode आहे. Demo Mode sample data-only आणि read-only आहे; कोणताही live data बदलत नाही.

## Super Admin owner login / recovery
- Super Admin portal हे School Portal पासून वेगळे आहे: `/super-admin.html`.
- Owner username/password किंवा configured owner Phone OTP recovery वापरू शकतो. Owner claim server-side provision केला पाहिजे.
- Principal/Teacher/Student passwords कधीही Super Admin ला दिसत नाहीत; reset link पाठवता येते पण जुना password वाचता येत नाही.

## Super Admin portal उघडणे
1. Deploy नंतर `https://YOUR-DOMAIN/super-admin.html` उघडा.
2. Owner mobile वर Super Admin claim एकदा provision केला पाहिजे.
3. Firebase Phone OTP ने login करा. Claim नसेल तर dashboard उघडणार नाही.
4. School portal: `https://YOUR-DOMAIN/index.html`.

### Owner Super Admin claim (एकदाच)
1. Firebase Console → Authentication → Sign-in method → Phone ON करा.
2. Owner mobile number Firebase Authentication मध्ये OTP द्वारे create/sign-in करा.
3. Project Settings मधून service-account JSON trusted administrator computer वर डाउनलोड करा. ZIP/site/Git मध्ये ठेवू नका.
4. Project folder मधून चालवा:
```bash
cd functions
npm install
GOOGLE_APPLICATION_CREDENTIALS="/ABSOLUTE/PATH/serviceAccount.json" node set-super-admin.js +91XXXXXXXXXX
```
5. Owner ने logout करून पुन्हा OTP login करावा.

### Super Admin मधून School management
- School form मधून School ID, School name, Principal name, Principal Gmail, mobile/contact details, website, address, divisions, expiry आणि status सेव्ह करा. नवीन Principal account साठी password setup/reset link पाठवला जातो.
- `View School` क्लिक केल्यावर profile, users, module record counts आणि module data दिसेल.
- Profile JSON editor मधून school profile update करा.
- Module dropdown मधून कोणतीही collection निवडा; नवीन record तयार करा किंवा record Edit/Delete करा.
- User table मधून account Enable/Disable किंवा sessions revoke करता येतात.
- Recent Audit Log मध्ये Super Admin / user data-access events दिसतात.
- प्रत्येक collection मधील latest 100 records View School मध्ये load होतात.
- Principal/Teacher/Student/Parent इत्यादींचे passwords कधीही दिसत नाहीत, कारण passwords अस्तित्वातच नाहीत.

### Principal कडून Teacher accounts
School Portal मध्ये Principal Gmail + Password ने login → ERP Modules खाली `Manage Teacher Accounts` panel → Teacher नाव, Gmail आणि comma-separated classes (उदा. 5-A, 6-B) → Add Teacher. Teacher च्या Gmail वर password setup/reset link पाठवली जाते. Teacher त्याच Gmail + Password ने login करून वर्ग निवडतो. Principal account मधून Teacher Deactivate/Activate करता येतो; Deactivate केल्यावर login बंद होतो.

## Razorpay सेटअप
1. Razorpay Dashboard मधून Key ID घ्या. सुरुवातीला Test Mode वापरा.
2. Cloud Functions secrets set करा:
```bash
firebase functions:secrets:set RAZORPAY_KEY_SECRET
firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET
```
3. Deploy functions:
```bash
firebase deploy --only functions
```
4. Razorpay Dashboard → Webhooks मध्ये URL द्या:
`https://asia-south1-schoolaxis8910.cloudfunctions.net/razorpayWebhook`
5. Webhook secret तोच द्या जो `RAZORPAY_WEBHOOK_SECRET` मध्ये set केला. `payment.captured` event enable करा.
6. `super-admin.html` → OTP login → Razorpay & Dealer Settings मध्ये Key ID, Dealer contact, school/student monthly/yearly rates भरा.
7. Secret Key browser/HTML/ZIP मध्ये लिहू नका. Backend secret वापरतो.
8. Test payment करा; live mode सुरू करण्यापूर्वी amount, captured status, webhook retry आणि duplicate webhook test करा.

## Payment flows
- Principal → Fees → School Monthly/Yearly; verified captured payment नंतर school expiry वाढते.
- Student → Fees → Student Monthly/Yearly; verified captured payment नंतर त्या student ची expiry वाढते.
- Parent/Student → ERP Modules → Fee Invoices → Pay Now; successful server verification नंतर invoice paidAmount/dueAmount update व receipt row तयार होते.
- Client-side success message पुरेसा नाही. Backend HMAC signature आणि Razorpay captured status तपासतो. Webhook signature verify व order-id idempotency देखील आहे.

## Production लक्षात ठेवा
- Firebase Phone Auth साठी authorized domains, SMS quota, abuse protection आणि billing तपासा.
- Cloud Functions/Database/Storage rules Emulator मध्ये तपासा. Firebase Functions deployment साठी billing plan लागू शकतो; खर्च alerts सेट करा.
- WhatsApp/SMS/Push notifications, biometric/RFID, continuous live GPS, direct Tally sync आणि native mobile apps साठी वेगळे provider/hardware/build work बाकी आहे.
- ही ZIP starter build आहे. Live Firebase deploy, वास्तविक Razorpay transaction आणि device-level E2E tests या वातावरणात झालेले नाहीत. आधी test project आणि test accounts वापरा.

## Super Admin mobile जोडणी — जलद मार्ग
- Firebase Console मध्ये Phone provider Enable करा, SMS region policy मध्ये India (+91) allow करा आणि deployed HTTPS hostname Authorized domains मध्ये ठेवा.
- Windows वर `connect-super-admin.cmd` चालवा; owner phone `+91XXXXXXXXXX` आणि Firebase service-account JSON चा local path द्या. JSON ZIP/site मध्ये ठेवू नका.
- मग `https://YOUR-HOST/super-admin.html` वर त्याच नंबरने OTP login करा. पूर्ण कारणे व troubleshooting `OTP_SETUP_GUIDE_MR.md` मध्ये आहेत.
