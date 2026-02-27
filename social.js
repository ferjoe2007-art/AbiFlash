/* ABIFlash – Social Features (Freunde, Flashcards, Rangliste, Werbung) */

// ─── FRIENDS ───
let friendsList = [];
let pendingRequests = [];
let sentRequests = [];

async function loadFriendsData() {
    try {
        const [friends, pending, sent] = await Promise.all([
            apiRequest('/friends/list'),
            apiRequest('/friends/pending'),
            apiRequest('/friends/sent')
        ]);
        friendsList = Array.isArray(friends) ? friends : [];
        pendingRequests = Array.isArray(pending) ? pending : [];
        sentRequests = Array.isArray(sent) ? sent : [];
        updateSocialBadges();

        // If user is currently in friends view, re-render it to show new requests immediately
        const friendsView = document.getElementById('friends-view');
        if (friendsView && friendsView.classList.contains('active')) {
            renderFriendsView();
        }
    } catch (err) {
        console.error('Load friends error:', err);
    }
}

function updateSocialBadges() {
    const friendsBtn = document.getElementById('nav-friends-btn');
    if (!friendsBtn) return;

    let badge = friendsBtn.querySelector('.nav-badge');
    if (pendingRequests.length > 0) {
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'nav-badge';
            friendsBtn.appendChild(badge);
        }
        badge.textContent = pendingRequests.length;
        badge.classList.remove('hidden');
    } else if (badge) {
        badge.classList.add('hidden');
    }
}

async function sendFriendRequest(usernameFromSearch) {
    const input = document.getElementById('friend-search-input');
    const username = usernameFromSearch || input.value.trim();
    if (!username) return;

    try {
        const result = await apiRequest('/friends/request', {
            method: 'POST',
            body: { username }
        });
        showToast(result.message || 'Anfrage gesendet!');
        input.value = '';
        document.getElementById('friend-search-results').classList.add('hidden');
        await loadFriendsData();
        renderFriendsView();
    } catch (err) {
        showToast('Fehler: ' + err.message);
    }
}

function initFriendSearch() {
    const input = document.getElementById('friend-search-input');
    const results = document.getElementById('friend-search-results');
    if (!input || !results) return;

    let debounceTimer;
    input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const query = input.value.trim();
        if (query.length < 2) {
            results.classList.add('hidden');
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const users = await apiRequest(`/friends/search?q=${encodeURIComponent(query)}`);
                if (users.length > 0) {
                    results.innerHTML = users.map(u => `
                        <div class="search-result-item" onclick="sendFriendRequest('${escapeHtml(u.username)}')">
                            <div class="search-result-avatar"><i class="fas fa-user"></i></div>
                            <div class="search-result-info">
                                <div class="search-result-name">${escapeHtml(u.display_name || u.username)} ${u.username === 'admin' ? '<i class="fas fa-shield-check" style="color:var(--accent);font-size:0.7rem"></i>' : ''}</div>
                                <div class="search-result-username">@${escapeHtml(u.username)}</div>
                            </div>
                            <i class="fas fa-plus-circle" style="color:var(--accent)"></i>
                        </div>
                    `).join('');
                    results.classList.remove('hidden');
                } else {
                    results.innerHTML = '<div style="padding:12px;text-align:center;color:var(--text-muted);font-size:0.8rem">Kein Benutzer gefunden.</div>';
                    results.classList.remove('hidden');
                }
            } catch (err) {
                console.error('Search error:', err);
            }
        }, 300);
    });

    // Close on click outside
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !results.contains(e.target)) {
            results.classList.add('hidden');
        }
    });

    // Handle enter key on input
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendFriendRequest();
        }
    });
}

