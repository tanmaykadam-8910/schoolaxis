import { auth, functions } from './firebase-init.js';
import { RecaptchaVerifier, signInWithPhoneNumber, signOut, signInWithCustomToken, onAuthStateChanged, setPersistence, browserLocalPersistence, browserSessionPersistence, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, reload, updateProfile } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js';

let recaptcha = null;
let confirmation = null;
let signedInPhone = '';
let otpPurpose = 'login';
const callMyAccount = httpsCallable(functions, 'getMyAccount');
const callSupport = httpsCallable(functions, 'getPublicSupportContact');
const callCreateOrder = httpsCallable(functions, 'createSubscriptionOrder');
const callVerifyPayment = httpsCallable(functions, 'verifySubscriptionPayment');
const callPasswordLogin = httpsCallable(functions, 'loginWithUsernamePassword');
const callSetPassword = httpsCallable(functions, 'setMyLoginPassword');
const callGetFamilyProfiles = httpsCallable(functions, 'getMyFamilyProfiles');
const callGetParentChildContext = httpsCallable(functions, 'getParentChildContext');
const callTeacherGetConnectedClasses = httpsCallable(functions, 'teacherGetConnectedClasses');
let authFlowBusy = false;
let familyProfilesCache = [];
let teacherClassesCache = [];
let teacherAccountCache = null;
let lastRoutedAuthUid = '';
let authProgressTimer = null;
let authProgressWatchdog = null;

const byId = (id) => document.getElementById(id);
function setAuthProgress(step, title, detail) {
  const panel = byId('authProgress');
  if (!panel) return;
  if (authProgressTimer) { clearTimeout(authProgressTimer); authProgressTimer = null; }
  if (authProgressWatchdog) clearTimeout(authProgressWatchdog);
  panel.classList.remove('hidden');
  const spinner = byId('authProgressSpinner');
  if (spinner) {
    spinner.textContent = '';
    spinner.className = 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-indigo-200 border-t-indigo-700 animate-spin';
  }
  byId('authProgressTitle').textContent = title || 'Please wait…';
  byId('authProgressDetail').textContent = detail || 'Working securely. Please keep this page open.';
  const currentStep = Math.max(0, Math.min(4, Number(step) || 0));
  const progressBar = byId('authProgressBar');
  const progressTrack = panel.querySelector('[role="progressbar"]');
  if (progressBar) progressBar.style.width = `${currentStep * 25}%`;
  if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(currentStep));
  panel.querySelectorAll('[data-auth-step]').forEach((item) => {
    const n = Number(item.getAttribute('data-auth-step'));
    item.className = `rounded-lg p-2 ${n < currentStep ? 'bg-emerald-100 text-emerald-900' : n === currentStep ? 'bg-indigo-100 text-indigo-950 font-bold ring-1 ring-indigo-300' : 'bg-white/50 text-indigo-800'}`;
  });
  authProgressWatchdog = setTimeout(() => {
    if (panel.classList.contains('hidden')) return;
    byId('authProgressTitle').textContent = 'Still processing…';
    byId('authProgressDetail').textContent = 'This is taking longer than usual. Keep this page open and avoid clicking again. If it remains here, check your internet connection and try again.';
  }, 15000);
}
function completeAuthProgress(detail = 'Your account is ready.') {
  setAuthProgress(4, 'Sign-in complete', detail);
  if (authProgressWatchdog) { clearTimeout(authProgressWatchdog); authProgressWatchdog = null; }
  const spinner = byId('authProgressSpinner');
  if (spinner) {
    spinner.className = 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white';
    spinner.textContent = '✓';
  }
  if (authProgressTimer) clearTimeout(authProgressTimer);
  authProgressTimer = setTimeout(() => {
    byId('authProgress')?.classList.add('hidden');
    authProgressTimer = null;
  }, 1500);
}
function clearAuthProgress() {
  if (authProgressTimer) { clearTimeout(authProgressTimer); authProgressTimer = null; }
  if (authProgressWatchdog) { clearTimeout(authProgressWatchdog); authProgressWatchdog = null; }
  byId('authProgress')?.classList.add('hidden');
}
function toggleMoreSignIn(force) {
  const panel = byId('moreSignInPanel');
  const button = byId('moreSignInBtn');
  if (!panel || !button) return;
  const open = typeof force === 'boolean' ? force : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !open);
  button.setAttribute('aria-expanded', String(open));
  const chevron = byId('moreSignInChevron');
  if (chevron) chevron.className = `fa-solid ${open ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs`;
}
function showMessage(text, isError = false) {
  const node = byId('authMessage');
  if (!node) return;
  node.textContent = text;
  node.className = `mt-3 text-xs ${isError ? 'text-rose-700' : 'text-emerald-700'}`;
}

