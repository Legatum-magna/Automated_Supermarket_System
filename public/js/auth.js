const SESSION_KEY = 'supermarket_user';

function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearCurrentUser() {
  sessionStorage.removeItem(SESSION_KEY);
}

function logout() {
  clearCurrentUser();
  window.location.href = '/index.html';
}

/**
 * Protects a page by role.
 * @param {string[]} allowedRoles - e.g. ['admin'] or ['admin', 'cashier']
 * @returns {object|null} The authenticated user object if allowed
 */
function requireAuth(allowedRoles = ['admin', 'cashier']) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = '/index.html';
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    window.location.href = user.role === 'admin' ? '/dashboard.html' : '/pos.html';
    return null;
  }

  const badgeEl = document.getElementById('currentUserBadge');
  if (badgeEl) {
    badgeEl.textContent = `${user.username} (${user.role})`;
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  return user;
}