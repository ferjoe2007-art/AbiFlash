/* ============================================================
   ABIFlash – Abi-Organiser Frontend (v5 – Strategic Coach)
   ============================================================ */

// ─── STATE ───
let abiData = null;
let _gradePadCb = null;

// ─── Fächerliste ───
const BERLIN_FE = [
    'Deutsch', 'Mathematik', 'Englisch', 'Französisch', 'Spanisch', 'Russisch',
    'Latein', 'Altgriechisch', 'Geschichte', 'Politikwissenschaft', 'Geografie',
    'Wirtschaft-Arbeit-Technik', 'Biologie', 'Chemie', 'Physik', 'Informatik',
    'Kunst', 'Musik', 'Darstellendes Spiel', 'Sport', 'Philosophie', 'Ethik',
    'Psychologie', 'Rechtskunde', 'Chinesisch', 'Arabisch'
];

// ─── KMK-Formel ───
const ABI_MIN_PASS = 300;
const GRADE_TABLE = [
    [823, 1.0], [805, 1.1], [787, 1.2], [769, 1.3], [751, 1.4],
    [733, 1.5], [715, 1.6], [697, 1.7], [679, 1.8], [661, 1.9],
    [643, 2.0], [625, 2.1], [607, 2.2], [589, 2.3], [571, 2.4],
    [553, 2.5], [535, 2.6], [517, 2.7], [499, 2.8], [481, 2.9],
    [463, 3.0], [445, 3.1], [427, 3.2], [409, 3.3], [391, 3.4],
    [373, 3.5], [355, 3.6], [337, 3.7], [319, 3.8], [301, 3.9],
    [300, 4.0]
];

function ptsToGrade(P) {
    if (P == null || isNaN(P)) return null;
    if (P >= 823) return 1.0;
    if (P < 300) return null;
    const n = Math.floor((17 / 3 - P / 180) * 10) / 10;
    return n > 4.0 ? null : n;
}
function gradeToMinPts(g) {
    const v = parseFloat(g); if (isNaN(v)) return ABI_MIN_PASS;
    if (v <= 1.0) return 823;
    return Math.ceil((17 / 3 - v) * 180);
}

// ─── API ───
async function abiApi(method, path, body) {
    return apiRequest('/abi' + path, { method, ...(body !== undefined ? { body } : {}) });
}

// ─── GRADE-PAD ───
function openGradePad(title, subtitle, currentVal, callback) {
    _gradePadCb = callback;
    const ov = document.getElementById('grade-pad-overlay');
    document.getElementById('grade-pad-title').textContent = title;
    document.getElementById('grade-pad-sub').textContent = subtitle || '';
    const grid = document.getElementById('grade-pad-grid');
    grid.innerHTML = '';
    for (let i = 0; i <= 15; i++) {
        const btn = document.createElement('button');
        btn.className = 'gp-btn' + (i < 5 ? ' gp-low' : '') + (i >= 13 ? ' gp-high' : '') + (i === currentVal ? ' gp-active' : '');
        btn.textContent = i;
        btn.addEventListener('click', () => { _gradePadCb?.(i); closeGradePad(); });
        grid.appendChild(btn);
    }
    ov.classList.remove('hidden');
    requestAnimationFrame(() => ov.querySelector('.grade-pad-sheet')?.classList.add('gp-visible'));
}
function closeGradePad() {
    const ov = document.getElementById('grade-pad-overlay');
    ov.querySelector('.grade-pad-sheet')?.classList.remove('gp-visible');
    setTimeout(() => ov.classList.add('hidden'), 250);
    _gradePadCb = null;
}

// ─── Sparkline ───
function sparkline(data, w = 60, h = 20) {
    if (!data || data.length < 2) return '';
    const mn = Math.min(...data), mx = Math.max(...data), rng = mx - mn || 1;
    const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (((v - mn) / rng) * h)}`).join(' ');
    const last = data[data.length - 1], prev = data[data.length - 2];
    const col = last > prev + 0.5 ? 'var(--green)' : last < prev - 0.5 ? 'var(--red)' : 'var(--accent)';
    return `<svg width="${w}" height="${h}" class="abi-sparkline"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round"/></svg>`;
}

// ─── LOAD ───
async function loadAbiData() {
    try {
        abiData = await abiApi('GET', '/data');
        renderAbiView();
    } catch (e) {
        console.error(e);
        const c = document.getElementById('abi-main-content');
        if (c) c.innerHTML = `<div class="abi-error-state"><i class="fas fa-exclamation-triangle"></i>
            <p>${escapeHtml(e.message || 'Laden fehlgeschlagen')}</p>
            <button class="btn btn-primary btn-sm" onclick="loadAbiData()"><i class="fas fa-redo"></i> Erneut</button></div>`;
    }
}

// ─── MAIN RENDER ───
function renderAbiView() {
    if (!abiData) return;
    const { subjects, exams, settings, calculation: c } = abiData;
    renderDashboardCards(c, settings);
    renderSubjectCards(c.subjectDetails || [], c, settings);
    renderBlockII(exams, c);
    renderAnalysis(c);
    renderTarget(settings, c);
    renderPrognose(c);
}

/* ═══════════════════════════════════════════════════
   DASHBOARD – 4 STRATEGY CARDS
   ═══════════════════════════════════════════════════ */