function normalizePhone(value) {
  const input = String(value || '').trim().replace(/[\s()-]/g, '');
  if (/^[6-9]\d{9}$/.test(input)) return `+91${input}`;
  if (/^\+91[6-9]\d{9}$/.test(input)) return input;
  throw new Error('Enter a valid 10-digit Indian mobile number.');
}
function validateNewPassword(value) {
  return String(value || '').length >= 8 && String(value || '').length <= 72 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

async function applyRememberMePersistence() {
  const keep = byId('rememberMe')?.checked !== false;
  await setPersistence(auth, keep ? browserLocalPersistence : browserSessionPersistence);
}
function showAuthOptions() {
  byId('authOptions')?.classList.remove('hidden');
  byId('emailVerifySection')?.classList.add('hidden');
  byId('familyPickerScreen')?.classList.add('hidden');
  byId('teacherClassPickerScreen')?.classList.add('hidden');
}
function showTeacherClassPicker(email, classes, message = '', schoolName = '') {
  byId('authOptions')?.classList.add('hidden');
  byId('emailVerifySection')?.classList.add('hidden');
  byId('familyPickerScreen')?.classList.add('hidden');
  byId('teacherClassPickerScreen')?.classList.remove('hidden');
  byId('teacherAccountEmail').textContent = [email || auth.currentUser?.email || '', schoolName].filter(Boolean).join(' · ');
  byId('teacherClassCount').textContent = `${classes.length} connected class${classes.length === 1 ? '' : 'es'} found`;
  byId('teacherClassMessage').textContent = message || (classes.length ? 'Choose a class to open your School Axis workspace.' : 'No class is connected to this Gmail yet. Ask the Principal to assign your class. You can use Demo Mode temporarily.');
  const list = byId('teacherClassList');
  list.replaceChildren();
  classes.forEach((item) => {
    const classDiv = String(item.classDiv || '').trim();
    if (!classDiv) return;
    const card = document.createElement('div');
    card.className = 'rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3';
    const details = document.createElement('div');
    details.className = 'min-w-0 flex-1';
    const title = document.createElement('p');
    title.className = 'font-bold text-sm text-slate-900';
    title.textContent = `Class ${classDiv}`;
    const meta = document.createElement('p');
    meta.className = 'text-xs text-slate-500 mt-1';
    meta.textContent = `${Number(item.studentCount) || 0} connected students`;
    details.append(title, meta);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white px-4 py-2 text-xs font-semibold';
    button.textContent = 'Open Class';
    button.addEventListener('click', () => selectTeacherClass(classDiv, button));
    card.append(details, button);
    list.append(card);
  });
}
async function startDemoMode(classDiv) {
  if (authFlowBusy) return;
  authFlowBusy = true;
  const buttons = [byId('demoModeLoginBtn'), byId('teacherDemoModeBtn')].filter(Boolean);
  buttons.forEach(button => { button.disabled = true; button.dataset.oldText = button.textContent; button.textContent = 'Preparing Demo…'; });
  setAuthProgress(1, 'Preparing isolated Demo Mode', 'Signing out of any live school account before opening sample data…');
  try {
    // Demo Mode must not retain a live Firebase identity; this prevents accidental
    // authenticated writes while the UI is showing sample/read-only records.
    if (auth.currentUser) await signOut(auth);
    teacherAccountCache = null;
    teacherClassesCache = [];
    const selected = String(classDiv || '5-A').trim();
    window.SchoolAxisDemoMode = true;
    window.SchoolAxisSelectedClass = selected;
    window.completePortalLogin({
      uid: 'demo-teacher', role: 'teacher', schoolId: 'DEMO-SCHOOL', name: 'Demo Class Teacher',
      email: 'demo@schoolaxis.local', classTeacherFor: '5-A, 6-B', selectedClassDiv: selected,
      demoMode: true, school: { id: 'DEMO-SCHOOL', name: 'School Axis Demo School', status: 'Active' },
      subscription: { expiryAt: Date.now() + 86400000 * 30 }
    });
    clearAuthProgress();
  } catch (error) {
    clearAuthProgress();
    showAuthOptions();
    showMessage(errorMessage(error, 'Could not start isolated Demo Mode. Please try again.'), true);
  } finally {
    authFlowBusy = false;
    buttons.forEach(button => { button.disabled = false; button.textContent = button.dataset.oldText || (button.id === 'teacherDemoModeBtn' ? 'Open Demo Class (Sample Only)' : 'Try Demo Mode (Sample Only)'); delete button.dataset.oldText; });
  }
}
async function selectTeacherClass(classDiv, button) {
  if (!teacherAccountCache) return showMessage('Please sign in again to load your connected classes.', true);
  if (button) { button.disabled = true; button.textContent = 'Checking…'; }
  authFlowBusy = true;
  setAuthProgress(1, 'Opening connected class', `Confirming your current assignment for ${classDiv}…`);
  try {
    const latest = await callTeacherGetConnectedClasses();
    const allowed = Array.isArray(latest.data?.classes) ? latest.data.classes : [];
    const selected = allowed.find(item => String(item.classDiv || '').trim().toLowerCase() === String(classDiv || '').trim().toLowerCase());
    if (!selected) throw new Error(`Class ${classDiv} is no longer connected to your Gmail. Ask the Principal to update your class assignment.`);
    teacherClassesCache = allowed;
    lastRoutedAuthUid = auth.currentUser?.uid || lastRoutedAuthUid;
    window.SchoolAxisDemoMode = false;
    window.SchoolAxisSelectedClass = selected.classDiv;
    window.completePortalLogin({ ...teacherAccountCache, selectedClassDiv: selected.classDiv, demoMode: false });
    completeAuthProgress(`Class ${selected.classDiv} opened. You can switch to another connected class from the top bar.`);
  } catch (error) {
    clearAuthProgress();
    showTeacherClassPicker(teacherAccountCache.email || auth.currentUser?.email, teacherClassesCache, errorMessage(error, 'Could not open this class. Please try again.'), teacherAccountCache.school?.name || '');
    if (button) { button.disabled = false; button.textContent = 'Try Again'; }
  } finally { authFlowBusy = false; }
}
async function loadTeacherClasses(account) {
  teacherAccountCache = account;
  setAuthProgress(3, 'Finding connected classes', 'Loading only the classes assigned to your Gmail account…');
  const response = await callTeacherGetConnectedClasses();
  teacherClassesCache = Array.isArray(response.data?.classes) ? response.data.classes : [];
  showTeacherClassPicker(account.email || auth.currentUser?.email, teacherClassesCache, '', account.school?.name || '');
  lastRoutedAuthUid = auth.currentUser?.uid || lastRoutedAuthUid;
  completeAuthProgress(`${teacherClassesCache.length} connected class(es) are ready.`);
}
async function routeEmailAccount(user) {
  if (!user?.email) throw new Error('Sign in with your registered Gmail address.');
  await reload(user);
  if (!user.emailVerified) {
    lastRoutedAuthUid = user.uid;
    try { await sendEmailVerification(user); } catch (error) { if (error.code !== 'auth/too-many-requests') throw error; }
    showEmailVerification(user, `Verify ${user.email} using the link sent to your Gmail inbox, then return here and select “I have verified my email”.`);
    return;
  }
  setAuthProgress(2, 'Verifying your school account', 'Checking your school role and assigned access…');
  try {
    const response = await callMyAccount();
    const account = response.data;
    if (account.role === 'teacher') {
      await loadTeacherClasses(account);
      lastRoutedAuthUid = user.uid;
      return;
    }
    window.completePortalLogin(account);
    lastRoutedAuthUid = user.uid;
    completeAuthProgress('Your School Axis account is ready.');
    showMessage('Login successful.');
  } catch (error) {
    const token = await user.getIdTokenResult().catch(() => ({ claims: {} }));
    // Only unassigned email accounts may fall back to parent-family discovery.
    // A disabled/misconfigured school account must show its real access error.
    if (!token.claims?.role && !token.claims?.schoolId &&
        (error?.code === 'functions/permission-denied' || error?.code === 'functions/failed-precondition')) {
      await loadFamilyProfiles();
      return;
    }
    throw error;
  }
}
function showEmailVerification(user, message) {
  byId('authOptions')?.classList.add('hidden');
  byId('familyPickerScreen')?.classList.add('hidden');
  byId('emailVerifySection')?.classList.remove('hidden');
  const email = user?.email || byId('familyEmail')?.value || '';
  byId('emailVerifyMessage').textContent = message || `A verification link was sent to ${email}. Open that email, tap Verify, then return to this page.`;
}
function showFamilyPickerScreen(email, message = '') {
  byId('authOptions')?.classList.add('hidden');
  byId('emailVerifySection')?.classList.add('hidden');
  byId('familyPickerScreen')?.classList.remove('hidden');
  byId('familyAccountEmail').textContent = email || auth.currentUser?.email || '';
  byId('familyPickerMessage').textContent = message || 'Choose the student profile you want to open.';
}
function errorMessage(error, fallback) {
  const code = error?.code || '';
  const known = {
    'auth/invalid-credential': 'Email or password is incorrect. Check both and try again.',
    'auth/user-disabled': 'This email account is disabled. Contact the school office.',
    'auth/email-already-in-use': 'This email already has a School Axis account. Please log in instead.',
    'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Authentication yet.',
    'auth/weak-password': 'Choose a stronger password with at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a while and try again.',
    'auth/network-request-failed': 'Network connection failed. Check your internet and try again.',
    'functions/failed-precondition': error?.message || 'Complete the required account verification first.',
    'functions/permission-denied': error?.message || 'This email is not linked to this student profile.'
  };
  return known[code] || error?.message || fallback;
}
async function loadFamilyProfiles() {
  const user = auth.currentUser;
  if (!user?.email) throw new Error('Please sign in with your Gmail address first.');
  await reload(user);
  await user.getIdToken(true);
  if (!user.emailVerified) {
    showEmailVerification(user, `Please verify ${user.email}. Open the verification email and then press “I have verified my email”.`);
    return;
  }
  setAuthProgress(3, 'Finding connected profiles', 'Searching for students and schools linked to this verified email…');
  showFamilyPickerScreen(user.email, 'Finding all connected schools, classes and siblings…');
  const result = await callGetFamilyProfiles();
  lastRoutedAuthUid = user.uid;
  familyProfilesCache = Array.isArray(result.data?.profiles) ? result.data.profiles : [];
  showFamilyPickerScreen(user.email, familyProfilesCache.length
    ? `${familyProfilesCache.length} connected student profile${familyProfilesCache.length === 1 ? '' : 's'} found. Choose one to continue.`
    : 'No student profile is linked to this email yet. Ask the school office to enter this same address in the Parent Email field for each child.');
  const list = byId('familyProfilesList');
  list.replaceChildren();
  familyProfilesCache.forEach((profile) => {
    const card = document.createElement('div');
    card.className = 'rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3';
    const details = document.createElement('div');
    details.className = 'min-w-0 flex-1';
    const name = document.createElement('p');
    name.className = 'font-bold text-sm text-slate-900';
    name.textContent = profile.studentName || 'Student';
    const classLine = document.createElement('p');
    classLine.className = 'text-xs text-slate-600 mt-1';
    classLine.textContent = `${profile.classDiv || 'Class not set'}${profile.rollNo ? ` · Roll ${profile.rollNo}` : ''}${profile.grNo ? ` · GR ${profile.grNo}` : ''}`;
    const school = document.createElement('p');
    school.className = 'text-[11px] text-slate-500 mt-1';
    school.textContent = profile.schoolName || profile.schoolId;
    details.append(name, classLine, school);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white px-4 py-2 text-xs font-semibold';
    button.textContent = 'Open Profile';
    button.addEventListener('click', () => selectFamilyProfile(profile, button));
    card.append(details, button);
    list.append(card);
  });
  completeAuthProgress(familyProfilesCache.length ? 'Your connected student list is ready.' : 'No students are linked yet.');
}
async function selectFamilyProfile(profile, button) {
  if (button) { button.disabled = true; button.textContent = 'Opening…'; }
  authFlowBusy = true;
  setAuthProgress(1, 'Opening student profile', 'Preparing a secure connection to the selected school…');
  showFamilyPickerScreen(auth.currentUser?.email, `Connecting ${profile.studentName || 'student'} to ${profile.schoolName || profile.schoolId}…`);
  try {
    await applyRememberMePersistence();
    setAuthProgress(2, 'Checking family access', 'Confirming that this student is linked to your verified parent account…');
    const context = await callGetParentChildContext({ schoolId: profile.schoolId, studentRecordId: profile.studentRecordId });
    setAuthProgress(3, 'Loading student information', 'Loading the selected student and school permissions…');
    await signInWithCustomToken(auth, context.data.customToken);
    lastRoutedAuthUid = auth.currentUser?.uid || '';
    const account = await callMyAccount();
    setAuthProgress(4, 'Opening School Axis', 'Your selected student profile is ready.');
    window.completePortalLogin(account.data);
    completeAuthProgress('Student profile opened successfully.');
    showMessage('Family profile opened successfully.');
  } catch (error) {
    clearAuthProgress();
    showFamilyPickerScreen(auth.currentUser?.email, errorMessage(error, 'Could not open this student profile. Please try again.'));
    if (button) { button.disabled = false; button.textContent = 'Try Again'; }
  } finally { authFlowBusy = false; }
}
async function emailFamilyLogin() {
  if (authFlowBusy) return;
  const button = byId('familyEmailLoginBtn');
  if (button) { button.disabled = true; button.textContent = 'Signing in…'; }
  authFlowBusy = true;
  setAuthProgress(1, 'Connecting securely', 'Connecting to the School Axis Gmail sign-in service…');
  try {
    const email = String(byId('familyEmail')?.value || '').trim().toLowerCase();
    const password = byId('familyPassword')?.value || '';
    if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) throw new Error('Enter the Gmail address registered by your school (example: teacher@gmail.com).');
    if (!password) throw new Error('Enter your password.');
    await applyRememberMePersistence();
    setAuthProgress(2, 'Checking Gmail and password', 'Verifying your credentials securely…');
    const credential = await signInWithEmailAndPassword(auth, email, password);
    byId('familyPassword').value = '';
    setAuthProgress(3, 'Finding your school connection', 'Checking your assigned school role, classes or linked student profiles…');
    await routeEmailAccount(credential.user);
  } catch (error) {
    clearAuthProgress(); showAuthOptions(); showMessage(errorMessage(error, 'Gmail sign-in failed. Check your Gmail and password.'), true);
  } finally {
    authFlowBusy = false;
    if (button) { button.disabled = false; button.textContent = 'Sign in with Gmail'; }
  }
}
async function registerFamilyEmail() {
  if (authFlowBusy) return;
  const button = byId('familyEmailRegisterBtn');
  if (button) { button.disabled = true; button.textContent = 'Creating account…'; }
  authFlowBusy = true;
  setAuthProgress(1, 'Creating your account', 'Preparing your secure parent account…');
  try {
    const email = String(byId('familyEmail')?.value || '').trim().toLowerCase();
    const password = byId('familyPassword')?.value || '';
    if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) throw new Error('Use a Gmail address for a Parent account.');
    if (!password) throw new Error('Enter a password.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) throw new Error('Use at least 8 characters with letters and numbers.');
    showMessage('Creating your secure parent account…');
    await applyRememberMePersistence();
    setAuthProgress(2, 'Registering your email', 'Creating the account in Firebase Authentication…');
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const parentName = String(byId('familyParentName')?.value || '').trim().slice(0, 100);
    if (parentName) await updateProfile(credential.user, { displayName: parentName });
    setAuthProgress(3, 'Sending verification email', 'Sending a secure verification link to your inbox…');
    await sendEmailVerification(credential.user);
    completeAuthProgress('Check your email and verify your account.');
    byId('familyPassword').value = '';
    showEmailVerification(credential.user, `A verification link was sent to ${email}. Verify the address before connecting your children's profiles.`);
  } catch (error) { clearAuthProgress(); showAuthOptions(); showMessage(errorMessage(error, 'Could not create the parent account.'), true); }
  finally { authFlowBusy = false; if (button) { button.disabled = false; button.textContent = 'Create Parent Account'; } }
}
async function resendFamilyVerification() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  setAuthProgress(1, 'Resending verification email', 'Connecting to the email verification service…');
  try {
    const user = auth.currentUser;
    if (!user?.email) throw new Error('Sign in with your email and password first.');
    setAuthProgress(2, 'Sending email', 'Sending a fresh verification link…');
    await sendEmailVerification(user);
    completeAuthProgress('Verification email sent.');
    showEmailVerification(user, `A new verification email was sent to ${user.email}. Check your Inbox and Spam folders.`);
  } catch (error) { clearAuthProgress(); showMessage(errorMessage(error, 'Could not send verification email.'), true); }
  finally { authFlowBusy = false; }
}
async function checkFamilyVerification() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  setAuthProgress(1, 'Checking email verification', 'Refreshing your Gmail verification status…');
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('Please sign in again with your Gmail and password.');
    await reload(user);
    await user.getIdToken(true);
    if (!user.emailVerified) throw new Error('Gmail is not verified yet. Open the verification link, then try again.');
    await routeEmailAccount(user);
  } catch (error) { clearAuthProgress(); showEmailVerification(auth.currentUser, errorMessage(error, 'Could not verify this Gmail yet.')); }
  finally { authFlowBusy = false; }
}
async function resetFamilyEmailPassword() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  setAuthProgress(1, 'Preparing password reset', 'Checking the email address…');
  try {
    const email = String(byId('familyEmail')?.value || '').trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) throw new Error('Enter the registered Gmail address first.');
    setAuthProgress(2, 'Sending reset link', 'Sending a password reset link to your email…');
    await sendPasswordResetEmail(auth, email);
    completeAuthProgress('Password reset email sent.');
    showMessage('Password reset email sent. Open the link in your inbox to choose a new password.');
  } catch (error) { clearAuthProgress(); showMessage(errorMessage(error, 'Could not send password reset email.'), true); }
  finally { authFlowBusy = false; }
}
async function restoreSavedSession(user) {
  if (!user || authFlowBusy) return;
  authFlowBusy = true;
  setAuthProgress(1, 'Restoring your session', 'Checking the saved Gmail sign-in on this device…');
  try {
    const token = await user.getIdTokenResult();
    if (token.claims.parentFamily === true && token.claims.schoolId) {
      const account = await callMyAccount();
      lastRoutedAuthUid = user.uid;
      completeAuthProgress('Your saved family session has been restored.');
      window.completePortalLogin(account.data);
      return;
    }
    if (token.claims.role === 'teacher' && token.claims.schoolId) {
      await routeEmailAccount(user);
      return;
    }
    if (token.claims.role && token.claims.schoolId && token.claims.role !== 'super_admin') {
      const account = await callMyAccount();
      lastRoutedAuthUid = user.uid;
      completeAuthProgress('Your saved school session has been restored.');
      window.completePortalLogin(account.data);
      return;
    }
    if (user.email) await routeEmailAccount(user);
  } catch (error) {
    clearAuthProgress(); showAuthOptions(); showMessage(errorMessage(error, 'Could not restore the saved login. Please sign in again.'), true);
  } finally { authFlowBusy = false; }
}
async function ensureRecaptcha() {
  if (recaptcha) return;
  recaptcha = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'normal' });
  await recaptcha.render();
}
async function loadSupport() {
  try {
    const result = await callSupport();
    const phone = result.data?.dealerPhone || '';
    const link = byId('dealerContact');
    if (link) {
      link.textContent = phone ? `Contact Dealer: ${phone}` : 'Dealer contact is not configured yet.';
      if (phone) { link.href = `tel:${phone}`; link.classList.remove('hidden'); }
    }
  } catch (_) {
    const link = byId('dealerContact');
    if (link) link.textContent = 'Dealer contact is currently unavailable.';
  }
}
async function showPasswordReset(message) {
  byId('otpSection')?.classList.add('hidden');
  byId('resetPasswordSection')?.classList.remove('hidden');
  showMessage(message || 'Set a new password to continue.');
  byId('newLoginPassword')?.focus();
}
async function afterAuthenticatedLogin() {
  const user = auth.currentUser;
  if (!user) throw new Error('Login session was not created. Please try again.');
  const token = await user.getIdTokenResult(true);
  if (!['principal', 'teacher', 'student', 'parent', 'accountant', 'clerk', 'librarian', 'driver'].includes(token.claims.role) || !token.claims.schoolId) {
    throw new Error('This login is not assigned to an active School Axis school account. Contact your school administrator.');
  }
  if (token.claims.passwordChangeRequired === true) {
    await showPasswordReset('Your temporary password must be changed before you can continue.');
    return false;
  }
  const response = await callMyAccount();
  window.completePortalLogin(response.data);
  showMessage('Login successful.');
  return true;
}
async function sendOtp() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  const button = byId('sendOtpBtn');
  if (button) { button.disabled = true; button.textContent = 'Sending OTP…'; }
  confirmation = null;
  setAuthProgress(1, 'Preparing phone verification', 'Checking the registered mobile number and secure verification widget…');
  try {
    if (location.protocol === 'file:') throw new Error('Deploy the portal to HTTPS hosting first. OTP does not work from a local ZIP file.');
    await applyRememberMePersistence();
    signedInPhone = normalizePhone(byId('loginPhone').value);
    await ensureRecaptcha();
    setAuthProgress(2, 'Sending OTP', 'Requesting a one-time code from Firebase. This may take a few moments…');
    confirmation = await signInWithPhoneNumber(auth, signedInPhone, recaptcha);
    byId('otpSection').classList.remove('hidden');
    completeAuthProgress('OTP sent. Enter the code received on your phone.');
    showMessage(otpPurpose === 'reset' ? 'Password reset OTP sent. Enter the 6-digit code.' : 'Login OTP sent. Enter the 6-digit code.');
    byId('verifyOtp').focus();
  } catch (error) {
    clearAuthProgress();
    showMessage(error.message || 'Could not send OTP. Check the phone number and try again.', true);
    if (recaptcha) { try { await recaptcha.clear(); } catch (_) {} recaptcha = null; }
  } finally {
    authFlowBusy = false;
    if (button) { button.disabled = false; button.textContent = 'Send OTP'; }
  }
}
async function verifyOtp() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  const button = byId('verifyOtpBtn');
  if (button) { button.disabled = true; button.textContent = 'Verifying…'; }
  setAuthProgress(1, 'Verifying your code', 'Checking the 6-digit OTP entered for this phone…');
  try {
    if (!confirmation) throw new Error('Please request an OTP first.');
    const code = byId('verifyOtp').value.trim();
    if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit OTP.');
    const credential = await confirmation.confirm(code);
    setAuthProgress(2, 'Identity verified', 'Checking which School Axis account belongs to this phone…');
    const token = await credential.user.getIdTokenResult(true);
    if (!['principal', 'teacher', 'student', 'parent', 'accountant', 'clerk', 'librarian', 'driver'].includes(token.claims.role) || !token.claims.schoolId) {
      clearAuthProgress();
      showMessage('This phone is not assigned to an active School Axis account. Contact the dealer or school administrator.', true);
      await signOut(auth);
      return;
    }
    if (otpPurpose === 'reset' || token.claims.passwordChangeRequired === true) {
      completeAuthProgress('OTP verified. Set a new password to continue.');
      await showPasswordReset(otpPurpose === 'reset' ? 'OTP verified. Set a new password for your account.' : 'Your temporary password must be changed before you can continue.');
      return;
    }
    setAuthProgress(3, 'Loading your account', 'Loading your school, role and permissions…');
    const response = await callMyAccount();
    setAuthProgress(4, 'Opening School Axis', 'Your account has been verified. Opening your dashboard…');
    window.completePortalLogin(response.data);
    completeAuthProgress('OTP sign-in successful.');
    showMessage('Login successful.');
  } catch (error) {
    clearAuthProgress();
    showMessage(error.message || 'OTP verification failed. Please try again.', true);
  } finally {
    authFlowBusy = false;
    if (button) { button.disabled = false; button.textContent = 'Verify OTP & Continue'; }
  }
}
async function loginWithUsernamePassword() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  const button = byId('passwordLoginBtn');
  if (button) { button.disabled = true; button.textContent = 'Signing in…'; }
  setAuthProgress(1, 'Connecting securely', 'Sending your login request to School Axis…');
  try {
    await applyRememberMePersistence();
    const loginId = byId('loginUsername').value.trim();
    const password = byId('loginPassword').value;
    if (!loginId || !password) throw new Error('Enter your Login ID and password.');
    setAuthProgress(2, 'Checking username and password', 'Verifying your credentials on the secure server…');
    const response = await callPasswordLogin({ loginId, password });
    setAuthProgress(3, 'Verifying school access', 'Checking your account role and school permissions…');
    await signInWithCustomToken(auth, response.data.customToken);
    byId('loginPassword').value = '';
    setAuthProgress(4, 'Opening your dashboard', 'Your credentials are accepted. Loading your account…');
    const accountReady = await afterAuthenticatedLogin();
    completeAuthProgress(accountReady ? 'You are signed in.' : 'Password update required before portal access.');
  } catch (error) {
    clearAuthProgress();
    showMessage(error.message || 'Login failed. Check your Login ID and password, or use mobile OTP.', true);
  } finally {
    authFlowBusy = false;
    if (button) { button.disabled = false; button.textContent = 'Login'; }
  }
}
async function saveNewPassword() {
  if (authFlowBusy) return;
  authFlowBusy = true;
  const button = byId('saveNewPasswordBtn');
  if (button) { button.disabled = true; button.textContent = 'Saving…'; }
  setAuthProgress(1, 'Updating your password', 'Checking your new password before saving…');
  try {
    const a = byId('newLoginPassword').value;
    const b = byId('confirmLoginPassword').value;
    if (!validateNewPassword(a)) throw new Error('Use at least 8 characters, including letters and numbers.');
    if (a !== b) throw new Error('The new passwords do not match.');
    setAuthProgress(2, 'Saving securely', 'Updating the password in your authenticated account…');
    await callSetPassword({ newPassword: a });
    await auth.currentUser.getIdToken(true);
    byId('newLoginPassword').value = '';
    byId('confirmLoginPassword').value = '';
    setAuthProgress(3, 'Loading your account', 'Password updated. Loading your school permissions…');
    const response = await callMyAccount();
    byId('resetPasswordSection')?.classList.add('hidden');
    setAuthProgress(4, 'Opening School Axis', 'Your updated credentials are ready.');
    window.completePortalLogin(response.data);
    completeAuthProgress('Password updated and login successful.');
    showMessage('Password saved. You are now logged in.');
  } catch (error) { clearAuthProgress(); showMessage(error.message || 'Could not save password. Verify your mobile by OTP and try again.', true); }
  finally {
    authFlowBusy = false;
    if (button) { button.disabled = false; button.textContent = 'Save Password & Login'; }
  }
}
function startPasswordReset() {
  toggleMoreSignIn(true);
  otpPurpose = 'reset';
  byId('loginPhone')?.focus();
  byId('otpSection')?.classList.add('hidden');
  byId('resetPasswordSection')?.classList.add('hidden');
  confirmation = null;
  showMessage('Enter the registered mobile number below, send OTP, then set a new password.');
}

