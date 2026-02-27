/* ABIFlash – Main Script (Core + Timer/Notes/Charts) */

const AVAILABLE_ICONS = [
    'fa-book', 'fa-laptop-code', 'fa-calculator', 'fa-flask', 'fa-globe',
    'fa-language', 'fa-music', 'fa-palette', 'fa-microscope', 'fa-atom',
    'fa-brain', 'fa-chart-line', 'fa-code', 'fa-dumbbell', 'fa-pen-fancy',
    'fa-graduation-cap', 'fa-landmark', 'fa-scale-balanced', 'fa-heart-pulse',
    'fa-leaf', 'fa-lightbulb', 'fa-compass', 'fa-earth-americas', 'fa-infinity'
];
const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DAY_NAMES_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const LS_KEY_SUBJECTS = 'abiflash_subjects';
const LS_KEY_THEME = 'abiflash_theme';
const LS_KEY_ACHIEVEMENTS = 'abiflash_achievements';
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

// ─── FEATURE DEFINITIONS (Modular System) ───
const FEATURE_DEFINITIONS = [
    { id: 'recommendation', name: 'Lernempfehlung', icon: 'fa-robot', desc: 'KI-basierte tägliche Lernempfehlung', sectionClass: 'recommendation-section' },
    { id: 'timer', name: 'Timer / Fokusmodus', icon: 'fa-stopwatch', desc: 'Lernzeit tracken und Fokus-Sessions', sectionClass: 'timer-section' },
    { id: 'todos', name: 'Aufgaben', icon: 'fa-list-check', desc: 'To-Do-Liste für Lernaufgaben', sectionClass: 'todo-section' },
    { id: 'calendar', name: 'Kalender', icon: 'fa-calendar-days', desc: 'Prüfungskalender mit Monatsansicht', sectionClass: 'calendar-section' },
    { id: 'studyplan', name: 'Lernplangenerator', icon: 'fa-route', desc: 'Automatisch erstellter Lernplan', sectionClass: 'studyplan-section' },
    { id: 'simulation', name: 'Prüfungssimulation', icon: 'fa-stopwatch-20', desc: 'Prüfungsbedingungen simulieren', sectionClass: 'simulation-section' },
    { id: 'flashcards', name: 'Lernkarten', icon: 'fa-clone', desc: 'Flashcards & Active Recall', sectionClass: 'flashcard-section' },
    { id: 'notes', name: 'Notizen', icon: 'fa-file-pen', desc: 'Rich-Text Notizen & Zusammenfassungen', sectionClass: 'notes-section' },
    { id: 'goals', name: 'Ziele setzen', icon: 'fa-bullseye', desc: 'Zielnoten und Lernstunden festlegen', sectionClass: null },
];
const ALL_FEATURE_IDS = FEATURE_DEFINITIONS.map(f => f.id);

// STATE
let subjects = [];
let currentSubjectId = null;
let calendarDate = new Date();
let globalCalDate = new Date();
let deleteTargetId = null;
let timerInterval = null;
let timerSeconds = 0;
let timerRunning = false;
let timerPaused = false;
let chartRange = 'week'; // 'week' or 'month'
let simInterval = null;
let simSeconds = 0;
let simTotalSeconds = 0;
let focusMode = false;
let achievements = {};

