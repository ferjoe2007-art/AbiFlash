/* ABIFlash – Features (Stress, Global Cal, Focus, Goals, StudyPlan, Sim, Achievements, Analyse) */

// ─── STRESS INDEX ───
function renderStressIndex() {
    if (!subjects.length) { dom.stressCard.classList.add('hidden'); return; }
    dom.stressCard.classList.remove('hidden');
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const in14 = new Date(now); in14.setDate(in14.getDate() + 14);
    let upcomingExams = 0, totalOpenTodos = 0, weekStudyMin = 0;
    subjects.forEach(s => {
        const ed = new Date(s.examDate + 'T00:00:00');
        if (ed >= now && ed <= in14) upcomingExams++;
        totalOpenTodos += (s.todos || []).filter(t => !t.done).length;
        weekStudyMin += getWeeklyMinutes(s);
    });
    // Score: higher = more stress (0-100)
    let score = 0;
    score += upcomingExams * 20; // 20 per exam in next 14 days
    score += Math.min(totalOpenTodos * 3, 30); // up to 30 from todos
    if (weekStudyMin < 60) score += 20; else if (weekStudyMin < 180) score += 10;
    score = Math.min(score, 100);
    let level, label, cls;
    if (score <= 30) { level = 'green'; label = '🟢 Entspannt'; cls = 'stress-green'; }
    else if (score <= 60) { level = 'yellow'; label = '🟡 Konzentriert bleiben'; cls = 'stress-yellow'; }
    else { level = 'red'; label = '🔴 Kritische Phase'; cls = 'stress-red'; }
    dom.stressLabel.textContent = label;
    dom.stressDetail.textContent = `${upcomingExams} Prüfung${upcomingExams !== 1 ? 'en' : ''} in 14 Tagen · ${totalOpenTodos} offene Aufgaben · ${formatMinutes(weekStudyMin)} diese Woche gelernt`;
    dom.stressIconWrap.className = 'stress-icon-wrap ' + cls;
    dom.stressDot.className = 'stress-dot dot-' + level;
}

// ─── GLOBAL CALENDAR ───
function renderGlobalCalendar() {
    if (!subjects.length) { dom.gcalSection.classList.add('hidden'); return; }
    dom.gcalSection.classList.remove('hidden');
    renderCalendarInGrid(globalCalDate, dom.gcalGrid, dom.gcalMonthYear);
}

// ─── FOCUS MODE ───
function enterFocusMode() {
    if (!currentSubjectId) return;
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    focusMode = true;
    dom.focusOverlay.classList.remove('hidden');
    dom.focusComplete.classList.add('hidden');
    dom.focusOverlay.querySelector('.focus-content').classList.remove('hidden');
    dom.focusSubjectName.textContent = s.name;
    dom.focusTimerDisplay.textContent = formatTimerDisplay(timerSeconds);
    const days = daysUntil(s.examDate);
    dom.focusCountdownInfo.textContent = days > 0 ? `${days} Tage bis zur Prüfung` : '';
    if (!timerRunning && !timerPaused) startTimer();
    dom.focusPauseBtn.innerHTML = timerPaused ? '<i class="fas fa-play"></i> <span>Weiter</span>' : '<i class="fas fa-pause"></i> <span>Pause</span>';
}
function exitFocusMode() { focusMode = false; dom.focusOverlay.classList.add('hidden'); }
function showFocusComplete() {
    dom.focusOverlay.querySelector('.focus-content').classList.add('hidden');
    dom.focusComplete.classList.remove('hidden');
    dom.focusCompleteTime.textContent = `Du hast ${formatMinutes(timerSeconds / 60)} gelernt!`;
}

