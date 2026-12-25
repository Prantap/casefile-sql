(function () {
  const { RANKS, CONCEPTS, TIERS } = window.CASEFILE_CURRICULUM;
  const MCQ_PACKS = [
    ...((window.CASEFILE_MCQS && window.CASEFILE_MCQS.MCQ_PACKS) || []),
    ...((window.CASEFILE_MORE_MCQS && window.CASEFILE_MORE_MCQS.MORE_MCQ_PACKS) || []),
  ];
  const TOTAL_MCQS = MCQ_PACKS.reduce((a, p) => a + p.questions.length, 0);
  const ALL_CASES = [
    ...window.CASEFILE_BASIC,
    ...window.CASEFILE_MEDIUM,
    ...window.CASEFILE_ADVANCED,
  ];
  const CONCEPT_MAP = Object.fromEntries(CONCEPTS.map(c => [c.id, c]));
  const LEGACY_STORAGE_KEY = 'casefile_sql_state_v1';
  const PROFILES_KEY = 'casefile_sql_profiles_v1';
  const JOURNAL_DATA = window.CASEFILE_JOURNAL || { JOURNAL_SCHEMA_SQL: '', JOURNAL_SEED_SQL: '', ARTICLES: [] };
  const I18N_MAP = (window.CASEFILE_I18N && window.CASEFILE_I18N.TRANSLATIONS) || {};

  const SQL_KEYWORDS = new Set([
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'ON',
    'JOIN', 'INNER', 'LEFT', 'RIGHT', 'OUTER', 'FULL', 'CROSS', 'GROUP', 'BY',
    'HAVING', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'DISTINCT', 'UNION',
    'ALL', 'INTERSECT', 'EXCEPT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'LIKE',
    'BETWEEN', 'EXISTS', 'WITH', 'RECURSIVE', 'OVER', 'PARTITION', 'ROWS', 'RANGE',
    'UNBOUNDED', 'PRECEDING', 'FOLLOWING', 'CURRENT', 'ROW', 'PRAGMA', 'EXPLAIN',
    'QUERY', 'PLAN', 'CREATE', 'TABLE', 'INSERT', 'INTO', 'VALUES', 'GLOB', 'CAST',
  ]);

  const SQL_FUNCTIONS = new Set([
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'COALESCE', 'NULLIF', 'IFNULL',
    'LOWER', 'UPPER', 'SUBSTR', 'SUBSTRING', 'TRIM', 'LENGTH', 'REPLACE',
    'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'NTILE', 'LAG', 'LEAD', 'FIRST_VALUE',
    'LAST_VALUE', 'JULIANDAY', 'STRFTIME', 'DATE', 'GROUP_CONCAT', 'ABS',
  ]);

  function defaultState() {
    return {
      theme: 'auto',
      lang: 'en',
      haystack: false,
      xp: 0,
      solvedCases: {},
      passedCheckpoints: {},
      practicedConcepts: {},
      masteredConcepts: {},
      notes: {},
      evidence: {},
      history: {},
      mcqAnswers: {},
      mcqAwarded: {},
      mode: 'guided',
      streak: 0,
      lastActiveDate: '',
      dailySolvedDate: '',
    };
  }

  function loadProfiles() {
    try {
      const raw = localStorage.getItem(PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.profiles && Object.keys(parsed.profiles).length) return parsed;
      }
      // Seamlessly migrate legacy single-profile save if present
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      const initial = legacy ? { ...defaultState(), ...JSON.parse(legacy) } : defaultState();
      return { active: 'Default', profiles: { Default: initial } };
    } catch {
      return { active: 'Default', profiles: { Default: defaultState() } };
    }
  }

  let profileStore = loadProfiles();
  if (!profileStore.profiles[profileStore.active]) {
    profileStore.active = Object.keys(profileStore.profiles)[0] || 'Default';
    if (!profileStore.profiles[profileStore.active]) profileStore.profiles.Default = defaultState();
  }

  function loadState() {
    return { ...defaultState(), ...(profileStore.profiles[profileStore.active] || {}) };
  }

  function saveState() {
    try {
      profileStore.profiles[profileStore.active] = state;
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profileStore));
      // Mirror active profile to legacy key for backwards compatibility
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  let state = loadState();
  let activeCase = null;
  let activeDb = null;
  let activeSchema = [];
  let selectedCpId = null;
  let lastResult = null;
  let lastBannerHtml = '';
  let resPage = 1;
  let resPageSize = 25;
  let resSort = { col: null, dir: 'asc' };
  let resultsViewMode = 'table'; // 'table' | 'chart'
  let revealedHints = {}; // cpId: number (0..3)
  let primerOpen = {};    // caseId: boolean
  let tierFilter = 'all';
  let manualTier = 'all';
  let activeMcqCaseId = 'case-01';
  let mcqSubtopic = 'all';
  let mcqDifficulty = 'all';
  let mcqMissedOnly = false;
  let activeJournalId = JOURNAL_DATA.ARTICLES[0]?.id || null;
  let journalDb = null;
  let acItems = [];
  let acIdx = 0;
  let warrantMode = 'form';
  let toastTimer = null;

  // ---------- DOM refs ----------
  const $ = id => document.getElementById(id);

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInlineCode(str) {
    return esc(str)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  function getRank(xp) {
    let cur = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        cur = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100))
      : 100;
    return { cur, next, pct };
  }

  // ---------- Theme (Light / Dark / Auto) ----------
  const systemDarkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveEffectiveTheme(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    return systemDarkMq && systemDarkMq.matches ? 'dark' : 'light';
  }

  function applyTheme() {
    const pref = state.theme === 'light' || state.theme === 'dark' || state.theme === 'auto'
      ? state.theme
      : 'auto';
    state.theme = pref;
    const effective = resolveEffectiveTheme(pref);
    document.documentElement.setAttribute('data-theme', effective);
    document.querySelectorAll('[data-theme-set]').forEach(btn => {
      const active = btn.dataset.themeSet === pref;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function setTheme(pref) {
    state.theme = pref;
    applyTheme();
    saveState();
    const label = pref === 'auto'
      ? `Auto (${resolveEffectiveTheme('auto')})`
      : pref === 'light'
      ? 'Light'
      : 'Dark';
    showToast(`Theme: ${label}`);
  }

  if (systemDarkMq && typeof systemDarkMq.addEventListener === 'function') {
    systemDarkMq.addEventListener('change', () => {
      if (state.theme === 'auto') applyTheme();
    });
  }

  // ---------- Topbar & Stats ----------
  function updateProgressUI() {
    const solvedCount = Object.keys(state.solvedCases).length;
    const totalSteps = ALL_CASES.reduce((a, c) => a + c.checkpoints.length, 0);
    const stepsSolved = Object.keys(state.passedCheckpoints).length;
    const conceptsCount = Object.keys(state.masteredConcepts).length;
    const practicedOnly = Object.keys(state.practicedConcepts).length;
    const { cur, pct } = getRank(state.xp);

    $('topXp').textContent = `${state.xp} XP`;
    $('topMasteryCount').textContent = `${conceptsCount}/${CONCEPTS.length}`;
    $('hubRankBadge').textContent = cur.badge;
    $('hubRankTitle').textContent = cur.title;
    $('hubXp').textContent = state.xp;
    $('hubXpBar').style.width = `${pct}%`;
    $('hubCasesSolved').textContent = `${solvedCount}/${ALL_CASES.length}`;
    $('hubStepsSolved').textContent = `${stepsSolved}/${totalSteps}`;
    $('hubConcepts').textContent = `${Math.max(conceptsCount, practicedOnly)}/${CONCEPTS.length}`;

    const basicCount = ALL_CASES.filter(c => c.tier === 'basic').length;
    const medCount = ALL_CASES.filter(c => c.tier === 'medium').length;
    const advCount = ALL_CASES.filter(c => c.tier === 'advanced').length;
    if ($('fltAll')) $('fltAll').textContent = `All (${ALL_CASES.length})`;
    if ($('fltBasic')) $('fltBasic').innerHTML = `<span class="mcq-diff-dot easy"></span> (${basicCount})`;
    if ($('fltMedium')) $('fltMedium').innerHTML = `<span class="mcq-diff-dot medium"></span> (${medCount})`;
    if ($('fltAdvanced')) $('fltAdvanced').innerHTML = `<span class="mcq-diff-dot hard"></span> (${advCount})`;
    if ($('topMcqCount')) {
      const rightMcqs = getMcqStats().correct;
      $('topMcqCount').textContent = `${rightMcqs}/${TOTAL_MCQS}`;
    }
    if ($('hubStreak')) {
      const st = state.streak || 0;
      $('hubStreak').textContent = `${st} ${st === 1 ? 'day' : 'days'}`;
    }
    if (typeof renderDailyChallenge === 'function') renderDailyChallenge();

    const nextCase = ALL_CASES.find(c => !state.solvedCases[c.id]) || ALL_CASES[0];
    $('btnStartNext').textContent = solvedCount === 0
      ? 'Start Playing →'
      : solvedCount === ALL_CASES.length
      ? 'Play Again →'
      : 'Continue Playing →';
  }

  function getMcqStats(pack = null) {
    const packs = pack ? [pack] : MCQ_PACKS;
    let total = 0;
    let attempted = 0;
    let correct = 0;
    for (const p of packs) {
      for (const q of p.questions) {
        total++;
        const ans = state.mcqAnswers[q.id];
        if (ans !== undefined) {
          attempted++;
          if (ans === q.answerIndex) correct++;
        }
      }
    }
    return { total, attempted, correct, acc: attempted ? Math.round((correct / attempted) * 100) : null };
  }

  // ---------- Case Board Hub ----------
  function renderCaseBoard() {
    const container = $('caseBoardContainer');
    const tiersToShow = tierFilter === 'all' ? ['basic', 'medium', 'advanced'] : [tierFilter];

    container.innerHTML = tiersToShow
      .map(tierId => {
        const tier = TIERS[tierId];
        const cases = ALL_CASES.filter(c => c.tier === tierId);
        const cards = cases
          .map(c => {
            const solved = !!state.solvedCases[c.id];
            const passedSteps = c.checkpoints.filter(cp => state.passedCheckpoints[cp.id]).length;
            const pack = MCQ_PACKS.find(p => p.caseId === c.id);
            const mcqMini = pack
              ? (() => {
                  const st = getMcqStats(pack);
                  return `<span class="chip" style="color:var(--accent);border-color:var(--accent);">${st.correct}/${st.total} MCQs</span>`;
                })()
              : '';
            const pips = [1, 2, 3, 4, 5]
              .map(n => `<span class="pip ${n <= Math.round(c.difficulty) ? 'on' : ''}"></span>`)
              .join('');
            const chips = c.concepts
              .slice(0, 4)
              .map(id => {
                const nm = CONCEPT_MAP[id] ? CONCEPT_MAP[id].name.split(' ')[0] : id;
                const hit = state.masteredConcepts[id];
                return `<span class="chip ${hit ? 'is-hit' : ''}">${esc(nm)}</span>`;
              })
              .join('');
            return `
              <button type="button" class="case-card ${solved ? 'is-solved' : ''}" data-open-case="${esc(c.id)}">
                <div>
                  <div class="case-card-top">
                    <span class="case-code">${esc(c.code)} · ${esc(c.year)}</span>
                    ${solved ? `<span class="solved-stamp">Closed</span>` : `<span class="tier-tag ${esc(c.tier)}">${esc(tier.shortLabel)}</span>`}
                  </div>
                  <h3>${esc(c.title)}</h3>
                  <div class="case-card-meta">${esc(c.location)} · ~${c.estMinutes} min · ${passedSteps}/${c.checkpoints.length} steps</div>
                  <p class="case-card-desc">${esc(c.tagline)}</p>
                  <div class="concept-row">${chips}</div>
                </div>
                <div class="case-card-foot">
                  <span class="diff-pips" title="Difficulty ${c.difficulty}/5">${pips}</span>
                  <span style="display:inline-flex;align-items:center;gap:6px;">${mcqMini}<span class="xp-mini">+${c.xp} XP</span></span>
                </div>
              </button>`;
          })
          .join('');
        const tierArt = tierId === 'basic'
          ? 'assets/tier-basic.jpg'
          : tierId === 'medium'
          ? 'assets/tier-medium.jpg'
          : 'assets/tier-advanced.jpg';
        return `
          <section class="tier-block">
            <div class="tier-banner">
              <img src="${tierArt}" alt="" aria-hidden="true" />
              <div>
                <h2>${esc(tier.label)}</h2>
                <p>${esc(tier.description)}</p>
              </div>
            </div>
            <div class="case-grid">${cards}</div>
          </section>`;
      })
      .join('');

    container.querySelectorAll('[data-open-case]').forEach(btn => {
      btn.addEventListener('click', () => openCase(btn.dataset.openCase));
    });
  }

  function t(key, fallback) {
    const dict = I18N_MAP[state.lang] || I18N_MAP.en || {};
    return dict[key] || fallback || key;
  }

  function applyI18n() {
    const dict = I18N_MAP[state.lang] || I18N_MAP.en;
    if (!dict) return;
    if ($('langSelect')) $('langSelect').value = state.lang || 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (dict[k]) el.textContent = dict[k];
    });
    if ($('heroTitleHtml') && dict.heroTitle) $('heroTitleHtml').innerHTML = dict.heroTitle;
    if ($('heroLeadText') && dict.heroLead) $('heroLeadText').textContent = dict.heroLead;
    if ($('hubProfileLabel')) $('hubProfileLabel').textContent = `Active Profile · ${profileStore.active}`;
    if ($('btnToggleHaystack')) {
      $('btnToggleHaystack').textContent = state.haystack ? t('haystackOn', 'Haystack Scale') : t('haystackOff', 'Standard DB');
      $('btnToggleHaystack').classList.toggle('is-haystack', !!state.haystack);
    }
  }

  function showHub() {
    $('viewHub').classList.add('is-active');
    $('viewWorkspace').classList.remove('is-active');
    if ($('viewMcq')) $('viewMcq').classList.remove('is-active');
    if ($('viewJournal')) $('viewJournal').classList.remove('is-active');
    if ($('viewPlayground')) $('viewPlayground').classList.remove('is-active');
    $('topbarCrumb').style.display = 'none';
    applyI18n();
    updateProgressUI();
    renderCaseBoard();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function showMcqArena(caseId = activeMcqCaseId) {
    if (MCQ_PACKS.some(p => p.caseId === caseId)) activeMcqCaseId = caseId;
    mcqSubtopic = 'all';
    mcqDifficulty = 'all';
    mcqMissedOnly = false;
    $('viewHub').classList.remove('is-active');
    $('viewWorkspace').classList.remove('is-active');
    if ($('viewJournal')) $('viewJournal').classList.remove('is-active');
    if ($('viewPlayground')) $('viewPlayground').classList.remove('is-active');
    $('viewMcq').classList.add('is-active');
    $('topbarCrumb').style.display = 'flex';
    $('crumbText').innerHTML = `Quiz Arena <strong>${TOTAL_MCQS} SQL MCQs</strong>`;
    renderMcqArena();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function showJournal(articleId = activeJournalId) {
    if (articleId && JOURNAL_DATA.ARTICLES.some(a => a.id === articleId)) activeJournalId = articleId;
    $('viewHub').classList.remove('is-active');
    $('viewWorkspace').classList.remove('is-active');
    if ($('viewMcq')) $('viewMcq').classList.remove('is-active');
    if ($('viewPlayground')) $('viewPlayground').classList.remove('is-active');
    $('viewJournal').classList.add('is-active');
    $('topbarCrumb').style.display = 'flex';
    $('crumbText').innerHTML = `Journal <strong>Visual SQL Guides</strong>`;

    if (!journalDb) {
      const SQL = await window.CASEFILE_ENGINE.getSqlRuntime();
      journalDb = new SQL.Database();
      journalDb.run(JOURNAL_DATA.JOURNAL_SCHEMA_SQL);
      journalDb.run(JOURNAL_DATA.JOURNAL_SEED_SQL);
    }
    renderJournal();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function loadActiveCaseDb(c) {
    if (activeDb) {
      activeDb.close();
      activeDb = null;
    }
    activeDb = await window.CASEFILE_ENGINE.createCaseDatabase(c);
    if (state.haystack && window.CASEFILE_HAYSTACK) {
      const extraSql = window.CASEFILE_HAYSTACK.getHaystackSql(c.id);
      if (extraSql) activeDb.run(extraSql);
    }
    activeSchema = window.CASEFILE_ENGINE.getSchemaInfo(activeDb);
    renderSchemaAndErd();
    const totalRows = activeSchema.reduce((sum, tbl) => sum + tbl.rowCount, 0);
    $('resultsMeta').textContent = `SQLite ready · ${activeSchema.length} tables (${totalRows} rows${state.haystack ? ' · Haystack' : ''})`;
  }

  // ---------- Open Investigation Workspace ----------
  async function openCase(caseId) {
    const c = ALL_CASES.find(x => x.id === caseId);
    if (!c) return;
    activeCase = c;
    lastResult = null;
    lastBannerHtml = '';
    resPage = 1;
    resSort = { col: null, dir: 'asc' };
    resultsViewMode = 'table';

    $('viewHub').classList.remove('is-active');
    if ($('viewMcq')) $('viewMcq').classList.remove('is-active');
    if ($('viewJournal')) $('viewJournal').classList.remove('is-active');
    if ($('viewPlayground')) $('viewPlayground').classList.remove('is-active');
    $('viewWorkspace').classList.add('is-active');
    $('topbarCrumb').style.display = 'flex';
    $('crumbText').innerHTML = `${esc(c.code)} <strong>${esc(c.title)}</strong>`;
    $('resultsMeta').textContent = 'Booting isolated SQLite database...';
    $('resultsTiming').textContent = '';
    if ($('resultsControls')) $('resultsControls').style.display = 'none';
    $('resultsBody').innerHTML = '<div class="empty-state">Initializing SQLite 3 case file...</div>';
    applyI18n();

    // Show MCQs tab for Basic cases that have an MCQ pack
    const pack = MCQ_PACKS.find(p => p.caseId === c.id);
    if ($('tabBtnMcqs')) {
      $('tabBtnMcqs').style.display = pack ? '' : 'none';
      if (pack) {
        const st = getMcqStats(pack);
        $('wsMcqCount').textContent = `${st.correct}/${st.total}`;
      }
    }

    // Select first unfinished checkpoint
    const nextCp = c.checkpoints.find(cp => !state.passedCheckpoints[cp.id]) || c.checkpoints[0];
    selectedCpId = nextCp.id;

    // Reset editor to starter query
    setEditorValue(c.starterQuery);
    $('detectedConcepts').innerHTML = `<span>Techniques detected:</span><span style="color:var(--text-dim);">Run a query to analyze SQL skills</span>`;
    $('caseNotes').value = state.notes[c.id] || '';
    setLeftTab('mission');
    applyModeUI();
    renderMission();
    renderEvidence();
    renderHistory();
    renderWorkspaceMcqs();

    try {
      await loadActiveCaseDb(c);
      $('resultsBody').innerHTML = `<div class="empty-state">Press <strong>Run SQL</strong> (or <code>Ctrl/⌘ + Enter</code>) to inspect the database, or click any table count in <strong>Schema &amp; ERD</strong>. Toggle <strong>Haystack Scale</strong> for hundreds of realistic noise rows!</div>`;
    } catch (err) {
      $('resultsMeta').textContent = 'Engine load failed';
      $('resultsBody').innerHTML = `<div class="banner banner-error"><strong>SQLite Error:</strong> ${esc(err.message)}</div>`;
    }
  }

  function applyModeUI() {
    $('btnModeGuided').classList.toggle('is-active', state.mode === 'guided');
    $('btnModeFree').classList.toggle('is-active', state.mode === 'free');
    $('modeHint').textContent = state.mode === 'guided'
      ? 'Step-by-step checkpoints'
      : 'Open investigation · submit warrant anytime';
    renderMission();
  }

  function setLeftTab(tab) {
    document.querySelectorAll('[data-left-tab]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.leftTab === tab);
    });
    ['mission', 'schema', 'mcqs', 'evidence', 'history'].forEach(t => {
      const panel = $('panel' + t[0].toUpperCase() + t.slice(1));
      if (panel) panel.classList.toggle('is-active', t === tab);
    });
    if (tab === 'mcqs') renderWorkspaceMcqs();
  }

  // ---------- Render Mission & Checkpoints ----------
  function renderMission() {
    if (!activeCase) return;
    const c = activeCase;
    const tier = TIERS[c.tier];
    const solved = !!state.solvedCases[c.id];
    const passedCount = c.checkpoints.filter(cp => state.passedCheckpoints[cp.id]).length;

    $('missionMeta').innerHTML = `
      <span class="tier-tag ${esc(c.tier)}">${esc(tier.shortLabel)}</span>
      <span>${esc(c.code)} · ${esc(c.location)} (${esc(c.year)})</span>
      ${solved ? '<span class="solved-stamp">Closed</span>' : ''}
    `;
    if ($('missionCover')) {
      const art = c.tier === 'basic'
        ? 'assets/tier-basic.jpg'
        : c.tier === 'medium'
        ? 'assets/tier-medium.jpg'
        : 'assets/tier-advanced.jpg';
      $('missionCover').innerHTML = `<img src="${art}" alt="" aria-hidden="true" />`;
    }
    $('missionTitle').textContent = c.title;
    $('missionBrief').innerHTML = formatInlineCode(c.briefing);

    // Visual SQL Clause Execution Order strip
    const cfEl = $('missionClauseFlow');
    if (cfEl) {
      const stdOrder = ['FROM', 'JOIN', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY', 'LIMIT'];
      const usedSet = new Set(c.clauseFlow || []);
      if (usedSet.size) {
        cfEl.innerHTML = `
          <div class="clause-strip">
            <div class="clause-strip-label">SQL Execution Order (highlighted = used in ${esc(c.code)})</div>
            <div class="clause-flow">
              ${stdOrder
                .map((cl, idx) =>
                  `<span class="clause-pill ${usedSet.has(cl) ? 'is-used' : ''}">${cl}</span>` +
                  (idx < stdOrder.length - 1 ? '<span class="clause-arrow">→</span>' : '')
                )
                .join('')}
            </div>
          </div>`;
      } else {
        cfEl.innerHTML = '';
      }
    }

    // Collapsible Concept Primer panel (open by default on Basic cases)
    const prEl = $('missionPrimer');
    if (prEl) {
      const primers = c.conceptPrimers || [];
      if (primers.length) {
        const isOpen = primerOpen[c.id] !== undefined ? primerOpen[c.id] : c.tier === 'basic';
        prEl.innerHTML = `
          <div class="primer-panel">
            <button type="button" class="primer-toggle" id="btnTogglePrimer">
              <span>Concept Primer · ${primers.length} Quick Lesson${primers.length > 1 ? 's' : ''} &amp; Live Demos</span>
              <span>${isOpen ? 'Hide ▲' : 'Show ▼'}</span>
            </button>
            ${isOpen ? `
              <div class="primer-body">
                ${primers
                  .map(
                    p => `
                    <div class="primer-card">
                      <strong class="p-title">${esc(p.title)}</strong>
                      <p>${formatInlineCode(p.analogy)}</p>
                      <div class="primer-pitfall"><b>Common Trap:</b> ${formatInlineCode(p.pitfall)}</div>
                      <button type="button" class="btn btn-sm" data-run-demo="${esc(p.demoSql)}">${esc(p.demoLabel || '▶ Run Demo')}</button>
                    </div>`
                  )
                  .join('')}
              </div>` : ''}
          </div>`;
        $('btnTogglePrimer').addEventListener('click', () => {
          primerOpen[c.id] = !isOpen;
          renderMission();
        });
        prEl.querySelectorAll('[data-run-demo]').forEach(btn => {
          btn.addEventListener('click', () => {
            setEditorValue(btn.dataset.runDemo);
            executeSql();
            showToast('Live concept demo executed!');
          });
        });
      } else {
        prEl.innerHTML = '';
      }
    }

    $('warrantProgress').textContent = solved
      ? `Case Closed · ${passedCount}/${c.checkpoints.length} checkpoints verified`
      : `${passedCount} / ${c.checkpoints.length} checkpoints verified`;

    const listEl = $('checkpointList');
    if (state.mode === 'free') {
      listEl.innerHTML = `
        <div class="banner banner-info" style="margin:0 0 12px;">
          <strong>Free-Roam Detective Mode</strong><br/>
          Explore the schema, pin evidence rows, and solve the crime using any SQL approach you like. When you know the culprit, click <strong>Submit Warrant →</strong> below.
        </div>
        <div class="schema-card">
          <div class="schema-card-head"><strong style="font-size:13px;">Concepts Featured in ${esc(c.code)}</strong></div>
          <div class="concept-row" style="margin-bottom:0;">
            ${c.concepts.map(id => `<span class="chip">${esc(CONCEPT_MAP[id]?.name || id)}</span>`).join('')}
          </div>
        </div>`;
      return;
    }

    listEl.innerHTML = c.checkpoints
      .map((cp, idx) => {
        const isPassed = !!state.passedCheckpoints[cp.id];
        const isSelected = cp.id === selectedCpId;
        const hintLevel = revealedHints[cp.id] || 0;
        const hintsHtml = (cp.hints || [])
          .slice(0, hintLevel)
          .map((h, i) => {
            const lbl = i === 0 ? 'Hint 1 · Nudge' : i === 1 ? 'Hint 2 · SQL Blueprint' : 'Hint 3 · Reference Solution';
            const content = i === 0
              ? `<div>${formatInlineCode(h)}</div>`
              : `<pre class="mono">${esc(h)}</pre>`;
            return `
              <div class="hint-box">
                <div class="hint-label">${lbl}</div>
                ${content}
                ${i === 2 ? `<button type="button" class="btn btn-sm" style="margin-top:6px;" data-load-sql="${esc(h)}">Load into Editor</button>` : ''}
              </div>`;
          })
          .join('');

        const mistakeHtml = !isPassed && cp.commonMistake
          ? `<div class="mistake-note"><strong>Watch out:</strong> ${formatInlineCode(cp.commonMistake)}</div>`
          : '';

        const proHtml = isPassed && cp.proComparison?.length
          ? cp.proComparison
              .map(pro => `
                <div class="pro-box">
                  <div class="hint-label" style="color:var(--success);">Pro Comparison · ${esc(pro.label)}</div>
                  <div>${formatInlineCode(pro.note)}</div>
                  <pre class="mono">${esc(pro.sql)}</pre>
                  <button type="button" class="btn btn-sm" data-load-sql="${esc(pro.sql)}">Try in Editor</button>
                </div>`)
              .join('')
          : '';

        return `
          <div class="cp-card ${isSelected ? 'is-selected' : ''} ${isPassed ? 'is-passed' : ''}" data-cp-card="${esc(cp.id)}">
            <div class="cp-head" data-select-cp="${esc(cp.id)}">
              <div>
                <div class="cp-num">Step ${idx + 1}</div>
                <div class="cp-title">${esc(cp.title)}</div>
              </div>
              <span class="cp-status">${isPassed ? '✓ Verified' : isSelected ? 'Active' : 'Open'}</span>
            </div>
            ${isSelected || isPassed ? `
              <div class="cp-body">
                <p class="cp-prompt">${formatInlineCode(cp.prompt)}</p>
                <div class="cp-actions">
                  ${!isPassed ? `<button type="button" class="btn btn-success btn-sm" data-check-cp="${esc(cp.id)}">✓ Verify with Current Query</button>` : ''}
                  ${!isPassed && cp.starterSkeleton ? `<button type="button" class="btn btn-sm" data-fill-skeleton="${esc(cp.starterSkeleton)}">Starter Skeleton</button>` : ''}
                  ${hintLevel < 3 ? `<button type="button" class="btn btn-sm" data-next-hint="${esc(cp.id)}">Hint (${hintLevel}/3)</button>` : ''}
                </div>
                ${mistakeHtml}
                ${hintsHtml}
                ${proHtml}
              </div>` : ''}
          </div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-select-cp]').forEach(el => {
      el.addEventListener('click', () => {
        selectedCpId = el.dataset.selectCp;
        renderMission();
      });
    });
    listEl.querySelectorAll('[data-next-hint]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.nextHint;
        revealedHints[id] = Math.min(3, (revealedHints[id] || 0) + 1);
        renderMission();
      });
    });
    listEl.querySelectorAll('[data-check-cp]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        selectedCpId = btn.dataset.checkCp;
        checkActiveCheckpoint();
      });
    });
    listEl.querySelectorAll('[data-fill-skeleton]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        setEditorValue(btn.dataset.fillSkeleton);
        $('editorTextarea').focus();
        showToast('Fill in the ___ blanks and run!');
      });
    });
    listEl.querySelectorAll('[data-load-sql]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        setEditorValue(btn.dataset.loadSql);
        executeSql();
      });
    });
  }

  // ---------- Render Schema & ERD ----------
  function renderSchemaAndErd() {
    window.CASEFILE_ERD.renderErd($('erdContainer'), activeCase, activeSchema, {
      onInsert: token => insertIntoEditor(token),
      onPreview: tableName => {
        const q = `SELECT * FROM ${tableName} LIMIT 8;`;
        setEditorValue(q);
        executeSql();
      },
    });

    $('schemaList').innerHTML = activeSchema
      .map(tbl => {
        const desc = activeCase.tablesMeta?.[tbl.name]?.desc || '';
        const cols = tbl.columns
          .map(c => `<button type="button" class="chip" style="cursor:pointer;" data-ins-col="${esc(c.name)}" title="Insert column">${c.pk ? '★ ' : c.fk ? '→ ' : ''}${esc(c.name)}</button>`)
          .join('');
        return `
          <div class="schema-card">
            <div class="schema-card-head">
              <strong class="mono" style="color:var(--accent);font-size:13px;">${esc(tbl.name)}</strong>
              <button type="button" class="btn btn-sm" data-peek-tbl="${esc(tbl.name)}">Peek ${tbl.rowCount} rows</button>
            </div>
            <p class="schema-card-desc">${esc(desc)}</p>
            <div class="schema-cols">${cols}</div>
          </div>`;
      })
      .join('');

    $('schemaList').querySelectorAll('[data-peek-tbl]').forEach(btn => {
      btn.addEventListener('click', () => {
        setEditorValue(`SELECT * FROM ${btn.dataset.peekTbl} LIMIT 10;`);
        executeSql();
      });
    });
    $('schemaList').querySelectorAll('[data-ins-col]').forEach(btn => {
      btn.addEventListener('click', () => insertIntoEditor(btn.dataset.insCol));
    });
  }

  // ---------- Evidence & History ----------
  function renderEvidence() {
    if (!activeCase) return;
    const pins = state.evidence[activeCase.id] || [];
    $('evidenceCount').textContent = pins.length;
    if (!pins.length) {
      $('evidenceList').innerHTML = '<div style="font-size:12.5px;color:var(--text-dim);padding:10px 0;">No pinned rows yet. Click <strong>Pin</strong> next to any query result row to save a clue here.</div>';
      return;
    }
    $('evidenceList').innerHTML = pins
      .map((p, idx) => `
        <div class="evidence-item">
          <pre class="mono">${esc(p.text)}</pre>
          <button type="button" class="btn btn-ghost btn-sm" data-del-pin="${idx}" title="Remove pin">✕</button>
        </div>`)
      .join('');
    $('evidenceList').querySelectorAll('[data-del-pin]').forEach(btn => {
      btn.addEventListener('click', () => {
        pins.splice(Number(btn.dataset.delPin), 1);
        saveState();
        renderEvidence();
      });
    });
  }

  function renderHistory() {
    if (!activeCase) return;
    const items = state.history[activeCase.id] || [];
    $('historyCount').textContent = items.length;
    if (!items.length) {
      $('historyList').innerHTML = '<div style="font-size:12.5px;color:var(--text-dim);padding:10px 0;">Your executed queries for this case will appear here.</div>';
      return;
    }
    $('historyList').innerHTML = items
      .map((it, idx) => `
        <button type="button" class="history-item" data-hist-idx="${idx}">
          <pre class="mono">${esc(it.sql)}</pre>
          <div class="history-meta">
            <span style="color:${it.ok ? 'var(--success)' : 'var(--danger)'};">${it.ok ? `${it.rows} row(s) · ${it.ms}ms` : 'Error'}</span>
            <span>${esc(it.ts)}</span>
          </div>
        </button>`)
      .join('');
    $('historyList').querySelectorAll('[data-hist-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = items[Number(btn.dataset.histIdx)];
        if (entry) {
          setEditorValue(entry.sql);
          showToast('Query loaded into editor');
        }
      });
    });
  }

  // ---------- SQL Syntax Highlighter Editor ----------
  function highlightSql(code) {
    // Single-pass tokenizer so HTML spans never collide
    const regex = /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    let out = '';
    let lastIdx = 0;
    let m;
    while ((m = regex.exec(code)) !== null) {
      out += esc(code.slice(lastIdx, m.index));
      const tok = m[0];
      if (tok.startsWith('--') || tok.startsWith('/*')) {
        out += `<span class="tok-cmt">${esc(tok)}</span>`;
      } else if (tok.startsWith("'")) {
        out += `<span class="tok-str">${esc(tok)}</span>`;
      } else if (/^\d/.test(tok)) {
        out += `<span class="tok-num">${esc(tok)}</span>`;
      } else {
        const up = tok.toUpperCase();
        if (SQL_FUNCTIONS.has(up)) out += `<span class="tok-fn">${esc(tok)}</span>`;
        else if (SQL_KEYWORDS.has(up)) out += `<span class="tok-kw">${esc(tok)}</span>`;
        else out += esc(tok);
      }
      lastIdx = regex.lastIndex;
    }
    out += esc(code.slice(lastIdx));
    if (code.endsWith('\n')) out += ' ';
    return out;
  }

  function syncEditorOverlay() {
    const ta = $('editorTextarea');
    const code = ta.value;
    $('editorHighlight').innerHTML = highlightSql(code);
    const lines = code.split('\n').length;
    $('editorGutter').innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br/>');
  }

  function setEditorValue(val) {
    $('editorTextarea').value = val;
    syncEditorOverlay();
  }

  function insertIntoEditor(text) {
    const ta = $('editorTextarea');
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const pad = before && !/[\s,(.\n]$/.test(before) ? ' ' : '';
    ta.value = before + pad + text + after;
    const pos = start + pad.length + text.length;
    ta.setSelectionRange(pos, pos);
    ta.focus();
    syncEditorOverlay();
    showToast(`Inserted ${text}`);
  }

  function getActiveSqlSelection() {
    const ta = $('editorTextarea');
    if (ta.selectionStart !== ta.selectionEnd) {
      return ta.value.slice(ta.selectionStart, ta.selectionEnd);
    }
    return ta.value;
  }

  // ---------- Query Execution ----------
  function executeSql() {
    if (!activeDb || !activeCase) return null;
    const sql = getActiveSqlSelection();
    const res = window.CASEFILE_ENGINE.runQuery(activeDb, sql, activeSchema);
    lastResult = res;

    // Record history
    const hist = state.history[activeCase.id] || [];
    hist.unshift({
      sql: sql.trim().slice(0, 500),
      ok: res.ok,
      rows: res.ok ? res.values.length : 0,
      ms: res.ok ? res.elapsedMs : 0,
      ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    state.history[activeCase.id] = hist.slice(0, 25);

    if (!res.ok) {
      $('resultsMeta').textContent = 'Query error';
      $('resultsTiming').textContent = '';
      $('resultsBody').innerHTML = `
        <div class="banner banner-error">
          <strong>SQLite Error:</strong> ${esc(res.error)}
          <div style="margin-top:6px;color:var(--text-muted);"><strong>Coach Tip:</strong> ${esc(res.tip)}</div>
        </div>`;
      saveState();
      renderHistory();
      return res;
    }

    // Track practiced concepts cumulatively
    res.detectedConcepts.forEach(cid => {
      state.practicedConcepts[cid] = (state.practicedConcepts[cid] || 0) + 1;
    });
    saveState();
    updateProgressUI();
    renderHistory();

    // Update detected concepts bar
    $('detectedConcepts').innerHTML = res.detectedConcepts.length
      ? `<span>Techniques detected:</span>` +
        res.detectedConcepts
          .map(cid => `<span class="chip is-hit">${esc(CONCEPT_MAP[cid]?.name || cid)}</span>`)
          .join('')
      : `<span>Techniques detected:</span><span style="color:var(--text-dim);">—</span>`;

    $('resultsMeta').textContent = `${res.values.length} row(s) returned · ${res.columns.length} column(s)`;
    $('resultsTiming').textContent = `${res.elapsedMs} ms`;
    resPage = 1;
    resSort = { col: null, dir: 'asc' };
    lastBannerHtml = '';
    renderResultTable(res, '');
    return res;
  }

  function renderResultTable(res, bannerHtml = lastBannerHtml) {
    lastResult = res;
    lastBannerHtml = bannerHtml;
    const ctrl = $('resultsControls');
    if (!res.columns.length) {
      if (ctrl) ctrl.style.display = 'none';
      $('resultsBody').innerHTML = `${bannerHtml}<div class="empty-state">Statement executed cleanly (0 result columns).</div>`;
      return;
    }

    // Copy & optionally sort rows client-side without mutating original order
    let rows = res.values.map((r, origIdx) => ({ r, origIdx }));
    if (resSort.col !== null && resSort.col >= 0 && resSort.col < res.columns.length) {
      const ci = resSort.col;
      const mult = resSort.dir === 'asc' ? 1 : -1;
      rows.sort((a, b) => {
        const av = a.r[ci];
        const bv = b.r[ci];
        if (av === null && bv === null) return 0;
        if (av === null) return -1 * mult;
        if (bv === null) return 1 * mult;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mult;
        return String(av).localeCompare(String(bv), undefined, { numeric: true }) * mult;
      });
    }

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / resPageSize));
    resPage = Math.min(Math.max(1, resPage), totalPages);
    const start = (resPage - 1) * resPageSize;
    const slice = rows.slice(start, start + resPageSize);

    if (ctrl) {
      ctrl.style.display = total > 0 ? 'inline-flex' : 'none';
      if ($('btnResViewTable')) $('btnResViewTable').classList.toggle('is-active', resultsViewMode === 'table');
      if ($('btnResViewChart')) $('btnResViewChart').classList.toggle('is-active', resultsViewMode === 'chart');
      $('pageIndicator').textContent = `${resPage}/${totalPages}`;
      $('btnPagePrev').disabled = resPage <= 1;
      $('btnPageNext').disabled = resPage >= totalPages;
    }

    if (resultsViewMode === 'chart' && window.CASEFILE_VIZ) {
      $('resultsBody').innerHTML = `${bannerHtml}<div id="vizMount"></div>`;
      window.CASEFILE_VIZ.renderResultChart($('vizMount'), res, activeCase);
      return;
    }

    const head = res.columns
      .map((c, idx) => {
        const arrow = resSort.col === idx ? (resSort.dir === 'asc' ? ' ▲' : ' ▼') : '';
        return `<th class="is-sortable" data-sort-col="${idx}" title="Click to sort">${esc(c)}${arrow}</th>`;
      })
      .join('') + `<th style="width:52px;">Clue</th>`;

    const body = slice
      .map(({ r: row, origIdx }) => {
        const tds = row
          .map(val =>
            val === null
              ? `<td><span class="null-val">NULL</span></td>`
              : `<td title="${esc(val)}">${esc(val)}</td>`
          )
          .join('');
        return `<tr>${tds}<td><button type="button" class="pin-btn" data-pin-row="${origIdx}">Pin</button></td></tr>`;
      })
      .join('');

    $('resultsBody').innerHTML = `
      ${bannerHtml}
      <div class="result-table-wrap">
        <table class="result-table">
          <thead><tr>${head}</tr></thead>
          <tbody>${body || `<tr><td colspan="${res.columns.length + 1}" class="empty-state">0 matching rows returned.</td></tr>`}</tbody>
        </table>
      </div>`;

    $('resultsBody').querySelectorAll('[data-sort-col]').forEach(th => {
      th.addEventListener('click', () => {
        const ci = Number(th.dataset.sortCol);
        if (resSort.col === ci) resSort.dir = resSort.dir === 'asc' ? 'desc' : 'asc';
        else resSort = { col: ci, dir: 'asc' };
        resPage = 1;
        renderResultTable(res, bannerHtml);
      });
    });

    $('resultsBody').querySelectorAll('[data-pin-row]').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = res.values[Number(btn.dataset.pinRow)];
        const summary = res.columns
          .map((c, i) => `${c}: ${row[i] === null ? 'NULL' : row[i]}`)
          .join('\n');
        const list = state.evidence[activeCase.id] || [];
        list.unshift({ id: Date.now(), text: summary });
        state.evidence[activeCase.id] = list.slice(0, 30);
        saveState();
        renderEvidence();
        showToast('Pinned row to Evidence locker!');
      });
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportActiveDb() {
    if (!activeDb || !activeCase) return;
    const bytes = activeDb.export();
    const suffix = state.haystack ? '-haystack' : '';
    downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), `${activeCase.code.toLowerCase()}${suffix}.db`);
    showToast(`Downloaded ${activeCase.code.toLowerCase()}${suffix}.db — open in DB Browser / DBeaver!`);
  }

  function exportResultsCsv() {
    if (!lastResult || !lastResult.columns.length) return;
    const q = v => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      lastResult.columns.map(q).join(','),
      ...lastResult.values.map(row => row.map(q).join(',')),
    ];
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `${activeCase ? activeCase.code.toLowerCase() : 'query'}-results.csv`);
    showToast('Exported CSV!');
  }

  function checkActiveCheckpoint() {
    if (!activeCase || !activeDb) return;
    const cp = activeCase.checkpoints.find(c => c.id === selectedCpId) || activeCase.checkpoints[0];
    const res = executeSql();
    if (!res || !res.ok) return;

    const verdict = window.CASEFILE_ENGINE.verifyCheckpoint(activeDb, res, cp);
    if (verdict.passed) {
      const firstTime = !state.passedCheckpoints[cp.id];
      state.passedCheckpoints[cp.id] = true;
      (cp.targetConcepts || []).forEach(cid => {
        state.masteredConcepts[cid] = true;
      });
      if (firstTime) {
        state.xp += 35;
      }
      saveState();
      updateProgressUI();

      // Advance selected checkpoint highlight cleanly
      const nextUnpassed = activeCase.checkpoints.find(c => !state.passedCheckpoints[c.id]);
      renderResultTable(
        res,
        `<div class="banner banner-success"><strong>✓ ${esc(verdict.message)}</strong>${firstTime ? ' <span class="xp-mini">+35 XP</span>' : ''}${nextUnpassed ? ` · Next up: <strong>${esc(nextUnpassed.title)}</strong>` : ' · All steps verified! Click <strong>Submit Warrant →</strong> to close the case.'}</div>`
      );
      setLeftTab('mission');
      renderMission();
    } else {
      renderResultTable(
        res,
        `<div class="banner banner-error"><strong>Not quite yet:</strong> ${esc(verdict.message)}</div>`
      );
    }
  }

  function runExplainPlan() {
    if (!activeDb) return;
    const sql = getActiveSqlSelection();
    const res = window.CASEFILE_ENGINE.runExplain(activeDb, sql);
    if (!res.ok) {
      $('resultsMeta').textContent = 'Explain error';
      $('resultsBody').innerHTML = `<div class="banner banner-error"><strong>EXPLAIN failed:</strong> ${esc(res.error)}</div>`;
      return;
    }
    $('resultsMeta').textContent = 'SQLite Query Execution Plan';
    $('resultsTiming').textContent = 'EXPLAIN';
    renderResultTable(
      res,
      `<div class="banner banner-info"><strong>Query Plan Inspector:</strong> <code>SCAN</code> reads every row in a table; <code>SEARCH ... USING INDEX</code> jumps directly via index/PK.</div>`
    );
  }

  // ---------- Warrant Modal ----------
  function setWarrantMode(mode) {
    warrantMode = mode;
    if ($('btnWarrantFormMode')) $('btnWarrantFormMode').classList.toggle('is-active', mode === 'form');
    if ($('btnWarrantSqlMode')) $('btnWarrantSqlMode').classList.toggle('is-active', mode === 'sql');
    if ($('warrantForm')) $('warrantForm').style.display = mode === 'form' ? '' : 'none';
    if ($('warrantSqlWrap')) $('warrantSqlWrap').style.display = mode === 'sql' ? '' : 'none';
  }

  function openWarrantModal() {
    if (!activeCase) return;
    const c = activeCase;
    $('warrantCaseCode').textContent = `${c.code} · ${c.location}`;
    $('warrantTitle').textContent = c.accusation.title;
    $('warrantPrompt').textContent = c.accusation.prompt;
    $('warrantFeedback').innerHTML = '';

    $('warrantForm').innerHTML =
      c.accusation.fields
        .map(
          f => `
        <div class="field-group">
          <label for="wf_${esc(f.key)}">${esc(f.label)}</label>
          <input class="text-input" id="wf_${esc(f.key)}" name="${esc(f.key)}" placeholder="${esc(f.placeholder)}" required autocomplete="off" />
        </div>`
        )
        .join('') +
      `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;">
        <button type="button" class="btn" data-close-modal="warrantBackdrop">Keep Investigating</button>
        <button type="submit" class="btn btn-primary">File Warrant</button>
      </div>`;

    // Pre-populate classic Knight Lab-style INSERT INTO warrant SQL template
    if ($('warrantSqlInput')) {
      const vals = c.accusation.fields.map(f => `'${f.label}'`).join(', ');
      $('warrantSqlInput').value = `INSERT INTO warrant VALUES (${vals});`;
    }
    setWarrantMode('form');

    openModal('warrantBackdrop');
    const firstInput = $('warrantForm').querySelector('input');
    if (firstInput) setTimeout(() => firstInput.focus(), 60);
  }

  function finalizeWarrantVerdict(allCorrect) {
    const c = activeCase;
    if (!allCorrect) {
      $('warrantFeedback').innerHTML = `
        <div class="banner banner-error" style="margin:0;">
          <strong>Insufficient match.</strong> Double-check your SQL evidence—review the exact names, IDs, or totals returned by your queries.
        </div>`;
      return;
    }

    const firstTime = !state.solvedCases[c.id];
    state.solvedCases[c.id] = true;
    c.concepts.forEach(cid => {
      state.masteredConcepts[cid] = true;
    });
    if (firstTime) {
      state.xp += c.xp;
    }
    saveState();
    updateProgressUI();
    renderMission();

    const idx = ALL_CASES.findIndex(x => x.id === c.id);
    const nextCase = ALL_CASES[idx + 1] || null;
    $('warrantFeedback').innerHTML = `
      <div class="banner banner-success" style="margin:0;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <strong style="font-size:15px;">★ CASE CLOSED</strong>
          ${firstTime ? `<span class="xp-mini">+${c.xp} XP</span>` : `<span style="font-size:11.5px;">Already closed</span>`}
        </div>
        <p style="margin:0 0 12px;color:var(--text-muted);">${esc(c.accusation.closingNote)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btnShareSolution">Share Summary</button>
          <button type="button" class="btn btn-sm" id="btnBackHubAfterClose">Return to Case Board</button>
          ${nextCase ? `<button type="button" class="btn btn-primary btn-sm" id="btnNextCaseAfterClose">Next: ${esc(nextCase.code)} — ${esc(nextCase.title)} →</button>` : ''}
        </div>
      </div>`;

    $('btnShareSolution').addEventListener('click', () => {
      const md = `I cracked **${c.code}: ${c.title}** in Casefile // SQL! (${state.haystack ? 'Haystack Mode' : 'Standard Mode'} · Total XP: ${state.xp} · Skills Mastered: ${Object.keys(state.masteredConcepts).length}/${CONCEPTS.length})`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(md).then(() => showToast('Share card copied to clipboard!'));
      } else {
        showToast(md);
      }
    });
    $('btnBackHubAfterClose').addEventListener('click', () => {
      closeModal('warrantBackdrop');
      showHub();
    });
    if (nextCase) {
      $('btnNextCaseAfterClose').addEventListener('click', () => {
        closeModal('warrantBackdrop');
        openCase(nextCase.id);
      });
    }
  }

  function handleWarrantSubmit(e) {
    e.preventDefault();
    if (!activeCase) return;
    const c = activeCase;
    const fd = new FormData(e.target);

    const allCorrect = c.accusation.fields.every(f => {
      const val = String(fd.get(f.key) || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const valid = [f.answer, ...(f.altAnswers || [])].map(x => String(x).trim().toLowerCase());
      return valid.includes(val);
    });
    finalizeWarrantVerdict(allCorrect);
  }

  function handleWarrantSqlSubmit() {
    if (!activeCase) return;
    const raw = ($('warrantSqlInput').value || '').trim();
    const m = raw.match(/INSERT\s+INTO\s+warrant\s+VALUES\s*\(([^)]+)\)/i);
    if (!m) {
      $('warrantFeedback').innerHTML = `<div class="banner banner-error" style="margin:0;"><strong>Syntax tip:</strong> Use <code>INSERT INTO warrant VALUES ('value1'${activeCase.accusation.fields.length > 1 ? ", 'value2'" : ''});</code></div>`;
      return;
    }
    const vals = m[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '').toLowerCase().replace(/\s+/g, ' '));
    const allCorrect = activeCase.accusation.fields.every((f, idx) => {
      const v = vals[idx] || '';
      const valid = [f.answer, ...(f.altAnswers || [])].map(x => String(x).trim().toLowerCase());
      return valid.includes(v);
    });
    finalizeWarrantVerdict(allCorrect);
  }

  // ---------- Field Manual Drawer ----------
  function renderManual() {
    const q = $('manualSearch').value.trim().toLowerCase();
    const list = CONCEPTS.filter(c => {
      if (manualTier !== 'all' && c.tier !== manualTier) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.syntax.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.example.toLowerCase().includes(q)
      );
    });

    $('manualList').innerHTML = list.length
      ? list
          .map(
            c => `
          <div class="manual-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
              <h4>${esc(c.name)}</h4>
              <span class="tier-tag ${esc(c.tier)}">${esc(c.tier)}</span>
            </div>
            <p>${esc(c.summary)}</p>
            <pre class="mono">${esc(c.example)}</pre>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span class="manual-tip">${esc(c.tip)}</span>
              ${activeCase ? `<button type="button" class="btn btn-sm" data-insert-manual="${esc(c.example)}">Insert</button>` : ''}
            </div>
          </div>`
          )
          .join('')
      : '<div class="empty-state">No matching SQL concepts found.</div>';

    $('manualList').querySelectorAll('[data-insert-manual]').forEach(btn => {
      btn.addEventListener('click', () => {
        setEditorValue(btn.dataset.insertManual);
        closeModal('manualBackdrop');
        showToast('Snippet loaded into editor');
      });
    });
  }

  // ---------- Mastery Matrix Modal ----------
  function renderMastery() {
    $('masteryContent').innerHTML = ['basic', 'medium', 'advanced']
      .map(tierId => {
        const tier = TIERS[tierId];
        const items = CONCEPTS.filter(c => c.tier === tierId);
        return `
          <div style="margin-bottom:20px;">
            <h3 style="margin:0 0 10px;font-family:Georgia,serif;font-size:17px;">${esc(tier.label)}</h3>
            <div class="mastery-grid">
              ${items
                .map(c => {
                  const mastered = !!state.masteredConcepts[c.id];
                  const practiced = state.practicedConcepts[c.id] || 0;
                  const cls = mastered ? 'is-mastered' : practiced ? 'is-practiced' : '';
                  const status = mastered
                    ? '✓ Mastered'
                    : practiced
                    ? `Practiced (${practiced}×)`
                    : 'Not yet used';
                  return `
                    <div class="mastery-card ${cls}">
                      <div class="mastery-card-top">
                        <strong>${esc(c.name)}</strong>
                        <span class="chip ${mastered ? 'is-hit' : ''}">${status}</span>
                      </div>
                      <p>${esc(c.syntax)}</p>
                    </div>`;
                })
                .join('')}
            </div>
          </div>`;
      })
      .join('');
  }

  // ---------- MCQ Drill Arena (90 Basic Questions) ----------
  function renderMcqCard(q, idx, compact = false) {
    const chosen = state.mcqAnswers[q.id];
    const answered = chosen !== undefined;
    const isRight = answered && chosen === q.answerIndex;
    const letters = ['A', 'B', 'C', 'D'];
    const optsHtml = q.options
      .map((opt, oi) => {
        let cls = '';
        if (answered) {
          if (oi === q.answerIndex) cls = 'is-correct';
          else if (oi === chosen) cls = 'is-wrong';
        }
        return `
          <button type="button" class="mcq-opt ${cls}" data-mcq-q="${esc(q.id)}" data-mcq-opt="${oi}" ${answered ? 'disabled' : ''}>
            <span class="mcq-opt-key">${letters[oi]}</span>
            <span>${formatInlineCode(opt)}</span>
          </button>`;
      })
      .join('');

    return `
      <article class="mcq-card ${compact ? 'mcq-card-compact' : ''} ${answered ? (isRight ? 'is-right' : 'is-wrong') : ''}">
        <div class="mcq-card-meta">
          <span style="display:inline-flex;align-items:center;gap:7px;">
            <span class="mcq-qnum">Q${idx + 1}</span>
            <span class="chip">${esc(q.subtopic)}</span>
          </span>
          <span class="mcq-diff ${esc(q.difficulty)}" aria-hidden="true"></span>
        </div>
        <p class="mcq-question">${formatInlineCode(q.question)}</p>
        <div class="mcq-options">${optsHtml}</div>
        ${answered ? `
          <div class="mcq-explain">
            <strong>${isRight ? '✓ Spot on!' : `✗ Not quite — correct answer is ${letters[q.answerIndex]}.`}</strong>
            ${formatInlineCode(q.explanation)}
          </div>` : ''}
      </article>`;
  }

  function handleMcqAnswer(q, optIdx, onAfter) {
    if (state.mcqAnswers[q.id] !== undefined) return;
    state.mcqAnswers[q.id] = optIdx;
    if (optIdx === q.answerIndex && !state.mcqAwarded[q.id]) {
      state.mcqAwarded[q.id] = true;
      state.xp += 10;
      showToast('Correct! +10 XP');
    }
    saveState();
    updateProgressUI();
    onAfter();
  }

  function renderWorkspaceMcqs() {
    const el = $('wsMcqContainer');
    if (!el || !activeCase) return;
    const pack = MCQ_PACKS.find(p => p.caseId === activeCase.id);
    if (!pack) {
      el.innerHTML = '<div class="empty-state">No MCQ pack attached to this case yet.</div>';
      return;
    }
    const st = getMcqStats(pack);
    if ($('wsMcqCount')) $('wsMcqCount').textContent = `${st.correct}/${st.total}`;
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <div>
          <strong style="font-family:Georgia,serif;font-size:15.5px;">${esc(pack.caseCode)} Concept Quiz</strong>
          <div style="font-size:11.5px;color:var(--text-dim);">${st.correct}/${st.total} correct · ${esc(pack.focus)}</div>
        </div>
        <button type="button" class="btn btn-sm" id="btnExpandMcqArena">Full View ↗</button>
      </div>
      <div class="mcq-list">
        ${pack.questions.map((q, i) => renderMcqCard(q, i, true)).join('')}
      </div>`;

    const expandBtn = $('btnExpandMcqArena');
    if (expandBtn) expandBtn.addEventListener('click', () => showMcqArena(pack.caseId));
    el.querySelectorAll('[data-mcq-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = pack.questions.find(x => x.id === btn.dataset.mcqQ);
        if (q) handleMcqAnswer(q, Number(btn.dataset.mcqOpt), renderWorkspaceMcqs);
      });
    });
  }

  function renderMcqArena() {
    const totalSt = getMcqStats();
    $('mcqTotalCorrect').textContent = `${totalSt.correct}/${totalSt.total}`;
    $('mcqTotalAttempted').textContent = totalSt.attempted;
    $('mcqTotalAccuracy').textContent = totalSt.acc === null ? '—' : `${totalSt.acc}%`;
    $('mcqOverallBar').style.width = `${totalSt.total ? Math.round((totalSt.correct / totalSt.total) * 100) : 0}%`;

    // Case pack tabs
    $('mcqCaseTabs').innerHTML = MCQ_PACKS.map(p => {
      const st = getMcqStats(p);
      return `
        <button type="button" class="mcq-case-tab ${p.caseId === activeMcqCaseId ? 'is-active' : ''}" data-mcq-pack="${esc(p.caseId)}">
          <div class="mcq-case-tab-top">
            <span>${esc(p.caseCode)}</span>
            <span style="color:${st.correct === st.total ? 'var(--success)' : 'var(--text-muted)'};">${st.correct}/${st.total}</span>
          </div>
          <div class="mcq-case-tab-title">${esc(p.title)}</div>
          <div class="mcq-case-tab-sub">${esc(p.focus)}</div>
        </button>`;
    }).join('');

    $('mcqCaseTabs').querySelectorAll('[data-mcq-pack]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMcqCaseId = btn.dataset.mcqPack;
        mcqSubtopic = 'all';
        mcqDifficulty = 'all';
        mcqMissedOnly = false;
        renderMcqArena();
      });
    });

    const pack = MCQ_PACKS.find(p => p.caseId === activeMcqCaseId) || MCQ_PACKS[0];
    if (!pack) return;
    const subtopics = [...new Set(pack.questions.map(q => q.subtopic))];
    const filtered = pack.questions.filter(q => {
      if (mcqSubtopic !== 'all' && q.subtopic !== mcqSubtopic) return false;
      if (mcqDifficulty !== 'all' && q.difficulty !== mcqDifficulty) return false;
      if (mcqMissedOnly) {
        const a = state.mcqAnswers[q.id];
        return a !== undefined && a !== q.answerIndex;
      }
      return true;
    });

    $('mcqPackArena').innerHTML = `
      <div class="mcq-filter-bar">
        <div class="mcq-subtopic-row">
          <button type="button" class="mcq-pill ${mcqSubtopic === 'all' ? 'is-active' : ''}" data-mcq-sub="all">All (${pack.questions.length})</button>
          ${subtopics
            .map(st => {
              const cnt = pack.questions.filter(q => q.subtopic === st).length;
              return `<button type="button" class="mcq-pill ${mcqSubtopic === st ? 'is-active' : ''}" data-mcq-sub="${esc(st)}">${esc(st)} (${cnt})</button>`;
            })
            .join('')}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <div class="segmented">
            ${['all', 'easy', 'medium', 'tricky']
              .map(d => `<button type="button" class="seg-btn ${mcqDifficulty === d ? 'is-active' : ''}" data-mcq-diff="${d}" aria-label="${d === 'all' ? 'All questions' : 'Color filter'}">${d === 'all' ? 'All' : `<span class="mcq-diff-dot ${d}"></span>`}</button>`)
              .join('')}
          </div>
          <button type="button" class="mcq-pill ${mcqMissedOnly ? 'is-active' : ''}" id="btnMcqMissedOnly">Missed Only</button>
          <button type="button" class="btn btn-sm" id="btnOpenCaseFromMcq">Open ${esc(pack.caseCode)} →</button>
        </div>
      </div>
      <div class="mcq-list">
        ${filtered.length
          ? filtered.map(q => renderMcqCard(q, pack.questions.indexOf(q), false)).join('')
          : '<div class="empty-state">No questions match this filter combination.</div>'}
      </div>`;

    $('mcqPackArena').querySelectorAll('[data-mcq-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        mcqSubtopic = btn.dataset.mcqSub;
        renderMcqArena();
      });
    });
    $('mcqPackArena').querySelectorAll('[data-mcq-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        mcqDifficulty = btn.dataset.mcqDiff;
        renderMcqArena();
      });
    });
    $('btnMcqMissedOnly').addEventListener('click', () => {
      mcqMissedOnly = !mcqMissedOnly;
      renderMcqArena();
    });
    $('btnOpenCaseFromMcq').addEventListener('click', () => openCase(pack.caseId));
    $('mcqPackArena').querySelectorAll('[data-mcq-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = pack.questions.find(x => x.id === btn.dataset.mcqQ);
        if (q) handleMcqAnswer(q, Number(btn.dataset.mcqOpt), renderMcqArena);
      });
    });
  }

  // ---------- Detective's Journal + Inline Walkthrough Labs ----------
  function renderJournal() {
    const articles = JOURNAL_DATA.ARTICLES || [];
    if (!articles.length) return;
    $('journalNav').innerHTML = articles
      .map(
        a => `
        <button type="button" class="jnav-btn ${a.id === activeJournalId ? 'is-active' : ''}" data-jnav="${esc(a.id)}">
          <div class="jnav-meta"><span>${esc(a.tag)}</span><span>${esc(a.readTime)}</span></div>
          <div class="jnav-title">${esc(a.title)}</div>
        </button>`
      )
      .join('');
    $('journalNav').querySelectorAll('[data-jnav]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeJournalId = btn.dataset.jnav;
        renderJournal();
      });
    });

    const art = articles.find(a => a.id === activeJournalId) || articles[0];
    const sectionsHtml = art.sections
      .map(
        (sec, sIdx) => `
        <section>
          <h3>${esc(sec.heading)}</h3>
          <p>${formatInlineCode(sec.body)}</p>
          ${sec.labSql ? `
            <div class="jlab" data-jlab-idx="${sIdx}">
              <div class="jlab-head">
                <span>${esc(sec.labTitle || 'Interactive SQL Lab')}</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm" data-jlab-reset="${sIdx}">Reset</button>
                  <button type="button" class="btn btn-primary btn-sm" data-jlab-run="${sIdx}">▶ Run</button>
                </div>
              </div>
              <textarea class="jlab-editor" id="jlab_ta_${sIdx}" spellcheck="false">${esc(sec.labSql)}</textarea>
              <div class="jlab-output" id="jlab_out_${sIdx}"></div>
            </div>` : ''}
        </section>`
      )
      .join('');

    $('journalArticle').innerHTML = `
      <div class="hub-eyebrow" style="margin-bottom:4px;">${esc(art.tag)} · ${esc(art.readTime)}</div>
      <h2>${esc(art.title)}</h2>
      <p style="font-size:15px;">${formatInlineCode(art.summary)}</p>
      <div class="journal-diagram">${art.diagram || ''}</div>
      ${sectionsHtml}
    `;

    const runLab = sIdx => {
      if (!journalDb) return;
      const sql = $(`jlab_ta_${sIdx}`).value.trim();
      const out = $(`jlab_out_${sIdx}`);
      try {
        const res = journalDb.exec(sql);
        if (!res.length || !res[0].columns.length) {
          out.innerHTML = '<div style="padding:8px 12px;font-size:12px;color:var(--text-dim);">Executed cleanly (0 rows).</div>';
          return;
        }
        const cols = res[res.length - 1].columns;
        const rows = res[res.length - 1].values;
        out.innerHTML = `
          <table class="result-table">
            <thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>${rows.length ? rows.map(r => `<tr>${r.map(v => v === null ? '<td><span class="null-val">NULL</span></td>' : `<td>${esc(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;color:var(--text-dim);padding:12px;">0 rows returned</td></tr>`}</tbody>
          </table>`;
      } catch (err) {
        out.innerHTML = `<div style="padding:8px 12px;font-size:12px;color:var(--danger);"><strong>Error:</strong> ${esc(err.message)}</div>`;
      }
    };

    $('journalArticle').querySelectorAll('[data-jlab-run]').forEach(btn => {
      btn.addEventListener('click', () => runLab(Number(btn.dataset.jlabRun)));
    });
    $('journalArticle').querySelectorAll('[data-jlab-reset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.jlabReset);
        $(`jlab_ta_${idx}`).value = art.sections[idx].labSql;
        $(`jlab_out_${idx}`).innerHTML = '';
      });
    });
  }

  // ---------- Local Profiles & Progress Backup/Restore ----------
  function renderProfilesModal() {
    const names = Object.keys(profileStore.profiles);
    $('profilesList').innerHTML = names
      .map(name => {
        const p = profileStore.profiles[name] || {};
        const solved = Object.keys(p.solvedCases || {}).length;
        const isActive = name === profileStore.active;
        return `
          <div class="profile-row ${isActive ? 'is-active' : ''}">
            <div>
              <strong>${esc(name)}</strong>
              <div style="font-size:11.5px;color:var(--text-dim);">${p.xp || 0} XP · ${solved}/${ALL_CASES.length} cases closed</div>
            </div>
            <div style="display:flex;gap:6px;">
              ${isActive ? `<span class="solved-stamp">Active</span>` : `<button type="button" class="btn btn-sm" data-switch-profile="${esc(name)}">Switch</button>`}
              ${names.length > 1 && !isActive ? `<button type="button" class="btn btn-ghost btn-sm" data-del-profile="${esc(name)}">✕</button>` : ''}
            </div>
          </div>`;
      })
      .join('');

    $('profilesList').querySelectorAll('[data-switch-profile]').forEach(btn => {
      btn.addEventListener('click', () => {
        profileStore.active = btn.dataset.switchProfile;
        state = loadState();
        saveState();
        applyTheme();
        applyI18n();
        updateProgressUI();
        renderCaseBoard();
        renderProfilesModal();
        showToast(`Switched to profile: ${profileStore.active}`);
      });
    });
    $('profilesList').querySelectorAll('[data-del-profile]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nm = btn.dataset.delProfile;
        delete profileStore.profiles[nm];
        saveState();
        renderProfilesModal();
      });
    });
  }

  // ---------- SQL Editor Keyboard Autocomplete ----------
  function getAutocompleteCandidates(prefix, afterDotTable) {
    const out = [];
    const seen = new Set();
    const push = (word, kind) => {
      if (!word || seen.has(word.toLowerCase())) return;
      seen.add(word.toLowerCase());
      out.push({ word, kind });
    };
    const p = prefix.toLowerCase();

    if (afterDotTable) {
      const tbl = activeSchema.find(t => t.name.toLowerCase() === afterDotTable.toLowerCase());
      if (tbl) {
        tbl.columns.forEach(c => {
          if (c.name.toLowerCase().startsWith(p)) push(c.name, 'col');
        });
        return out.slice(0, 12);
      }
    }

    activeSchema.forEach(t => {
      if (t.name.toLowerCase().startsWith(p)) push(t.name, 'table');
      t.columns.forEach(c => {
        if (c.name.toLowerCase().startsWith(p)) push(c.name, 'col');
      });
    });
    SQL_KEYWORDS.forEach(k => {
      if (k.toLowerCase().startsWith(p)) push(k, 'kw');
    });
    SQL_FUNCTIONS.forEach(f => {
      if (f.toLowerCase().startsWith(p)) push(f + '(', 'fn');
    });
    return out.slice(0, 10);
  }

  function hideAutocomplete() {
    acItems = [];
    if ($('acPopup')) $('acPopup').style.display = 'none';
  }

  function renderAutocomplete() {
    const pop = $('acPopup');
    if (!pop) return;
    if (!acItems.length) {
      pop.style.display = 'none';
      return;
    }
    pop.style.display = 'block';
    pop.innerHTML = acItems
      .map(
        (it, i) => `
        <button type="button" class="ac-item ${i === acIdx ? 'is-selected' : ''}" data-ac-idx="${i}">
          <span>${esc(it.word)}</span>
          <span class="ac-kind">${esc(it.kind)}</span>
        </button>`
      )
      .join('');
    pop.querySelectorAll('[data-ac-idx]').forEach(btn => {
      btn.addEventListener('mousedown', e => {
        e.preventDefault();
        acceptAutocomplete(Number(btn.dataset.acIdx));
      });
    });
  }

  function triggerAutocomplete(force = false) {
    const ta = $('editorTextarea');
    const before = ta.value.slice(0, ta.selectionStart);
    const dotMatch = before.match(/([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]*)$/);
    const wordMatch = before.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
    if (dotMatch) {
      acItems = getAutocompleteCandidates(dotMatch[2] || '', dotMatch[1]);
    } else if (wordMatch && (force || wordMatch[1].length >= 2)) {
      acItems = getAutocompleteCandidates(wordMatch[1], null);
    } else if (force) {
      acItems = getAutocompleteCandidates('', null);
    } else {
      acItems = [];
    }
    acIdx = 0;
    renderAutocomplete();
  }

  function acceptAutocomplete(idx = acIdx) {
    const item = acItems[idx];
    if (!item) return;
    const ta = $('editorTextarea');
    const pos = ta.selectionStart;
    const before = ta.value.slice(0, pos);
    const after = ta.value.slice(pos);
    const replaced = before.replace(/[A-Za-z0-9_]*$/, item.word);
    ta.value = replaced + after;
    ta.selectionStart = ta.selectionEnd = replaced.length;
    hideAutocomplete();
    syncEditorOverlay();
    ta.focus();
  }

  // ---------- Friendly 4-Step Beginner Tutorial ----------
  let tutStep = 0;
  const TUTORIAL_STEPS = [
    {
      label: 'Step 1 of 4 · Baby Steps',
      title: 'What is SQL? (It’s simpler than you think!)',
      body: `
        <p class="tut-lead">Think of a database like a folder of spreadsheets (called <strong>tables</strong>). <strong>SQL</strong> is just a polite way to ask a table a question.</p>
        <div class="tut-example">SELECT name, department<br/>FROM staff<br/>WHERE department = 'Accounting';</div>
        <p class="tut-lead" style="margin-bottom:6px;">In plain English, that just says: <em>"Show me the name and department from the staff table, but only for Accounting!"</em></p>
        <table class="tut-mini-table">
          <thead><tr><th>name</th><th>department</th></tr></thead>
          <tbody>
            <tr><td>Clara Voss</td><td>Archives</td></tr>
            <tr class="is-match"><td>Victor Korr</td><td>Accounting  ← matched!</td></tr>
            <tr class="is-match"><td>Martin Hale</td><td>Accounting  ← matched!</td></tr>
          </tbody>
        </table>`,
    },
    {
      label: 'Step 2 of 4 · How the Game Works',
      title: 'Solve short mysteries one clue at a time',
      body: `
        <p class="tut-lead">Every case gives you a short story and a few simple tables to search. Start with the <strong>Easy</strong> cases first — they teach you one tiny idea at a time.</p>
        <div class="tut-tip-grid">
          <div class="tut-tip"><strong>1. Read the clue</strong>Open <b>Story &amp; Steps</b> on the left to see what to look for.</div>
          <div class="tut-tip"><strong>2. Peek at tables</strong>Click <b>Table Map</b> or <b>See Tables</b> to see what data you have.</div>
          <div class="tut-tip"><strong>3. Ask a question</strong>Type a short SQL query in the box on the right.</div>
          <div class="tut-tip"><strong>4. Solve the case</strong>When you find the answer, click <b>Solve Case →</b>!</div>
        </div>`,
    },
    {
      label: 'Step 3 of 4 · Zero Stress!',
      title: 'You can’t break anything here',
      body: `
        <p class="tut-lead">Mistakes never cost points. Every button is built to help you learn without feeling stuck:</p>
        <div class="tut-tip-grid">
          <div class="tut-tip"><strong>▶ Run</strong>Shows the rows matching your query right away.</div>
          <div class="tut-tip"><strong>✓ Check Step</strong>Checks if you found the right clue (order doesn’t matter!).</div>
          <div class="tut-tip"><strong>Starter</strong>Fills in a tiny template with <code>___</code> blanks for you.</div>
          <div class="tut-tip"><strong>Hint (0/3)</strong>Gives you a gentle nudge, a blueprint, or the full answer.</div>
        </div>`,
    },
    {
      label: 'Step 4 of 4 · Ready to Play?',
      title: 'Take your first step in Case 01!',
      body: `
        <p class="tut-lead"><strong>Case 01: The Vanished Ledger</strong> takes about <strong>5 minutes</strong> and walks you through everything gently.</p>
        <div class="tut-tip-grid">
          <div class="tut-tip"><strong>Want quick practice?</strong>Try the <b>Quiz</b> tab for 90 short Easy SQL questions with instant answers.</div>
          <div class="tut-tip"><strong>Want visual notes?</strong>Open <b>Lessons</b> or <b>Cheat Sheet</b> anytime — you can even press <b>? Guide</b> to see this again!</div>
        </div>`,
    },
  ];

  function renderTutorial() {
    const s = TUTORIAL_STEPS[tutStep] || TUTORIAL_STEPS[0];
    $('tutStepLabel').textContent = s.label;
    $('tutTitle').textContent = s.title;
    $('tutBody').innerHTML = s.body;
    $('tutDots').innerHTML = TUTORIAL_STEPS
      .map((_, i) => `<span class="tut-dot ${i === tutStep ? 'is-active' : ''}"></span>`)
      .join('');
    $('btnTutPrev').style.visibility = tutStep === 0 ? 'hidden' : 'visible';
    $('btnTutNext').textContent = tutStep === TUTORIAL_STEPS.length - 1 ? 'Start Playing →' : 'Next →';
  }

  function openTutorial() {
    tutStep = 0;
    renderTutorial();
    openModal('tutorialBackdrop');
  }

  // ---------- Modal helpers ----------
  function openModal(id) {
    $(id).classList.add('is-open');
    $(id).setAttribute('aria-hidden', 'false');
  }
  function closeModal(id) {
    $(id).classList.remove('is-open');
    $(id).setAttribute('aria-hidden', 'true');
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    $('btnHome').addEventListener('click', showHub);
    document.querySelectorAll('[data-theme-set]').forEach(btn => {
      btn.addEventListener('click', () => setTheme(btn.dataset.themeSet));
    });
    $('langSelect').addEventListener('change', e => {
      state.lang = e.target.value;
      saveState();
      applyI18n();
      showToast(`Language: ${I18N_MAP[state.lang]?.label || state.lang}`);
    });
    $('btnJournalNav').addEventListener('click', () => showJournal());
    $('btnOpenJournalHero').addEventListener('click', () => showJournal());
    $('btnJournalBackHub').addEventListener('click', showHub);
    $('btnJournalToCases').addEventListener('click', () => openCase('case-01'));
    $('btnProfiles').addEventListener('click', () => { renderProfilesModal(); openModal('profilesBackdrop'); });
    $('btnHubProfiles').addEventListener('click', () => { renderProfilesModal(); openModal('profilesBackdrop'); });
    $('newProfileForm').addEventListener('submit', e => {
      e.preventDefault();
      const nm = $('newProfileName').value.trim();
      if (!nm) return;
      if (!profileStore.profiles[nm]) profileStore.profiles[nm] = defaultState();
      profileStore.active = nm;
      state = loadState();
      saveState();
      $('newProfileName').value = '';
      applyI18n();
      updateProgressUI();
      renderCaseBoard();
      renderProfilesModal();
      showToast(`Created profile: ${nm}`);
    });
    $('btnExportProgress').addEventListener('click', () => {
      const payload = JSON.stringify(profileStore, null, 2);
      downloadBlob(new Blob([payload], { type: 'application/json' }), 'casefile-sql-progress.json');
      showToast('Exported progress backup JSON!');
    });
    $('inputImportProgress').addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (parsed && parsed.profiles) {
          profileStore = parsed;
          state = loadState();
        } else if (parsed && typeof parsed.xp === 'number') {
          profileStore.profiles[profileStore.active] = { ...defaultState(), ...parsed };
          state = loadState();
        }
        saveState();
        applyTheme();
        applyI18n();
        updateProgressUI();
        renderCaseBoard();
        renderProfilesModal();
        showToast('Progress imported successfully!');
      } catch {
        showToast('Invalid JSON backup file');
      }
      e.target.value = '';
    });

    $('btnMcqNav').addEventListener('click', () => showMcqArena(activeCase && MCQ_PACKS.some(p => p.caseId === activeCase.id) ? activeCase.id : activeMcqCaseId));
    $('btnOpenMcqHero').addEventListener('click', () => showMcqArena('case-01'));
    $('btnMcqBackHub').addEventListener('click', showHub);
    $('btnMcqResetPack').addEventListener('click', () => {
      const pack = MCQ_PACKS.find(p => p.caseId === activeMcqCaseId);
      if (!pack) return;
      pack.questions.forEach(q => {
        delete state.mcqAnswers[q.id];
      });
      saveState();
      updateProgressUI();
      renderMcqArena();
      showToast(`${pack.caseCode} MCQ answers cleared (XP kept)`);
    });
    $('btnStartNext').addEventListener('click', () => {
      const next = ALL_CASES.find(c => !state.solvedCases[c.id]) || ALL_CASES[0];
      openCase(next.id);
    });
    $('btnManual').addEventListener('click', () => {
      renderManual();
      openModal('manualBackdrop');
    });
    $('btnOpenManualHero').addEventListener('click', () => {
      renderManual();
      openModal('manualBackdrop');
    });
    $('btnMastery').addEventListener('click', () => {
      renderMastery();
      openModal('masteryBackdrop');
    });
    $('btnOpenMasteryHero').addEventListener('click', () => {
      renderMastery();
      openModal('masteryBackdrop');
    });
    $('btnResetProgress').addEventListener('click', () => {
      if (confirm('Reset all solved cases, XP, notes, and concept mastery?')) {
        const keepTheme = state.theme;
        const keepLang = state.lang;
        state = defaultState();
        state.theme = keepTheme;
        state.lang = keepLang;
        saveState();
        updateProgressUI();
        renderCaseBoard();
        showToast('Progress cleared');
      }
    });

    // Tier filter
    document.querySelectorAll('[data-tier-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        tierFilter = btn.dataset.tierFilter;
        document.querySelectorAll('[data-tier-filter]').forEach(b =>
          b.classList.toggle('is-active', b === btn)
        );
        renderCaseBoard();
      });
    });

    // Manual filter
    $('manualSearch').addEventListener('input', renderManual);
    document.querySelectorAll('[data-manual-tier]').forEach(btn => {
      btn.addEventListener('click', () => {
        manualTier = btn.dataset.manualTier;
        document.querySelectorAll('[data-manual-tier]').forEach(b =>
          b.classList.toggle('is-active', b === btn)
        );
        renderManual();
      });
    });

    // Left tabs
    document.querySelectorAll('[data-left-tab]').forEach(btn => {
      btn.addEventListener('click', () => setLeftTab(btn.dataset.leftTab));
    });

    // Mode toggle
    $('btnModeGuided').addEventListener('click', () => {
      state.mode = 'guided';
      saveState();
      applyModeUI();
    });
    $('btnModeFree').addEventListener('click', () => {
      state.mode = 'free';
      saveState();
      applyModeUI();
    });

    // Editor interactions + autocomplete
    const ta = $('editorTextarea');
    ta.addEventListener('input', () => {
      syncEditorOverlay();
      triggerAutocomplete(false);
    });
    ta.addEventListener('blur', () => setTimeout(hideAutocomplete, 120));
    ta.addEventListener('scroll', () => {
      $('editorHighlight').scrollTop = ta.scrollTop;
      $('editorHighlight').scrollLeft = ta.scrollLeft;
      $('editorGutter').scrollTop = ta.scrollTop;
    });
    ta.addEventListener('keydown', e => {
      if (acItems.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          acIdx = (acIdx + 1) % acItems.length;
          renderAutocomplete();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          acIdx = (acIdx - 1 + acItems.length) % acItems.length;
          renderAutocomplete();
          return;
        }
        if ((e.key === 'Enter' && !e.ctrlKey && !e.metaKey) || e.key === 'Tab') {
          e.preventDefault();
          acceptAutocomplete(acIdx);
          return;
        }
        if (e.key === 'Escape') {
          hideAutocomplete();
          return;
        }
      }
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        triggerAutocomplete(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        hideAutocomplete();
        executeSql();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = start + 2;
        syncEditorOverlay();
      }
    });

    $('btnRunSql').addEventListener('click', executeSql);
    $('btnCheckStep').addEventListener('click', checkActiveCheckpoint);
    $('btnExplain').addEventListener('click', runExplainPlan);
    $('btnToggleHaystack').addEventListener('click', async () => {
      if (!activeCase) return;
      state.haystack = !state.haystack;
      saveState();
      applyI18n();
      await loadActiveCaseDb(activeCase);
      showToast(state.haystack ? 'Haystack Scale ON — hundreds of distractor rows added!' : 'Standard DB restored');
    });
    $('btnDownloadDb').addEventListener('click', exportActiveDb);
    $('btnPrintCase').addEventListener('click', () => window.print());
    $('btnExportCsv').addEventListener('click', exportResultsCsv);
    $('btnResViewTable').addEventListener('click', () => {
      resultsViewMode = 'table';
      if (lastResult) renderResultTable(lastResult, lastBannerHtml);
    });
    $('btnResViewChart').addEventListener('click', () => {
      resultsViewMode = 'chart';
      if (lastResult) renderResultTable(lastResult, lastBannerHtml);
    });
    $('pageSizeSelect').addEventListener('change', e => {
      resPageSize = Number(e.target.value) || 25;
      resPage = 1;
      if (lastResult) renderResultTable(lastResult, lastBannerHtml);
    });
    $('btnPagePrev').addEventListener('click', () => {
      if (resPage > 1) { resPage--; if (lastResult) renderResultTable(lastResult, lastBannerHtml); }
    });
    $('btnPageNext').addEventListener('click', () => {
      resPage++;
      if (lastResult) renderResultTable(lastResult, lastBannerHtml);
    });
    $('btnIntrospect').addEventListener('click', () => {
      setEditorValue("SELECT name, sql\nFROM sqlite_master\nWHERE type = 'table'\n  AND name NOT LIKE 'sqlite_%';");
      executeSql();
    });
    $('btnResetSql').addEventListener('click', () => {
      if (activeCase) setEditorValue(activeCase.starterQuery);
    });

    // Evidence / notes
    $('caseNotes').addEventListener('input', () => {
      if (!activeCase) return;
      state.notes[activeCase.id] = $('caseNotes').value;
      saveState();
    });
    $('btnClearEvidence').addEventListener('click', () => {
      if (!activeCase) return;
      state.evidence[activeCase.id] = [];
      saveState();
      renderEvidence();
    });

    // Warrant
    $('btnOpenWarrant').addEventListener('click', openWarrantModal);
    $('warrantForm').addEventListener('submit', handleWarrantSubmit);
    $('btnWarrantFormMode').addEventListener('click', () => setWarrantMode('form'));
    $('btnWarrantSqlMode').addEventListener('click', () => setWarrantMode('sql'));
    $('btnSubmitWarrantSql').addEventListener('click', handleWarrantSqlSubmit);

    // Tutorial & Start Here path
    $('btnTutorial').addEventListener('click', openTutorial);
    $('btnPathTutorial').addEventListener('click', openTutorial);
    $('btnPathCase1').addEventListener('click', () => openCase('case-01'));
    $('btnPathQuiz').addEventListener('click', () => showMcqArena('case-01'));
    $('btnTutPrev').addEventListener('click', () => {
      if (tutStep > 0) { tutStep--; renderTutorial(); }
    });
    $('btnTutNext').addEventListener('click', () => {
      if (tutStep < TUTORIAL_STEPS.length - 1) {
        tutStep++;
        renderTutorial();
      } else {
        state.seenTutorial = true;
        saveState();
        closeModal('tutorialBackdrop');
        openCase('case-01');
      }
    });

    // Close modals/drawers
    document.querySelectorAll('.backdrop').forEach(bd => {
      bd.addEventListener('click', e => {
        if (e.target === bd) {
          if (bd.id === 'tutorialBackdrop') { state.seenTutorial = true; saveState(); }
          closeModal(bd.id);
        }
      });
    });
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-close-modal]');
      if (btn) {
        if (btn.dataset.closeModal === 'tutorialBackdrop') { state.seenTutorial = true; saveState(); }
        closeModal(btn.dataset.closeModal);
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        ['manualBackdrop', 'masteryBackdrop', 'warrantBackdrop', 'profilesBackdrop', 'tutorialBackdrop'].forEach(closeModal);
      }
    });
  }

  // ---------- Init ----------
  applyTheme();
  applyI18n();
  bindEvents();
  updateProgressUI();
  renderCaseBoard();
  if (!state.seenTutorial && Object.keys(state.solvedCases || {}).length === 0) {
    setTimeout(openTutorial, 450);
  }

  // ---------- Daily Streak & 1-Minute Challenge ----------
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function yesterdayKey() {
    const d = new Date(Date.now() - 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function recordDailyStreak() {
    const t = todayKey();
    if (state.lastActiveDate === t) return;
    if (state.lastActiveDate === yesterdayKey()) {
      state.streak = (state.streak || 0) + 1;
    } else {
      state.streak = 1;
    }
    state.lastActiveDate = t;
    saveState();
    if ($('hubStreak')) $('hubStreak').textContent = state.streak + (state.streak === 1 ? ' day' : ' days');
  }
  function getDailyQuestion() {
    const flat = [];
    MCQ_PACKS.forEach(p => (p.questions || []).forEach(q => flat.push({ caseId: p.caseId, ...q })));
    if (!flat.length) return null;
    const t = todayKey();
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    return flat[hash % flat.length];
  }
  function renderDailyChallenge() {
    const host = $('dailyChallengeCard');
    if (!host) return;
    const q = getDailyQuestion();
    if (!q) { host.style.display = 'none'; return; }
    const t = todayKey();
    const solved = state.dailySolvedDate === t;
    const opts = q.options || q.choices || [];
    const ansIdx = typeof q.answer === 'number' ? q.answer : (typeof q.correct === 'number' ? q.correct : 0);
    host.innerHTML =
      '<div class="daily-card-head">' +
        '<div><span class="badge">Daily 1-Minute Puzzle</span> <strong style="margin-left:8px;">' + esc(q.caseId) + '</strong></div>' +
        '<span class="mono" style="font-size:12px;color:var(--ink-soft);">' + (solved ? 'Done today ✓ (+15 XP)' : '+15 XP') + '</span>' +
      '</div>' +
      '<p class="daily-q">' + esc(q.q || q.question || '') + '</p>' +
      '<div class="daily-opts" id="dailyOpts">' +
        opts.map((opt, i) => '<button type="button" class="daily-opt" data-idx="' + i + '">' + esc(opt) + '</button>').join('') +
      '</div>' +
      '<div class="daily-feedback" id="dailyFeedback">' + (solved ? 'Come back tomorrow for a new puzzle!' : 'Pick the best answer to earn your daily bonus and keep your streak going.') + '</div>';
    host.querySelectorAll('.daily-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const fb = $('dailyFeedback');
        host.querySelectorAll('.daily-opt').forEach(b => b.classList.remove('is-correct', 'is-wrong'));
        if (idx === ansIdx) {
          btn.classList.add('is-correct');
          if (state.dailySolvedDate !== t) {
            state.dailySolvedDate = t;
            state.xp += 15;
            recordDailyStreak();
            saveState();
            updateProgressUI();
            if (fb) fb.textContent = 'Spot on! +15 XP earned. ' + (q.explain || q.explanation || '');
          } else if (fb) {
            fb.textContent = 'Correct! ' + (q.explain || q.explanation || '');
          }
        } else {
          btn.classList.add('is-wrong');
          if (fb) fb.textContent = 'Not quite — try another option!';
        }
      });
    });
  }

  // ---------- SQL Playground / Sandbox ----------
  const PLAYGROUND_DBS = (window.CASEFILE_PLAYGROUND && window.CASEFILE_PLAYGROUND.PLAYGROUND_DBS) || [];
  let activePgDbId = PLAYGROUND_DBS[0] ? PLAYGROUND_DBS[0].id : 'students';
  let pgDb = null;

  async function loadPlaygroundDb(id) {
    activePgDbId = id || activePgDbId;
    const def = PLAYGROUND_DBS.find(d => d.id === activePgDbId) || PLAYGROUND_DBS[0];
    if (!def) return;
    if (pgDb) { try { pgDb.close(); } catch (_) {} pgDb = null; }
    const SQL = await window.CASEFILE_ENGINE.getSqlRuntime();
    pgDb = new SQL.Database();
    if (def.schemaSql) pgDb.run(def.schemaSql);
    if (def.seedSql) pgDb.run(def.seedSql);
    renderPlayground(def);
  }

  function renderPlayground(def) {
    if ($('pgDbTabs')) {
      $('pgDbTabs').innerHTML = PLAYGROUND_DBS.map(d =>
        '<button type="button" class="pg-db-tab' + (d.id === activePgDbId ? ' is-active' : '') + '" data-pg="' + esc(d.id) + '">' + esc(d.label || d.name || d.id) + '</button>'
      ).join('');
      $('pgDbTabs').querySelectorAll('[data-pg]').forEach(btn => {
        btn.addEventListener('click', () => loadPlaygroundDb(btn.dataset.pg));
      });
    }
    if ($('pgExamples')) {
      const ex = def.examples || [];
      $('pgExamples').innerHTML = ex.map((e, i) =>
        '<button type="button" class="pg-ex-btn" data-ex="' + i + '">' + esc(e.label || e.title || ('Example ' + (i + 1))) + '</button>'
      ).join('');
      $('pgExamples').querySelectorAll('[data-ex]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = ex[Number(btn.dataset.ex)];
          if (item && $('pgTextarea')) {
            $('pgTextarea').value = item.sql;
            runPlaygroundSql();
          }
        });
      });
    }
    if ($('pgMeta')) {
      $('pgMeta').textContent = (def.desc || def.description || 'Try SELECT, INSERT, UPDATE, DELETE, or CREATE TABLE.');
    }
    if ($('pgTextarea') && !$('pgTextarea').value.trim() && def.examples && def.examples[0]) {
      $('pgTextarea').value = def.examples[0].sql;
    }
  }

  function runPlaygroundSql() {
    if (!pgDb || !$('pgTextarea') || !$('pgOutput')) return;
    const sql = $('pgTextarea').value.trim();
    if (!sql) return;
    try {
      const res = pgDb.exec(sql);
      if (!res || !res.length) {
        $('pgOutput').innerHTML = '<div class="pg-msg is-ok">Command ran successfully! (No rows returned.)</div>';
        return;
      }
      const last = res[res.length - 1];
      const ths = last.columns.map(c => '<th>' + esc(c) + '</th>').join('');
      const trs = last.values.slice(0, 200).map(row => '<tr>' + row.map(v => '<td>' + (v === null ? '<span class="null-pill">NULL</span>' : esc(String(v))) + '</td>').join('') + '</tr>').join('');
      $('pgOutput').innerHTML = '<table class="data-table"><thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table>' +
        '<div class="pg-msg" style="margin-top:8px;">' + last.values.length + ' row(s) returned.</div>';
    } catch (err) {
      $('pgOutput').innerHTML = '<div class="pg-msg is-err">' + esc(err.message || String(err)) + '</div>';
    }
  }

  async function showPlayground() {
    $('viewHub').classList.remove('is-active');
    $('viewWorkspace').classList.remove('is-active');
    if ($('viewMcq')) $('viewMcq').classList.remove('is-active');
    if ($('viewJournal')) $('viewJournal').classList.remove('is-active');
    if ($('viewPlayground')) $('viewPlayground').classList.add('is-active');
    $('topbarCrumb').style.display = 'flex';
    $('crumbText').innerHTML = 'Sandbox <strong>Free SQL Practice</strong>';
    await loadPlaygroundDb(activePgDbId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Bind new controls safely
  if ($('btnPlaygroundNav')) $('btnPlaygroundNav').addEventListener('click', showPlayground);
  if ($('btnPgBackHub')) $('btnPgBackHub').addEventListener('click', showHub);
  if ($('btnPgResetDb')) $('btnPgResetDb').addEventListener('click', () => loadPlaygroundDb(activePgDbId));
  if ($('btnPgRun')) $('btnPgRun').addEventListener('click', runPlaygroundSql);
  if ($('btnPgTables')) $('btnPgTables').addEventListener('click', () => {
    if ($('pgTextarea')) {
      $('pgTextarea').value = "SELECT name AS table_name FROM sqlite_master WHERE type = 'table' ORDER BY name;";
      runPlaygroundSql();
    }
  });
  if ($('btnOpenDaily')) $('btnOpenDaily').addEventListener('click', () => {
    const el = $('dailyChallengeCard');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  if ($('mobJumpStory')) $('mobJumpStory').addEventListener('click', () => {
    const el = document.querySelector('.pane-left');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if ($('mobJumpSql')) $('mobJumpSql').addEventListener('click', () => {
    const el = $('sqlInput');
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
  });
  if ($('mobJumpRun')) $('mobJumpRun').addEventListener('click', () => {
    const el = $('btnRun');
    if (el) el.click();
  });
  if ($('mobJumpRes')) $('mobJumpRes').addEventListener('click', () => {
    const el = $('resultsMeta');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  recordDailyStreak();
  renderDailyChallenge();
})();