// DOM
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const dom = {
    body: document.documentElement,
    header: $('#app-header'),
    backBtn: $('#back-btn'),
    themeToggle: $('#theme-toggle'),
    dashboardView: $('#dashboard-view'),
    detailView: $('#detail-view'),
    analyseView: $('#analyse-view'),
    achievementsView: $('#achievements-view'),
    subjectsGrid: $('#subjects-grid'),
    emptyState: $('#empty-state'),
    addSubjectBtn: $('#add-subject-btn'),
    detailIcon: $('#detail-icon'),
    detailName: $('#detail-name'),
    detailLevel: $('#detail-level'),
    detailCountdownNumber: $('#detail-countdown-number'),
    detailExamDate: $('#detail-exam-date'),
    detailProgressPercent: $('#detail-progress-percent'),
    detailProgressBar: $('#detail-progress-bar'),
    detailEditBtn: $('#detail-edit-btn'),
    detailDeleteBtn: $('#detail-delete-btn'),
    detailCountdownSection: $('.detail-countdown-section'),
    progressRingCircle: $('#progress-ring-circle'),
    progressRingPercent: $('#progress-ring-percent'),
    todoInput: $('#todo-input'),
    addTodoBtn: $('#add-todo-btn'),
    todoList: $('#todo-list'),
    todoEmpty: $('#todo-empty'),
    calPrev: $('#cal-prev'),
    calNext: $('#cal-next'),
    calMonthYear: $('#cal-month-year'),
    calendarGrid: $('#detail-cal-grid'),
    subjectModal: $('#subject-modal'),
    modalTitle: $('#modal-title'),
    subjectForm: $('#subject-form'),
    inputName: $('#input-name'),
    inputLevel: $('#input-level'),
    inputDate: $('#input-date'),
    inputTime: $('#input-time'),
    inputIcon: $('#input-icon'),
    inputEditId: $('#input-edit-id'),
    iconPicker: $('#icon-picker'),
    modalCloseBtn: $('#modal-close-btn'),
    modalCancelBtn: $('#modal-cancel-btn'),
    modalSubmitText: $('#modal-submit-text'),
    confirmModal: $('#confirm-modal'),
    confirmText: $('#confirm-text'),
    confirmCloseBtn: $('#confirm-close-btn'),
    confirmCancelBtn: $('#confirm-cancel-btn'),
    confirmDeleteBtn: $('#confirm-delete-btn'),
    tooltip: $('#tooltip'),
    timerDisplay: $('#timer-display'),
    timerStartBtn: $('#timer-start-btn'),
    timerPauseBtn: $('#timer-pause-btn'),
    timerStopBtn: $('#timer-stop-btn'),
    timerToday: $('#timer-today'),
    timerTotal: $('#timer-total'),
    timerStreak: $('#timer-streak'),
    weeklyChart: $('#weekly-chart'),
    recommendationCard: $('#recommendation-card'),
    recommendationText: $('#recommendation-text'),
    recommendationDetail: $('#recommendation-detail'),
    notesEditor: $('#notes-editor'),
    notesPreview: $('#notes-preview'),
    notesTabEdit: $('#notes-tab-edit'),
    notesTabPreview: $('#notes-tab-preview'),
    exportPdfBtn: $('#export-pdf-btn'),
    // Stress
    stressCard: $('#stress-index-card'),
    stressLabel: $('#stress-label'),
    stressDetail: $('#stress-detail'),
    stressIconWrap: $('#stress-icon-wrap'),
    stressDot: $('#stress-dot'),
    // Global Calendar
    gcalSection: $('#global-calendar-section'),
    gcalPrev: $('#gcal-prev'),
    gcalNext: $('#gcal-next'),
    gcalMonthYear: $('#gcal-month-year'),
    gcalGrid: $('#gcal-grid'),
    // Goals
    goalSection: $('#goal-section'),
    noGoalSection: $('#no-goal-section'),
    goalGradeDisplay: $('#goal-grade-display'),
    goalHoursDisplay: $('#goal-hours-display'),
    goalProgressFill: $('#goal-progress-fill'),
    goalProgressText: $('#goal-progress-text'),
    setGoalsBtn: $('#set-goals-btn'),
    editGoalsBtn: $('#edit-goals-btn'),
    goalModal: $('#goal-modal'),
    goalGradeInput: $('#goal-grade-input'),
    goalHoursInput: $('#goal-hours-input'),
    goalModalClose: $('#goal-modal-close'),
    goalModalCancel: $('#goal-modal-cancel'),
    goalModalSave: $('#goal-modal-save'),
    // Focus
    focusOverlay: $('#focus-overlay'),
    focusSubjectName: $('#focus-subject-name'),
    focusTimerDisplay: $('#focus-timer-display'),
    focusCountdownInfo: $('#focus-countdown-info'),
    focusPauseBtn: $('#focus-pause-btn'),
    focusStopBtn: $('#focus-stop-btn'),
    focusExitBtn: $('#focus-exit-btn'),
    focusComplete: $('#focus-complete'),
    focusCompleteTime: $('#focus-complete-time'),
    focusCompleteClose: $('#focus-complete-close'),
    focusModeBtn: $('#focus-mode-btn'),
    // Analyse
    navAnalyseBtn: $('#nav-analyse-btn'),
    navAchievementsBtn: $('#nav-achievements-btn'),
    analyseTotalTime: $('#analyse-total-time'),
    analyseAvgDay: $('#analyse-avg-day'),
    analyseTopSubject: $('#analyse-top-subject'),
    analyseStreak: $('#analyse-streak'),
    analyseSubjectChart: $('#analyse-subject-chart'),
    analyseTrendChart: $('#analyse-trend-chart'),
    achievementsGrid: $('#achievements-grid'),
    achievementToast: $('#achievement-toast'),
    achievementToastText: $('#achievement-toast-text'),
    // Study Plan
    generatePlanBtn: $('#generate-plan-btn'),
    studyplanContent: $('#studyplan-content'),
    // Simulation
    simSetup: $('#sim-setup'),
    simRunning: $('#sim-running'),
    simReflection: $('#sim-reflection'),
    simTimerDisplay: $('#sim-timer-display'),
    simProgressBar: $('#sim-progress-bar'),
    simStartBtn: $('#sim-start-btn'),
    simStopBtn: $('#sim-stop-btn'),
    simSaveBtn: $('#sim-save-btn'),
    simGood: $('#sim-good'),
    simHard: $('#sim-hard'),
    simHistory: $('#sim-history'),
    // Chart tabs
    chartTabWeek: $('#chart-tab-week'),
    chartTabMonth: $('#chart-tab-month'),
    // RTE
    rteToolbar: $('#rte-toolbar'),
};

// HELPERS
function generateId() { return 'xxxx-xxxx-xxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)); }
function daysUntil(dateStr) { const e = new Date(dateStr + 'T00:00:00'); const t = new Date(); t.setHours(0, 0, 0, 0); return Math.ceil((e - t) / (864e5)); }
function getCountdownClass(d) { if (d < 0) return 'countdown-past'; if (d === 0) return 'countdown-today'; if (d < 7) return 'countdown-red'; if (d <= 14) return 'countdown-yellow'; return 'countdown-green'; }
function getExamCalendarClass(d) { if (d < 0) return 'exam-past'; if (d === 0) return 'exam-today'; if (d < 7) return 'exam-red'; if (d <= 14) return 'exam-yellow'; return 'exam-green'; }
function formatDate(ds) { return new Date(ds + 'T00:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }); }
function formatTime(ts) { return ts ? ts + ' Uhr' : ''; }
function calcProgress(todos) { if (!todos || !todos.length) return 0; return Math.round((todos.filter(t => t.done).length / todos.length) * 100); }
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function formatMinutes(m) { const h = Math.floor(m / 60), mi = Math.round(m % 60); return h === 0 ? `${mi}min` : `${h}h ${mi}min`; }
function formatTimerDisplay(s) { return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
function escapeHtml(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }
function debounce(fn, delay) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), delay); }; }
function navigateHome() {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (user) {
        showMainApp(user);
    } else {
        goToDashboard();
    }
}