async function acceptFriend(id) {
    try {
        await apiRequest(`/friends/accept/${id}`, { method: 'PUT' });
        showToast('Freundschaftsanfrage angenommen!');
        await loadFriendsData();
        renderFriendsView();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function rejectFriend(id) {
    try {
        await apiRequest(`/friends/reject/${id}`, { method: 'PUT' });
        await loadFriendsData();
        renderFriendsView();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function removeFriend(id, name) {
    if (!confirm(`${name} wirklich als Freund entfernen?`)) return;
    try {
        await apiRequest(`/friends/${id}`, { method: 'DELETE' });
        showToast('Freund entfernt');
        await loadFriendsData();
        renderFriendsView();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function compareFriend(friendId) {
    try {
        const data = await apiRequest(`/friends/compare/${friendId}`);
        showCompareModal(data);
    } catch (err) { showToast('Fehler: ' + err.message); }
}

function showCompareModal(data) {
    const modal = document.getElementById('compare-modal');
    const content = document.getElementById('compare-content');

    const formatMin = (m) => m >= 60 ? Math.round(m / 60) + 'h ' + (m % 60) + 'min' : Math.round(m) + 'min';

    content.innerHTML = `
        <div class="compare-grid">
            <div class="compare-column compare-me">
                <div class="compare-avatar"><i class="fas fa-user"></i></div>
                <div class="compare-name">${escapeHtml(data.me.display_name || data.me.username)}</div>
                <div class="compare-stats">
                    <div class="compare-stat">
                        <span class="compare-stat-value">${formatMin(data.me.total_learning_minutes || 0)}</span>
                        <span class="compare-stat-label">Lernzeit</span>
                    </div>
                    <div class="compare-stat">
                        <span class="compare-stat-value">${data.me.tasks_completed || 0}</span>
                        <span class="compare-stat-label">Aufgaben</span>
                    </div>
                    <div class="compare-stat">
                        <span class="compare-stat-value">${Math.round(data.me.total_score || 0)}</span>
                        <span class="compare-stat-label">Punkte</span>
                    </div>
                </div>
            </div>
            <div class="compare-vs">VS</div>
            <div class="compare-column compare-friend">
                <div class="compare-avatar"><i class="fas fa-user"></i></div>
                <div class="compare-name">${escapeHtml(data.friend.display_name || data.friend.username)}</div>
                <div class="compare-stats">
                    <div class="compare-stat">
                        <span class="compare-stat-value">${formatMin(data.friend.total_learning_minutes || 0)}</span>
                        <span class="compare-stat-label">Lernzeit</span>
                    </div>
                    <div class="compare-stat">
                        <span class="compare-stat-value">${data.friend.tasks_completed || 0}</span>
                        <span class="compare-stat-label">Aufgaben</span>
                    </div>
                    <div class="compare-stat">
                        <span class="compare-stat-value">${Math.round(data.friend.total_score || 0)}</span>
                        <span class="compare-stat-label">Punkte</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}

function renderFriendsView() {
    const container = document.getElementById('friends-content');
    if (!container) return;

    let html = '';

    // Pending requests
    if (pendingRequests.length > 0) {
        html += `<div class="friends-section">
            <h3><i class="fas fa-bell"></i> Eingehende Anfragen (${pendingRequests.length})</h3>
            <div class="friends-list">
                ${pendingRequests.map(r => `
                    <div class="friend-card friend-pending">
                        <div class="friend-info">
                            <div class="friend-avatar"><i class="fas fa-user"></i></div>
                            <div>
                                <div class="friend-name">${escapeHtml(r.sender_display_name || r.sender_username)}</div>
                                <div class="friend-username">@${escapeHtml(r.sender_username)}</div>
                            </div>
                        </div>
                        <div class="friend-actions">
                            <button class="btn btn-primary btn-sm" onclick="acceptFriend('${r.id}')">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn btn-ghost btn-sm" onclick="rejectFriend('${r.id}')">
                                <i class="fas fa-xmark"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>`;
    }

    // Sent requests
    if (sentRequests.length > 0) {
        html += `<div class="friends-section">
            <h3><i class="fas fa-paper-plane"></i> Gesendete Anfragen</h3>
            <div class="friends-list">
                ${sentRequests.map(r => `
                    <div class="friend-card friend-sent">
                        <div class="friend-info">
                            <div class="friend-avatar"><i class="fas fa-user"></i></div>
                            <div>
                                <div class="friend-name">${escapeHtml(r.receiver_display_name || r.receiver_username)}</div>
                                <div class="friend-username">@${escapeHtml(r.receiver_username)}</div>
                            </div>
                        </div>
                        <span class="status-badge status-pending"><span class="status-dot pending"></span>Warte auf Antwort</span>
                    </div>
                `).join('')}
            </div>
        </div>`;
    }

    // Friends list
    html += `<div class="friends-section">
        <h3><i class="fas fa-users"></i> Meine Freunde (${friendsList.length})</h3>
        <div class="friends-list">
            ${friendsList.length === 0 ? `
                <div class="todo-empty">
                    <i class="fas fa-user-group"></i>
                    <p>Noch keine Freunde. Lade jemanden ein!</p>
                </div>
            ` : friendsList.map(f => `
                <div class="friend-card">
                    <div class="friend-info">
                        <div class="friend-avatar"><i class="fas fa-user"></i></div>
                        <div>
                            <div class="friend-name">${escapeHtml(f.friend_display_name || f.friend_username)}</div>
                            <div class="friend-username">@${escapeHtml(f.friend_username)}</div>
                        </div>
                    </div>
                    <div class="friend-stats-mini">
                        <span title="Lernzeit"><i class="fas fa-clock"></i> ${Math.round((f.ranking?.total_learning_minutes || 0) / 60)}h</span>
                        <span title="Punkte"><i class="fas fa-star"></i> ${Math.round(f.ranking?.total_score || 0)}</span>
                    </div>
                    <div class="friend-actions">
                        <button class="btn btn-ghost btn-sm" onclick="compareFriend('${f.friend_id}')" title="Vergleichen">
                            <i class="fas fa-chart-column"></i>
                        </button>
                        <button class="btn btn-ghost btn-sm" onclick="removeFriend('${f.friend_id}', '${escapeHtml(f.friend_username)}')" title="Entfernen">
                            <i class="fas fa-user-minus"></i>
                        </button>
                    </div>
                </div>
            `).join('')}
        </div>
    </div>`;

    container.innerHTML = html;
}

// ─── FLASHCARDS & ACTIVE RECALL ───
let flashcards = [];
let flashcardSubjects = [];
let currentFCSubject = '';
let dueCards = [];
let currentReviewIndex = 0;
let reviewMode = false;

async function loadFlashcards() {
    try {
        const [cards, subjects, stats] = await Promise.all([
            apiRequest('/flashcards'),
            apiRequest('/flashcards/subjects'),
            apiRequest('/flashcards/stats')
        ]);
        flashcards = Array.isArray(cards) ? cards : [];
        flashcardSubjects = Array.isArray(subjects) ? subjects : [];
        updateFlashcardStats(stats || { total: 0, due: 0, total_reviews: 0 });
    } catch (err) {
        console.error('Load flashcards error:', err);
        flashcards = [];
        flashcardSubjects = [];
    }
}

function updateFlashcardStats(stats) {
    const totalEl = document.getElementById('fc-stat-total');
    const dueEl = document.getElementById('fc-stat-due');
    const reviewsEl = document.getElementById('fc-stat-reviews');
    if (totalEl) totalEl.textContent = stats?.total || 0;
    if (dueEl) dueEl.textContent = stats?.due || 0;
    if (reviewsEl) reviewsEl.textContent = stats?.total_reviews || 0;
}

async function createFlashcard() {
    const question = document.getElementById('fc-question').value.trim();
    const answer = document.getElementById('fc-answer').value.trim();
    const subject = document.getElementById('fc-subject').value.trim() || 'Allgemein';
    if (!question || !answer) { showToast('Frage und Antwort eingeben'); return; }
    try {
        await apiRequest('/flashcards', {
            method: 'POST',
            body: { question, answer, subject }
        });
        document.getElementById('fc-question').value = '';
        document.getElementById('fc-answer').value = '';
        showToast('Flashcard erstellt!');
        await loadFlashcards();
        renderFlashcardsView();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function deleteFlashcard(id) {
    if (!confirm('Flashcard wirklich löschen?')) return;
    try {
        await apiRequest(`/flashcards/${id}`, { method: 'DELETE' });
        await loadFlashcards();
        renderFlashcardsView();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function startReview(subject) {
    try {
        const url = subject ? `/flashcards/due?subject=${encodeURIComponent(subject)}` : '/flashcards/due';
        dueCards = await apiRequest(url);
        if (!dueCards.length) { showToast('Keine fälligen Karten!'); return; }
        currentReviewIndex = 0;
        reviewMode = true;
        showReviewCard();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

function showReviewCard() {
    const container = document.getElementById('fc-review-area');
    if (!container) return;
    if (currentReviewIndex >= dueCards.length) {
        container.innerHTML = `
            <div class="fc-review-complete">
                <i class="fas fa-check-circle"></i>
                <h3>Review abgeschlossen!</h3>
                <p>Du hast alle ${dueCards.length} fälligen Karten bearbeitet.</p>
                <button class="btn btn-primary btn-sm" onclick="endReview()">
                    <i class="fas fa-arrow-left"></i> Zurück
                </button>
            </div>
        `;
        return;
    }

    const card = dueCards[currentReviewIndex];
    container.innerHTML = `
        <div class="fc-review-progress">
            <span>${currentReviewIndex + 1} / ${dueCards.length}</span>
            <div class="progress-bar-track" style="flex:1;margin:0 12px">
                <div class="progress-bar-fill" style="width:${(currentReviewIndex / dueCards.length * 100)}%"></div>
            </div>
        </div>
        <div class="fc-review-card" id="fc-review-card" onclick="flipCard()">
            <div class="fc-card-inner" id="fc-card-inner">
                <div class="fc-card-front">
                    <span class="fc-card-label">Frage</span>
                    <p>${escapeHtml(card.question)}</p>
                    <span class="fc-card-hint">Zum Umdrehen klicken</span>
                </div>
                <div class="fc-card-back">
                    <span class="fc-card-label">Antwort</span>
                    <p>${escapeHtml(card.answer)}</p>
                </div>
            </div>
        </div>
        <div class="fc-rating-buttons hidden" id="fc-rating-buttons">
            <span class="fc-rating-label">Wie gut wusstest du die Antwort?</span>
            <div class="fc-rating-row">
                <button class="btn fc-rate-btn fc-rate-0" onclick="rateCard(0)">
                    <i class="fas fa-xmark"></i> Falsch
                </button>
                <button class="btn fc-rate-btn fc-rate-3" onclick="rateCard(3)">
                    <i class="fas fa-minus"></i> Schwer
                </button>
                <button class="btn fc-rate-btn fc-rate-4" onclick="rateCard(4)">
                    <i class="fas fa-check"></i> Gut
                </button>
                <button class="btn fc-rate-btn fc-rate-5" onclick="rateCard(5)">
                    <i class="fas fa-star"></i> Perfekt
                </button>
            </div>
        </div>
    `;
}

function flipCard() {
    const inner = document.getElementById('fc-card-inner');
    if (inner) {
        inner.classList.toggle('flipped');
        document.getElementById('fc-rating-buttons')?.classList.remove('hidden');
    }
}

async function rateCard(quality) {
    const card = dueCards[currentReviewIndex];
    try {
        await apiRequest(`/flashcards/${card.id}/review`, {
            method: 'POST',
            body: { quality }
        });
        currentReviewIndex++;
        showReviewCard();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

function endReview() {
    reviewMode = false;
    loadFlashcards().then(() => renderFlashcardsView());
}

function renderFlashcardsView() {
    const container = document.getElementById('flashcards-content');
    if (!container) return;

    if (reviewMode) {
        container.innerHTML = `<div id="fc-review-area"></div>`;
        showReviewCard();
        return;
    }

    // Filter by subject
    const subjectFilter = currentFCSubject;
    const filtered = subjectFilter
        ? flashcards.filter(c => c.subject === subjectFilter)
        : flashcards;

    container.innerHTML = `
        <!-- Subject filter tabs -->
        <div class="fc-subject-tabs">
            <button class="fc-subject-tab ${!currentFCSubject ? 'active' : ''}" onclick="currentFCSubject='';renderFlashcardsView()">Alle</button>
            ${flashcardSubjects.map(s => `
                <button class="fc-subject-tab ${currentFCSubject === s ? 'active' : ''}" onclick="currentFCSubject='${escapeHtml(s)}';renderFlashcardsView()">${escapeHtml(s)}</button>
            `).join('')}
        </div>

        <!-- Review button -->
        <div class="fc-actions-row">
            <button class="btn btn-primary btn-sm" onclick="startReview('${escapeHtml(currentFCSubject)}')">
                <i class="fas fa-brain"></i> <span>Active Recall starten</span>
            </button>
        </div>

        <!-- Cards list -->
        <div class="fc-cards-grid">
            ${filtered.length === 0 ? `
                <div class="todo-empty">
                    <i class="fas fa-clone"></i>
                    <p>Noch keine Flashcards. Erstelle deine erste!</p>
                </div>
            ` : filtered.map(c => `
                <div class="fc-card-item">
                    <div class="fc-card-subject">${escapeHtml(c.subject)}</div>
                    <div class="fc-card-question">${escapeHtml(c.question)}</div>
                    <div class="fc-card-answer-preview">${escapeHtml(c.answer.length > 60 ? c.answer.slice(0, 57) + '...' : c.answer)}</div>
                    <div class="fc-card-meta">
                        <span title="Wiederholungen"><i class="fas fa-redo"></i> ${c.repetitions}</span>
                        <span title="Nächste Review"><i class="fas fa-calendar"></i> ${c.next_review || '–'}</span>
                    </div>
                    <button class="btn btn-ghost btn-sm fc-delete-btn" onclick="deleteFlashcard('${c.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `).join('')}
        </div>
    `;
}

// ─── SUBJECT-SPECIFIC FLASHCARDS (inside detail view) ───
let subjectFlashcards = [];
let subjectDueCards = [];
let subjectReviewIndex = 0;
let subjectReviewMode = false;

function getCurrentSubjectName() {
    const s = subjects.find(x => x.id === currentSubjectId);
    return s ? s.name : '';
}

async function loadSubjectFlashcards() {
    if (!isLoggedIn() || !currentSubjectId) return;
    const subjectName = getCurrentSubjectName();
    if (!subjectName) return;
    try {
        subjectFlashcards = await apiRequest(`/flashcards?subject=${encodeURIComponent(subjectName)}`);
    } catch (err) {
        console.error('Load subject flashcards error:', err);
        subjectFlashcards = [];
    }
    renderSubjectFlashcards();
}

function renderSubjectFlashcards() {
    const totalEl = document.getElementById('fc-subj-total');
    const dueEl = document.getElementById('fc-subj-due');
    const cardsList = document.getElementById('fc-detail-cards-list');
    const reviewArea = document.getElementById('fc-detail-review-area');

    if (!cardsList) return;

    if (totalEl) totalEl.textContent = subjectFlashcards.length;

    // Count due
    const today = new Date().toISOString().split('T')[0];
    const dueCount = subjectFlashcards.filter(c => c.next_review <= today).length;
    if (dueEl) dueEl.textContent = dueCount;

    // If in review mode, show review
    if (subjectReviewMode) {
        cardsList.innerHTML = '';
        showSubjectReviewCard();
        return;
    }

    reviewArea.innerHTML = '';

    if (subjectFlashcards.length === 0) {
        cardsList.innerHTML = `
            <div class="todo-empty" style="margin-top:12px">
                <i class="fas fa-clone"></i>
                <p>Noch keine Flashcards für dieses Fach. Erstelle deine erste!</p>
            </div>
        `;
        return;
    }

    cardsList.innerHTML = `
        <div class="fc-cards-grid">
            ${subjectFlashcards.map(c => `
                <div class="fc-card-item">
                    <div class="fc-card-question">${escapeHtml(c.question)}</div>
                    <div class="fc-card-answer-preview">${escapeHtml(c.answer.length > 60 ? c.answer.slice(0, 57) + '...' : c.answer)}</div>
                    <div class="fc-card-meta">
                        <span title="Wiederholungen"><i class="fas fa-redo"></i> ${c.repetitions}</span>
                        <span title="Nächste Review"><i class="fas fa-calendar"></i> ${c.next_review || '–'}</span>
                    </div>
                    <button class="btn btn-ghost btn-sm fc-delete-btn" onclick="deleteSubjectFlashcard('${c.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `).join('')}
        </div>
    `;
}

async function createSubjectFlashcard() {
    const question = document.getElementById('fc-detail-question')?.value.trim();
    const answer = document.getElementById('fc-detail-answer')?.value.trim();
    const subjectName = getCurrentSubjectName();
    if (!question || !answer) { showToast('Frage und Antwort eingeben'); return; }
    if (!subjectName) { showToast('Kein Fach ausgewählt'); return; }
    try {
        await apiRequest('/flashcards', {
            method: 'POST',
            body: { question, answer, subject: subjectName }
        });
        document.getElementById('fc-detail-question').value = '';
        document.getElementById('fc-detail-answer').value = '';
        showToast('Flashcard erstellt!');
        await loadSubjectFlashcards();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function deleteSubjectFlashcard(id) {
    if (!confirm('Flashcard wirklich löschen?')) return;
    try {
        await apiRequest(`/flashcards/${id}`, { method: 'DELETE' });
        await loadSubjectFlashcards();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

async function startSubjectReview() {
    const subjectName = getCurrentSubjectName();
    if (!subjectName) return;
    try {
        subjectDueCards = await apiRequest(`/flashcards/due?subject=${encodeURIComponent(subjectName)}`);
        if (!subjectDueCards.length) { showToast('Keine fälligen Karten für dieses Fach!'); return; }
        subjectReviewIndex = 0;
        subjectReviewMode = true;
        renderSubjectFlashcards();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

function showSubjectReviewCard() {
    const container = document.getElementById('fc-detail-review-area');
    if (!container) return;
    if (subjectReviewIndex >= subjectDueCards.length) {
        subjectReviewMode = false;
        container.innerHTML = `
            <div class="fc-review-complete">
                <i class="fas fa-check-circle"></i>
                <h3>Review abgeschlossen!</h3>
                <p>Du hast alle ${subjectDueCards.length} fälligen Karten bearbeitet.</p>
                <button class="btn btn-primary btn-sm" onclick="endSubjectReview()">
                    <i class="fas fa-arrow-left"></i> Zurück
                </button>
            </div>
        `;
        return;
    }

    const card = subjectDueCards[subjectReviewIndex];
    container.innerHTML = `
        <div class="fc-review-progress">
            <span>${subjectReviewIndex + 1} / ${subjectDueCards.length}</span>
            <div class="progress-bar-track" style="flex:1;margin:0 12px">
                <div class="progress-bar-fill" style="width:${(subjectReviewIndex / subjectDueCards.length * 100)}%"></div>
            </div>
        </div>
        <div class="fc-review-card" onclick="flipSubjectCard()">
            <div class="fc-card-inner" id="fc-subj-card-inner">
                <div class="fc-card-front">
                    <span class="fc-card-label">Frage</span>
                    <p>${escapeHtml(card.question)}</p>
                    <span class="fc-card-hint">Zum Umdrehen klicken</span>
                </div>
                <div class="fc-card-back">
                    <span class="fc-card-label">Antwort</span>
                    <p>${escapeHtml(card.answer)}</p>
                </div>
            </div>
        </div>
        <div class="fc-rating-buttons hidden" id="fc-subj-rating-buttons">
            <span class="fc-rating-label">Wie gut wusstest du die Antwort?</span>
            <div class="fc-rating-row">
                <button class="btn fc-rate-btn fc-rate-0" onclick="rateSubjectCard(0)">
                    <i class="fas fa-xmark"></i> Falsch
                </button>
                <button class="btn fc-rate-btn fc-rate-3" onclick="rateSubjectCard(3)">
                    <i class="fas fa-minus"></i> Schwer
                </button>
                <button class="btn fc-rate-btn fc-rate-4" onclick="rateSubjectCard(4)">
                    <i class="fas fa-check"></i> Gut
                </button>
                <button class="btn fc-rate-btn fc-rate-5" onclick="rateSubjectCard(5)">
                    <i class="fas fa-star"></i> Perfekt
                </button>
            </div>
        </div>
    `;
}

function flipSubjectCard() {
    const inner = document.getElementById('fc-subj-card-inner');
    if (inner) {
        inner.classList.toggle('flipped');
        document.getElementById('fc-subj-rating-buttons')?.classList.remove('hidden');
    }
}

async function rateSubjectCard(quality) {
    const card = subjectDueCards[subjectReviewIndex];
    try {
        await apiRequest(`/flashcards/${card.id}/review`, {
            method: 'POST',
            body: { quality }
        });
        subjectReviewIndex++;
        showSubjectReviewCard();
    } catch (err) { showToast('Fehler: ' + err.message); }
}

function endSubjectReview() {
    subjectReviewMode = false;
    loadSubjectFlashcards();
}

// ─── RANKINGS ───
let leaderboardData = [];

async function loadLeaderboard() {
    try {
        leaderboardData = await apiRequest('/rankings/leaderboard');
    } catch (err) {
        console.error('Load leaderboard error:', err);
        leaderboardData = [];
    }
}

async function updateMyRanking() {
    try {
        // Calculate local stats
        let totalMinutes = 0;
        let tasksCompleted = 0;
        subjects.forEach(s => {
            (s.learningSessions || []).forEach(x => totalMinutes += (x.minutes || 0));
            tasksCompleted += (s.todos || []).filter(t => t.done).length;
        });

        // Get flashcard stats
        let fcStats = { total: 0, avg_ease: 2.5 };
        try { fcStats = await apiRequest('/flashcards/stats'); } catch (e) { }

        const successRate = fcStats.total > 0 ? (fcStats.avg_ease / 5) * 100 : 0;
        const recallCount = fcStats.total_reviews || 0;

        await apiRequest('/rankings/update', {
            method: 'POST',
            body: {
                total_learning_minutes: totalMinutes,
                tasks_completed: tasksCompleted,
                flashcard_success_rate: successRate,
                active_recall_count: recallCount
            }
        });
    } catch (err) {
        console.error('Update ranking error:', err);
    }
}

function renderRankingView() {
    const container = document.getElementById('ranking-content');
    if (!container) return;

    const user = getCurrentUser();
    const isOptedIn = user && user.ranking_opt_in;

    container.innerHTML = `
        <div class="ranking-opt-in-row">
            <div class="privacy-toggle-row">
                <label class="privacy-toggle-label" for="ranking-opt-in-toggle">
                    <i class="fas fa-eye"></i> In Rangliste anzeigen (Opt-In)
                </label>
                <label class="toggle-switch">
                    <input type="checkbox" id="ranking-opt-in-toggle" ${isOptedIn ? 'checked' : ''} onchange="toggleRankingOptIn(this.checked)">
                    <span class="toggle-switch-slider"></span>
                </label>
            </div>
            <p class="ranking-privacy-hint"><i class="fas fa-shield-halved"></i> Deine Daten werden nur angezeigt, wenn du zustimmst (DSGVO-konform)</p>
        </div>

        <div class="ranking-table">
            ${leaderboardData.length === 0 ? `
                <div class="todo-empty">
                    <i class="fas fa-trophy"></i>
                    <p>Noch keine Teilnehmer in der Rangliste.</p>
                </div>
            ` : `
                <div class="ranking-header">
                    <span>#</span>
                    <span>Name</span>
                    <span><i class="fas fa-clock"></i> Lernzeit</span>
                    <span><i class="fas fa-check"></i> Aufgaben</span>
                    <span><i class="fas fa-star"></i> Score</span>
                </div>
                ${leaderboardData.map((entry, i) => {
        const isMe = user && entry.username === user.username;
        const medalClass = i === 0 ? 'rank-gold' : i === 1 ? 'rank-silver' : i === 2 ? 'rank-bronze' : '';
        return `
                        <div class="ranking-row ${isMe ? 'ranking-me' : ''} ${medalClass}">
                            <span class="rank-number">${i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1)}</span>
                            <span class="rank-name">${escapeHtml(entry.display_name)} ${isMe ? '<span class="rank-you">(Du)</span>' : ''}</span>
                            <span>${Math.round(entry.total_learning_minutes / 60)}h ${entry.total_learning_minutes % 60}min</span>
                            <span>${entry.tasks_completed}</span>
                            <span class="rank-score">${entry.total_score}</span>
                        </div>
                    `;
    }).join('')}
            `}
        </div>
    `;
}

async function toggleRankingOptIn(enabled) {
    try {
        await apiRequest('/rankings/opt-in', { method: 'PUT', body: { ranking_opt_in: enabled } });
        const user = getCurrentUser();
        if (user) { user.ranking_opt_in = enabled ? 1 : 0; setCurrentUser(user); }
        if (enabled) await updateMyRanking();
        await loadLeaderboard();
        renderRankingView();
        showToast(enabled ? 'Du bist jetzt sichtbar in der Rangliste' : 'Du wurdest aus der Rangliste entfernt');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

// ─── WERBUNG (Clean, optional) ───
let adsDismissedSession = false;

function showAdBanner() {
    const user = getCurrentUser();
    if (!user || user.ads_enabled === 0 || user.role === 'admin' || adsDismissedSession) return;

    const existing = document.getElementById('ad-banner');
    if (existing) return;

    const banner = document.createElement('div');
    banner.id = 'ad-banner';
    banner.className = 'ad-banner';
    banner.innerHTML = `
        <div class="ad-banner-content">
            <div class="ad-badge"><i class="fas fa-bullhorn"></i> Anzeige</div>
            <span class="ad-text">📚 Lerntipps & Tools – Entdecke mehr für dein Abi!</span>
            <button class="ad-close-btn" onclick="dismissAd()" aria-label="Werbung schließen">
                <i class="fas fa-xmark"></i>
            </button>
        </div>
    `;
    document.body.appendChild(banner);

    // Animate in
    requestAnimationFrame(() => {
        requestAnimationFrame(() => banner.classList.add('visible'));
    });
}

function dismissAd() {
    const banner = document.getElementById('ad-banner');
    if (banner) {
        banner.classList.remove('visible');
        setTimeout(() => banner.remove(), 300);
    }
    adsDismissedSession = true;
}

async function toggleAdsSetting(enabled) {
    try {
        await apiRequest('/auth/ads', { method: 'PUT', body: { ads_enabled: enabled } });
        const user = getCurrentUser();
        if (user) { user.ads_enabled = enabled ? 1 : 0; setCurrentUser(user); }
        if (!enabled) {
            const banner = document.getElementById('ad-banner');
            if (banner) banner.remove();
        }
        showToast(enabled ? 'Werbung aktiviert' : 'Werbung deaktiviert');
    } catch (err) { showToast('Fehler: ' + err.message); }
}

// ─── SOCIAL NAVIGATION ───
function goToFriends() {
    showView('#friends-view');
    document.getElementById('back-btn')?.classList.remove('hidden');
    loadFriendsData().then(() => renderFriendsView());
}

function goToFlashcards() {
    showView('#flashcards-view');
    document.getElementById('back-btn')?.classList.remove('hidden');
    reviewMode = false;
    loadFlashcards().then(() => renderFlashcardsView());
}

function goToRanking() {
    showView('#ranking-view');
    document.getElementById('back-btn')?.classList.remove('hidden');
    updateMyRanking().then(() => loadLeaderboard().then(() => renderRankingView()));
}

// ─── INIT SOCIAL FEATURES ───
function initSocialFeatures() {
    // Friends button
    const friendsBtn = document.getElementById('nav-friends-btn');
    if (friendsBtn) friendsBtn.addEventListener('click', goToFriends);

    // Flashcards button
    const fcBtn = document.getElementById('nav-flashcards-btn');
    if (fcBtn) fcBtn.addEventListener('click', goToFlashcards);

    // Ranking button
    const rankBtn = document.getElementById('nav-ranking-btn');
    if (rankBtn) rankBtn.addEventListener('click', goToRanking);

    // Friend search and suggestions
    initFriendSearch();

    // Friend search submit manual
    const friendSearchBtn = document.getElementById('friend-send-btn');
    if (friendSearchBtn) friendSearchBtn.addEventListener('click', () => sendFriendRequest());

    // Create flashcard
    const fcCreateBtn = document.getElementById('fc-create-btn');
    if (fcCreateBtn) fcCreateBtn.addEventListener('click', createFlashcard);

    // Compare modal close
    const compareClose = document.getElementById('compare-modal-close');
    if (compareClose) compareClose.addEventListener('click', () => {
        document.getElementById('compare-modal').classList.add('hidden');
    });
    const compareModal = document.getElementById('compare-modal');
    if (compareModal) compareModal.addEventListener('click', (e) => {
        if (e.target === compareModal) compareModal.classList.add('hidden');
    });

    // ESC for new modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const cm = document.getElementById('compare-modal');
            if (cm && !cm.classList.contains('hidden')) cm.classList.add('hidden');
        }
    });

    // Show ad banner after a small delay (only for logged in users)
    setTimeout(() => {
        if (isLoggedIn()) showAdBanner();
    }, 10000); // Show after 10 seconds

    // Subject-specific flashcard controls (in detail view)
    const fcDetailCreateBtn = document.getElementById('fc-detail-create-btn');
    if (fcDetailCreateBtn) fcDetailCreateBtn.addEventListener('click', createSubjectFlashcard);

    const fcSubjectReviewBtn = document.getElementById('fc-subject-review-btn');
    if (fcSubjectReviewBtn) fcSubjectReviewBtn.addEventListener('click', startSubjectReview);

    // Enter key for flashcard creation fields
    ['fc-detail-question', 'fc-detail-answer'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); createSubjectFlashcard(); }
        });
    });

    // Social Data Polling (for notifications)
    if (isLoggedIn()) {
        loadFriendsData();
        setInterval(() => {
            if (isLoggedIn() && document.visibilityState === 'visible') {
                loadFriendsData();
            }
        }, 15000); // Check every 15s
    }
}

document.addEventListener('DOMContentLoaded', initSocialFeatures);
