/* ABIFlash – API Client & Auth Management (erweitert mit Ads & Ranking) */

const API_BASE = '/api';

// ─── TOKEN MANAGEMENT ───
function getToken() { return localStorage.getItem('abiflash_token'); }
function setToken(token) { localStorage.setItem('abiflash_token', token); }
function removeToken() { localStorage.removeItem('abiflash_token'); }
function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem('abiflash_user')); }
    catch { return null; }
}
function setCurrentUser(user) { localStorage.setItem('abiflash_user', JSON.stringify(user)); }
function removeCurrentUser() { localStorage.removeItem('abiflash_user'); }
function isLoggedIn() { return !!getToken() && !!getCurrentUser(); }

// ─── API HELPER ───
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const config = {
        headers: { 'Content-Type': 'application/json' },
        ...options
    };
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);

        // Handle non-JSON responses (like 404 HTML pages)
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Non-JSON response received:', text.slice(0, 100));
            throw new Error(`Server antwortete mit einem ungültigen Format (${response.status}). Bitte lade die Seite neu.`);
        }

        const data = await response.json();
        if (!response.ok) {
            if (response.status === 401) {
                handleLogout();
            }
            throw new Error(data.error || 'Anfrage fehlgeschlagen');
        }
        return data;
    } catch (err) {
        if (err.message === 'Failed to fetch') {
            throw new Error('Server nicht erreichbar. Läuft der Server?');
        }
        throw err;
    }
}

// ─── AUTH ACTIONS ───
async function handleLogin(username, password) {
    const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { username, password }
    });
    setToken(data.token);
    setCurrentUser(data.user);
    return data.user;
}

async function handleRegister(username, email, password, display_name) {
    const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { username, email, password, display_name }
    });
    return data;
}

function handleLogout() {
    removeToken();
    removeCurrentUser();
    // Remove ad banner
    const banner = document.getElementById('ad-banner');
    if (banner) banner.remove();
    showAuthScreen();
}

async function refreshUser() {
    try {
        const user = await apiRequest('/auth/me');
        setCurrentUser(user);
        return user;
    } catch {
        handleLogout();
        return null;
    }
}

// ─── UI: AUTH SCREENS ───
function showAuthScreen() {
    document.getElementById('app-header').classList.add('hidden');
    document.getElementById('app-main').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('admin-panel').classList.add('hidden');
    document.getElementById('verification-notice').classList.add('hidden');
    showLoginForm();
}

function showLoginForm() {
    document.getElementById('login-form-container').classList.remove('hidden');
    document.getElementById('register-form-container').classList.add('hidden');
    document.getElementById('verification-notice').classList.add('hidden');
    document.getElementById('auth-tab-login').classList.add('active');
    document.getElementById('auth-tab-register').classList.remove('active');
    clearAuthErrors();
}

function showRegisterForm() {
    document.getElementById('login-form-container').classList.add('hidden');
    document.getElementById('register-form-container').classList.remove('hidden');
    document.getElementById('verification-notice').classList.add('hidden');
    document.getElementById('auth-tab-login').classList.remove('active');
    document.getElementById('auth-tab-register').classList.add('active');
    clearAuthErrors();
}

function showVerificationNotice(email) {
    document.getElementById('login-form-container').classList.add('hidden');
    document.getElementById('register-form-container').classList.add('hidden');
    document.getElementById('verification-notice').classList.remove('hidden');
    document.getElementById('auth-tab-login').classList.remove('active');
    document.getElementById('auth-tab-register').classList.remove('active');

    const textEl = document.getElementById('verification-notice-text');
    textEl.textContent = email
        ? `Wir haben eine Bestätigungs-E-Mail an ${email} gesendet. Bitte prüfe dein Postfach und klicke auf den Link.`
        : 'Bitte prüfe dein Postfach und klicke auf den Bestätigungslink.';

    // Store email for resend
    document.getElementById('verification-notice')._email = email;
}