// PERSISTENCE
function saveSubjects() { localStorage.setItem(LS_KEY_SUBJECTS, JSON.stringify(subjects)); }
function loadSubjects() {
    try { subjects = JSON.parse(localStorage.getItem(LS_KEY_SUBJECTS)) || []; }
    catch { subjects = []; }
    subjects.forEach(s => {
        if (!s.todos) s.todos = [];
        if (!s.learningSessions) s.learningSessions = [];
        if (!s.notes) s.notes = '';
        if (!s.notesHTML) s.notesHTML = '';
        if (!s.goals) s.goals = null;
        if (!s.studyPlan) s.studyPlan = null;
        if (!s.simulations) s.simulations = [];
        // ─── Migration: Bestehende Fächer bekommen ALLE Features aktiviert ───
        if (!s.enabledFeatures) {
            s.enabledFeatures = [...ALL_FEATURE_IDS];
        }
    });
}
function saveAchievements() { localStorage.setItem(LS_KEY_ACHIEVEMENTS, JSON.stringify(achievements)); }
function loadAchievements() { try { achievements = JSON.parse(localStorage.getItem(LS_KEY_ACHIEVEMENTS)) || {}; } catch { achievements = {}; } }
function saveTheme(t) { localStorage.setItem(LS_KEY_THEME, t); }
function loadTheme() { return localStorage.getItem(LS_KEY_THEME) || 'dark'; }

// THEME
function setTheme(t) { dom.body.setAttribute('data-theme', t); saveTheme(t); }
function toggleTheme() { setTheme(dom.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); if (currentSubjectId) renderLearningChart(); renderAllAnalyseCharts(); }

// VIEWS
function showView(id) { $$('.view').forEach(v => v.classList.remove('active')); $(id).classList.add('active'); dom.backBtn.classList.toggle('hidden', id === '#dashboard-view'); }
function goToDashboard() { if (timerRunning || timerPaused) stopTimer(true); currentSubjectId = null; showView('#dashboard-view'); renderDashboard(); }
function goToDetail(id) { if (timerRunning || timerPaused) stopTimer(true); currentSubjectId = id; showView('#detail-view'); renderDetail(); }
function goToAnalyse() { showView('#analyse-view'); dom.backBtn.classList.remove('hidden'); renderAnalyse(); }
function goToAchievements() { showView('#achievements-view'); dom.backBtn.classList.remove('hidden'); renderAchievementsView(); }
function isInSocialView() {
    return $('#friends-view')?.classList.contains('active') ||
        $('#flashcards-view')?.classList.contains('active') ||
        $('#ranking-view')?.classList.contains('active');
}

// DASHBOARD
function renderDashboard() {
    dom.subjectsGrid.innerHTML = '';
    if (!subjects.length) { dom.emptyState.classList.remove('hidden'); dom.subjectsGrid.classList.add('hidden'); dom.stressCard.classList.add('hidden'); dom.gcalSection.classList.add('hidden'); return; }
    dom.emptyState.classList.add('hidden'); dom.subjectsGrid.classList.remove('hidden');
    const sorted = [...subjects].sort((a, b) => new Date(a.examDate) - new Date(b.examDate));
    sorted.forEach(subject => {
        const days = daysUntil(subject.examDate), cc = getCountdownClass(days), progress = calcProgress(subject.todos);
        const card = document.createElement('div'); card.className = `subject-card ${cc}`; card.dataset.id = subject.id;
        const dl = days < 0 ? Math.abs(days) : days === 0 ? '0' : days;
        const ul = days < 0 ? 'Tage vergangen' : days === 0 ? 'Heute!' : days === 1 ? 'Tag' : 'Tage';
        card.innerHTML = `<div class="card-top"><div class="card-icon-wrap"><i class="fas ${subject.icon}"></i></div><div class="card-actions"><button class="icon-btn card-edit-btn" data-id="${subject.id}" aria-label="Bearbeiten"><i class="fas fa-pen"></i></button><button class="icon-btn icon-btn-danger card-delete-btn" data-id="${subject.id}" aria-label="Löschen"><i class="fas fa-trash"></i></button></div></div><div class="card-name">${escapeHtml(subject.name)}</div><div class="card-level">${escapeHtml(subject.level)}</div><div class="card-countdown"><span class="countdown-number">${dl}</span><span class="countdown-unit">${ul}</span></div><div class="card-progress-mini"><div class="card-progress-mini-fill" style="width:${progress}%"></div></div>`;
        card.addEventListener('click', (e) => { if (e.target.closest('.card-edit-btn') || e.target.closest('.card-delete-btn')) return; goToDetail(subject.id); });
        dom.subjectsGrid.appendChild(card);
    });
    $$('.card-edit-btn').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); openEditModal(b.dataset.id); }));
    $$('.card-delete-btn').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); openConfirmDelete(b.dataset.id); }));
    renderStressIndex();
    renderGlobalCalendar();
}