async function loadRazorpayScript() {
  if (window.Razorpay) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load the secure payment window.'));
    document.head.appendChild(script);
  });
}
async function startSubscriptionPayment(planId) {
  try {
    await loadRazorpayScript();
    const orderResponse = await callCreateOrder({ planId });
    const order = orderResponse.data;
    const checkout = new window.Razorpay({
      key: order.keyId, amount: order.amount, currency: order.currency,
      name: order.name, description: order.description, order_id: order.orderId,
      prefill: order.prefill, theme: { color: '#4f46e5' },
      handler: async (response) => {
        try {
          const verified = await callVerifyPayment(response);
          const expiry = verified.data.expiryAt ? new Date(verified.data.expiryAt).toLocaleDateString('en-IN') : 'updated';
          alert(`Payment verified by server. Subscription expiry: ${expiry}`);
          await refreshAccount();
        } catch (error) { alert(error.message || 'Payment verification is pending. Do not pay again yet; contact the dealer with the order ID.'); }
      },
      modal: { ondismiss: () => console.info('Checkout closed by user.') }
    });
    checkout.on('payment.failed', (event) => alert(event.error?.description || 'Payment failed. No subscription extension was made.'));
    checkout.open();
  } catch (error) { alert(error.message || 'Could not start payment.'); }
}
async function refreshAccount() {
  const response = await callMyAccount();
  window.completePortalLogin(response.data, true);
}

