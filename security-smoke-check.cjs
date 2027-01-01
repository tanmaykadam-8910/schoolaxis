'use strict';
// Static pre-deployment checks. This does not replace Firebase Emulator or live testing.
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const dbRules = JSON.parse(read('database.rules.json')).rules;
const firebaseConfig = JSON.parse(read('firebase.json'));
const storageRules = read('storage.rules');
const firestoreRules = read('firestore.rules');
const indexCode = read('functions/index.js');
const extendedCode = read('functions/extended.js');
const checks = [];
const test = (name, pass, detail = '') => checks.push({ name, pass: Boolean(pass), detail });

test('Realtime Database root read is denied', dbRules['.read'] === false);
test('Realtime Database root write is denied', dbRules['.write'] === false);
test('Firestore is deny-all', /allow\s+read\s*,\s*write\s*:\s*if\s+false\s*;/.test(firestoreRules));
test('Storage has a catch-all deny', /match\s+\/\{allPaths=\*\*\}\s*\{\s*allow\s+read\s*,\s*write\s*:\s*if\s+false\s*;\s*\}/s.test(storageRules));
test('School endpoints require current school membership', indexCode.includes('async function requireSchoolMember') && indexCode.includes('exports.schoolListRecords') && indexCode.includes('await requireSchoolMember(request)'));
test('Super Admin endpoints check the Super Admin claim', indexCode.includes('async function requireSuperAdmin') && indexCode.includes("request.auth.token.role !== 'super_admin'"));
test('Teacher class assignment is rechecked server-side', indexCode.includes('async function assertTeacherSelectedClass') && indexCode.includes('not assigned to your teacher account'));
test('Parent family profile requires verified email', indexCode.includes('async function getVerifiedFamilyEmail') && indexCode.includes('authContext.token.email_verified !== true'));
test('Student/parent class filters and private-profile stripping exist', indexCode.includes("['parent','student'].includes(account.role) && sharedForSchool") && indexCode.includes("'physicalProfileNextDueAt','heightCm','weightKg'"));
test('Functions use bounded record reads', /limitToLast\(200\)/.test(indexCode) && /MAX_LIST_READ\s*=\s*2000/.test(extendedCode));
test('Store catalog uses separate bounded indexed reads', indexCode.includes("root.child('items').orderByKey().limitToLast(500)") && indexCode.includes("root.child('orders').orderByChild('requesterUid').equalTo(account.uid).limitToLast(50)"));
test('Realtime Database indexes cover store and RFID/bus queries', dbRules.schools['$schoolId'].store.orders['.indexOn'].includes('requesterUid') && ['rfidUid','studentUid','routeId','busRouteId'].every(field => dbRules.schools['$schoolId'].modules['$collection']['.indexOn'].includes(field)));
test('Bus location lookup no longer reads every student profile', extendedCode.includes("profilesRef.orderByChild('studentUid').equalTo(studentUid).limitToFirst(2)") && !extendedCode.includes("const profile = (await rtdb.ref(`schools/${account.schoolId}/modules/studentProfiles`).get()).val()"));
test('RFID lookup is indexed and rejects duplicate card assignment', extendedCode.includes("orderByChild('rfidUid').equalTo(cardUid).limitToFirst(2)") && extendedCode.includes('Duplicate RFID card assignment'));
test('Hosting excludes credential/private-key file patterns', ['**/*.pem','**/*.key','**/*.p12','**/*.pfx','**/*service-account*.json','**/.env*'].every(p => firebaseConfig.hosting.ignore.includes(p)));
test('Admin SDK/service credentials are not referenced in browser entrypoints', !/firebase-admin|serviceAccount.*privateKey|BEGIN PRIVATE KEY/.test(['index.html','portal-auth.js','firebase-init.js','super-admin.html'].map(read).join('\n')));

const failed = checks.filter(c => !c.pass);
for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
console.log(`\n${checks.length - failed.length}/${checks.length} static security checks passed.`);
if (failed.length) process.exitCode = 1;