// DETAIL
function renderDetail() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) { goToDashboard(); return; }
    dom.detailIcon.className = `fas ${s.icon}`; dom.detailName.textContent = s.name; dom.detailLevel.textContent = s.level;
    const days = daysUntil(s.examDate), cc = getCountdownClass(days);
    dom.detailCountdownSection.className = 'detail-countdown-section detail-' + cc;
    if (days < 0) { dom.detailCountdownNumber.textContent = Math.abs(days); dom.detailCountdownSection.querySelector('.countdown-label').textContent = 'Tage seit der Prüfung'; }
    else if (days === 0) { dom.detailCountdownNumber.textContent = '0'; dom.detailCountdownSection.querySelector('.countdown-label').textContent = 'Prüfung ist HEUTE!'; }
    else { dom.detailCountdownNumber.textContent = days; dom.detailCountdownSection.querySelector('.countdown-label').textContent = days === 1 ? 'Tag bis zur Prüfung' : 'Tage bis zur Prüfung'; }
    dom.detailExamDate.textContent = `${formatDate(s.examDate)} – ${formatTime(s.examTime)}`;
    const progress = calcProgress(s.todos);
    dom.detailProgressPercent.textContent = progress + '%'; dom.detailProgressBar.style.width = progress + '%';
    updateProgressRing(progress);
    // ─── Modular Feature System: Sichtbarkeit steuern ───
    applyFeatureVisibility(s);
    // Render nur aktivierte Features
    if (hasFeature(s, 'todos')) renderTodos(s);
    calendarDate = new Date(s.examDate + 'T00:00:00');
    if (hasFeature(s, 'calendar')) renderCalendar();
    if (hasFeature(s, 'timer')) { renderTimerStats(s); renderLearningChart(); }
    if (hasFeature(s, 'recommendation')) renderRecommendation(s);
    if (hasFeature(s, 'notes')) loadNotes(s);
    if (hasFeature(s, 'goals')) renderGoals(s);
    if (hasFeature(s, 'studyplan')) renderStudyPlan(s);
    if (hasFeature(s, 'simulation')) { renderSimHistory(s); resetSimUI(); }
    // Load subject-specific flashcards
    if (hasFeature(s, 'flashcards') && typeof loadSubjectFlashcards === 'function') loadSubjectFlashcards();
}

function updateProgressRing(p) {
    const o = RING_CIRCUMFERENCE - (p / 100) * RING_CIRCUMFERENCE;
    dom.progressRingCircle.style.strokeDasharray = RING_CIRCUMFERENCE;
    dom.progressRingCircle.style.strokeDashoffset = o;
    dom.progressRingPercent.textContent = p + '%';
    dom.progressRingCircle.classList.toggle('ring-complete', p >= 100);
}

// TO-DO
function renderTodos(s) {
    dom.todoList.innerHTML = '';
    if (!s.todos || !s.todos.length) { dom.todoEmpty.classList.remove('hidden'); dom.todoList.classList.add('hidden'); return; }
    dom.todoEmpty.classList.add('hidden'); dom.todoList.classList.remove('hidden');
    s.todos.forEach(t => { const li = document.createElement('li'); li.className = `todo-item ${t.done ? 'done' : ''}`; li.innerHTML = `<div class="todo-checkbox" data-id="${t.id}">${t.done ? '<i class="fas fa-check"></i>' : ''}</div><span class="todo-text">${escapeHtml(t.text)}</span><button class="todo-delete-btn" data-id="${t.id}"><i class="fas fa-xmark"></i></button>`; dom.todoList.appendChild(li); });
    dom.todoList.querySelectorAll('.todo-checkbox').forEach(c => c.addEventListener('click', () => toggleTodo(c.dataset.id)));
    dom.todoList.querySelectorAll('.todo-delete-btn').forEach(b => b.addEventListener('click', () => deleteTodo(b.dataset.id)));
}
function addTodo() { const t = dom.todoInput.value.trim(); if (!t) return; const s = subjects.find(x => x.id === currentSubjectId); if (!s) return; if (!s.todos) s.todos = []; s.todos.push({ id: generateId(), text: t, done: false }); dom.todoInput.value = ''; saveSubjects(); renderDetail(); checkAchievements(); }
function toggleTodo(id) { const s = subjects.find(x => x.id === currentSubjectId); if (!s) return; const t = s.todos.find(x => x.id === id); if (t) { t.done = !t.done; saveSubjects(); renderDetail(); checkAchievements(); } }
function deleteTodo(id) { const s = subjects.find(x => x.id === currentSubjectId); if (!s) return; s.todos = s.todos.filter(x => x.id !== id); saveSubjects(); renderDetail(); }