function clearAuthErrors() {
    document.querySelectorAll('.auth-error').forEach(e => e.textContent = '');
}

function showAuthError(containerId, message) {
    const el = document.querySelector(`#${containerId} .auth-error`);
    if (el) el.textContent = message;
}

// ─── UI: POST-LOGIN NAVIGATION ───
function showMainApp(user) {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('admin-panel').classList.add('hidden');

    if (user.role === 'admin') {
        document.getElementById('app-header').classList.remove('hidden');
        document.getElementById('app-main').classList.add('hidden');
        document.getElementById('admin-panel').classList.remove('hidden');
        initAdminPanel();
    } else {
        // Normal user - show the ABIFlash app
        document.getElementById('app-header').classList.remove('hidden');
        document.getElementById('app-main').classList.remove('hidden');
    }

    updateHeaderForUser(user);

    // Init social features after login
    if (typeof initSocialFeatures === 'function') initSocialFeatures();
}

function updateHeaderForUser(user) {
    const headerRight = document.querySelector('.header-right');
    // Remove existing user-menu if any
    const existing = document.getElementById('user-menu-btn');
    if (existing) existing.remove();

    // Add user menu button before theme toggle
    const userBtn = document.createElement('div');
    userBtn.id = 'user-menu-btn';
    userBtn.className = 'user-menu-wrap';
    userBtn.innerHTML = `
        <button class="icon-btn user-avatar-btn" aria-label="Benutzermenu">
            <i class="fas fa-user"></i>
        </button>
        <div class="user-dropdown hidden" id="user-dropdown">
            <div class="user-dropdown-header">
                <span class="user-dropdown-name">${escapeHtml(user.display_name || user.username)}</span>
                <span class="user-dropdown-role">${user.role === 'admin' ? 'Administrator' : 'Benutzer'}</span>
            </div>
            <div class="user-dropdown-divider"></div>
            <button class="user-dropdown-item" onclick="showPrivacySettings()">
                <i class="fas fa-shield-halved"></i> Datenschutz & Einstellungen
            </button>
            <div class="user-dropdown-divider"></div>
            <button class="user-dropdown-item user-dropdown-logout" onclick="handleLogout()">
                <i class="fas fa-right-from-bracket"></i> Abmelden
            </button>
        </div>
    `;

    const themeToggle = document.getElementById('theme-toggle');
    headerRight.insertBefore(userBtn, themeToggle);

    // Toggle dropdown
    userBtn.querySelector('.user-avatar-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const dd = document.getElementById('user-dropdown');
        dd.classList.toggle('hidden');
    });

    // Close on outside click
    document.addEventListener('click', () => {
        const dd = document.getElementById('user-dropdown');
        if (dd) dd.classList.add('hidden');
    });
}

// ─── PRIVACY & SETTINGS ───
function showPrivacySettings() {
    document.getElementById('user-dropdown').classList.add('hidden');
    document.getElementById('privacy-modal').classList.remove('hidden');
    const user = getCurrentUser();
    document.getElementById('privacy-toggle-checkbox').checked = user && user.privacy_opt_in;

    // Ads toggle
    const adsToggle = document.getElementById('ads-toggle-checkbox');
    if (adsToggle) {
        adsToggle.checked = user && user.ads_enabled !== 0;
    }

    // Ranking toggle in privacy modal
    const rankingToggle = document.getElementById('privacy-ranking-toggle');
    if (rankingToggle) {
        rankingToggle.checked = user && user.ranking_opt_in;
    }
}

