/* ABIFlash – Admin Panel Frontend (erweitert mit Besucher, Freunde, Lernstats) */

let adminCurrentTab = 'dashboard';
let adminUsers = [];
let adminFilter = 'all';

function initAdminPanel() {
    loadAdminDashboard();

    // Tab navigation
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const tab = btn.dataset.tab;
            adminCurrentTab = tab;
            document.querySelectorAll('.admin-tab-content').forEach(t => t.classList.add('hidden'));
            document.getElementById('admin-tab-' + tab).classList.remove('hidden');
            if (tab === 'dashboard') loadAdminDashboard();
            else if (tab === 'users') loadAdminUsers();
            else if (tab === 'logs') loadAdminLogs();
            else if (tab === 'visitors') loadAdminVisitors();
        });
    });

    // User filter buttons
    document.querySelectorAll('.admin-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.admin-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            adminFilter = btn.dataset.filter;
            renderAdminUsers();
        });
    });
}

async function loadAdminDashboard() {
    try {
        const stats = await apiRequest('/admin/stats');

        // User stats
        document.getElementById('admin-stat-total').textContent = stats.totalUsers;
        document.getElementById('admin-stat-active').textContent = stats.activeUsers;
        document.getElementById('admin-stat-pending').textContent = stats.pendingUsers;
        document.getElementById('admin-stat-banned').textContent = stats.bannedUsers;

        // Visitor stats
        const todayEl = document.getElementById('admin-stat-visitors-today');
        const uniqueEl = document.getElementById('admin-stat-visitors-unique');
        const totalVisEl = document.getElementById('admin-stat-visitors-total');
        const sessionsEl = document.getElementById('admin-stat-sessions');
        if (todayEl) todayEl.textContent = stats.todayViews || 0;
        if (uniqueEl) uniqueEl.textContent = stats.todayUnique || 0;
        if (totalVisEl) totalVisEl.textContent = stats.totalVisitors || 0;
        if (sessionsEl) sessionsEl.textContent = stats.activeSessions || 0;

        // Friends stats
        const fAccepted = document.getElementById('admin-stat-friends');
        const fPending = document.getElementById('admin-stat-friends-pending');
        if (fAccepted) fAccepted.textContent = stats.friendsAccepted || 0;
        if (fPending) fPending.textContent = stats.friendsPending || 0;

        // Learning stats
        const learnEl = document.getElementById('admin-stat-learning-hours');
        const fcEl = document.getElementById('admin-stat-flashcards');
        const tasksEl = document.getElementById('admin-stat-tasks');
        const rankEl = document.getElementById('admin-stat-ranking-users');
        if (learnEl) learnEl.textContent = Math.round((stats.totalLearningMinutes || 0) / 60) + 'h';
        if (fcEl) fcEl.textContent = stats.totalFlashcards || 0;
        if (tasksEl) tasksEl.textContent = stats.totalTasksCompleted || 0;
        if (rankEl) rankEl.textContent = stats.rankingOptInCount || 0;

        // Growth indicator
        const growthEl = document.getElementById('admin-growth-indicator');
        if (growthEl && stats.growthThisWeek !== undefined) {
            const diff = (stats.growthThisWeek || 0) - (stats.growthLastWeek || 0);
            const arrow = diff > 0 ? '↑' : diff < 0 ? '↓' : '→';
            const cls = diff > 0 ? 'growth-up' : diff < 0 ? 'growth-down' : 'growth-same';
            growthEl.innerHTML = `<span class="${cls}">${arrow} ${Math.abs(diff)} diese Woche</span>`;
        }
    } catch (err) { console.error('Admin dashboard error:', err); }
}

async function loadAdminUsers() {
    try {
        adminUsers = await apiRequest('/admin/users');
        renderAdminUsers();
    } catch (err) { console.error('Load users error:', err); }
}