// ─── GOALS ───
function renderGoals(s) {
    if (s.goals && (s.goals.grade || s.goals.hours)) {
        dom.goalSection.classList.remove('hidden'); dom.noGoalSection.classList.add('hidden');
        dom.goalGradeDisplay.textContent = s.goals.grade ? s.goals.grade + ' Punkte' : '–';
        dom.goalHoursDisplay.textContent = s.goals.hours ? s.goals.hours + 'h' : '–';
        if (s.goals.hours) {
            const totalH = (s.learningSessions || []).reduce((a, x) => a + (x.minutes || 0), 0) / 60;
            const pct = Math.min(100, Math.round(totalH / s.goals.hours * 100));
            dom.goalProgressFill.style.width = pct + '%'; dom.goalProgressText.textContent = pct + '%';
        } else { dom.goalProgressFill.style.width = '0%'; dom.goalProgressText.textContent = '0%'; }
    } else { dom.goalSection.classList.add('hidden'); dom.noGoalSection.classList.remove('hidden'); }
}
function openGoalModal() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    dom.goalGradeInput.value = s.goals ? s.goals.grade || '' : '';
    dom.goalHoursInput.value = s.goals ? s.goals.hours || '' : '';
    dom.goalModal.classList.remove('hidden');
}
function closeGoalModal() { dom.goalModal.classList.add('hidden'); }
function saveGoals() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    s.goals = { grade: parseInt(dom.goalGradeInput.value) || null, hours: parseInt(dom.goalHoursInput.value) || null };
    saveSubjects(); closeGoalModal(); renderDetail();
}

// ─── STUDY PLAN ───
function generateStudyPlan() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    const days = daysUntil(s.examDate); if (days <= 0) { dom.studyplanContent.innerHTML = '<div class="todo-empty"><i class="fas fa-check-circle"></i><p>Prüfung bereits geschrieben.</p></div>'; return; }
    const openTodos = (s.todos || []).filter(t => !t.done);
    const totalH = s.goals && s.goals.hours ? s.goals.hours : Math.max(10, days * 0.5);
    const learnedH = (s.learningSessions || []).reduce((a, x) => a + (x.minutes || 0), 0) / 60;
    const remainH = Math.max(0, totalH - learnedH);
    const dailyH = Math.round(remainH / Math.max(days, 1) * 10) / 10;
    const plan = [];
    for (let i = 0; i < Math.min(days, 14); i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        const dateStr = d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'short' });
        const tasks = [];
        tasks.push(`${Math.round(dailyH * 60)} min lernen`);
        if (openTodos.length > 0) { const todoIdx = i % openTodos.length; tasks.push(openTodos[todoIdx].text); }
        if (i === Math.min(days, 14) - 1) tasks.push('Wiederholung & Zusammenfassung');
        plan.push({ date: dateStr, tasks });
    }
    s.studyPlan = plan; saveSubjects(); renderStudyPlan(s);
}
function renderStudyPlan(s) {
    if (!s.studyPlan || !s.studyPlan.length) { dom.studyplanContent.innerHTML = '<div class="todo-empty"><i class="fas fa-route"></i><p>Noch kein Lernplan erstellt.</p></div>'; return; }
    dom.studyplanContent.innerHTML = s.studyPlan.map(day => `<div class="studyplan-day"><div class="studyplan-day-header">${escapeHtml(day.date)}</div>${day.tasks.map(t => `<div class="studyplan-task"><i class="fas fa-circle-dot"></i> ${escapeHtml(t)}</div>`).join('')}</div>`).join('');
}

// ─── EXAM SIMULATION ───
let selectedSimMinutes = 180;
function resetSimUI() { dom.simSetup.classList.remove('hidden'); dom.simRunning.classList.add('hidden'); dom.simReflection.classList.add('hidden'); }
function startSimulation() {
    simTotalSeconds = selectedSimMinutes * 60; simSeconds = simTotalSeconds;
    dom.simSetup.classList.add('hidden'); dom.simRunning.classList.remove('hidden'); dom.simReflection.classList.add('hidden');
    dom.simTimerDisplay.textContent = formatTimerDisplay(simSeconds); dom.simProgressBar.style.width = '100%';
    simInterval = setInterval(() => {
        simSeconds--; if (simSeconds <= 0) { clearInterval(simInterval); simInterval = null; simSeconds = 0; endSimulation(); return; }
        dom.simTimerDisplay.textContent = formatTimerDisplay(simSeconds);
        dom.simProgressBar.style.width = Math.round(simSeconds / simTotalSeconds * 100) + '%';
    }, 1000);
}
function stopSimulation() { clearInterval(simInterval); simInterval = null; endSimulation(); }
function endSimulation() { dom.simRunning.classList.add('hidden'); dom.simReflection.classList.remove('hidden'); dom.simGood.value = ''; dom.simHard.value = ''; }
function saveSimulation() {
    const s = subjects.find(x => x.id === currentSubjectId); if (!s) return;
    if (!s.simulations) s.simulations = [];
    s.simulations.push({ date: todayStr(), duration: selectedSimMinutes, elapsed: simTotalSeconds - simSeconds, good: dom.simGood.value.trim(), hard: dom.simHard.value.trim() });
    saveSubjects(); dom.simReflection.classList.add('hidden'); resetSimUI(); renderSimHistory(s);
}
function renderSimHistory(s) {
    if (!s.simulations || !s.simulations.length) { dom.simHistory.innerHTML = ''; return; }
    dom.simHistory.innerHTML = s.simulations.slice(-5).reverse().map(sim => `<div class="sim-history-item"><strong>${sim.date}</strong> – ${sim.duration}min Simulation<br>${sim.good ? '<span style="color:var(--green)">✓</span> ' + escapeHtml(sim.good) : ''}${sim.hard ? '<br><span style="color:var(--red)">✗</span> ' + escapeHtml(sim.hard) : ''}</div>`).join('');
}