async function savePrivacySettings() {
    try {
        const optIn = document.getElementById('privacy-toggle-checkbox').checked;
        await apiRequest('/auth/privacy', { method: 'PUT', body: { privacy_opt_in: optIn } });

        // Save ads setting
        const adsToggle = document.getElementById('ads-toggle-checkbox');
        if (adsToggle) {
            await toggleAdsSetting(adsToggle.checked);
        }

        // Save ranking opt-in
        const rankingToggle = document.getElementById('privacy-ranking-toggle');
        if (rankingToggle) {
            await apiRequest('/rankings/opt-in', { method: 'PUT', body: { ranking_opt_in: rankingToggle.checked } });
            const user = getCurrentUser();
            if (user) { user.ranking_opt_in = rankingToggle.checked ? 1 : 0; setCurrentUser(user); }
        }

        const user = getCurrentUser();
        if (user) { user.privacy_opt_in = optIn ? 1 : 0; setCurrentUser(user); }
        document.getElementById('privacy-modal').classList.add('hidden');
        showToast('Einstellungen gespeichert');
    } catch (err) {
        showToast('Fehler: ' + err.message);
    }
}

// ─── TOAST ───
function showToast(message) {
    const toast = document.getElementById('achievement-toast');
    const text = document.getElementById('achievement-toast-text');
    text.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3500);
}

// ─── INIT AUTH ───
function initAuth() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthErrors();
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        if (!username || !password) { showAuthError('login-form-container', 'Alle Felder ausfüllen'); return; }
        try {
            const user = await handleLogin(username, password);
            showMainApp(user);
        } catch (err) {
            // Check if user needs email verification
            if (err.message.includes('nicht bestätigt') || err.message.includes('Postfach')) {
                showVerificationNotice(null);
            } else {
                showAuthError('login-form-container', err.message);
            }
        }
    });

    // Register form
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthErrors();
        const username = document.getElementById('register-username').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const displayName = document.getElementById('register-display-name').value.trim();
        const password = document.getElementById('register-password').value;
        const passwordConfirm = document.getElementById('register-password-confirm').value;

        if (!username || !email || !password) {
            showAuthError('register-form-container', 'Alle Pflichtfelder ausfüllen');
            return;
        }
        if (password !== passwordConfirm) {
            showAuthError('register-form-container', 'Passwörter stimmen nicht überein');
            return;
        }
        if (password.length < 6) {
            showAuthError('register-form-container', 'Passwort muss mindestens 6 Zeichen haben');
            return;
        }

        try {
            const result = await handleRegister(username, email, password, displayName || username);
            if (result.requiresVerification) {
                showVerificationNotice(email);
            }
        } catch (err) {
            showAuthError('register-form-container', err.message);
        }
    });

    // Tab switching
    document.getElementById('auth-tab-login').addEventListener('click', showLoginForm);
    document.getElementById('auth-tab-register').addEventListener('click', showRegisterForm);

    // Resend verification button
    document.getElementById('resend-verification-btn').addEventListener('click', async () => {
        const notice = document.getElementById('verification-notice');
        const email = notice._email;
        if (!email) { showToast('E-Mail-Adresse nicht verfügbar'); return; }
        try {
            await apiRequest('/auth/resend-verification', {
                method: 'POST',
                body: { email }
            });
            showToast('Bestätigungs-E-Mail erneut gesendet!');
        } catch (err) {
            showToast('Fehler: ' + err.message);
        }
    });

    // Back to login button
    document.getElementById('back-to-login-btn').addEventListener('click', showLoginForm);

    // Modal close buttons
    document.querySelectorAll('.close-modal-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal-overlay').classList.add('hidden');
        });
    });
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.add('hidden');
        });
    });

    // Privacy save
    const privSaveBtn = document.getElementById('privacy-save-btn');
    if (privSaveBtn) privSaveBtn.addEventListener('click', savePrivacySettings);

    // Check if already logged in
    if (isLoggedIn()) {
        const user = getCurrentUser();
        showMainApp(user);
        // Refresh user data in background
        refreshUser().then(u => { if (u) updateHeaderForUser(u); });
    } else {
        showAuthScreen();
    }
}

// Start auth system when DOM ready - called from features.js init