function renderDashboardCards(c, s) {
    const bar = document.getElementById('abi-summary-bar'); if (!bar) return;
    const ap = c.actualPoints || 0;
    const pg = c.currentGrade, bg = c.bestCaseGrade, wg = c.worstCaseGrade;
    const b1 = c.block1 || {}, b2 = c.block2 || {};
    const totalPct = Math.min(Math.round(ap / 900 * 100), 100);
    const potentialPct = c.total?.bestCase ? Math.min(Math.round(ap / c.total.bestCase * 100), 100) : totalPct;
    const sem = s.current_semester || 'Q1';

    // Grade color helper
    const gc = g => g != null ? (g <= 1.5 ? 'var(--green)' : g <= 2.5 ? 'var(--accent)' : g <= 3.5 ? 'var(--yellow)' : 'var(--red)') : 'var(--text-muted)';

    bar.innerHTML = `
    <div class="abi-dash-grid">
        <!-- Card 1: Punkte -->
        <div class="abi-dash-card abi-dash-pts">
            <div class="abi-dash-card-icon"><i class="fas fa-star"></i></div>
            <div class="abi-dash-card-body">
                <div class="abi-dash-label">Gesamtpunkte aktuell</div>
                <div class="abi-dash-value">${ap}<span class="abi-dash-unit"> / 900</span></div>
                <div class="abi-dash-sub">
                    <span class="abi-block-chip abi-chip-b1"><i class="fas fa-layer-group"></i> Block I: ${b1.points || 0}/${b1.max || 600}</span>
                    <span class="abi-block-chip abi-chip-b2"><i class="fas fa-file-alt"></i> Block II: ${b2.points || 0}/${b2.max || 300}</span>
                </div>
            </div>
        </div>
        <!-- Card 2: Endnote -->
        <div class="abi-dash-card abi-dash-grade">
            <div class="abi-dash-card-icon" style="color:${gc(pg)}"><i class="fas fa-graduation-cap"></i></div>
            <div class="abi-dash-card-body">
                <div class="abi-dash-label">${c.hasOpenSlots ? 'Hochrechnung' : 'Aktuelle Endnote'}</div>
                <div class="abi-dash-value" style="color:${gc(pg)}">${pg != null ? pg.toFixed(1) : c.hasAnyGrade ? 'n.b.' : '–'}</div>
                <div class="abi-dash-sub">${ap > 0 ? `berechnet aus ${ap} Punkten` : 'Noch keine Noten eingetragen'}</div>
            </div>
        </div>
        <!-- Card 3: Prognose-Korridor -->
        <div class="abi-dash-card abi-dash-range">
            <div class="abi-dash-card-icon"><i class="fas fa-chart-area"></i></div>
            <div class="abi-dash-card-body">
                <div class="abi-dash-label">Erreichbarer Bereich</div>
                <div class="abi-dash-range-row">
                    <span class="abi-range-best">${bg != null ? bg.toFixed(1) : '–'}</span>
                    <span class="abi-range-arrow"><i class="fas fa-arrows-left-right"></i></span>
                    <span class="abi-range-worst">${wg != null ? wg.toFixed(1) : c.hasAnyGrade ? 'n.b.' : '–'}</span>
                </div>
                <div class="abi-dash-sub">Best Case &nbsp;·&nbsp; Worst Case</div>
            </div>
        </div>
        <!-- Card 4: Fortschritt -->
        <div class="abi-dash-card abi-dash-progress">
            <div class="abi-dash-card-icon"><i class="fas fa-rocket"></i></div>
            <div class="abi-dash-card-body">
                <div class="abi-dash-label">Potenzial ausgeschöpft</div>
                <div class="abi-dash-value">${potentialPct}<span class="abi-dash-unit">%</span></div>
                <div class="abi-dash-progress-track">
                    <div class="abi-dash-progress-fill" style="width:${potentialPct}%"></div>
                </div>
                <div class="abi-dash-sub">Du bist bei ${potentialPct}% deines maximalen Potenzials</div>
            </div>
        </div>
    </div>
    <!-- Settings Row -->
    <div class="abi-settings-row">
        <div class="abi-setting-item"><label>Halbjahr</label>
            <select id="abi-sem-sel" class="abi-mini-select">${['Q1', 'Q2', 'Q3', 'Q4', 'Fertig'].map(v => `<option${sem === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="abi-setting-item"><label>Abiturjahr</label>
            <select id="abi-yr-sel" class="abi-mini-select">${[2025, 2026, 2027, 2028].map(y => `<option value="${y}"${s.abitur_year === y ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
    </div>
    <!-- Formel-Erklärung (aufklappbar) -->
    <details class="abi-formula-details">
        <summary><i class="fas fa-info-circle"></i> So wird deine Abinote berechnet</summary>
        <div class="abi-formula-body">
            <div class="abi-formula-blocks">
                <div class="abi-formula-block">
                    <div class="abi-fb-title"><i class="fas fa-layer-group"></i> Block I – Kurse Q1–Q4</div>
                    <div class="abi-fb-desc">40 Kurse × max. 15 Pkt. = <strong>max. 600 Punkte</strong></div>
                    <div class="abi-fb-note">LK: Klausur 50% + AT 50% &nbsp;|&nbsp; GK: Klausur ⅓ + AT ⅔</div>
                </div>
                <div class="abi-formula-plus">+</div>
                <div class="abi-formula-block">
                    <div class="abi-fb-title"><i class="fas fa-file-alt"></i> Block II – Abiturprüfungen</div>
                    <div class="abi-fb-desc">5 Prüfungen × 15 Pkt. × 4 = <strong>max. 300 Punkte</strong></div>
                    <div class="abi-fb-note">PF1 + PF2 = Leistungskurse, PF3–5 = Grundkurse</div>
                </div>
                <div class="abi-formula-eq">= 900 Pkt. gesamt</div>
            </div>
            <div class="abi-grade-table">
                <div class="abi-gt-title">Umrechnung Punkte → Note</div>
                <div class="abi-gt-grid">
                    ${GRADE_TABLE.filter((_, i) => i % 2 === 0).map(([p, g]) => `<div class="abi-gt-row"><span class="abi-gt-pts">≥ ${p}</span><span class="abi-gt-arrow">→</span><span class="abi-gt-grade">${g.toFixed(1)}</span></div>`).join('')}
                </div>
            </div>
        </div>
    </details>`;

    document.getElementById('abi-sem-sel')?.addEventListener('change', async e => { await abiApi('PATCH', '/settings', { current_semester: e.target.value }); await loadAbiData(); });
    document.getElementById('abi-yr-sel')?.addEventListener('change', async e => { await abiApi('PATCH', '/settings', { abitur_year: parseInt(e.target.value) }); await loadAbiData(); });
}

/* ═══════════════════════════════════════════════════
   FÄCHER-KARTEN (Block I) – mit Einfluss-Anzeige
   ═══════════════════════════════════════════════════ */
const _qTab = {};

function getDefaultTab(settings) {
    const s = (settings?.current_semester || 'Q1').toLowerCase();
    return ['q1', 'q2', 'q3', 'q4'].includes(s) ? s : 'q1';
}

function renderSubjectCards(details, calc, settings) {
    const sec = document.getElementById('abi-subjects-section'); if (!sec) return;
    const defaultTab = getDefaultTab(settings);

    if (!details.length) {
        sec.innerHTML = `
        <div class="section-header">
            <h2><i class="fas fa-graduation-cap"></i> Kurse Q1–Q4</h2>
            <button id="abi-add-subject-btn" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Fach</button>
        </div>
        <div class="abi-empty-state">
            <i class="fas fa-graduation-cap"></i>
            <p>Noch keine Fächer angelegt – füge dein erstes Fach hinzu.</p>
            <button class="btn btn-primary btn-sm" id="abi-add-subject-btn2"><i class="fas fa-plus"></i> Fach hinzufügen</button>
        </div>`;
        sec.querySelector('#abi-add-subject-btn')?.addEventListener('click', e => { e.stopPropagation(); openAbiAddSubjectModal(); });
        sec.querySelector('#abi-add-subject-btn2')?.addEventListener('click', e => { e.stopPropagation(); openAbiAddSubjectModal(); });
        return;
    }

    // Find best/worst subjects for coaching labels
    const allAvgs = details.filter(d => d.avg != null).map(d => d.avg);
    const maxAvg = allAvgs.length ? Math.max(...allAvgs) : null;
    const minAvg = allAvgs.length ? Math.min(...allAvgs) : null;

    let html = `
    <div class="section-header">
        <h2><i class="fas fa-graduation-cap"></i> Kurse Q1–Q4</h2>
        <div class="section-header-actions">
            <span class="abi-block-pts-badge">${calc.block1?.points || 0} / ${calc.block1?.max || 600}</span>
            <button id="abi-add-subject-btn" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Fach</button>
        </div>
    </div>
    <div class="abi-cards-grid">`;

    for (const d of details) {
        const activeTab = _qTab[d.id] || defaultTab;
        const q = d.quarters?.[activeTab] || {};
        const active = q.active !== false;
        const grade = active ? q.grade : null;
        const kl = active ? q.klausur : null;
        const at = active ? q.at : null;

        // Grade color
        const gradeColor = grade != null
            ? (grade >= 13 ? '#00b894' : grade < 5 ? '#ff7675' : 'var(--text-primary)')
            : 'var(--text-muted)';

        // Trend icon
        const trendIcon = d.trend === 'up'
            ? '<i class="fas fa-arrow-trend-up sc-trend-up"></i>'
            : d.trend === 'down' ? '<i class="fas fa-arrow-trend-down sc-trend-dn"></i>' : '';

        // Strategic coaching labels
        const isStrongest = d.avg != null && d.avg === maxAvg && maxAvg !== minAvg;
        const isWeakest = d.avg != null && d.avg === minAvg && maxAvg !== minAvg;
        const isLK = d.course_type === 'LK';

        // Impact per point: LK contributes more
        const impactPpt = isLK ? 0.07 : 0.04;
        const hasOpenSlots = ['q1', 'q2', 'q3', 'q4'].some(qi => {
            const qd = d.quarters?.[qi] || {};
            return qd.active !== false && qd.grade == null;
        });

        // Coaching insight badges
        let coachBadges = '';
        if (isStrongest) coachBadges += `<span class="sc-coach-badge sc-coach-strong"><i class="fas fa-trophy"></i> Stärkstes Fach</span>`;
        if (isWeakest && d.avg != null) coachBadges += `<span class="sc-coach-badge sc-coach-weak"><i class="fas fa-arrow-up"></i> Größtes Potential</span>`;
        if (isLK) coachBadges += `<span class="sc-coach-badge sc-coach-lk"><i class="fas fa-bolt"></i> Hoher Einfluss (LK)</span>`;

        // Per-point grade improvement info
        const influenceNote = d.avg != null && hasOpenSlots
            ? `<div class="sc-influence"><i class="fas fa-lightbulb"></i> +1 Punkt hier → Endnote um ~${impactPpt.toFixed(2)} besser</div>`
            : '';

        // Tab pills
        const tabPills = ['q1', 'q2', 'q3', 'q4'].map(qi => {
            const qdata = d.quarters?.[qi] || {};
            const qActive = qdata.active !== false;
            const hasGrade = qActive && qdata.grade != null;
            return `<button class="sc-tab-pill${qi === activeTab ? ' sc-tab-active' : ''}${!qActive ? ' sc-tab-inactive' : ''}"
                data-id="${d.id}" data-qi="${qi}">
                ${qi.toUpperCase()}${hasGrade ? '<span class="sc-tab-dot"></span>' : ''}
            </button>`;
        }).join('');

        // Grade display
        const gradeDisplay = grade != null
            ? `<div class="sc-grade-value" style="color:${gradeColor}">${grade % 1 === 0 ? grade : grade.toFixed(1)}</div>
               <div class="sc-grade-label">Punkte · ${activeTab.toUpperCase()}</div>`
            : `<div class="sc-grade-ghost"><i class="fas fa-plus"></i></div><div class="sc-grade-label sc-grade-label-empty">Note eintragen</div>`;

        // KL / AT buttons
        const klHasVal = kl != null, atHasVal = at != null;
        const klBtn = !active ? '' : `
        <button class="sc-part-btn abi-grade-btn abi-gp-klausur${!klHasVal ? ' sc-part-btn-empty' : ''}" data-id="${d.id}"
            data-field="${activeTab}_klausur" data-label="${escapeHtml(d.subject_name)} · ${activeTab.toUpperCase()} – Klausur"
            data-current="${klHasVal ? kl : ''}">
            <span class="sc-part-name">KL</span>
            <span class="sc-part-pts${!klHasVal ? ' sc-part-empty' : ''}">${klHasVal ? kl : '<i class="fas fa-plus sc-part-add-icon"></i>'}</span>
            <span class="sc-part-weight">${isLK ? '50%' : '⅓'}</span>
        </button>`;

        const atBtn = !active ? '' : `
        <button class="sc-part-btn abi-grade-btn abi-gp-at${!atHasVal ? ' sc-part-btn-empty' : ''}" data-id="${d.id}"
            data-field="${activeTab}_at" data-label="${escapeHtml(d.subject_name)} · ${activeTab.toUpperCase()} – AT/Mdl."
            data-current="${atHasVal ? at : ''}">
            <span class="sc-part-name">AT</span>
            <span class="sc-part-pts${!atHasVal ? ' sc-part-empty' : ''}">${atHasVal ? at : '<i class="fas fa-plus sc-part-add-icon"></i>'}</span>
            <span class="sc-part-weight">${isLK ? '50%' : '⅔'}</span>
        </button>`;

        const pausedBanner = !active ? `
        <div class="sc-paused">
            <i class="fas fa-eye-slash"></i> Halbjahr abgewählt
            <button class="btn btn-ghost btn-xs sc-unpause" data-id="${d.id}" data-qi="${activeTab}" data-val="1">Aktivieren</button>
        </div>` : '';

        html += `
        <div class="abi-subject-card" data-id="${d.id}" data-course-type="${d.course_type}">
            <div class="sc-header">
                <span class="abi-course-badge abi-badge-${d.course_type}">${d.course_type}</span>
                <span class="sc-name">${escapeHtml(d.subject_name)}</span>
                <span class="sc-trend">${trendIcon}${sparkline(d.sparkData, 44, 14)}</span>
                <div class="sc-menu-wrap">
                    <button class="sc-menu-btn icon-btn sc-menu-trigger" data-id="${d.id}" title="Optionen"><i class="fas fa-ellipsis-vertical"></i></button>
                    <div class="sc-dropdown hidden" id="sc-menu-${d.id}">
                        <button class="sc-dd-item sc-action-target" data-id="${d.id}" data-current="${d.target_points || ''}">
                            <i class="fas fa-bullseye"></i> Ziel setzen
                        </button>
                        <button class="sc-dd-item sc-action-pause" data-id="${d.id}" data-qi="${activeTab}" data-val="${active ? 0 : 1}">
                            <i class="fas ${active ? 'fa-eye-slash' : 'fa-eye'}"></i> ${active ? 'Pausieren' : 'Aktivieren'}
                        </button>
                        <div class="sc-dd-divider"></div>
                        <button class="sc-dd-item sc-dd-danger sc-action-delete" data-id="${d.id}">
                            <i class="fas fa-trash"></i> Fach löschen
                        </button>
                    </div>
                </div>
            </div>
            ${coachBadges ? `<div class="sc-coach-badges">${coachBadges}</div>` : ''}
            <div class="sc-tabs">${tabPills}</div>
            <div class="sc-grade-hero">${gradeDisplay}</div>
            ${pausedBanner}
            <div class="sc-parts${!active ? ' sc-parts-hidden' : ''}">${klBtn}${atBtn}</div>
            ${influenceNote}
        </div>`;
    }

    html += '</div>';
    sec.innerHTML = html;

    // Events
    sec.querySelector('#abi-add-subject-btn')?.addEventListener('click', e => { e.stopPropagation(); openAbiAddSubjectModal(); });

    sec.querySelectorAll('.sc-tab-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            _qTab[btn.dataset.id] = btn.dataset.qi;
            renderSubjectCards(abiData.calculation.subjectDetails, abiData.calculation, abiData.settings);
        });
    });

    sec.querySelectorAll('.abi-grade-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id, field = btn.dataset.field, label = btn.dataset.label;
            const cur = btn.dataset.current !== '' ? parseInt(btn.dataset.current) : null;
            openGradePad(label, field.includes('klausur') ? 'Klausurnote (0–15)' : 'Allgemeiner Teil / Mündlich (0–15)', cur, async val => {
                try { await abiApi('PATCH', `/subjects/${id}`, { [field]: val }); await loadAbiData(); }
                catch (e) { showAbiToast('❌ ' + e.message, true); }
            });
        });
    });

    sec.querySelectorAll('.sc-menu-trigger').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            const id = btn.dataset.id;
            sec.querySelectorAll('.sc-dropdown').forEach(d => { if (d.id !== `sc-menu-${id}`) d.classList.add('hidden'); });
            document.getElementById(`sc-menu-${id}`)?.classList.toggle('hidden');
        });
    });
    document.addEventListener('click', () => sec.querySelectorAll('.sc-dropdown').forEach(d => d.classList.add('hidden')), { once: false });

    sec.querySelectorAll('.sc-action-target').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById(`sc-menu-${btn.dataset.id}`)?.classList.add('hidden');
            const cur = btn.dataset.current !== '' ? parseInt(btn.dataset.current) : null;
            const name = btn.closest('.abi-subject-card')?.querySelector('.sc-name')?.textContent || '';
            openGradePad(`Ziel setzen: ${name}`, 'Gewünschte Halbjahresnote (0–15)', cur, async val => {
                try { await abiApi('PATCH', `/subjects/${btn.dataset.id}`, { target_points: val }); await loadAbiData(); }
                catch (e) { showAbiToast('❌ ' + e.message, true); }
            });
        });
    });

    sec.querySelectorAll('.sc-action-pause, .sc-unpause').forEach(btn => {
        btn.addEventListener('click', async () => {
            document.getElementById(`sc-menu-${btn.dataset.id}`)?.classList.add('hidden');
            try {
                await abiApi('PATCH', `/subjects/${btn.dataset.id}`, { [btn.dataset.qi + '_active']: parseInt(btn.dataset.val) });
                await loadAbiData();
            } catch (e) { showAbiToast('❌ ' + e.message, true); }
        });
    });

    sec.querySelectorAll('.sc-action-delete').forEach(btn => {
        btn.addEventListener('click', async () => {
            document.getElementById(`sc-menu-${btn.dataset.id}`)?.classList.add('hidden');
            if (!confirm('Fach entfernen? Alle eingetragenen Noten gehen verloren.')) return;
            try { await abiApi('DELETE', `/subjects/${btn.dataset.id}`); await loadAbiData(); }
            catch (e) { showAbiToast('❌ ' + e.message, true); }
        });
    });
}