// ─── ACHIEVEMENTS ───
const ACHIEVEMENT_DEFS = [
    { id: 'streak5', name: '5-Tage-Streak', desc: '5 Tage in Folge gelernt', icon: 'fa-fire', check: () => calcGlobalStreak() >= 5 },
    { id: 'week10h', name: '10h Woche', desc: '10 Stunden in einer Woche gelernt', icon: 'fa-clock', check: () => { let w = 0; subjects.forEach(s => w += getWeeklyMinutes(s)); return w >= 600; } },
    { id: 'todos100', name: 'Alles erledigt', desc: '100% To-Dos eines Fachs abgeschlossen', icon: 'fa-check-double', check: () => subjects.some(s => s.todos && s.todos.length > 0 && calcProgress(s.todos) === 100) },
    { id: 'firstExam', name: 'Erste Prüfung', desc: 'Erste Prüfung geschrieben', icon: 'fa-graduation-cap', check: () => subjects.some(s => daysUntil(s.examDate) < 0) },
    { id: 'streak10', name: '10-Tage-Streak', desc: '10 Tage in Folge gelernt', icon: 'fa-medal', check: () => calcGlobalStreak() >= 10 },
    { id: 'sim3', name: '3 Simulationen', desc: '3 Prüfungssimulationen absolviert', icon: 'fa-stopwatch-20', check: () => { let c = 0; subjects.forEach(s => c += (s.simulations || []).length); return c >= 3; } },
    { id: 'notes5', name: 'Fleißiger Schreiber', desc: 'Notizen in 5 Fächern', icon: 'fa-pen-fancy', check: () => subjects.filter(s => (s.notesHTML || '').length > 20).length >= 5 },
    { id: 'h50', name: '50h Lernzeit', desc: 'Insgesamt 50 Stunden gelernt', icon: 'fa-trophy', check: () => { let m = 0; subjects.forEach(s => (s.learningSessions || []).forEach(x => m += x.minutes || 0)); return m >= 3000; } },
];
function checkAchievements() {
    let newUnlock = false;
    ACHIEVEMENT_DEFS.forEach(def => { if (!achievements[def.id] && def.check()) { achievements[def.id] = { unlockedAt: new Date().toISOString() }; newUnlock = def; } });
    if (newUnlock) { saveAchievements(); showAchievementToast(newUnlock.name); }
}
function showAchievementToast(name) {
    dom.achievementToastText.textContent = '🏆 ' + name + ' freigeschaltet!';
    dom.achievementToast.classList.remove('hidden');
    setTimeout(() => dom.achievementToast.classList.add('hidden'), 4000);
}
function renderAchievementsView() {
    dom.achievementsGrid.innerHTML = '';
    ACHIEVEMENT_DEFS.forEach(def => {
        const unlocked = !!achievements[def.id];
        const card = document.createElement('div'); card.className = 'achievement-card' + (unlocked ? ' unlocked' : '');
        card.innerHTML = `<div class="achievement-icon"><i class="fas ${def.icon}"></i></div><div class="achievement-name">${def.name}</div><div class="achievement-desc">${def.desc}</div>`;
        dom.achievementsGrid.appendChild(card);
    });
}