byId('moreSignInBtn')?.addEventListener('click', () => toggleMoreSignIn());
byId('familyEmailLoginBtn')?.addEventListener('click', emailFamilyLogin);
byId('familyEmailRegisterBtn')?.addEventListener('click', registerFamilyEmail);
byId('demoModeLoginBtn')?.addEventListener('click', () => startDemoMode(byId('demoClassSelect')?.value || '5-A'));
byId('teacherDemoModeBtn')?.addEventListener('click', () => startDemoMode(byId('teacherDemoClassSelect')?.value || '5-A'));
byId('teacherClassSignOutBtn')?.addEventListener('click', async () => { await signOut(auth); teacherAccountCache = null; teacherClassesCache = []; showAuthOptions(); showMessage('Signed out.'); });
byId('familyForgotPasswordBtn')?.addEventListener('click', resetFamilyEmailPassword);
byId('resendEmailVerificationBtn')?.addEventListener('click', resendFamilyVerification);
byId('checkEmailVerifiedBtn')?.addEventListener('click', checkFamilyVerification);
byId('emailVerifyBackBtn')?.addEventListener('click', showAuthOptions);
byId('familyPickerSignOutBtn')?.addEventListener('click', async () => { await signOut(auth); familyProfilesCache = []; showAuthOptions(); showMessage('Signed out.'); });
byId('familyPassword')?.addEventListener('keydown', event => { if (event.key === 'Enter') emailFamilyLogin(); });
window.switchFamilyChild = async () => {
  try {
    document.getElementById('portalApp')?.classList.add('hidden');
    document.getElementById('loginScreen')?.classList.remove('hidden');
    await loadFamilyProfiles();
  } catch (error) {
    showAuthOptions();
    showMessage(errorMessage(error, 'Could not load linked students.'), true);
  }
};
byId('familyEmail')?.addEventListener('keydown', event => { if (event.key === 'Enter') byId('familyPassword')?.focus(); });
byId('familyPassword')?.addEventListener('keydown', event => { if (event.key === 'Enter') emailFamilyLogin(); });
window.switchTeacherClass = async () => {
  if (window.SchoolAxisDemoMode) {
    document.getElementById('portalApp')?.classList.add('hidden');
    document.getElementById('loginScreen')?.classList.remove('hidden');
    if (auth.currentUser?.email) {
      try { await routeEmailAccount(auth.currentUser); return; }
      catch (error) { clearAuthProgress(); showAuthOptions(); showMessage(errorMessage(error, 'Please sign in again to open a connected live class.'), true); return; }
    }
    showAuthOptions();
    showMessage('Demo Mode is temporary. Sign in with your registered Gmail and password to open live connected classes.');
    return;
  }
  try {
    document.getElementById('portalApp')?.classList.add('hidden');
    document.getElementById('loginScreen')?.classList.remove('hidden');
    if (!teacherAccountCache) teacherAccountCache = (await callMyAccount()).data;
    const response = await callTeacherGetConnectedClasses();
    teacherClassesCache = Array.isArray(response.data?.classes) ? response.data.classes : [];
    showTeacherClassPicker(teacherAccountCache.email, teacherClassesCache, 'Select a different class to switch your workspace.', teacherAccountCache.school?.name || '');
  } catch (error) {
    showAuthOptions(); showMessage(errorMessage(error, 'Could not load your assigned classes.'), true);
  }
};
onAuthStateChanged(auth, (user) => {
  if (!user) { lastRoutedAuthUid = ''; return; }
  if (!authFlowBusy && user.uid !== lastRoutedAuthUid) restoreSavedSession(user);
});
window.startSubscriptionPayment = startSubscriptionPayment;
window.portalSignOut = () => signOut(auth);
window.refreshPortalAccount = refreshAccount;
loadSupport();