function renderAdminUsers() {
    const grid = document.getElementById('admin-users-grid');
    let filtered = adminUsers;
    if (adminFilter !== 'all') {
        filtered = adminUsers.filter(u => u.status === adminFilter);
    }

    if (!filtered.length) {
        const messages = {
            all: 'Noch keine Benutzer registriert.',
            active: 'Keine aktivierten Benutzer.',
            pending: 'Keine unbestätigten Accounts.',
            banned: 'Keine gesperrten Benutzer.'
        };
        grid.innerHTML = `<div class="todo-empty"><i class="fas fa-users"></i><p>${messages[adminFilter]}</p></div>`;
        return;
    }

    grid.innerHTML = `
        <div class="admin-users-table">
            <div class="admin-table-header">
                <span>Name</span><span>E-Mail</span><span>Status</span><span>Registriert</span><span>Aktionen</span>
            </div>
            ${filtered.map(u => `
                <div class="admin-table-row ${u.status === 'banned' ? 'inactive' : ''}">
                    <span class="admin-user-name">
                        <i class="fas fa-user"></i>
                        ${escapeHtml(u.display_name || u.username)}
                        <small>@${escapeHtml(u.username)}</small>
                    </span>
                    <span class="admin-user-email">${escapeHtml(u.email)}</span>
                    <span>
                        <span class="status-badge status-${u.status}">
                            <span class="status-dot ${u.status}"></span>
                            ${u.status === 'active' ? 'Aktiv' : u.status === 'pending' ? 'Nicht bestätigt' : 'Gesperrt'}
                        </span>
                    </span>
                    <span class="admin-user-date">${new Date(u.created_at).toLocaleDateString('de-DE')}</span>
                    <span class="admin-user-actions">
                        ${u.status === 'pending' ? `
                            <button class="btn btn-ghost btn-sm" onclick="activateUser('${u.id}')" title="Manuell aktivieren">
                                <i class="fas fa-user-check"></i>
                            </button>
                            <button class="btn btn-ghost btn-sm" onclick="resendVerification('${u.id}')" title="Bestätigung erneut senden">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                        ` : ''}
                        <button class="btn btn-ghost btn-sm" onclick="toggleUser('${u.id}')" title="${u.status === 'banned' ? 'Entsperren' : 'Sperren'}">
                            <i class="fas fa-${u.status === 'banned' ? 'user-check' : 'user-slash'}"></i>
                        </button>
                        <button class="btn btn-ghost btn-sm" onclick="deleteUser('${u.id}', '${escapeHtml(u.username)}')" title="Löschen (DSGVO)">
                            <i class="fas fa-trash"></i>
                        </button>
                    </span>
                </div>
            `).join('')}
        </div>
    `;
}

async function toggleUser(id) {
    try {
        const result = await apiRequest(`/admin/users/${id}/toggle`, { method: 'PUT' });
        loadAdminUsers();
        loadAdminDashboard();
        showToast(result.status === 'banned' ? 'Benutzer gesperrt' : 'Benutzer aktiviert');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function activateUser(id) {
    try {
        await apiRequest(`/admin/users/${id}/activate`, { method: 'PUT' });
        loadAdminUsers();
        loadAdminDashboard();
        showToast('Benutzer manuell aktiviert');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function resendVerification(id) {
    try {
        await apiRequest(`/admin/users/${id}/resend-verification`, { method: 'POST' });
        showToast('Bestätigungs-E-Mail erneut gesendet');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function deleteUser(id, username) {
    if (!confirm(`Benutzer "${username}" wirklich löschen?\n\nAlle zugehörigen Daten werden unwiderruflich gelöscht (DSGVO).`)) return;
    try {
        await apiRequest(`/admin/users/${id}`, { method: 'DELETE' });
        loadAdminUsers();
        loadAdminDashboard();
        showToast('Benutzer gelöscht');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function loadAdminLogs() {
    try {
        const logs = await apiRequest('/admin/logs');
        const grid = document.getElementById('admin-logs-list');
        if (!logs.length) {
            grid.innerHTML = '<div class="todo-empty"><i class="fas fa-clipboard-list"></i><p>Keine Logs vorhanden.</p></div>';
            return;
        }
        grid.innerHTML = logs.map(l => `
            <div class="admin-log-item">
                <span class="log-time">${new Date(l.created_at).toLocaleString('de-DE')}</span>
                <span class="log-action log-action-${l.action.split('_')[0]}">${escapeHtml(l.action)}</span>
                <span class="log-details">${escapeHtml(l.details)}</span>
            </div>
        `).join('');
    } catch (err) { console.error('Load logs error:', err); }
}

async function loadAdminVisitors() {
    try {
        const stats = await apiRequest('/admin/visitors');
        const container = document.getElementById('admin-visitors-content');
        if (!container) return;

        if (!stats.length) {
            container.innerHTML = '<div class="todo-empty"><i class="fas fa-chart-line"></i><p>Noch keine Besucherdaten.</p></div>';
            return;
        }

        container.innerHTML = `
            <div class="admin-visitors-table">
                <div class="admin-table-header">
                    <span>Datum</span>
                    <span>Seitenaufrufe</span>
                    <span>Unique Besucher</span>
                </div>
                ${stats.map(s => `
                    <div class="admin-table-row">
                        <span>${new Date(s.date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'short' })}</span>
                        <span>${s.views}</span>
                        <span>${s.unique_visitors}</span>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) { console.error('Load visitors error:', err); }
}