// CALENDAR (Detail)
function renderCalendar() { renderCalendarInGrid(calendarDate, dom.calendarGrid, dom.calMonthYear); }
function renderCalendarInGrid(date, grid, titleEl) {
    const y = date.getFullYear(), m = date.getMonth();
    titleEl.textContent = `${MONTH_NAMES[m]} ${y}`;
    grid.querySelectorAll('.cal-day').forEach(e => e.remove());
    const fd = new Date(y, m, 1); let sd = fd.getDay() - 1; if (sd < 0) sd = 6;
    const dim = new Date(y, m + 1, 0).getDate(), dipm = new Date(y, m, 0).getDate();
    const examMap = {};
    subjects.forEach(sub => { const ed = new Date(sub.examDate + 'T00:00:00'); if (ed.getFullYear() === y && ed.getMonth() === m) { const k = ed.getDate(); examMap[k] = examMap[k] || []; examMap[k].push(sub); } });
    const today = new Date(), isCM = today.getFullYear() === y && today.getMonth() === m, td = today.getDate();
    for (let i = sd - 1; i >= 0; i--) { const d = document.createElement('div'); d.className = 'cal-day other-month'; d.textContent = dipm - i; grid.appendChild(d); }
    for (let d = 1; d <= dim; d++) {
        const el = document.createElement('div'); el.className = 'cal-day'; el.textContent = d;
        if (isCM && d === td) el.classList.add('today');
        if (examMap[d]) {
            el.classList.add('exam-day'); let mn = Infinity; examMap[d].forEach(s => { const dd = daysUntil(s.examDate); if (dd < mn) mn = dd; }); el.classList.add(getExamCalendarClass(mn));
            const tt = examMap[d].map(s => `${s.name} – ${formatTime(s.examTime)}`).join('\n');
            el.addEventListener('mouseenter', (e) => showTooltip(e, tt)); el.addEventListener('mouseleave', hideTooltip); el.addEventListener('mousemove', moveTooltip);
        }
        grid.appendChild(el);
    }
    const tc = sd + dim, rem = tc % 7 === 0 ? 0 : 7 - (tc % 7);
    for (let i = 1; i <= rem; i++) { const d = document.createElement('div'); d.className = 'cal-day other-month'; d.textContent = i; grid.appendChild(d); }
}
function prevMonth() { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); }
function nextMonth() { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); }

// TOOLTIP
function showTooltip(e, t) { dom.tooltip.textContent = t; dom.tooltip.classList.remove('hidden'); moveTooltip(e); }
function moveTooltip(e) { let x = e.clientX + 12, y = e.clientY - 36; if (x + dom.tooltip.offsetWidth > window.innerWidth - 12) x = e.clientX - dom.tooltip.offsetWidth - 12; if (y < 12) y = e.clientY + 12; dom.tooltip.style.left = x + 'px'; dom.tooltip.style.top = y + 'px'; }
function hideTooltip() { dom.tooltip.classList.add('hidden'); }

// MODAL
function initIconPicker() { dom.iconPicker.innerHTML = ''; AVAILABLE_ICONS.forEach(ic => { const b = document.createElement('div'); b.className = 'icon-option'; b.dataset.icon = ic; b.innerHTML = `<i class="fas ${ic}"></i>`; b.addEventListener('click', () => { dom.iconPicker.querySelectorAll('.icon-option').forEach(o => o.classList.remove('selected')); b.classList.add('selected'); dom.inputIcon.value = ic; }); dom.iconPicker.appendChild(b); }); }
function selectIconInPicker(v) { dom.iconPicker.querySelectorAll('.icon-option').forEach(o => o.classList.toggle('selected', o.dataset.icon === v)); dom.inputIcon.value = v; }
function openAddModal() { dom.modalTitle.textContent = 'Fach hinzufügen'; dom.modalSubmitText.textContent = 'Speichern'; dom.subjectForm.reset(); dom.inputEditId.value = ''; dom.inputIcon.value = 'fa-book'; selectIconInPicker('fa-book'); dom.subjectModal.classList.remove('hidden'); dom.inputName.focus(); }
function openEditModal(id) { const s = subjects.find(x => x.id === id); if (!s) return; dom.modalTitle.textContent = 'Fach bearbeiten'; dom.modalSubmitText.textContent = 'Aktualisieren'; dom.inputEditId.value = s.id; dom.inputName.value = s.name; dom.inputLevel.value = s.level; dom.inputDate.value = s.examDate; dom.inputTime.value = s.examTime; dom.inputIcon.value = s.icon; selectIconInPicker(s.icon); dom.subjectModal.classList.remove('hidden'); dom.inputName.focus(); }
function closeSubjectModal() { dom.subjectModal.classList.add('hidden'); }
function handleSubjectFormSubmit(e) {
    e.preventDefault(); const name = dom.inputName.value.trim(), level = dom.inputLevel.value, examDate = dom.inputDate.value, examTime = dom.inputTime.value, icon = dom.inputIcon.value || 'fa-book', editId = dom.inputEditId.value;
    if (!name || !level || !examDate || !examTime) return;
    if (editId) { const s = subjects.find(x => x.id === editId); if (s) { s.name = name; s.level = level; s.examDate = examDate; s.examTime = examTime; s.icon = icon; } }
    else { subjects.push({ id: generateId(), name, level, examDate, examTime, icon, todos: [], learningSessions: [], notes: '', notesHTML: '', goals: null, studyPlan: null, simulations: [], enabledFeatures: [] }); }
    saveSubjects(); closeSubjectModal(); currentSubjectId ? renderDetail() : renderDashboard();
}

// CONFIRM
function openConfirmDelete(id) { deleteTargetId = id; const s = subjects.find(x => x.id === id); if (s) dom.confirmText.textContent = `Möchtest du „${s.name}" wirklich löschen?`; dom.confirmModal.classList.remove('hidden'); }
function closeConfirmModal() { dom.confirmModal.classList.add('hidden'); deleteTargetId = null; }
function confirmDeleteSubject() { if (!deleteTargetId) return; subjects = subjects.filter(s => s.id !== deleteTargetId); saveSubjects(); closeConfirmModal(); currentSubjectId === deleteTargetId ? goToDashboard() : renderDashboard(); deleteTargetId = null; }

