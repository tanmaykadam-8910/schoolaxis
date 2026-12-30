import { auth, functions } from './firebase-init.js';
import { RecaptchaVerifier, signInWithPhoneNumber, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js';

let recaptcha = null;
let confirmation = null;
let signedInPhone = '';
const callMyAccount = httpsCallable(functions, 'getMyAccount');
const callSupport = httpsCallable(functions, 'getPublicSupportContact');
const callCreateOrder = httpsCallable(functions, 'createSubscriptionOrder');
const callVerifyPayment = httpsCallable(functions, 'verifySubscriptionPayment');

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
      if (phone) {
        link.href = `tel:${phone}`;
        link.classList.remove('hidden');
      }
    }
  } catch (_) {
    const link = byId('dealerContact');
    if (link) link.textContent = 'Dealer contact is currently unavailable.';
  }
}

async function sendOtp() {
  try {
    signedInPhone = normalizePhone(byId('loginPhone').value);
    await ensureRecaptcha();
    confirmation = await signInWithPhoneNumber(auth, signedInPhone, recaptcha);
    byId('otpSection').classList.remove('hidden');
    showMessage('Verification code sent. Enter the OTP received on your phone.');
    byId('verifyOtp').focus();
  } catch (error) {
    showMessage(error.message || 'Could not send OTP. Please check the phone number and try again.', true);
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
      showMessage('This phone is not assigned to a School Axis account. Contact the dealer or your school administrator.', true);
      await signOut(auth);
      return;
    }
    const response = await callMyAccount();
    window.completePortalLogin(response.data);
    showMessage('Login successful.');
  } catch (error) {
    showMessage(error.message || 'OTP verification failed. Please try again.', true);
  }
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
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: order.name,
      description: order.description,
      order_id: order.orderId,
      prefill: order.prefill,
      theme: { color: '#4f46e5' },
      handler: async (response) => {
        try {
          const verified = await callVerifyPayment(response);
          const expiry = verified.data.expiryAt ? new Date(verified.data.expiryAt).toLocaleDateString('en-IN') : 'updated';
          alert(`Payment verified by server. Subscription expiry: ${expiry}`);
          await refreshAccount();
        } catch (error) {
          alert(error.message || 'Payment verification is pending. Do not pay again yet; contact the dealer with the order ID.');
        }
      },
      modal: { ondismiss: () => console.info('Checkout closed by user.') }
    });
    checkout.on('payment.failed', (event) => alert(event.error?.description || 'Payment failed. No subscription extension was made.'));
    checkout.open();
  } catch (error) {
    alert(error.message || 'Could not start payment.');
  }
}

async function refreshAccount() {
  const response = await callMyAccount();
  window.completePortalLogin(response.data, true);
}

byId('sendOtpBtn')?.addEventListener('click', sendOtp);
byId('verifyOtpBtn')?.addEventListener('click', verifyOtp);
byId('loginPhone')?.addEventListener('keydown', (event) => { if (event.key === 'Enter') sendOtp(); });
byId('verifyOtp')?.addEventListener('keydown', (event) => { if (event.key === 'Enter') verifyOtp(); });
window.startSubscriptionPayment = startSubscriptionPayment;
window.portalSignOut = () => signOut(auth);
window.refreshPortalAccount = refreshAccount;
loadSupport();
