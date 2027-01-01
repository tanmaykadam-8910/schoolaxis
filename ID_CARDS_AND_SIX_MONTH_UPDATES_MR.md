# School Axis — Student ID Card, QR Scan आणि Six-Month Profile Update

## Student ID Card
- Principal, Clerk किंवा Class Teacher `Student ID & Profile` टॅबमध्ये विद्यार्थी नाव किंवा Class/Division वापरून शोधू शकतो.
- `Generate ID Card` प्रत्येक वेळी नवीन random, revocable QR token तयार करतो. Per-student transaction मुळे एकावेळी फक्त शेवटचा QR वैध राहतो; reissue केल्यावर आधीचा QR निष्क्रिय होतो. नवीन token-pointer पद्धतीनंतर जुन्या आवृत्तीतील कार्ड पुन्हा issue करणे आवश्यक आहे.
- QR मध्ये नाव, जन्मतारीख, GR No., class किंवा इतर वैयक्तिक माहिती नसते. त्यात फक्त opaque token असतो.
- QR scan फक्त authenticated school staff portal मधून करता येतो. Backend token hash पडताळतो आणि staff ची school/class permission तपासतो.
- QR camera scanner साठी HTTPS, browser camera permission आणि QR `BarcodeDetector` support असलेला अद्ययावत Chrome/Edge आवश्यक. अन्यथा Name + Class search वापरा. Generate ID Card क्लिकवर print window आधीच उघडते, त्यामुळे network call नंतर browser popup block होण्याची समस्या टाळली आहे.
- ID Card print करताना QRCodeJS CDN वापरले जाते; प्रिंटसाठी internet connection आवश्यक.

## Class Teacher assignment
- Principal > Manage Teacher Accounts मध्ये `Class Teacher for` फील्डमध्ये class/division comma-separated द्या. उदाहरण: `5-A, 6-B`.
- जुन्या Teacher account साठी ERP Modules > Staff मध्ये त्याच्या UID असलेल्या Staff record मध्ये `classTeacherFor` edit करा.
- Teacher ला फक्त assign केलेल्या class चे QR lookup आणि six-month profile update करता येतात. Principal सर्व classes साठी करू शकतो.

## Six-month physical profile update
- प्रत्येक active विद्यार्थी पहिल्या वेळेस update due मानला जातो.
- Class Teacher/Principal height (cm), weight (kg) आणि नवीन photo (कमाल 5 MB) देऊन update करतो.
- Backend photo Storage path अस्तित्वात आहे हे तपासतो, update history लिहितो आणि पुढची due date सहा calendar महिन्यांनी ठेवतो.
- Height/weight QR scan result मध्ये फक्त Principal आणि assigned Class Teacher ला परत दिले जाते; Clerk ला ही measurements मिळत नाहीत.
- Student profile photo साठी direct Storage read Principal/Clerk पर्यंत मर्यादित आहे. Class Teacher ला फक्त स्वतःच्या assigned class साठी backend verification नंतर 60-second signed URL मिळतो. Signed URL signing साठी Functions runtime service account ला स्वतःवर `roles/iam.serviceAccountTokenCreator` आवश्यक असू शकतो.
- शाळेने पालकांना आवश्यक privacy notice व consent process लागू करावी; फोटो/height/weight हे संवेदनशील विद्यार्थी वैयक्तिक डेटा म्हणून हाताळावे.

## School Store
- Store हा default ने CLOSED/OFFLINE असतो. Principal/Clerk/Librarian ने portal मधून `Open Store / Enable Orders` करावे.
- Store staff Books, Textbooks, Notebooks, Uniform, Stationery, Lab आणि Other वस्तूंचे नाव, किंमत व available stock add/update करतो.
- Student आणि Teacher उपलब्ध stock पाहतात व quantity निवडून `Order for Pickup` करतात.
- प्रत्येक order मध्ये server-side inventory transaction वापरून stock एकाच वेळी कमी होतो. Stock कमी असल्यास किंवा store बंद/offline असल्यास order reject होतो आणि कोणतीही order/stock entry होत नाही.
- Store बंद असताना pickup confirmation सुद्धा बंद असते. Store OPEN तपासणी आणि pickup status update एकाच RTDB transaction मध्ये होतात; बंद करण्याच्या त्याच वेळी pickup केल्याने बंद स्थितीला चुकवता येत नाही. Store पुन्हा उघडल्यानंतर अधिकृत staff pickup confirm करू शकतो. प्रत्येक product साठी order quantity ची कमाल मर्यादा 20 आहे.
- Student/Teacher ला स्वतःचे orders दिसतात; Principal/Clerk/Librarian ला शाळेतील pickup queue दिसते.

## Deploy
1. `firebase deploy --only functions,hosting,storage,database`.
2. Teacher assignments verify करा.
3. Store staff ने catalogue व stock भरून Store Open करावा.
4. Test school व test accounts वापरून प्रत्येक QR reissue, revoked QR, unauthorised class scan, six-month due list, image upload size/type, stock-race आणि store-offline cases तपासा.
5. Productionपूर्वी Firebase Storage/Database Rules Emulator आणि privacy review करा.