// TIMER
function startTimer() { if (timerRunning) return; timerRunning = true; timerPaused = false; dom.timerDisplay.classList.add('active'); dom.timerDisplay.classList.remove('paused'); dom.timerStartBtn.classList.add('hidden'); dom.timerPauseBtn.classList.remove('hidden'); dom.timerStopBtn.classList.remove('hidden'); dom.timerPauseBtn.innerHTML = '<i class="fas fa-pause"></i> <span>Pause</span>'; timerInterval = setInterval(() => { timerSeconds++; dom.timerDisplay.textContent = formatTimerDisplay(timerSeconds); if (focusMode) dom.focusTimerDisplay.textContent = formatTimerDisplay(timerSeconds); }, 1000); }
function pauseTimer() { if (!timerRunning && !timerPaused) return; if (timerRunning && !timerPaused) { timerPaused = true; timerRunning = false; clearInterval(timerInterval); dom.timerDisplay.classList.remove('active'); dom.timerDisplay.classList.add('paused'); dom.timerPauseBtn.innerHTML = '<i class="fas fa-play"></i> <span>Weiter</span>'; if (focusMode) { dom.focusPauseBtn.innerHTML = '<i class="fas fa-play"></i> <span>Weiter</span>'; } } else if (timerPaused) { timerPaused = false; timerRunning = true; dom.timerDisplay.classList.add('active'); dom.timerDisplay.classList.remove('paused'); dom.timerPauseBtn.innerHTML = '<i class="fas fa-pause"></i> <span>Pause</span>'; if (focusMode) { dom.focusPauseBtn.innerHTML = '<i class="fas fa-pause"></i> <span>Pause</span>'; } timerInterval = setInterval(() => { timerSeconds++; dom.timerDisplay.textContent = formatTimerDisplay(timerSeconds); if (focusMode) dom.focusTimerDisplay.textContent = formatTimerDisplay(timerSeconds); }, 1000); } }
function stopTimer(save = true) { clearInterval(timerInterval); timerInterval = null; if (save && timerSeconds > 0 && currentSubjectId) { const s = subjects.find(x => x.id === currentSubjectId); if (s) { if (!s.learningSessions) s.learningSessions = []; s.learningSessions.push({ date: todayStr(), minutes: Math.round(timerSeconds / 60 * 100) / 100, seconds: timerSeconds }); saveSubjects(); } } timerSeconds = 0; timerRunning = false; timerPaused = false; dom.timerDisplay.textContent = '00:00:00'; dom.timerDisplay.classList.remove('active', 'paused'); dom.timerStartBtn.classList.remove('hidden'); dom.timerPauseBtn.classList.add('hidden'); dom.timerStopBtn.classList.add('hidden'); if (currentSubjectId) { const s = subjects.find(x => x.id === currentSubjectId); if (s) { renderTimerStats(s); renderLearningChart(); renderRecommendation(s); } } checkAchievements(); }

function renderTimerStats(s) { if (!s.learningSessions) s.learningSessions = []; const today = todayStr(); const todayMin = s.learningSessions.filter(x => x.date === today).reduce((a, x) => a + (x.minutes || 0), 0); const totalMin = s.learningSessions.reduce((a, x) => a + (x.minutes || 0), 0); dom.timerToday.textContent = formatMinutes(todayMin); dom.timerTotal.textContent = formatMinutes(totalMin); dom.timerStreak.textContent = calcStreak(s) + ' Tage'; }

function calcStreak(s) { if (!s.learningSessions || !s.learningSessions.length) return 0; const dates = new Set(s.learningSessions.map(x => x.date)); let streak = 0; const d = new Date(); for (let i = 0; i < 365; i++) { const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (dates.has(key)) streak++; else if (i > 0) break; d.setDate(d.getDate() - 1); } return streak; }

function calcGlobalStreak() { const dates = new Set(); subjects.forEach(s => (s.learningSessions || []).forEach(x => dates.add(x.date))); let streak = 0; const d = new Date(); for (let i = 0; i < 365; i++) { const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (dates.has(key)) streak++; else if (i > 0) break; d.setDate(d.getDate() - 1); } return streak; }

// LEARNING CHART (Week / Month)
function renderLearningChart() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    const canvas = dom.weeklyChart, ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr; ctx.scale(dpr, dpr);
    const W = rect.width, H = rect.height;
    const isDark = dom.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#a0a0b8' : '#5a5a72', gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.clearRect(0, 0, W, H);
    const numDays = chartRange === 'month' ? 30 : 7;
    const days = []; for (let i = numDays - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const di = (d.getDay() + 6) % 7; days.push({ label: numDays <= 7 ? DAY_NAMES_SHORT[di] : String(d.getDate()), key, minutes: 0 }); }
    if (s.learningSessions) s.learningSessions.forEach(se => { const de = days.find(d => d.key === se.date); if (de) de.minutes += (se.minutes || 0); });
    const maxMin = Math.max(...days.map(d => d.minutes), 10);
    const pL = 42, pR = 12, pT = 10, pB = 28, cW = W - pL - pR, cH = H - pT - pB, bW = Math.min(cW / numDays * 0.55, 36), gap = cW / numDays;
    ctx.strokeStyle = gridColor; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = pT + (cH / 4) * i; ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(W - pR, y); ctx.stroke(); ctx.fillStyle = textColor; ctx.font = '10px Inter,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.round(maxMin - (maxMin / 4) * i) + 'm', pL - 6, y + 4); }
    days.forEach((day, i) => { const x = pL + gap * i + (gap - bW) / 2, bH = (day.minutes / maxMin) * cH, y = pT + cH - bH; ctx.shadowColor = isDark ? 'rgba(108,92,231,0.4)' : 'rgba(108,92,231,0.25)'; ctx.shadowBlur = 10; const gr = ctx.createLinearGradient(x, y, x, pT + cH); gr.addColorStop(0, '#a29bfe'); gr.addColorStop(1, '#6c5ce7'); ctx.fillStyle = gr; const r = Math.min(bW / 2, 6); if (bH > 0) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + bW - r, y); ctx.quadraticCurveTo(x + bW, y, x + bW, y + r); ctx.lineTo(x + bW, pT + cH); ctx.lineTo(x, pT + cH); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill(); } ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.fillStyle = textColor; ctx.font = numDays <= 7 ? '11px Inter,sans-serif' : '9px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(day.label, pL + gap * i + gap / 2, H - 6); });
}

