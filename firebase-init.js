// Firebase initialization for SmartSchool ERP
// Firebase web configuration is public by design; never place service-account keys here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyDVpitfSSsttyUMI-3ssiFS94YoDdtEK9w",
  authDomain: "schoolaxis8910.firebaseapp.com",
  databaseURL: "https://schoolaxis8910-default-rtdb.firebaseio.com",
  projectId: "schoolaxis8910",
  storageBucket: "schoolaxis8910.firebasestorage.app",
  messagingSenderId: "267639961455",
  appId: "1:267639961455:web:a1b6ec9308ce9dca7b1a9a",
  measurementId: "G-4WV9D6NM64"
};

const app = initializeApp(firebaseConfig);
window.smartSchoolFirebase = app;

// Analytics is optional and may be unsupported in some browsers or local previews.
isSupported()
  .then((supported) => {
    if (supported) {
      window.smartSchoolAnalytics = getAnalytics(app);
      console.info("Firebase initialized; Analytics enabled.");
    } else {
      console.info("Firebase initialized; Analytics is unsupported in this browser.");
    }
  })
  .catch((error) => console.warn("Firebase Analytics could not start:", error));
