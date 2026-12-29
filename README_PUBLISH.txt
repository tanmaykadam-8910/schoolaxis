SmartSchool ERP — Firebase-Configured Web/PWA Package
===================================================

Included files
- index.html: Principal / Teacher / Student portal
- super-admin.html: Super Admin interface
- firebase-init.js: Firebase Web SDK initialization + Analytics
- firebase.json: Firebase Hosting configuration
- manifest.json, service-worker.js: PWA install/offline shell
- icon-192.webp, icon-512.webp: app icons

Firebase project configured: schoolaxis8910
Firebase App + Analytics initialization is included in both pages through
firebase-init.js. Analytics starts only when the browser supports it.

IMPORTANT LIMITATION
The existing ERP data and demo login logic still use browser localStorage.
The Realtime Database URL is present in the Firebase configuration, but the
app has NOT yet been migrated to read/write Realtime Database. Therefore data
will not sync between different devices/users at this stage. Firebase config
being present does not itself create database sync or secure user login.

SECURITY BEFORE REAL SCHOOL USE
- Replace the demo login system with Firebase Authentication and role-based access.
- Set restrictive Realtime Database Security Rules; never use public read/write rules.
- Do not store plain-text passwords, payment secrets, or private student data in
  browser localStorage or publicly readable database paths.
- The Firebase web apiKey is a client identifier, not a server secret.
- Review Firebase usage, billing limits, privacy/consent, and Analytics settings.

Run / deploy
1. Extract this ZIP into one folder.
2. Test using Firebase Hosting or another HTTPS static host (not by opening
   index.html directly as a file).
3. Deploy with Firebase CLI from this folder: firebase deploy --only hosting
4. Confirm the Firebase Hosting public directory matches the folder containing
   index.html and firebase.json.

Demo credentials in this starter are placeholders only and are NOT production-secure.