// RECOMMENDATION
function renderRecommendation(s) {
    const days = daysUntil(s.examDate), todos = s.todos || [], openTodos = todos.filter(t => !t.done).length, progress = calcProgress(todos);
    const weekMin = getWeeklyMinutes(s), totalMin = (s.learningSessions || []).reduce((a, x) => a + (x.minutes || 0), 0);
    let rec = 30, urg = 'normal';
    if (days <= 0) { dom.recommendationText.textContent = days === 0 ? '🎯 Heute ist Prüfungstag! Viel Erfolg!' : '✅ Prüfung bereits geschrieben.'; dom.recommendationDetail.textContent = ''; dom.recommendationCard.classList.remove('urgent'); return; }
    if (openTodos > 0) rec += openTodos * 5;
    if (days <= 3) { rec = Math.max(rec, 90); urg = 'critical'; } else if (days <= 7) { rec = Math.max(rec, 60); urg = 'high'; } else if (days <= 14) { rec = Math.max(rec, 45); urg = 'medium'; }
    if (totalMin < 60 && days <= 14) rec += 20; if (weekMin < 60 && days <= 14) rec += 15; if (progress < 50 && days <= 14) rec += 10;
    rec = Math.min(rec, 180);
    const todayMin = (s.learningSessions || []).filter(x => x.date === todayStr()).reduce((a, x) => a + (x.minutes || 0), 0);
    const rem = Math.max(0, rec - todayMin);
    if (rem === 0) { dom.recommendationText.textContent = '🎉 Super! Empfohlene Lernzeit für heute erreicht!'; dom.recommendationDetail.textContent = `Heute gelernt: ${formatMinutes(todayMin)}`; dom.recommendationCard.classList.remove('urgent'); }
    else { dom.recommendationText.textContent = `Empfehlung: Heute ${formatMinutes(rem)} lernen`; const det = []; if (openTodos > 0) det.push(`${openTodos} offene Aufgaben`); det.push(`${days} Tage bis zur Prüfung`); if (todayMin > 0) det.push(`Bereits ${formatMinutes(todayMin)} gelernt`); dom.recommendationDetail.textContent = det.join(' · '); dom.recommendationCard.classList.toggle('urgent', urg === 'critical'); }
}
function getWeeklyMinutes(s) { if (!s.learningSessions) return 0; const n = new Date(), dow = (n.getDay() + 6) % 7, mon = new Date(n); mon.setDate(n.getDate() - dow); mon.setHours(0, 0, 0, 0); return s.learningSessions.filter(x => new Date(x.date + 'T00:00:00') >= mon).reduce((a, x) => a + (x.minutes || 0), 0); }

// NOTES (Rich Text Editor)
function loadNotes(s) { dom.notesEditor.innerHTML = s.notesHTML || ''; dom.notesPreview.innerHTML = ''; switchNotesTab('edit'); }
function saveNotes() { const s = subjects.find(x => x.id === currentSubjectId); if (!s) return; s.notesHTML = dom.notesEditor.innerHTML; saveSubjects(); }
function switchNotesTab(tab) {
    if (tab === 'edit') { dom.notesTabEdit.classList.add('active'); dom.notesTabPreview.classList.remove('active'); dom.notesEditor.classList.remove('hidden'); dom.notesPreview.classList.add('hidden'); dom.rteToolbar.classList.remove('hidden'); }
    else { dom.notesTabEdit.classList.remove('active'); dom.notesTabPreview.classList.add('active'); dom.notesEditor.classList.add('hidden'); dom.notesPreview.classList.remove('hidden'); dom.rteToolbar.classList.add('hidden'); dom.notesPreview.innerHTML = dom.notesEditor.innerHTML || '<p style="color:var(--text-muted)">Keine Notizen vorhanden.</p>'; }
}
function handleRteCommand(cmd) {
    dom.notesEditor.focus();
    if (cmd === 'h1') document.execCommand('formatBlock', false, 'H1');
    else if (cmd === 'h2') document.execCommand('formatBlock', false, 'H2');
    else if (cmd === 'h3') document.execCommand('formatBlock', false, 'H3');
    else if (cmd === 'code') { const sel = window.getSelection(); if (sel.rangeCount) { const range = sel.getRangeAt(0); const pre = document.createElement('pre'); pre.textContent = range.toString(); range.deleteContents(); range.insertNode(pre); } }
    else if (cmd === 'quote') document.execCommand('formatBlock', false, 'BLOCKQUOTE');
    else if (cmd === 'link') { const url = prompt('URL eingeben:', 'https://'); if (url) document.execCommand('createLink', false, url); }
    else document.execCommand(cmd, false, null);
}
function exportPdf() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    const html = dom.notesEditor.innerHTML || '';
    const pw = window.open('', '_blank'); if (!pw) { alert('Bitte Pop-ups erlauben.'); return; }
    pw.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(s.name)} – Notizen</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Inter',sans-serif;padding:40px;max-width:800px;margin:0 auto;color:#1a1a2e;line-height:1.7;font-size:14px;}.header{display:flex;align-items:center;gap:12px;margin-bottom:24px;padding-bottom:16px;border-bottom:2px solid #6c5ce7;}.header h1{font-size:1.5rem;font-weight:800;}.badge{font-size:.75rem;background:rgba(108,92,231,.15);color:#6c5ce7;padding:3px 12px;border-radius:100px;font-weight:600;}.meta{color:#666;font-size:.82rem;margin-bottom:24px;}h1{font-size:1.4rem;margin:20px 0 10px;}h2{font-size:1.2rem;margin:16px 0 8px;}h3{font-size:1.05rem;margin:12px 0 6px;}p{margin-bottom:10px;}strong{font-weight:700;}em{font-style:italic;}ul,ol{margin-bottom:10px;padding-left:24px;}li{margin-bottom:4px;}code{background:#f0f0f5;padding:2px 6px;border-radius:4px;font-family:monospace;font-size:.85em;}pre{background:#f0f0f5;padding:14px;border-radius:8px;margin-bottom:12px;overflow-x:auto;}pre code{background:none;padding:0;}blockquote{border-left:3px solid #6c5ce7;padding-left:14px;margin-bottom:10px;color:#666;font-style:italic;}@media print{body{padding:20px;}}</style></head><body><div class="header"><h1>${escapeHtml(s.name)}</h1><span class="badge">${escapeHtml(s.level)}</span></div><div class="meta">Prüfung: ${formatDate(s.examDate)} – ${formatTime(s.examTime)}</div><div class="content">${html}</div></body></html>`);
    pw.document.close(); setTimeout(() => pw.print(), 600);
}

