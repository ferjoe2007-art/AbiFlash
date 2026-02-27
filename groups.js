/* ABIFlash – Groups & Chat Frontend Logic */

let myGroups = [];
let activeGroupId = null;
let chatPollingInterval = null;

async function loadGroups() {
    try {
        myGroups = await apiRequest('/groups');
        renderGroupsList();
    } catch (err) {
        console.error('Load groups error:', err);
    }
}

function renderGroupsList() {
    const list = document.getElementById('groups-list');
    if (!list) return;

    if (myGroups.length === 0) {
        list.innerHTML = `<div style="padding:40px 20px;text-align:center;color:var(--text-muted);font-size:0.85rem">
            <i class="fas fa-users-slash" style="font-size:1.5rem;display:block;margin-bottom:10px;opacity:0.3"></i>
            Keine Gruppen gefunden.
        </div>`;
        return;
    }

    list.innerHTML = myGroups.map(g => `
        <div class="group-item ${activeGroupId === g.id ? 'active' : ''}" onclick="selectGroup('${g.id}')">
            <div class="group-icon"><i class="fas fa-user-group"></i></div>
            <div class="group-info-text">
                <div class="group-name">${escapeHtml(g.name)}</div>
                <div class="group-meta">${g.member_count} Mitglieder</div>
            </div>
        </div>
    `).join('');
}

async function selectGroup(id) {
    activeGroupId = id;
    renderGroupsList();

    const empty = document.getElementById('group-empty-state');
    const chat = document.getElementById('group-chat-view');
    if (empty) empty.classList.add('hidden');
    if (chat) chat.classList.remove('hidden');

    // Load group name
    const g = myGroups.find(x => x.id === id);
    if (g) document.getElementById('current-group-name').textContent = g.name;

    await loadMessages();

    // Auto-scroll to bottom
    const msgContainer = document.getElementById('group-messages');
    msgContainer.scrollTop = msgContainer.scrollHeight;

    // Start polling for new messages
    stopChatPolling();
    chatPollingInterval = setInterval(loadMessages, 3000);
}

function stopChatPolling() {
    if (chatPollingInterval) {
        clearInterval(chatPollingInterval);
        chatPollingInterval = null;
    }
}

async function loadMessages() {
    if (!activeGroupId) return;
    try {
        const messages = await apiRequest(`/groups/${activeGroupId}/messages`);
        renderMessages(messages);
    } catch (err) {
        console.error('Load messages error:', err);
    }
}