// ─── ANALYSE DASHBOARD ───
function renderAnalyse() {
    let totalMin = 0, perSubject = {}, dailyMap = {};
    subjects.forEach(s => { let sm = 0; (s.learningSessions || []).forEach(x => { sm += (x.minutes || 0); if (!dailyMap[x.date]) dailyMap[x.date] = 0; dailyMap[x.date] += (x.minutes || 0); }); totalMin += sm; perSubject[s.name] = sm; });
    dom.analyseTotalTime.textContent = formatMinutes(totalMin);
    const dayKeys = Object.keys(dailyMap);
    dom.analyseAvgDay.textContent = dayKeys.length ? formatMinutes(totalMin / dayKeys.length) : '0min';
    let topName = '–', topMin = 0; for (const [n, m] of Object.entries(perSubject)) { if (m > topMin) { topMin = m; topName = n; } }
    dom.analyseTopSubject.textContent = topName;
    dom.analyseStreak.textContent = calcGlobalStreak() + ' Tage';
    renderSubjectChart(perSubject); renderTrendChart(dailyMap);
}
function renderSubjectChart(data) {
    const canvas = dom.analyseSubjectChart, ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr; ctx.scale(dpr, dpr);
    const W = rect.width, H = rect.height; ctx.clearRect(0, 0, W, H);
    const isDark = dom.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#a0a0b8' : '#5a5a72', gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    const entries = Object.entries(data).filter(([, v]) => v > 0); if (!entries.length) { ctx.fillStyle = textColor; ctx.font = '13px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Noch keine Daten', W / 2, H / 2); return; }
    const maxVal = Math.max(...entries.map(([, v]) => v), 10);
    const pL = 48, pR = 12, pT = 10, pB = 40, cW = W - pL - pR, cH = H - pT - pB, bW = Math.min(cW / entries.length * 0.55, 50), gap = cW / entries.length;
    ctx.strokeStyle = gridColor; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = pT + (cH / 4) * i; ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(W - pR, y); ctx.stroke(); ctx.fillStyle = textColor; ctx.font = '10px Inter,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(formatMinutes(maxVal - (maxVal / 4) * i), pL - 6, y + 4); }
    entries.forEach(([name, val], i) => { const x = pL + gap * i + (gap - bW) / 2, bH = (val / maxVal) * cH, y = pT + cH - bH; ctx.shadowColor = isDark ? 'rgba(108,92,231,0.4)' : 'rgba(108,92,231,0.25)'; ctx.shadowBlur = 10; const gr = ctx.createLinearGradient(x, y, x, pT + cH); gr.addColorStop(0, '#a29bfe'); gr.addColorStop(1, '#6c5ce7'); ctx.fillStyle = gr; const r = Math.min(bW / 2, 6); if (bH > 0) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + bW - r, y); ctx.quadraticCurveTo(x + bW, y, x + bW, y + r); ctx.lineTo(x + bW, pT + cH); ctx.lineTo(x, pT + cH); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill(); } ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.fillStyle = textColor; ctx.font = '10px Inter,sans-serif'; ctx.textAlign = 'center'; const label = name.length > 10 ? name.slice(0, 9) + '…' : name; ctx.fillText(label, pL + gap * i + gap / 2, H - 8); });
}
function renderTrendChart(dailyMap) {
    const canvas = dom.analyseTrendChart, ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr; ctx.scale(dpr, dpr);
    const W = rect.width, H = rect.height; ctx.clearRect(0, 0, W, H);
    const isDark = dom.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#a0a0b8' : '#5a5a72', gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const di = (d.getDay() + 6) % 7; days.push({ label: DAY_NAMES_SHORT[di], key, minutes: dailyMap[key] || 0 }); }
    const maxVal = Math.max(...days.map(d => d.minutes), 10);
    const pL = 42, pR = 16, pT = 16, pB = 28, cW = W - pL - pR, cH = H - pT - pB;
    ctx.strokeStyle = gridColor; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = pT + (cH / 4) * i; ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(W - pR, y); ctx.stroke(); ctx.fillStyle = textColor; ctx.font = '10px Inter,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.round(maxVal - (maxVal / 4) * i) + 'm', pL - 6, y + 4); }
    // Line
    ctx.strokeStyle = '#6c5ce7'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
    const points = []; days.forEach((day, i) => { const x = pL + (cW / (days.length - 1 || 1)) * i; const y = pT + cH - (day.minutes / maxVal) * cH; points.push({ x, y }); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.shadowColor = isDark ? 'rgba(108,92,231,0.5)' : 'rgba(108,92,231,0.3)'; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    // Fill
    const grad = ctx.createLinearGradient(0, pT, 0, pT + cH); grad.addColorStop(0, 'rgba(108,92,231,0.25)'); grad.addColorStop(1, 'rgba(108,92,231,0)'); ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y); points.slice(1).forEach(p => ctx.lineTo(p.x, p.y)); ctx.lineTo(points[points.length - 1].x, pT + cH); ctx.lineTo(points[0].x, pT + cH); ctx.closePath(); ctx.fill();
    // Dots + labels
    points.forEach((p, i) => { ctx.fillStyle = '#6c5ce7'; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = textColor; ctx.font = '11px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(days[i].label, p.x, H - 6); });
}
function renderAllAnalyseCharts() { if (dom.analyseView.classList.contains('active')) renderAnalyse(); }

// ─── EVENT LISTENERS ───
function initEventListeners() {
    dom.themeToggle.addEventListener('click', toggleTheme);
    dom.backBtn.addEventListener('click', () => {
        if (dom.analyseView.classList.contains('active') || dom.achievementsView.classList.contains('active')) { showView('#dashboard-view'); dom.backBtn.classList.add('hidden'); renderDashboard(); }
        else goToDashboard();
    });
    dom.addSubjectBtn.addEventListener('click', openAddModal);
    const afb = dom.emptyState.querySelector('.add-first-btn'); if (afb) afb.addEventListener('click', openAddModal);
    dom.subjectForm.addEventListener('submit', handleSubjectFormSubmit);
    dom.modalCloseBtn.addEventListener('click', closeSubjectModal);
    dom.modalCancelBtn.addEventListener('click', closeSubjectModal);
    dom.subjectModal.addEventListener('click', (e) => { if (e.target === dom.subjectModal) closeSubjectModal(); });
    dom.confirmCloseBtn.addEventListener('click', closeConfirmModal);
    dom.confirmCancelBtn.addEventListener('click', closeConfirmModal);
    dom.confirmDeleteBtn.addEventListener('click', confirmDeleteSubject);
    dom.confirmModal.addEventListener('click', (e) => { if (e.target === dom.confirmModal) closeConfirmModal(); });
    dom.detailEditBtn.addEventListener('click', () => { if (currentSubjectId) openEditModal(currentSubjectId); });
    dom.detailDeleteBtn.addEventListener('click', () => { if (currentSubjectId) openConfirmDelete(currentSubjectId); });
    dom.addTodoBtn.addEventListener('click', addTodo);
    dom.todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTodo(); } });
    dom.calPrev.addEventListener('click', prevMonth);
    dom.calNext.addEventListener('click', nextMonth);
    // Timer
    dom.timerStartBtn.addEventListener('click', startTimer);
    dom.timerPauseBtn.addEventListener('click', pauseTimer);
    dom.timerStopBtn.addEventListener('click', () => stopTimer(true));
    // Notes
    dom.notesEditor.addEventListener('input', debounce(saveNotes, 500));
    dom.notesTabEdit.addEventListener('click', () => switchNotesTab('edit'));
    dom.notesTabPreview.addEventListener('click', () => switchNotesTab('preview'));
    dom.exportPdfBtn.addEventListener('click', exportPdf);
    // RTE toolbar
    dom.rteToolbar.querySelectorAll('.rte-btn').forEach(btn => { btn.addEventListener('click', (e) => { e.preventDefault(); handleRteCommand(btn.dataset.cmd); }); });
    // ESC
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!dom.subjectModal.classList.contains('hidden')) closeSubjectModal(); if (!dom.confirmModal.classList.contains('hidden')) closeConfirmModal(); if (!dom.goalModal.classList.contains('hidden')) closeGoalModal(); const fpModal = document.getElementById('feature-picker-modal'); if (fpModal && !fpModal.classList.contains('hidden')) closeFeaturePicker(); if (focusMode) exitFocusMode(); } });
    // Resize
    window.addEventListener('resize', debounce(() => { if (currentSubjectId) renderLearningChart(); renderAllAnalyseCharts(); }, 200));
    // Global Calendar Nav
    dom.gcalPrev.addEventListener('click', () => { globalCalDate.setMonth(globalCalDate.getMonth() - 1); renderGlobalCalendar(); });
    dom.gcalNext.addEventListener('click', () => { globalCalDate.setMonth(globalCalDate.getMonth() + 1); renderGlobalCalendar(); });
    // Analyse + Achievements nav
    dom.navAnalyseBtn.addEventListener('click', goToAnalyse);
    dom.navAchievementsBtn.addEventListener('click', goToAchievements);
    // Social nav (Friends, Flashcards, Ranking) is handled by social.js initSocialFeatures()
    // Goals
    dom.setGoalsBtn.addEventListener('click', openGoalModal);
    dom.editGoalsBtn.addEventListener('click', openGoalModal);
    dom.goalModalClose.addEventListener('click', closeGoalModal);
    dom.goalModalCancel.addEventListener('click', closeGoalModal);
    dom.goalModalSave.addEventListener('click', saveGoals);
    dom.goalModal.addEventListener('click', (e) => { if (e.target === dom.goalModal) closeGoalModal(); });
    // Focus
    dom.focusModeBtn.addEventListener('click', enterFocusMode);
    dom.focusPauseBtn.addEventListener('click', pauseTimer);
    dom.focusStopBtn.addEventListener('click', () => { const secs = timerSeconds; stopTimer(true); if (secs > 0) showFocusComplete(); else exitFocusMode(); });
    dom.focusExitBtn.addEventListener('click', exitFocusMode);
    dom.focusCompleteClose.addEventListener('click', exitFocusMode);
    // Study Plan
    dom.generatePlanBtn.addEventListener('click', generateStudyPlan);
    // Simulation
    dom.simStartBtn.addEventListener('click', startSimulation);
    dom.simStopBtn.addEventListener('click', stopSimulation);
    dom.simSaveBtn.addEventListener('click', saveSimulation);
    $$('.sim-time-btn').forEach(btn => { btn.addEventListener('click', () => { $$('.sim-time-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); selectedSimMinutes = parseInt(btn.dataset.mins); }); });
    // Chart tabs
    dom.chartTabWeek.addEventListener('click', () => { chartRange = 'week'; dom.chartTabWeek.classList.add('active'); dom.chartTabMonth.classList.remove('active'); renderLearningChart(); });
    dom.chartTabMonth.addEventListener('click', () => { chartRange = 'month'; dom.chartTabMonth.classList.add('active'); dom.chartTabWeek.classList.remove('active'); renderLearningChart(); });
    // Feature Picker
    const addFeatureBtn = document.getElementById('add-feature-btn');
    if (addFeatureBtn) addFeatureBtn.addEventListener('click', openFeaturePicker);
    const fpClose = document.getElementById('feature-picker-close');
    if (fpClose) fpClose.addEventListener('click', closeFeaturePicker);
    const fpModal = document.getElementById('feature-picker-modal');
    if (fpModal) fpModal.addEventListener('click', (e) => { if (e.target === fpModal) closeFeaturePicker(); });
    // Abi-Organiser
    document.getElementById('nav-abi-btn')?.addEventListener('click', () => {
        currentSubjectId = null;
        $$('.view').forEach(v => v.classList.remove('active'));
        document.getElementById('abi-view')?.classList.add('active');
        document.getElementById('back-btn')?.classList.remove('hidden');
        if (typeof loadAbiData === 'function' && !abiData) loadAbiData();
        else if (typeof renderAbiView === 'function' && abiData) renderAbiView();
    });
}

// COUNTDOWN AUTO-UPDATE
function startCountdownInterval() {
    setInterval(() => {
        if (currentSubjectId) { const s = subjects.find(x => x.id === currentSubjectId); if (s) { const d = daysUntil(s.examDate); dom.detailCountdownSection.className = 'detail-countdown-section detail-' + getCountdownClass(d); dom.detailCountdownNumber.textContent = d < 0 ? Math.abs(d) : d; } }
        else renderDashboard();
        checkAchievements();
    }, 60000);
}

// INIT
function init() {
    setTheme(loadTheme()); loadSubjects(); loadAchievements(); initIconPicker();
    initEventListeners(); renderDashboard(); startCountdownInterval(); checkAchievements();
    // Initialize auth system
    if (typeof initAuth === 'function') initAuth();
    // Initialize Abi-Organiser
    if (typeof initAbiOrganiser === 'function') initAbiOrganiser();
}
document.addEventListener('DOMContentLoaded', init);