/* ═══════════════════════════════════════════════════
   BLOCK II – Prüfungen
   ═══════════════════════════════════════════════════ */
function renderBlockII(exams, c) {
    const sec = document.getElementById('abi-block2-section'); if (!sec) return;
    const examRow = num => {
        const ex = exams.find(e => e.exam_number === num);
        const pts = ex?.points != null ? ex.points : '';
        const subj = ex?.subject_name || '';
        const weighted = pts !== '' ? `<span class="abi-weighted">${parseFloat(pts) * 4}</span>` : '–';
        return `<tr data-exam="${num}">
            <td><span class="abi-exam-badge">${num <= 2 ? 'LK' : 'GK'} PF${num}</span></td>
            <td><select class="abi-exam-subject-sel abi-mini-select" data-exam="${num}">
                <option value="">– Fach –</option>
                ${BERLIN_FE.map(s => `<option value="${s}"${subj === s ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
            <td class="abi-grade-cell">
                <button class="abi-grade-btn abi-exam-pts-btn" data-exam="${num}" data-current="${pts}">
                    <span class="abi-part-val ${pts !== '' ? '' : 'abi-muted'}">${pts !== '' ? pts : '–'}</span>
                </button></td>
            <td class="abi-weighted-cell">${weighted}</td>
            <td>${ex ? `<button class="icon-btn icon-btn-danger abi-del-exam" data-id="${ex.id}"><i class="fas fa-trash"></i></button>` : ''}</td>
        </tr>`;
    };
    sec.innerHTML = `<div class="section-header"><h2><i class="fas fa-file-alt"></i> Block II – Prüfungen</h2>
        <span class="abi-block-points">${c.block2?.points || 0} / ${c.block2?.max || 300}</span></div>
        <div class="abi-table-wrap"><table class="abi-table">
        <thead><tr><th>PF</th><th>Fach</th><th>Punkte</th><th>×4</th><th></th></tr></thead>
        <tbody>${[1, 2, 3, 4, 5].map(examRow).join('')}</tbody></table></div>
        <div class="abi-info-note"><i class="fas fa-info-circle"></i> PF1+PF2 = Leistungskurse · Jede Prüfung ×4 · max. 300 Pkt.</div>`;

    const saveExam = async num => {
        const tr = sec.querySelector(`tr[data-exam="${num}"]`); if (!tr) return;
        const subj = tr.querySelector('.abi-exam-subject-sel')?.value;
        if (!subj) return;
        const pts = tr.querySelector('.abi-exam-pts-btn')?.dataset.current;
        try { await abiApi('POST', '/exams', { subject_name: subj, exam_number: num, points: pts !== '' ? parseFloat(pts) : null }); await loadAbiData(); }
        catch (e) { showAbiToast('❌ ' + e.message, true); }
    };
    sec.querySelectorAll('.abi-exam-subject-sel').forEach(sel => sel.addEventListener('change', () => saveExam(parseInt(sel.dataset.exam))));
    sec.querySelectorAll('.abi-exam-pts-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const num = parseInt(btn.dataset.exam);
            const cur = btn.dataset.current !== '' ? parseInt(btn.dataset.current) : null;
            openGradePad(`Prüfung PF${num}`, `Abiturprüfung (0–15 Punkte, ×4 gewichtet)`, cur, async val => {
                btn.dataset.current = val; btn.querySelector('.abi-part-val').textContent = val;
                btn.querySelector('.abi-part-val').classList.remove('abi-muted');
                await saveExam(num);
            });
        });
    });
    sec.querySelectorAll('.abi-del-exam').forEach(btn => btn.addEventListener('click', async () => {
        try { await abiApi('DELETE', `/exams/${btn.dataset.id}`); await loadAbiData(); } catch (e) { showAbiToast('❌ ' + e.message, true); }
    }));
}

/* ═══════════════════════════════════════════════════
   ANALYSE – Stärken, Schwächen, Coaching
   ═══════════════════════════════════════════════════ */
function renderAnalysis(c) {
    const sec = document.getElementById('abi-insights-section'); if (!sec) return;
    const details = c.subjectDetails || [];
    if (!details.length) { sec.innerHTML = ''; return; }

    const withGrades = details.filter(d => d.avg != null);
    if (!withGrades.length) { sec.innerHTML = ''; return; }

    // Find key insights
    const sorted = [...withGrades].sort((a, b) => b.avg - a.avg);
    const strongest = sorted[0];
    const weakest = sorted[sorted.length - 1];

    // Biggest lever: LK with lowest grade and open slots
    const openSlotDetails = details.filter(d => {
        const hasOpen = ['q1', 'q2', 'q3', 'q4'].some(qi => {
            const qd = d.quarters?.[qi] || {};
            return qd.active !== false && qd.grade == null;
        });
        return hasOpen && d.avg != null;
    });
    const biggestLever = openSlotDetails.sort((a, b) => {
        const aScore = (a.course_type === 'LK' ? 2 : 1) * (15 - a.avg);
        const bScore = (b.course_type === 'LK' ? 2 : 1) * (15 - b.avg);
        return bScore - aScore;
    })[0];

    // Improvement simulation: +2 pts in biggest lever
    let simNote = '';
    if (biggestLever && c.actualPoints) {
        const gain = biggestLever.course_type === 'LK' ? 4 : 2; // pts to total
        const newTotal = c.actualPoints + gain;
        const newGrade = ptsToGrade(newTotal);
        if (newGrade && c.currentGrade && newGrade < c.currentGrade) {
            simNote = `<div class="abi-sim-note"><i class="fas fa-wand-magic-sparkles"></i> <strong>Wenn du in ${escapeHtml(biggestLever.subject_name)} um 2 Punkte besser wirst</strong>, könnte sich dein Schnitt auf <strong>${newGrade.toFixed(1)}</strong> verbessern.</div>`;
        }
    }

    sec.innerHTML = `<div class="section-header"><h2><i class="fas fa-brain"></i> Coaching & Analyse</h2></div>
    <div class="abi-analysis-grid">
        ${strongest ? `<div class="abi-analysis-card abi-analysis-strong">
            <div class="abi-ana-icon"><i class="fas fa-trophy"></i></div>
            <div class="abi-ana-body">
                <div class="abi-ana-title">Stärkstes Fach</div>
                <div class="abi-ana-subject">${escapeHtml(strongest.subject_name)}</div>
                <div class="abi-ana-detail">Ø ${strongest.avg.toFixed(1)} Punkte · ${strongest.course_type}</div>
            </div>
        </div>` : ''}
        ${weakest && weakest !== strongest ? `<div class="abi-analysis-card abi-analysis-weak">
            <div class="abi-ana-icon"><i class="fas fa-arrow-up-right-dots"></i></div>
            <div class="abi-ana-body">
                <div class="abi-ana-title">Schwächstes Fach</div>
                <div class="abi-ana-subject">${escapeHtml(weakest.subject_name)}</div>
                <div class="abi-ana-detail">Ø ${weakest.avg.toFixed(1)} Punkte · ${weakest.course_type}</div>
            </div>
        </div>` : ''}
        ${biggestLever ? `<div class="abi-analysis-card abi-analysis-lever">
            <div class="abi-ana-icon"><i class="fas fa-rocket"></i></div>
            <div class="abi-ana-body">
                <div class="abi-ana-title">Größter Hebel für Notenverbesserung</div>
                <div class="abi-ana-subject">${escapeHtml(biggestLever.subject_name)}</div>
                <div class="abi-ana-detail">${biggestLever.course_type === 'LK' ? 'Leistungskurs – hoher Einfluss' : 'Grundkurs'} · Ø ${biggestLever.avg.toFixed(1)} aktuell</div>
            </div>
        </div>` : ''}
    </div>
    ${simNote}`;
}

/* ═══════════════════════════════════════════════════
   ZIELDURCHSCHNITT – Strategie-Tool
   ═══════════════════════════════════════════════════ */
function renderTarget(s, c) {
    const sec = document.getElementById('abi-target-section'); if (!sec) return;
    const ta = c.targetAnalysis;
    let body = '';

    if (!ta) {
        body = `<div class="abi-target-empty"><i class="fas fa-bullseye"></i>
            <p>Gib deinen Ziel-Durchschnitt ein – ich zeige dir genau, was du dafür brauchst.</p></div>`;
    } else if (!ta.reachable) {
        body = `<div class="abi-target-result abi-target-impossible">
            <div class="abi-target-icon"><i class="fas fa-times-circle"></i></div>
            <div class="abi-target-content">
                <strong>Ziel ${ta.targetGrade.toFixed(1)} leider nicht mehr erreichbar</strong>
                <p>Dein Best Case liegt bei <strong>${c.bestCaseGrade != null ? c.bestCaseGrade.toFixed(1) : '–'}</strong> (${c.total?.bestCase || 0} Pkt.).</p>
                <p class="abi-target-hint">Setze ein realistischeres Ziel und plane von dort.</p>
            </div>
        </div>`;
    } else {
        const pct = ta.neededPoints > 0 ? Math.min(100, Math.round(ta.currentPoints / ta.neededPoints * 100)) : 100;
        const missing = ta.missingPoints || 0;
        const missingExams = ta.missingExams || 0;
        const avgNeeded = ta.avgExamNeeded;

        // Concrete action items
        let actions = '';
        if (missing > 0) {
            actions += `<div class="abi-target-action"><i class="fas fa-arrow-right"></i> Dir fehlen noch <strong>${missing} Punkte</strong> zum Ziel.</div>`;
            if (avgNeeded != null && missingExams > 0) {
                actions += `<div class="abi-target-action"><i class="fas fa-file-alt"></i> In deinen ${missingExams} offenen Prüfungen brauchst du durchschnittlich mind. <strong>${avgNeeded} Punkte</strong>.</div>`;
            }
            // Subject-specific tip
            const details = c.subjectDetails || [];
            const openLK = details.find(d => d.course_type === 'LK' && ['q1', 'q2', 'q3', 'q4'].some(qi => (d.quarters?.[qi]?.active !== false && d.quarters?.[qi]?.grade == null)));
            if (openLK) {
                const ptsNeededPerSem = Math.ceil(missing / 4);
                actions += `<div class="abi-target-action"><i class="fas fa-lightbulb"></i> Oder: +${ptsNeededPerSem} Punkte in deinen offenen Halbjahren, z.B. in <strong>${escapeHtml(openLK.subject_name)}</strong>.</div>`;
            }
        } else {
            actions = `<div class="abi-target-action abi-action-done"><i class="fas fa-check-circle"></i> Du hast dein Ziel bereits erreicht! Weiter so!</div>`;
        }

        body = `<div class="abi-target-result abi-target-ok">
            <div class="abi-target-icon abi-target-ok-icon"><i class="fas fa-check-circle"></i></div>
            <div class="abi-target-content">
                <strong>Ziel ${ta.targetGrade.toFixed(1)} ist erreichbar! 🎯</strong>
                <p>Du hast aktuell ${ta.currentPoints} von ${ta.neededPoints} benötigten Punkten.</p>
                <div class="abi-target-progress-wrap">
                    <div class="abi-target-progress-bar">
                        <div class="abi-target-progress-fill" style="width:${pct}%"></div>
                    </div>
                    <span class="abi-target-pct">${pct}%</span>
                </div>
                <div class="abi-target-actions">${actions}</div>
            </div>
        </div>`;
    }

    sec.innerHTML = `<div class="section-header"><h2><i class="fas fa-bullseye"></i> Ziel-Durchschnitt</h2></div>
        <div class="abi-target-input-row"><label>Mein Ziel:</label>
            <input type="number" id="abi-tgt-in" class="abi-target-input" min="1.0" max="4.0" step="0.1" placeholder="z.B. 1.7" value="${s.target_grade || ''}">
            <button id="abi-tgt-save" class="btn btn-primary btn-sm"><i class="fas fa-check"></i> Berechnen</button>
            ${s.target_grade ? `<button id="abi-tgt-clear" class="btn btn-ghost btn-sm"><i class="fas fa-xmark"></i></button>` : ''}</div>
        ${body}`;

    document.getElementById('abi-tgt-save')?.addEventListener('click', async () => {
        const v = parseFloat(document.getElementById('abi-tgt-in').value);
        if (isNaN(v) || v < 1 || v > 4) { showAbiToast('⚠ Bitte eine Note zwischen 1,0 und 4,0 eingeben', true); return; }
        await abiApi('PATCH', '/settings', { target_grade: v }); await loadAbiData();
    });
    document.getElementById('abi-tgt-clear')?.addEventListener('click', async () => {
        await abiApi('PATCH', '/settings', { target_grade: null }); await loadAbiData();
    });
}

/* ═══════════════════════════════════════════════════
   PROGNOSE-KORRIDOR – visuell & klar
   ═══════════════════════════════════════════════════ */
function renderPrognose(c) {
    const sec = document.getElementById('abi-motivation-section'); if (!sec) return;
    if (!c.hasAnySubject) { sec.classList.add('hidden'); return; }
    sec.classList.remove('hidden');

    const pg = c.currentGrade, bg = c.bestCaseGrade, wg = c.worstCaseGrade;
    const ap = c.actualPoints || 0;
    const b1 = c.block1 || {}, b2 = c.block2 || {};

    // Visual corridor: map grades 1.0 – 4.0 to 0–100%
    const gradeToPos = g => g != null ? Math.min(100, Math.max(0, Math.round((g - 1.0) / 3.0 * 100))) : null;
    const pgPos = gradeToPos(pg), bgPos = gradeToPos(bg), wgPos = gradeToPos(wg);

    const corridorHtml = (c.hasAnyGrade && c.hasOpenSlots) ? `
    <div class="abi-corridor-wrap">
        <div class="abi-corridor-labels">
            <span>1.0</span><span>2.0</span><span>3.0</span><span>4.0</span>
        </div>
        <div class="abi-corridor-track">
            ${bgPos != null && wgPos != null ? `<div class="abi-corridor-range" style="left:${bgPos}%;right:${100 - wgPos}%"></div>` : ''}
            ${pgPos != null ? `<div class="abi-corridor-marker" style="left:${pgPos}%"><div class="abi-corridor-tooltip">Prognose: ${pg.toFixed(1)}</div></div>` : ''}
        </div>
        <div class="abi-corridor-legend">
            <span class="abi-legend-best"><i class="fas fa-circle"></i> Best Case: ${bg != null ? bg.toFixed(1) : '–'}</span>
            <span class="abi-legend-cur"><i class="fas fa-circle"></i> Prognose: ${pg != null ? pg.toFixed(1) : '–'}</span>
            <span class="abi-legend-worst"><i class="fas fa-circle"></i> Worst Case: ${wg != null ? wg.toFixed(1) : 'n.b.'}</span>
        </div>
        <div class="abi-corridor-explain">
            ${pg != null ? `<i class="fas fa-info-circle"></i> Wenn du deine aktuelle Leistung hältst, landest du bei <strong>${pg.toFixed(1)}</strong>. Dein Spielraum reicht von ${bg != null ? bg.toFixed(1) : '–'} bis ${wg != null ? wg.toFixed(1) : 'n.b.'}.` : ''}
        </div>
    </div>` : (c.hasAnyGrade ? `<div class="abi-corridor-done"><i class="fas fa-flag-checkered"></i> Alle Noten eingetragen. Deine Endnote: <strong>${pg != null ? pg.toFixed(1) : '–'}</strong></div>` : '<p class="abi-corridor-empty">Trage Noten ein, um deinen Prognose-Korridor zu sehen.</p>');

    sec.innerHTML = `<div class="section-header"><h2><i class="fas fa-chart-area"></i> Prognose-Korridor</h2></div>
    ${corridorHtml}
    <div class="abi-motivation-grid">
        <div class="abi-motivation-card">
            <div class="abi-motivation-icon"><i class="fas fa-layer-group"></i></div>
            <div class="abi-motivation-content">
                <strong>Block I</strong>
                <p>${b1.points || 0} / 600 Punkte (${b1.pct || 0}%)</p>
            </div>
        </div>
        <div class="abi-motivation-card">
            <div class="abi-motivation-icon"><i class="fas fa-file-alt"></i></div>
            <div class="abi-motivation-content">
                <strong>Block II</strong>
                <p>${b2.points || 0} / 300 Punkte · ${b2.filledExams || 0}/5 Prüfungen</p>
            </div>
        </div>
        <div class="abi-motivation-card">
            <div class="abi-motivation-icon"><i class="fas fa-star"></i></div>
            <div class="abi-motivation-content">
                <strong>Gesamt</strong>
                <p>${ap} / 900 Punkte (${Math.round(ap / 9)}%)</p>
            </div>
        </div>
    </div>`;
}

/* ═══════════════════════════════════════════════════
   ADD SUBJECT MODAL
   ═══════════════════════════════════════════════════ */
function openAbiAddSubjectModal() {
    const m = document.getElementById('abi-add-subject-modal'); if (!m) return;
    const used = (abiData?.subjects || []).map(s => s.subject_name);
    const avail = BERLIN_FE.filter(s => !used.includes(s));
    const lkN = (abiData?.subjects || []).filter(s => s.course_type === 'LK').length;
    const sel = document.getElementById('abi-new-subject-name');
    if (sel) sel.innerHTML = `<option value="">– Fach –</option>` + avail.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    m.querySelectorAll('input[name="abi-course-type"]').forEach(r => {
        const dis = r.value === 'LK' && lkN >= 2; r.disabled = dis; r.checked = r.value === 'GK';
        const l = r.closest('label'); if (l) l.classList.toggle('abi-disabled', dis);
    });
    m.classList.remove('hidden'); sel?.focus();
}
function closeAbiAddSubjectModal() { document.getElementById('abi-add-subject-modal')?.classList.add('hidden'); }

// ─── Toast ───
function showAbiToast(msg, err = false) { let t = document.getElementById('abi-toast'); if (!t) { t = document.createElement('div'); t.id = 'abi-toast'; t.className = 'abi-toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.toggle('abi-toast-error', err); t.classList.remove('hidden'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('hidden'), 3500); }

// ─── INIT ───
function initAbiOrganiser() {
    document.getElementById('abi-add-subject-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const name = document.getElementById('abi-new-subject-name').value;
        const type = document.querySelector('input[name="abi-course-type"]:checked')?.value || 'GK';
        if (!name) { showAbiToast('⚠ Fach wählen', true); return; }
        try { await abiApi('POST', '/subjects', { subject_name: name, course_type: type }); closeAbiAddSubjectModal(); await loadAbiData(); showAbiToast('✅ ' + name + ' hinzugefügt!'); }
        catch (e) { showAbiToast('❌ ' + e.message, true); }
    });
    document.getElementById('abi-modal-close-btn')?.addEventListener('click', closeAbiAddSubjectModal);
    document.getElementById('abi-add-subject-modal')?.addEventListener('click', e => { if (e.target.id === 'abi-add-subject-modal') closeAbiAddSubjectModal(); });
    document.getElementById('grade-pad-close')?.addEventListener('click', closeGradePad);
    document.getElementById('grade-pad-overlay')?.addEventListener('click', e => { if (e.target.id === 'grade-pad-overlay') closeGradePad(); });
    document.getElementById('grade-pad-clear')?.addEventListener('click', () => { _gradePadCb?.(null); closeGradePad(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeGradePad(); closeAbiAddSubjectModal(); } });
    document.getElementById('abi-refresh-btn')?.addEventListener('click', loadAbiData);
}

function showAbiOrganiser() {
    $$('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('abi-view')?.classList.add('active');
    document.getElementById('back-btn')?.classList.remove('hidden');
    if (!abiData) loadAbiData(); else renderAbiView();
}