function formatMsgTime(dateStr) {
    if (!dateStr) return '';
    // SQLite datetime('now') returns "YYYY-MM-DD HH:MM:SS"
    // We replace the space with T to make it a valid ISO string for new Date()
    const isoStr = dateStr.includes(' ') ? dateStr.replace(' ', 'T') + 'Z' : dateStr;
    const date = new Date(isoStr);
    return date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

function renderMessages(messages) {
    const container = document.getElementById('group-messages');
    if (!container) return;

    const currentUser = getCurrentUser();

    // Remember scroll position
    const isAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;

    container.innerHTML = messages.map(m => `
        <div class="message ${m.sender_id === currentUser.id ? 'own' : ''}">
            <div class="message-info">
                <span>${escapeHtml(m.display_name || m.username)}</span>
                <span style="opacity:0.5;font-weight:400">${formatMsgTime(m.created_at)}</span>
            </div>
            <div class="message-bubble">
                ${escapeHtml(m.message)}
            </div>
        </div>
    `).join('');

    if (isAtBottom) {
        container.scrollTop = container.scrollHeight;
    }
}

async function sendGroupMessage() {
    const input = document.getElementById('group-message-input');
    const text = input.value.trim();
    if (!text || !activeGroupId) return;

    try {
        await apiRequest(`/groups/${activeGroupId}/messages`, {
            method: 'POST',
            body: { message: text }
        });
        input.value = '';
        await loadMessages();
        const container = document.getElementById('group-messages');
        container.scrollTop = container.scrollHeight;
    } catch (err) {
        showToast('Senden fehlgeschlagen: ' + err.message);
    }
}

async function createGroup() {
    const input = document.getElementById('group-name-input');
    const name = input.value.trim();
    if (!name) return;

    try {
        const res = await apiRequest('/groups', {
            method: 'POST',
            body: { name }
        });
        showToast('Gruppe erstellt!');
        input.value = '';
        document.getElementById('group-create-modal').classList.add('hidden');
        await loadGroups();
        selectGroup(res.groupId);
    } catch (err) {
        showToast('Fehler: ' + err.message);
    }
}

async function leaveGroup() {
    if (!activeGroupId) return;
    if (!confirm('Möchtest du diese Gruppe wirklich verlassen?')) return;

    try {
        await apiRequest(`/groups/${activeGroupId}/leave`, { method: 'DELETE' });
        showToast('Gruppe verlassen');
        activeGroupId = null;
        document.getElementById('group-chat-view').classList.add('hidden');
        document.getElementById('group-empty-state').classList.remove('hidden');
        await loadGroups();
    } catch (err) {
        showToast('Fehler: ' + err.message);
    }
}

async function openGroupInfo() {
    if (!activeGroupId) return;
    try {
        const details = await apiRequest(`/groups/${activeGroupId}`);
        document.getElementById('info-group-name').textContent = details.name;

        // Members
        const membersList = document.getElementById('group-members-list');
        membersList.innerHTML = details.members.map(m => `
            <div class="friend-card" style="margin-bottom:8px">
                <div class="friend-info">
                    <div class="friend-avatar"><i class="fas fa-user"></i></div>
                    <div>
                        <div class="friend-name">${escapeHtml(m.display_name || m.username)}</div>
                        <div class="friend-username">@${escapeHtml(m.username)}</div>
                    </div>
                </div>
                ${m.id === details.creator_id ? '<span class="status-badge" style="background:var(--accent);color:#fff">Admin</span>' : ''}
            </div>
        `).join('');

        // Friends to invite (not already in group)
        const inviteList = document.getElementById('group-invite-list');
        // Ensure friendsList is loaded (from social.js)
        const candidates = friendsList.filter(f => !details.members.find(m => m.id === f.friend_id));

        if (candidates.length === 0) {
            inviteList.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted);text-align:center">Keine weiteren Freunde zum Einladen.</p>';
        } else {
            inviteList.innerHTML = candidates.map(f => `
                <div class="invite-item">
                    <div class="friend-info">
                        <div class="friend-avatar"><i class="fas fa-user"></i></div>
                        <div>
                            <div class="friend-name">${escapeHtml(f.friend_display_name || f.friend_username)}</div>
                        </div>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="inviteToGroup('${f.friend_id}')">Einladen</button>
                </div>
            `).join('');
        }

        document.getElementById('group-info-modal').classList.remove('hidden');
    } catch (err) {
        showToast('Fehler beim Laden: ' + err.message);
    }
}

async function inviteToGroup(userId) {
    if (!activeGroupId) return;
    try {
        await apiRequest(`/groups/${activeGroupId}/invite`, {
            method: 'POST',
            body: { userId }
        });
        showToast('Eingeladen!');
        openGroupInfo(); // Refresh info
        loadGroups(); // Refresh member count
    } catch (err) {
        showToast('Fehler: ' + err.message);
    }
}

function goToGroups() {
    showView('#groups-view');
    document.getElementById('back-btn')?.classList.remove('hidden');
    loadGroups();
    // Social data needed for inviting friends
    if (typeof loadFriendsData === 'function') loadFriendsData();
}

function initGroups() {
    const navBtn = document.getElementById('nav-groups-btn');
    if (navBtn) navBtn.addEventListener('click', goToGroups);

    const openCreateBtn = document.getElementById('open-create-group-btn');
    if (openCreateBtn) openCreateBtn.addEventListener('click', () => {
        document.getElementById('group-create-modal').classList.remove('hidden');
    });

    const confirmCreateBtn = document.getElementById('confirm-create-group-btn');
    if (confirmCreateBtn) confirmCreateBtn.addEventListener('click', createGroup);

    const sendMsgBtn = document.getElementById('send-group-message-btn');
    if (sendMsgBtn) sendMsgBtn.addEventListener('click', sendGroupMessage);

    const msgInput = document.getElementById('group-message-input');
    if (msgInput) {
        msgInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); sendGroupMessage(); }
        });
    }

    const leaveBtn = document.getElementById('leave-group-btn');
    if (leaveBtn) leaveBtn.addEventListener('click', leaveGroup);

    const infoBtn = document.getElementById('open-group-info-btn');
    if (infoBtn) infoBtn.addEventListener('click', openGroupInfo);

    // Stop polling when leaving groups view
    window.addEventListener('hashchange', () => {
        if (location.hash !== '#groups-view') stopChatPolling();
    });
}

// Call init when document ready
document.addEventListener('DOMContentLoaded', initGroups);