// ─── MODULAR FEATURE SYSTEM ───
function hasFeature(s, featureId) {
    return s.enabledFeatures && s.enabledFeatures.includes(featureId);
}

function applyFeatureVisibility(s) {
    const detailBody = document.querySelector('.detail-body');
    if (!detailBody) return;
    FEATURE_DEFINITIONS.forEach(def => {
        const enabled = hasFeature(s, def.id);
        if (def.id === 'goals') {
            // Goals has special handling (inline sections)
            const goalSec = document.getElementById('goal-section');
            const noGoalSec = document.getElementById('no-goal-section');
            if (goalSec) goalSec.style.display = enabled ? '' : 'none';
            if (noGoalSec) noGoalSec.style.display = enabled ? '' : 'none';
        } else if (def.sectionClass) {
            const section = detailBody.querySelector('.' + def.sectionClass);
            if (section) {
                section.style.display = enabled ? '' : 'none';
                if (enabled) section.classList.add('feature-visible');
                else section.classList.remove('feature-visible');
            }
        }
    });
}

function addFeatureToSubject(featureId) {
    const s = subjects.find(x => x.id === currentSubjectId);
    if (!s) return;
    if (!s.enabledFeatures) s.enabledFeatures = [];
    if (!s.enabledFeatures.includes(featureId)) {
        s.enabledFeatures.push(featureId);
        saveSubjects();
        renderDetail();
        renderFeaturePickerGrid();
    }
}

function removeFeatureFromSubject(featureId) {
    const s = subjects.find(x => x.id === currentSubjectId);
    if (!s) return;
    s.enabledFeatures = (s.enabledFeatures || []).filter(f => f !== featureId);
    saveSubjects();
    renderDetail();
    renderFeaturePickerGrid();
}

function openFeaturePicker() {
    const modal = document.getElementById('feature-picker-modal');
    if (modal) {
        modal.classList.remove('hidden');
        renderFeaturePickerGrid();
    }
}

function closeFeaturePicker() {
    const modal = document.getElementById('feature-picker-modal');
    if (modal) modal.classList.add('hidden');
}

function renderFeaturePickerGrid() {
    const grid = document.getElementById('feature-picker-grid');
    if (!grid) return;
    const s = subjects.find(x => x.id === currentSubjectId);
    if (!s) return;
    grid.innerHTML = '';
    FEATURE_DEFINITIONS.forEach(def => {
        const enabled = hasFeature(s, def.id);
        const card = document.createElement('div');
        card.className = 'feature-picker-card' + (enabled ? ' active' : '');
        card.innerHTML = `
            <div class="feature-picker-card-icon"><i class="fas ${def.icon}"></i></div>
            <div class="feature-picker-card-info">
                <span class="feature-picker-card-name">${def.name}</span>
                <span class="feature-picker-card-desc">${def.desc}</span>
            </div>
            <button class="feature-picker-toggle ${enabled ? 'active' : ''}" data-feature="${def.id}" aria-label="${enabled ? 'Entfernen' : 'Hinzufügen'}">
                <i class="fas ${enabled ? 'fa-check' : 'fa-plus'}"></i>
            </button>
        `;
        card.querySelector('.feature-picker-toggle').addEventListener('click', (e) => {
            e.stopPropagation();
            if (enabled) removeFeatureFromSubject(def.id);
            else addFeatureToSubject(def.id);
        });
        // Also allow clicking the whole card
        card.addEventListener('click', () => {
            if (enabled) removeFeatureFromSubject(def.id);
            else addFeatureToSubject(def.id);
        });
        grid.appendChild(card);
    });
}

// Features loaded from features.js will be called in init
// Init is at the bottom of features.js
