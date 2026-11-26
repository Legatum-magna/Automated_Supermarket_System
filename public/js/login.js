const existingUser = getCurrentUser();
if (existingUser) {
  window.location.href = existingUser.role === 'admin' ? '/dashboard.html' : '/pos.html';
}

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginFeedback = document.getElementById('loginFeedback');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginFeedback.textContent = 'Signing in...';
  loginFeedback.style.color = '#374151';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: usernameInput.value.trim(),
        password: passwordInput.value
      })
    });

    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || 'Login failed');
    }

    setCurrentUser(data.user);
    window.location.href = data.user.role === 'admin' ? '/dashboard.html' : '/pos.html';
  } catch (err) {
    loginFeedback.textContent = err.message;
    loginFeedback.style.color = '#b91c1c';
  }
});