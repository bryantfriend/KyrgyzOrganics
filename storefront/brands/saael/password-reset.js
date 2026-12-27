const params = new URLSearchParams(location.search);
const store = location.pathname.match(/^\/([^/]+)\/admin\//)?.[1]
  || params.get('store') || params.get('companyId') || '';

if (store.trim().toLowerCase() === 'saael-s') {
  const login = document.getElementById('loginForm');
  const heading = login.parentElement.querySelector('h2');
  const account = document.getElementById('loginEmail');
  const forgot = document.getElementById('studioForgot');
  const reset = document.getElementById('studioReset');
  const email = reset.elements.namedItem('resetEmail');
  const send = reset.querySelector('button[type=submit]');
  const back = document.getElementById('studioBack');
  const status = document.getElementById('studioResetStatus');
  const notice = 'If this email belongs to an account, check your inbox and spam folder for a reset link.';
  heading.textContent = 'Saikal’s Studio';
  forgot.hidden = false;

  forgot.onclick = () => {
    login.hidden = true;
    reset.hidden = false;
    heading.textContent = 'Reset password';
    email.value = account.value;
    status.textContent = '';
    send.disabled = false;
    email.focus();
  };

  back.onclick = () => {
    reset.hidden = true;
    login.hidden = false;
    heading.textContent = 'Saikal’s Studio';
    if (email.validity.valid) account.value = email.value;
    document.getElementById('loginError').textContent = '';
    (account.value ? document.getElementById('loginPwd') : account).focus();
  };

  email.oninput = () => {
    status.textContent = '';
    send.disabled = false;
  };

  reset.onsubmit = async event => {
    event.preventDefault();
    if (send.disabled || !email.reportValidity()) return;
    send.disabled = back.disabled = email.readOnly = true;
    status.textContent = 'Requesting a reset link…';
    try {
      const [{ auth }, { sendPasswordResetEmail }] = await Promise.all([
        import('/firebase-config.js'),
        import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js')
      ]);
      await sendPasswordResetEmail(auth, email.value.trim());
      status.textContent = notice;
    } catch (error) {
      if (error.code === 'auth/user-not-found' || error.code === 'auth/user-disabled') {
        status.textContent = notice;
      } else {
        send.disabled = false;
        status.textContent = error.code === 'auth/invalid-email'
          ? 'Enter a valid email address.'
          : error.code === 'auth/too-many-requests'
            ? 'Too many requests. Please wait a few minutes and try again.'
            : 'Couldn’t request a reset link. Check your connection and try again.';
      }
    } finally {
      back.disabled = email.readOnly = false;
    }
  };
}
