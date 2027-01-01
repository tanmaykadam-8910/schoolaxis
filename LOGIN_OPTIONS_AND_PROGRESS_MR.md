# School Axis — More Sign-in Options आणि Login Process Indicator

## Login page वर काय बदलले

- Parent / Family Email + Password हा मुख्य login पर्याय राहतो.
- `More sign-in options` बटण दाबल्यावर खालील इतर पर्याय उघडतात:
  - Username / Login ID + Password
  - Registered Mobile + OTP
  - Forgot Password using mobile OTP
- More बटण पुन्हा दाबल्यास इतर पर्याय लपतात.
- Google / Apple login हा build मध्ये दाखवलेला नाही, कारण त्या providers ची Firebase Console configuration आणि account-linking flow या project मध्ये सेट केलेली नाही.

## Login process कसा दिसेल

Login, account registration, OTP पाठवणे/तपासणे, password save, parent profile load आणि saved-session restore यासाठी स्वतंत्र प्रगती पॅनेल आहे.

1. Connecting securely
2. Verifying identity / credentials
3. Loading account and permissions
4. Opening School Axis

- चालू step highlight होतो आणि progress bar पुढे जातो.
- चालू request दरम्यान submit button disable होतो आणि त्यावर `Signing in…`, `Sending OTP…`, `Verifying…` किंवा `Saving…` असे दिसते.
- 15 सेकंदांपेक्षा जास्त वेळ लागल्यास `Still processing…` आणि network सूचना दिसतात.
- यशस्वी झाल्यावर success status दिसतो; अपयश झाल्यास progress panel बंद होऊन कारणाचा संदेश दिसतो.
- OTP, username/password आणि parent email login मध्ये duplicate requests रोखण्यासाठी busy guard आहे.

## Deploy

Project root मधून:

```bash
firebase deploy --only hosting
```

Functions code बदललेला नाही. त्यामुळे फक्त Login UI आणि portal-auth.js चा client-side बदल deploy करण्यासाठी hosting पुरेसे आहे.

## QA मर्यादा

Static JavaScript/HTML checks आणि local asset checks केले आहेत. प्रत्यक्ष Firebase Authentication, OTP SMS delivery, email sign-in आणि production browser behaviour हे Firebase project वर deploy करूनच end-to-end verify करता येतील.
