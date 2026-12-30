import { auth, functions } from './firebase-init.js';
import { RecaptchaVerifier, signInWithPhoneNumber, signOut, signInWithCustomToken } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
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

const byId = (id) => document.getElementById(id);
function showMessage(text, isError = false) {
  const node = byId('authMessage');
  if (!node) return;
  node.textContent = text;
  node.className = `mt-3 text-xs ${isError ? 'text-rose-300' : 'text-emerald-300'}`;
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
    return;
  }
  const response = await callMyAccount();
  window.completePortalLogin(response.data);
  showMessage('Login successful.');
}
async function sendOtp() {
  try {
    if (location.protocol === 'file:') throw new Error('Deploy the portal to HTTPS hosting first. OTP does not work from a local ZIP file.');
    signedInPhone = normalizePhone(byId('loginPhone').value);
    await ensureRecaptcha();
    confirmation = await signInWithPhoneNumber(auth, signedInPhone, recaptcha);
    byId('otpSection').classList.remove('hidden');
    showMessage(otpPurpose === 'reset' ? 'Password reset OTP sent. Enter the 6-digit code.' : 'Login OTP sent. Enter the 6-digit code.');
    byId('verifyOtp').focus();
  } catch (error) {
    showMessage(error.message || 'Could not send OTP. Check the phone number and try again.', true);
    if (recaptcha) { try { await recaptcha.clear(); } catch (_) {} recaptcha = null; }
  }
}
async function verifyOtp() {
  try {
    if (!confirmation) throw new Error('Please request an OTP first.');
    const code = byId('verifyOtp').value.trim();
    if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit OTP.');
    const credential = await confirmation.confirm(code);
    const token = await credential.user.getIdTokenResult(true);
    if (!['principal', 'teacher', 'student', 'parent', 'accountant', 'clerk', 'librarian', 'driver'].includes(token.claims.role) || !token.claims.schoolId) {
      showMessage('This phone is not assigned to an active School Axis account. Contact the dealer or school administrator.', true);
      await signOut(auth);
      return;
    }
    if (otpPurpose === 'reset' || token.claims.passwordChangeRequired === true) {
      await showPasswordReset(otpPurpose === 'reset' ? 'OTP verified. Set a new password for your account.' : 'Your temporary password must be changed before you can continue.');
      return;
    }
    const response = await callMyAccount();
    window.completePortalLogin(response.data);
    showMessage('Login successful.');
  } catch (error) {
    showMessage(error.message || 'OTP verification failed. Please try again.', true);
  }
}
async function loginWithUsernamePassword() {
  const button = byId('passwordLoginBtn');
  if (button) button.disabled = true;
  try {
    const loginId = byId('loginUsername').value.trim();
    const password = byId('loginPassword').value;
    if (!loginId || !password) throw new Error('Enter your Login ID and password.');
    const response = await callPasswordLogin({ loginId, password });
    await signInWithCustomToken(auth, response.data.customToken);
    byId('loginPassword').value = '';
    await afterAuthenticatedLogin();
  } catch (error) {
    showMessage(error.message || 'Login failed. Check your Login ID and password, or use mobile OTP.', true);
  } finally { if (button) button.disabled = false; }
}
async function saveNewPassword() {
  const button = byId('saveNewPasswordBtn');
  if (button) button.disabled = true;
  try {
    const a = byId('newLoginPassword').value;
    const b = byId('confirmLoginPassword').value;
    if (!validateNewPassword(a)) throw new Error('Use at least 8 characters, including letters and numbers.');
    if (a !== b) throw new Error('The new passwords do not match.');
    await callSetPassword({ newPassword: a });
    await auth.currentUser.getIdToken(true);
    byId('newLoginPassword').value = '';
    byId('confirmLoginPassword').value = '';
    const response = await callMyAccount();
    byId('resetPasswordSection')?.classList.add('hidden');
    window.completePortalLogin(response.data);
    showMessage('Password saved. You are now logged in.');
  } catch (error) { showMessage(error.message || 'Could not save password. Verify your mobile by OTP and try again.', true); }
  finally { if (button) button.disabled = false; }
}
function startPasswordReset() {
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

byId('sendOtpBtn')?.addEventListener('click', sendOtp);
byId('verifyOtpBtn')?.addEventListener('click', verifyOtp);
byId('passwordLoginBtn')?.addEventListener('click', loginWithUsernamePassword);
byId('saveNewPasswordBtn')?.addEventListener('click', saveNewPassword);
byId('forgotPasswordBtn')?.addEventListener('click', startPasswordReset);
byId('loginUsername')?.addEventListener('keydown', e => { if (e.key === 'Enter') loginWithUsernamePassword(); });
byId('loginPassword')?.addEventListener('keydown', e => { if (e.key === 'Enter') loginWithUsernamePassword(); });
byId('loginPhone')?.addEventListener('keydown', (event) => { if (event.key === 'Enter') sendOtp(); });
byId('verifyOtp')?.addEventListener('keydown', (event) => { if (event.key === 'Enter') verifyOtp(); });
window.startSubscriptionPayment = startSubscriptionPayment;
window.portalSignOut = () => signOut(auth);
window.refreshPortalAccount = refreshAccount;
loadSupport();
