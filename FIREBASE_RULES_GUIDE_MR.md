# Firebase Security Rules — School Axis

या प्रकल्पात Firebase Realtime Database आणि Cloud Storage साठी सुरक्षा नियम समाविष्ट आहेत.

## या ZIP मध्ये
- `database.rules.json` — Realtime Database साठी role-based नियम.
- `storage.rules` — Cloud Storage साठी school-folder access नियम.
- `firebase.json` — Firebase CLI ला दोन्ही rules files कुठे आहेत ते सांगते.
- `.firebaserc` — default Firebase project alias: `schoolaxis8910`.

## अतिशय महत्त्वाचे
या सध्याच्या School Axis demo portal मध्ये login/data अजून browser `localStorage` वर चालतो. त्यामुळे Firebase rules फाईल ZIP मध्ये असणे म्हणजे Firebase Authentication, cloud sync किंवा server-side role setup आधीपासून चालू आहे असा अर्थ नाही. Rules वापरण्यापूर्वी Firebase Authentication लागू करा आणि trusted server/Admin SDK मधून प्रत्येक वापरकर्त्याला `schoolId` व `role` custom claims द्या. वापरकर्त्याला स्वतःचे role claims बदलू देऊ नका.

Realtime Database data path चा अपेक्षित नमुना:

```text
schools/{schoolId}/
  profile/
  users/{firebaseAuthUid}/
  students/{firebaseAuthUid}/
  teachers/{firebaseAuthUid}/
  attendance/{recordId}/   # studentUid field आवश्यक
  notices/{noticeId}/
  fees/{firebaseAuthUid}/
  rules/
  chats/{classId}/{messageId}/
```

Role claim values lowercase असाव्यात: `super_admin`, `principal`, `teacher`, `student`. `schoolId` claim हा त्या वापरकर्त्याचा वैध school ID असावा. Storage path `schools/{schoolId}/...` असा ठेवा.

## Deploy करण्यापूर्वी
1. Firebase Console मध्ये योग्य project (`schoolaxis8910`) उघडा.
2. Authentication provider आणि trusted custom-claims workflow सेट करा.
3. `database.rules.json` मधील अपेक्षित data paths तुमच्या प्रत्यक्ष database schema शी जुळतात याची खात्री करा.
4. Firebase Local Emulator Suite / Rules Playground मध्ये allow व deny दोन्ही प्रकारचे tests करा.
5. नंतर project folder मधून deploy करा:

```bash
firebase login
firebase use schoolaxis8910
firebase deploy --only database,storage
```

**सूचना:** CLI मधून rules deploy केल्यास Firebase Console मधील आधीचे rules बदलले जातात. तपासणी न करता production project वर deploy करू नका.

अधिकृत संदर्भ:
- https://firebase.google.com/docs/rules/manage-deploy
- https://firebase.google.com/docs/database/security
- https://firebase.google.com/support/guides/security-checklist
