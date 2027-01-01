# School Axis — Firebase Security Rules (Copy/Paste)

## आधी हे समजून घ्या

सध्याचा School Axis application data store **Firebase Realtime Database (RTDB)** आहे. App मध्ये Firestore मधून school records वाचणारे/लिहिणारे calls नाहीत. Browser मधील ERP CRUD हे Firebase Callable Cloud Functions मार्फत होते; Admin SDK server-side वापरतो.

## 1) Realtime Database Rules — Firebase Console → Realtime Database → Rules

खालील JSON जसेच्या तसे paste करा. `.read` आणि `.write` root वर `false` असल्यामुळे browser/client SDK मधून कोणत्याही school किंवा systemConfig path वर थेट read/write बंद राहतो. Server-side Admin SDK या rules ने थांबत नाही; म्हणून Cloud Functions मधील authorization तपासणी आवश्यक आहे.

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "schools": {
      "$schoolId": {
        "modules": {
          "$collection": {
            ".indexOn": [
              "classDiv",
              "classDivLower",
              "date",
              "dueDate",
              "followUpAt",
              "grNoLower",
              "month",
              "paidAt",
              "physicalProfileNextDueAt",
              "studentNameLower",
              "updatedAt",
              "busRouteId",
              "routeId",
              "rfidUid",
              "studentUid"
            ]
          }
        },
        "users": {
          ".indexOn": [
            "updatedAt"
          ]
        },
        "store": {
          "orders": {
            ".indexOn": [
              "createdAt",
              "requesterUid"
            ]
          }
        }
      }
    },
    "systemConfig": {
      "schoolDirectory": {
        ".indexOn": [
          "name"
        ]
      },
      "loginIds": {
        ".indexOn": [
          "uid"
        ]
      }
    }
  }
}
```

## 2) Cloud Firestore Rules — फक्त Firestore database तयार असल्यास

Firestore हा सध्याच्या app चा primary data store नाही. भविष्यात Firestore सुरू केला आणि स्वतंत्र reviewed schema तयार केला नसेल, तर तो पूर्ण deny-all ठेवा:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

**महत्त्वाचे:** Firestore rules paste केल्याने RTDB सुरक्षित होत नाही. वरचे RTDB JSON वेगळे deploy करणे आवश्यक आहे.

## 3) Cloud Storage Rules — Firebase Console → Storage → Rules

Project मधील `storage.rules` ही deploy करावयाची authoritative file आहे. त्यात same-school token claim, role checks, file size/MIME validation आणि catch-all deny आहे. File मध्ये आधीपासून असलेले नियम बदलेले नसताना Console मध्ये manual edits करू नका; project मधून `firebase deploy --only storage` वापरा.

## 4) Deploy

```bash
firebase login
firebase use schoolaxis8910
firebase deploy --only database,storage,functions,hosting
```

Deploy नंतर Firebase Emulator/Rules Playground मध्ये unauthenticated, दुसऱ्या school चा user, चुकीची role, disabled user, teacher ला न दिलेला class आणि valid same-school role या सर्व परिस्थिती तपासा.


## नवीन Realtime Database indexes

`database.rules.json` मध्ये खालील query indexes जोडलेले आहेत: store orders साठी `createdAt` व `requesterUid`; शाळेच्या modules साठी `rfidUid`, `studentUid`, `routeId`, `busRouteId` तसेच class/date fields. हे indexes नवीन build deploy करताना Rules सोबत publish करा.
