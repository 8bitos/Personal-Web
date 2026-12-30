(() => {
  'use strict';

  const SHOW_EFFORT = false;
  const STORAGE_KEY = 'ironlog_state_v1';
  const CATALOG = window.IRONLOG_CATALOG || {
    MUSCLE_GROUPS: ['Chest', 'Lats', 'Upper Back', 'Lower Back', 'Traps', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Adductors', 'Abductors', 'Abdominals', 'Cardio', 'Full Body'],
    EQUIPMENT_LIST: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Smith Machine', 'EZ Bar', 'Kettlebell', 'Trap Bar', 'Bodyweight', 'Resistance Band', 'Cardio Machine', 'Other'],
    EXERCISE_TYPES: [
      { id: 'weight_reps', label: 'Beban & Reps (kg × reps)' },
      { id: 'weighted_bodyweight', label: 'Weighted Bodyweight (+kg × reps)' },
      { id: 'assisted_bodyweight', label: 'Assisted Bodyweight (-kg × reps)' },
      { id: 'reps_only', label: 'Bodyweight (Reps saja)' },
      { id: 'duration', label: 'Durasi (Detik)' },
      { id: 'distance_duration', label: 'Jarak & Durasi (km & menit)' }
    ],
    EXERCISES: []
  };

  const MUSCLE_GROUPS = CATALOG.MUSCLE_GROUPS;
  const BODY_GROUPS = CATALOG.BODY_GROUPS || [];
  const EQUIPMENT_LIST = CATALOG.EQUIPMENT_LIST;
  const EXERCISE_TYPES = CATALOG.EXERCISE_TYPES;
  const DEFAULT_EXERCISES = CATALOG.EXERCISES;

  function getExTaxonomy(ex) {
    if (CATALOG.resolveExerciseTaxonomy) return CATALOG.resolveExerciseTaxonomy(ex);
    return { muscleGroup: (ex && ex.muscleGroup) || (ex && ex.muscle) || 'Other', subMuscle: (ex && ex.subMuscle) || '' };
  }

  function getSubMusclesForMuscle(muscle) {
    if (CATALOG.getSubMusclesForMuscle) return CATALOG.getSubMusclesForMuscle(muscle);
    return [];
  }

  const DEFAULT_FOLDERS = [
    { id: 'fld-ppl', name: 'Push Pull Legs', collapsed: false },
    { id: 'fld-ul', name: 'Upper / Lower', collapsed: false }
  ];

  const DEFAULT_ROUTINES = [
    {
      id: 'rt-push',
      folderId: 'fld-ppl',
      name: 'Push Day (Chest, Shoulders, Triceps)',
      exercises: [
        { exerciseId: 'ex-bench', targetSets: 4, targetReps: '6-8' },
        { exerciseId: 'ex-incline-db', targetSets: 3, targetReps: '8-10' },
        { exerciseId: 'ex-ohp', targetSets: 3, targetReps: '8-10' },
        { exerciseId: 'ex-lat-raise', targetSets: 3, targetReps: '12-15' },
        { exerciseId: 'ex-tricep-push', targetSets: 3, targetReps: '10-12' }
      ]
    },
    {
      id: 'rt-pull',
      folderId: 'fld-ppl',
      name: 'Pull Day (Lats, Upper Back, Biceps)',
      exercises: [
        { exerciseId: 'ex-bb-row', targetSets: 4, targetReps: '6-8' },
        { exerciseId: 'ex-lat-pulldown', targetSets: 3, targetReps: '8-12' },
        { exerciseId: 'ex-face-pull', targetSets: 3, targetReps: '12-15' },
        { exerciseId: 'ex-ez-curl', targetSets: 3, targetReps: '10-12' }
      ]
    },
    {
      id: 'rt-legs',
      folderId: 'fld-ppl',
      name: 'Leg Day (Quads, Hamstrings, Calves)',
      exercises: [
        { exerciseId: 'ex-squat', targetSets: 4, targetReps: '6-8' },
        { exerciseId: 'ex-rdl', targetSets: 3, targetReps: '8-10' },
        { exerciseId: 'ex-leg-press', targetSets: 3, targetReps: '10-12' },
        { exerciseId: 'ex-leg-curl', targetSets: 3, targetReps: '12-15' },
        { exerciseId: 'ex-standing-calf', targetSets: 3, targetReps: '12-15' }
      ]
    },
    {
      id: 'rt-upper',
      folderId: 'fld-ul',
      name: 'Upper Body Strength',
      exercises: [
        { exerciseId: 'ex-incline-bb-bench', targetSets: 4, targetReps: '6-8' },
        { exerciseId: 'ex-seated-cable-row', targetSets: 4, targetReps: '8-10' },
        { exerciseId: 'ex-db-shoulder-press', targetSets: 3, targetReps: '8-10' },
        { exerciseId: 'ex-hammer-curl', targetSets: 3, targetReps: '10-12' },
        { exerciseId: 'ex-overhead-cable-ext', targetSets: 3, targetReps: '10-12' }
      ]
    }
  ];

  const SET_TYPES = ['normal', 'warmup', 'dropset', 'failure'];
  const SUPERSET_LABELS = ['A', 'B', 'C', 'D'];
  const demos = window.IRONLOG_ANIMATOR;
  const defaultTypes = new Map(DEFAULT_EXERCISES.map(e => [e.id,e.type]));
  const aliasIndex = new Map(DEFAULT_EXERCISES.map(e => [e.id, demos.aliases(e)]));
  const customExercises = () => state.exercises.filter(e => !defaultTypes.has(e.id) || e.type !== defaultTypes.get(e.id));
  const tr = GymTraining;
  const say = (id, en) => curLang() === 'en' ? en : id;
  const mass = n => tr.display(n, state.settings.unit);
  const toKg = n => tr.kg(n, state.settings.unit);
  const volume = w => mass(w.totalVolume || 0);
  let state = loadState();
  let workoutTicker = null;
  let restInterval = null;
  let restRemaining = 0;
  let restEndTime = 0;
  const REST_STORAGE_KEY = 'ironlog_rest_end_v1';
  let deferredInstallPrompt = null;
  let selectedExerciseForChart = null;
  let selectedExerciseSub = 'all';
  let prevColMode = 'prev'; // 'prev' | 'pr'
  const expandedExSections = new Set();
  let chartMetric = '1rm'; // '1rm' | 'weight' | 'volume'
  let calendarCursor = new Date();
  let selectedCalendarDateKey = null;
  let threeLoadPromise = null;

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Gagal memuat ${src}`));
      document.head.appendChild(s);
    });
  }

  function ensure3DLoaded() {
    if (window.IRONLOG_3D) return Promise.resolve(window.IRONLOG_3D);
    if (threeLoadPromise) return threeLoadPromise;
    threeLoadPromise = (async () => {
      if (!window.THREE) await loadScriptOnce('./three.min.js');
      if (!window.IRONLOG_3D) await loadScriptOnce('./exercise-3d.js');
      return window.IRONLOG_3D;
    })().catch((err) => {
      console.warn('3D engine gagal dimuat:', err);
      threeLoadPromise = null;
      return null;
    });
    return threeLoadPromise;
  }

  // --- Catalog Merge & Persistence ---
  function mergeBuiltInExercises(existingList) {
    const byId = new Map();
    const builtInMap = new Map(DEFAULT_EXERCISES.map((e) => [e.id, e]));

    for (const ex of existingList) {
      const ref = builtInMap.get(ex.id);
      if (ref) {
        byId.set(ex.id, { ...ex, ...ref, type:ex.id.startsWith('fdb-') && ex.type ? ex.type : ref.type });
      } else {
        const custom = { secondary: [], type: 'weight_reps', ...ex };
        if (custom.equipment === 'Barbell' && demos.getPattern(custom) === 'close_db_bench') {
          custom.equipment = 'Dumbbell';
        }
        byId.set(ex.id, custom);
      }
    }
    for (const ref of DEFAULT_EXERCISES) {
      if (!byId.has(ref.id)) {
        byId.set(ref.id, { ...ref });
      }
    }
    return Array.from(byId.values());
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = tr.normalize(JSON.parse(raw));
        const exercises = Array.isArray(parsed.exercises)
          ? mergeBuiltInExercises(parsed.exercises)
          : [...DEFAULT_EXERCISES];
        return {
          settings: {
            lang: 'id',
            theme: 'dark',
            unit: 'kg',
            defaultRestSec: 90,
            dumbbellPerHand: false,
            googleClientId: '',
            googleEmail: '',
            lastSyncAt: null,
            ...(parsed.settings || {})
          },
          exercises,
          folders: Array.isArray(parsed.folders) ? parsed.folders : [...DEFAULT_FOLDERS],
          routines: Array.isArray(parsed.routines) ? parsed.routines : [...DEFAULT_ROUTINES],
          workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
          pinnedNotes: parsed.pinnedNotes && typeof parsed.pinnedNotes === 'object' ? parsed.pinnedNotes : {},
          exerciseRestTimers: parsed.exerciseRestTimers && typeof parsed.exerciseRestTimers === 'object' ? parsed.exerciseRestTimers : {},
          measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
          activeWorkout: parsed.activeWorkout || null
        };
      }
    } catch (err) {
      console.warn('Gagal memuat state, menggunakan default:', err);
    }
    return {
      settings: { lang: 'id', theme: 'dark', unit: 'kg', defaultRestSec: 90, dumbbellPerHand: false, googleClientId: '', googleEmail: '', lastSyncAt: null },
      exercises: [...DEFAULT_EXERCISES],
      folders: [...DEFAULT_FOLDERS],
      routines: [...DEFAULT_ROUTINES],
      workouts: [],
      pinnedNotes: {},
      exerciseRestTimers: {},
      measurements: [],
      activeWorkout: null
    };
  }

  function saveState() {
    if (!state.activeWorkout?.reminded) document.getElementById('workoutReminder')?.remove();
    state.massUnit = 'kg';
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, exercises:customExercises() }));
  }

  // --- Localization ---
  const I18N = window.IRONLOG_I18N;
  function curLang() {
    return state.settings.lang === 'en' ? 'en' : 'id';
  }
  function localeTag() {
    return curLang() === 'en' ? 'en-US' : 'id-ID';
  }
  function t(key, vars = {}) {
    return I18N ? I18N.t(curLang(), key, vars) : key;
  }
  function tMuscle(m) {
    return I18N ? I18N.tMuscle(m, curLang()) : m;
  }
  function tBodyGroup(g) {
    return I18N && I18N.tBodyGroup ? I18N.tBodyGroup(g, curLang()) : tMuscle(g);
  }
  function tSubMuscle(sub) {
    return I18N && I18N.tSubMuscle ? I18N.tSubMuscle(sub, curLang()) : sub;
  }
  function tEquip(eq) {
    return I18N ? I18N.tEquip(eq, curLang()) : eq;
  }
  function tExType(typeId) {
    return I18N ? I18N.tExType(typeId, curLang()).replace(/kg(?:\/lbs)?/g, state.settings.unit) : typeId;
  }

  function applyStaticTranslations() {
    const l = curLang();
    document.documentElement.lang = l;
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = l.toUpperCase();
      langBtn.title = l === 'en' ? 'English (EN)' : 'Bahasa Indonesia (ID)';
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = t(el.dataset.i18nTitle);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });
    populateExerciseFilters();
  }

  function setLanguage(newLang) {
    state.settings.lang = newLang === 'en' ? 'en' : 'id';
    saveState();
    applyStaticTranslations();
    renderAll();
    if (state.activeWorkout) renderActiveWorkout();
  }

  function curTheme() {
    return state.settings.theme === 'light' ? 'light' : 'dark';
  }

  function applyTheme() {
    const theme = curTheme();
    document.documentElement.dataset.theme = theme;
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.content = theme === 'light' ? '#f8fafc' : '#0c0f14';
    const btn = document.getElementById('themeToggleBtn');
    const icon = document.getElementById('themeToggleIcon');
    if (icon) {
      icon.textContent = theme === 'light' ? 'light_mode' : 'dark_mode';
    }
    if (btn) {
      btn.title = t('themeTooltip');
    }
    if (window.IRONLOG_3D && typeof window.IRONLOG_3D.setTheme === 'function') {
      window.IRONLOG_3D.setTheme(theme);
    }
  }

  function setTheme(newTheme) {
    state.settings.theme = newTheme === 'light' ? 'light' : 'dark';
    saveState();
    applyTheme();
  }

  // --- Utilities ---
  function gIcon(name, cls = '') {
    return `<span class="material-symbols-rounded g-icon ${cls}" aria-hidden="true">${name}</span>`;
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDuration(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function formatSessionDuration(seconds) {
    const minutes = Math.max(0, Math.round((Number(seconds) || 0) / 60));
    const hours = Math.floor(minutes / 60);
    const remainder = `${minutes % 60} ${say('mnt', 'min')}`;
    return hours ? `${hours} ${say('jam', 'h')} ${remainder}` : remainder;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(localeTag(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  function dateDayKey(dateInput) {
    const d = new Date(dateInput);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }

  function calc1RM(weight, reps) {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    return r === 1 ? w : w * (1 + r / 30);
  }

  // Built-ins are merged on import, custom exercises are prepended.
  let indexedExercises, exerciseIndex;
  function getExerciseById(id) {
    if(indexedExercises!==state.exercises || exerciseIndex.size!==state.exercises.length){
      indexedExercises=state.exercises;
      exerciseIndex=new Map(indexedExercises.map(e=>[e.id,e]));
    }
    return exerciseIndex.get(id) || {
      id,
      name: t('deletedExercise'),
      muscle: 'Other',
      secondary: [],
      equipment: '',
      type: 'weight_reps'
    };
  }

  function getExerciseTypeLabel(typeId) {
    return tExType(typeId || 'weight_reps');
  }

  function calcSetVolume(exMeta, setObj) {
    const type = exMeta.type || 'weight_reps';
    if (type === 'duration' || type === 'distance_duration' || type === 'reps_only') return 0;
    const w = Number(setObj.weight) || 0;
    const r = Number(setObj.reps) || 0;
    const mult = (state.settings.dumbbellPerHand && exMeta.equipment === 'Dumbbell') ? 2 : 1;
    return w * r * mult;
  }

  function formatSetSummary(exMeta, s) {
    const type = exMeta.type || 'weight_reps';
    const unit = state.settings.unit;
    if (type === 'reps_only') return `${s.reps || 0} reps`;
    if (type === 'duration') return `${s.durationSec || s.reps || 0} ${t('unitSec')}`;
    if (type === 'distance_duration') return `${s.distance || 0} km • ${s.durationMin || 0} ${t('unitMin')}`;
    const prefix = type === 'weighted_bodyweight' ? '+' : type === 'assisted_bodyweight' ? '-' : '';
    return `${prefix}${mass(s.weight || 0)} ${unit} × ${s.reps || 0}`;
  }

  function scoreSet(type,s) {
    if (type === 'duration') return +s.durationSec;
    if (type === 'distance_duration') return +s.distance;
    if (type === 'reps_only') return +s.reps;
    if (type === 'assisted_bodyweight') return -Number(s.weight) + s.reps / (1 + Number(s.reps)) / 1000;
    return calc1RM(s.weight,s.reps);
  }

  function refreshRecords() {
    const records = new Map();
    const catalog = new Map(state.exercises.map(e=>[e.id,e]));
    for (const w of [...state.workouts].reverse()) {
      const session = new Map();
      for (const ex of w.exercises) {
        const meta = catalog.get(ex.exerciseId);
        if (!meta) continue;
        for (const s of tr.working(ex)) {
          if (!tr.valid(meta.type,s)) continue;
          const score = scoreSet(meta.type,s);
          if (score > (session.get(meta.id)?.score ?? -Infinity)) session.set(meta.id,{score,s,meta});
        }
      }
      w.prs = [];
      for (const [id,{score,s,meta}] of session) {
        const prior = records.get(id);
        if (prior != null && score > prior + 1e-8) {
          const label = meta.type === 'weight_reps' ? 'Est. 1RM ' + mass(score) + ' ' + state.settings.unit : formatSetSummary(meta,s);
          w.prs.push(meta.name + ' (' + label + ')');
        }
        records.set(id,Math.max(prior ?? -Infinity, score));
      }
    }
  }

  function getExercisePRSet(exerciseId) {
    const type = getExerciseById(exerciseId).type;
    let bestSet = null;
    for (const w of state.workouts) {
      for (const ex of w.exercises.filter(e => e.exerciseId === exerciseId)) {
        for (const s of tr.working(ex)) {
          if (tr.valid(type,s) && (!bestSet || scoreSet(type,s) > scoreSet(type,bestSet))) bestSet = s;
        }
      }
    }
    if (!bestSet) return '—';
    if (type === 'reps_only') return `${bestSet.reps || 0} reps`;
    if (type === 'duration') return `${bestSet.durationSec || bestSet.reps || 0}s`;
    if (type === 'distance_duration') return `${bestSet.distance || 0}km/${bestSet.durationMin || 0}m`;
    const prefix = type === 'weighted_bodyweight' ? '+' : type === 'assisted_bodyweight' ? '-' : '';
    return `${prefix}${mass(bestSet.weight || 0)} × ${bestSet.reps || 0}`;
  }

  function getPreviousSet(exerciseId, setIndex) {
    const exMeta = getExerciseById(exerciseId);
    const type = exMeta.type || 'weight_reps';
    const sets = tr.working(previousExercise(exerciseId));
    const s = sets[setIndex];
    if (!s) return '—';
    if (type === 'duration') return s.durationSec + 's';
    if (type === 'distance_duration') return s.distance + 'km/' + s.durationMin + 'm';
    if (type === 'reps_only') return s.reps + ' reps';
    const prefix = type === 'weighted_bodyweight' ? '+' : type === 'assisted_bodyweight' ? '-' : '';
    return prefix + mass(s.weight || 0) + ' × ' + s.reps;
  }

  function matchesExerciseGroupFilter(ex, group, sub = 'all') {
    const tax = getExTaxonomy(ex);
    if (group && group !== 'all') {
      if (tax.muscleGroup !== group) return false;
      if (sub && sub !== 'all' && tax.subMuscle !== sub) return false;
    }
    return true;
  }

  // Typo-tolerant Damerau-Levenshtein distance with early exit
  function boundedDamerauDist(a, b, maxDist) {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > maxDist) return maxDist + 1;
    if (a === b) return 0;
    if (la === 0) return lb;
    if (lb === 0) return la;

    const d = Array.from({ length: la + 1 }, () => new Int16Array(lb + 1));
    for (let i = 0; i <= la; i++) d[i][0] = i;
    for (let j = 0; j <= lb; j++) d[0][j] = j;

    for (let i = 1; i <= la; i++) {
      let rowMin = maxDist + 1;
      for (let j = 1; j <= lb; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        let val = Math.min(
          d[i - 1][j] + 1,
          d[i][j - 1] + 1,
          d[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          val = Math.min(val, d[i - 2][j - 2] + 1);
        }
        d[i][j] = val;
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > maxDist) return maxDist + 1;
    }
    return d[la][lb];
  }

  const SEARCH_SHORTHAND = {
    db: 'dumbbell',
    bb: 'barbell',
    kb: 'kettlebell',
    bw: 'bodyweight',
    ohp: 'overhead',
    rdl: 'romanian',
    ext: 'extension',
    ekstensi: 'extension',
    kardio: 'cardio',
    bisep: 'bicep',
    trisep: 'tricep',
    biseps: 'bicep',
    triseps: 'tricep'
  };

  function normSearchText(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function matchTokenFuzzy(token, words, compactText) {
    if (!token) return 0;
    const alt = SEARCH_SHORTHAND[token];
    const candidates = alt ? [token, alt] : [token];

    let bestScore = 0;
    for (const cand of candidates) {
      // 1. Exact word or prefix match
      for (const w of words) {
        if (w === cand) return 100;
        if (w.startsWith(cand)) bestScore = Math.max(bestScore, 88);
        else if (cand.length >= 3 && w.includes(cand)) bestScore = Math.max(bestScore, 74);
      }
      if (bestScore >= 88) return bestScore;

      // 2. Compact compound match (e.g. "pushup" -> "push up", "skullcrusher" -> "skull crusher")
      if (cand.length >= 4 && compactText.includes(cand)) {
        bestScore = Math.max(bestScore, 78);
      }

      // 3. Typo-tolerant fuzzy match (Damerau-Levenshtein on full word & live typing prefix)
      const maxDist = cand.length <= 2 ? 0 : cand.length <= 5 ? 1 : cand.length <= 9 ? 2 : 3;
      if (maxDist > 0) {
        for (const w of words) {
          if (w.length < 2) continue;
          let dist = boundedDamerauDist(cand, w, maxDist);
          // Also check prefix of longer words so typos while typing still match (e.g. "extns" -> "extension")
          if (dist > maxDist && w.length > cand.length && cand.length >= 4) {
            const prefLen = Math.min(w.length, cand.length + 1);
            dist = Math.min(dist, boundedDamerauDist(cand, w.slice(0, cand.length), maxDist));
            if (dist > maxDist && prefLen > cand.length) {
              dist = Math.min(dist, boundedDamerauDist(cand, w.slice(0, prefLen), maxDist));
            }
          }
          if (dist <= maxDist) {
            // Penalize edits proportionally so closer matches always rank higher
            const sc = Math.max(20, 68 - dist * 20);
            if (sc > bestScore) bestScore = sc;
          }
        }
      }
    }
    return bestScore;
  }

  function scoreExerciseSearch(ex, query) {
    const cleanQ = normSearchText(query);
    if (!cleanQ) return 1;
    const tax = getExTaxonomy(ex);

    const nameNorm = normSearchText(ex.name);
    const nameCompact = nameNorm.replace(/\s+/g, '');
    const queryCompact = cleanQ.replace(/\s+/g, '');

    let bonus = 0;
    if (nameNorm === cleanQ) bonus = 300;
    else if (nameNorm.startsWith(cleanQ)) bonus = 220;
    else if (nameNorm.includes(cleanQ) || (queryCompact.length >= 4 && nameCompact.includes(queryCompact))) bonus = 160;

    const primaryStr = normSearchText([
      aliasIndex.get(ex.id) || demos.aliases(ex),
      ex.muscle,
      tMuscle(ex.muscle),
      tax.muscleGroup,
      tBodyGroup(tax.muscleGroup),
      tax.subMuscle.replace(/_/g, ' '),
      tSubMuscle(tax.subMuscle),
      ex.equipment,
      tEquip(ex.equipment)
    ].join(' '));
    const secStr = normSearchText((ex.secondary || []).map((m) => `${m} ${tMuscle(m)}`).join(' '));

    const nameWords = nameNorm ? nameNorm.split(' ') : [];
    const primaryWords = primaryStr ? primaryStr.split(' ') : [];
    const primaryCompact = primaryStr.replace(/\s+/g, '');
    const secWords = secStr ? secStr.split(' ') : [];
    const secCompact = secStr.replace(/\s+/g, '');
    const tokens = cleanQ.split(' ').filter(Boolean);

    let total = bonus;
    for (const tok of tokens) {
      const nameScore = matchTokenFuzzy(tok, nameWords, nameCompact);
      const primScore = nameScore >= 88 ? 0 : Math.round(matchTokenFuzzy(tok, primaryWords, primaryCompact) * 0.84);
      const secScore = (nameScore >= 88 || primScore >= 70) ? 0 : Math.round(matchTokenFuzzy(tok, secWords, secCompact) * 0.52);
      const tokBest = Math.max(nameScore, primScore, secScore);
      if (tokBest <= 0) return 0;
      total += tokBest;
    }

    return total;
  }

  function playRestBeep() {
    try {
      if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (_) {}
  }

  // --- Firebase Google Auth & Cloud Firestore Sync ---
  function getCloudApi() {
    return window.EIGHTBIT_CLOUD || null;
  }

  function getCloudUser() {
    const api = getCloudApi();
    return api ? api.getUser() : null;
  }

  function setSyncUI(status, text, visible = true) {
    const btn = document.getElementById('syncStatusBtn');
    const dot = document.getElementById('syncDot');
    const label = document.getElementById('syncLabel');
    if (!dot || !label) return;
    if (btn) btn.classList.toggle('hidden', !visible);
    dot.className = `sync-dot ${status}`;
    label.textContent = text;
  }

  let cloudBusy = false;
  let cloudConflictUid = null;

  function refreshSyncStatusUI() {
    const user = getCloudUser();
    if (user) {
      const shortName = user.displayName || (user.email ? user.email.split('@')[0] : '') || t('syncSynced');
      if (cloudConflictUid === user.uid) setSyncUI('sync-conflict', say('Konflik backup','Backup conflict'), true);
      else setSyncUI('online', shortName, true);
    } else {
      setSyncUI('offline', '', false);
    }
  }

  async function pushToDrive(silent = false) {
    const api = getCloudApi();
    const user = api?.getUser();
    if (!user || cloudBusy) return;
    cloudBusy = true;
    setSyncUI('syncing', t('syncSaving'), true);
    try {
      const sourceState = state;
      const payload = structuredClone({
        settings: {
          massUnit: 'kg',
          starredExercises: state.settings.starredExercises || [],
          smartFinish: state.settings.smartFinish !== false,
          reminderMinutes: state.settings.reminderMinutes ?? 15,
          haptic: Boolean(state.settings.haptic),
          lang: curLang(),
          theme: curTheme(),
          unit: state.settings.unit,
          defaultRestSec: state.settings.defaultRestSec,
          awards: state.settings.awards||{},
          muscleGoals: state.settings.muscleGoals||{},
          planner: state.settings.planner || null,
          gyms: state.settings.gyms || [],
          gymId: state.settings.gymId || '',
          dumbbellPerHand: Boolean(state.settings.dumbbellPerHand)
        },
        exercises: customExercises(),
        folders: state.folders,
        routines: state.routines,
        workouts: state.workouts,
        pinnedNotes: state.pinnedNotes,
        exerciseRestTimers: state.exerciseRestTimers,
        measurements: state.measurements
      });
      const baseline = state.settings.cloudBaseline;
      const expected = baseline?.uid === user.uid ? baseline.updatedAt : null;
      let result = await api.saveBackup(payload, expected, user.uid);
      if (result.conflict) {
        cloudConflictUid = user.uid;
        if (silent) return;
        const remote = result.remote;
        const deviceCount = payload.workouts.length;
        const cloudCount = remote?.workouts?.length ?? 0;
        const message = remote ? say(
          `Cadangan cloud berbeda. Perangkat ini punya ${deviceCount} sesi dan cloud punya ${cloudCount} sesi. Jika ingin memulihkan versi cloud, batalkan lalu pilih Pulihkan dari Cloud. Jika memilih Ganti Cadangan Cloud, versi cloud sekarang akan disimpan di Versi Cadangan Lokal sebelum diganti.`,
          `The cloud backup has a different version. This device has ${deviceCount} workouts and the cloud has ${cloudCount}. To restore the cloud version, cancel and choose Restore from Cloud. If you replace the cloud backup, its current version will first be saved under Backup Versions on this device.`)
          : say('Cadangan sebelumnya sudah dihapus. Buat cadangan cloud baru dari perangkat ini?',
            'The previous backup was deleted. Create a new cloud backup from this device?');
        const confirmText = remote ? say('Ganti cadangan cloud','Replace cloud backup') : say('Buat cadangan','Create backup');
        if (!await uiConfirm(message, { confirmText, danger:Boolean(remote) })) return;
        if (api.getUser()?.uid !== user.uid || state !== sourceState) return;
        if (remote && !await saveBackupVersion(say('Cloud sebelum diganti','Cloud before replacement'), remote)) return;
        result = await api.saveBackup(payload, remote ? String(remote.updatedAt ?? '') : null, user.uid);
        if (result.conflict) {
          await uiAlert(say('Cloud berubah lagi. Periksa cadangan terbaru sebelum mencoba ulang.',
            'The cloud backup changed again. Review the latest backup before retrying.'));
          return;
        }
      }
      if (api.getUser()?.uid !== user.uid || state !== sourceState) return;
      state.settings.cloudBaseline = { uid:user.uid, updatedAt:result.updatedAt };
      state.settings.lastSyncAt = result.updatedAt;
      cloudConflictUid = null;
      saveState();
      if (!silent) await uiAlert(t('alertDriveSaved'));
    } catch (err) {
      if (!silent) await uiAlert(t('alertDriveSaveErr', { msg: err.message }));
    } finally {
      cloudBusy = false;
      refreshSyncStatusUI();
    }
  }

  async function pullFromDrive(silent = false) {
    const api = getCloudApi();
    const user = api?.getUser();
    if (!user || cloudBusy) return;
    const activeSessionNotice = () => uiAlert(say('Selesaikan sesi aktif dulu.', 'Finish the active session first.'));
    if (state.activeWorkout) return activeSessionNotice();
    const localVersion = localStorage.getItem(STORAGE_KEY);
    cloudBusy = true;
    setSyncUI('syncing', t('syncPulling'), true);
    try {
      const remote = await api.loadBackup();
      if (!remote) {
        if (!silent) await uiAlert(t('alertDriveEmpty'));
        refreshSyncStatusUI();
        return;
      }
      if (Array.isArray(remote.exercises) && Array.isArray(remote.workouts)) {
        if (api.getUser()?.uid !== user.uid) return;
        if (state.activeWorkout) return await activeSessionNotice();
        if (!await snapshot(say('Sebelum pemulihan cloud','Before cloud restore'))) return;
        if (api.getUser()?.uid !== user.uid) return;
        if (state.activeWorkout) return await activeSessionNotice();
        if (localStorage.getItem(STORAGE_KEY) !== localVersion) {
          return await uiAlert(say('Data lokal berubah saat pemulihan. Buka lagi cadangan cloud untuk membandingkan versi terbaru.',
            'Local data changed during restore. Reopen the cloud backup to compare with the latest version.'));
        }
        tr.normalize(remote);
        state.exercises = mergeBuiltInExercises(remote.exercises);
        state.folders = Array.isArray(remote.folders) ? remote.folders : state.folders;
        state.routines = Array.isArray(remote.routines) ? remote.routines : state.routines;
        state.workouts = remote.workouts;
        state.pinnedNotes = remote.pinnedNotes || state.pinnedNotes;
        state.exerciseRestTimers = remote.exerciseRestTimers || state.exerciseRestTimers;
        state.measurements = Array.isArray(remote.measurements) ? remote.measurements : state.measurements;
        if (remote.settings) {
          for(const key of ['planner','gyms','gymId','muscleGoals','awards','starredExercises','smartFinish','reminderMinutes','haptic']) if(key in remote.settings) state.settings[key]=remote.settings[key];
          if (remote.settings.lang) state.settings.lang = remote.settings.lang;
          if (remote.settings.theme) state.settings.theme = remote.settings.theme;
          state.settings.unit = remote.settings.unit || state.settings.unit;
          state.settings.defaultRestSec = remote.settings.defaultRestSec || state.settings.defaultRestSec;
          state.settings.dumbbellPerHand = Boolean(remote.settings.dumbbellPerHand);
        }
        state.settings.cloudBaseline = { uid:user.uid, updatedAt:String(remote.updatedAt ?? '') };
        state.settings.lastSyncAt = new Date().toISOString();
        cloudConflictUid = null;
        saveState();
        applyTheme();
        applyStaticTranslations();
        renderAll();
        refreshSyncStatusUI();
        if (!silent) await uiAlert(t('alertDrivePulled'));
      }
    } catch (err) {
      if (!silent) await uiAlert(t('alertDrivePullErr', { msg: err.message }));
    } finally {
      cloudBusy = false;
      refreshSyncStatusUI();
    }
  }

  async function connectGoogleAccount(afterConnectAction = 'sync') {
    const api = getCloudApi();
    if (!api) {
      await uiAlert(t('alertGisNotReady'));
      return;
    }
    if (!api.isConfigured()) {
      await uiAlert(t('alertNeedClientId'));
      return;
    }
    setSyncUI('syncing', t('syncConnecting'), true);
    try {
      const user = await api.signInWithGoogle();
      if (!user) return; // redirect fallback
      state.settings.googleEmail = user.email || '';
      saveState();
      if (afterConnectAction === 'pull') {
        if (await uiConfirm(t('confirmPullDrive'), { danger: false })) await pullFromDrive(false);
      } else await pushToDrive(false);
      if (!document.getElementById('modalBackdrop').classList.contains('hidden')) openSettingsModal();
    } catch (err) {
      refreshSyncStatusUI();
      if (err && err.code !== 'auth/popup-closed-by-user') {
        await uiAlert(t('alertGoogleLoginErr', { err: err.message || err.code }));
      }
    }
  }

  async function disconnectGoogleAccount() {
    const api = getCloudApi();
    if (api) await api.signOutUser();
    state.settings.googleEmail = '';
    state.settings.lastSyncAt = null;
    delete state.settings.cloudBaseline;
    cloudConflictUid = null;
    saveState();
    refreshSyncStatusUI();
  }

  // --- Navigation & Header ---
  function visitTab(tab) {
    const parent={body:'history',exercises:'routines'}[tab]||tab;
    byId('libraryNav').hidden=parent!=='routines';
    byId('progressNav').hidden=parent!=='history';
    document.querySelectorAll('button[data-tab]').forEach(btn=>{
      const selected=btn.dataset.tab===(btn.classList.contains('nav-item')?parent:tab);
      btn.classList.toggle('active',selected);
      if(selected) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active',p.id==='tab-'+tab));
    const slot=byId(tab==='profile'?'profileSlot':'homeSlot');
    if(!slot.contains(byId('playerCard'))) slot.append(byId('playerCard'));
    if(tab==='history') renderHistory();
    if (tab === 'exercises') renderExercisesTab();
    if(tab==='body') renderBodyTab();
    if(tab==='routines') renderRoutines();
    if(tab==='workout') {
      if(byId('summaryDateLabel').dataset.day!==new Date().toDateString()) renderDashboardBento();
      else renderLaunch();
    }
    window.scrollTo(0,0);
  }

  function initNavigation() {
    document.querySelectorAll('button[data-tab]').forEach(b=>b.onclick=()=>visitTab(b.dataset.tab));
    byId('quickWorkout').onclick=()=>state.activeWorkout?openActiveWorkoutSheet():openStartWorkoutModal();
    byId('profileSettings').onclick=openSettingsModal;
    byId('profileGym').onclick=()=>openGym();
    byId('finishPrompt').querySelector('.btn-primary').onclick=()=>finishWorkout();
    byId('finishPrompt').querySelector('.btn-ghost').onclick=()=>{byId('finishPrompt').hidden=true;};
  }

  function renderHeaderStats() {
    const el = document.getElementById('headerStats');
    if (!el) return;
    const total = state.workouts.length;
    el.textContent = total > 0
      ? t('headerSubCount', { wkCount: total, exCount: state.exercises.length })
      : t('headerSubEmpty', { exCount: state.exercises.length });
  }

  function pixelArt(level, icon = 'hero') {
    const sprites = {
      hero: [
        '......kkkk......','.....kaaaak.....','....kaawaaak....','....kssssssk....',
        '....kskssksk....','....kssssssk....','.kk..kssssk..kk.','kwwk..kaak..kwwk',
        'kggkskaaaakskggk','kggkskawwakskggk','kwwk.kkaaak.kwwk','.kk..kggggk..kk.',
        '.....kkggkk.....','.....kk..kk.....','....kaa..aak....','....kkk..kkk....'
      ],
      cup: ['.aaaaaaa.','a.aaaaa.a','a.aaaaa.a','.aaaaaaa.','...aaa...','....a....','...aaa...','..aaaaa..'],
      bolt: ['....aa..','...aa...','..aa....','.aaaaaa.','....aa..','...aa...','..aa....','.a......'],
      star: ['....a....','...aaa...','...aaa...','aaaaaaaaa','.aaaaaaa.','..aaaaa..','..aa.aa..','.aa...aa.']
    };
    const rows = sprites[icon];
    const palette = { k: '#142345', w: '#ffffff', s: '#ffb875', g: '#8598bc',
      a: icon === 'hero' ? ['#48abff','#43e7c2','#bb8dff','#ffcb49','#fb7185'][tr.tier(level)] : '#ffbe38' };
    if(icon==='hero'){
      const stage=tr.tier(level);
      if(stage>=1) rows[2]='...kaawwwwaak...';
      if(stage>=2){ rows[6]='.kk.aksssska.kk.';rows[8]='kggkwaaaaawkwggk';rows[11]='.kk.akggggka.kk.'; }
      if(stage>=3){ rows[0]='....a..aa..a....'; rows[1]='....kaawwaak....';rows[9]='kggkskawwakskggk'; }
      if(stage>=4){ rows[0]='..w.a.waaw.a.w..';rows[3]='.a..kssssssk..a.';rows[7]='kwwkaakaakaakwwk';rows[12]='...aakkggkkaa...'; }
    }
    // A single path per color keeps the pixel art compact on small devices.
    const paths={};
    rows.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(c!=='.') paths[c]=(paths[c]||'')+`M${x} ${y}h1v1h-1z`;
    }));
    return `<svg aria-hidden="true" class="pixel-${icon}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${Object.entries(paths).map(([c,d])=>`<path fill="${palette[c]}" d="${d}"/>`).join('')}</svg>`;
  }

  const byId = id => document.getElementById(id);
  const gymProfile = () => state.settings.gyms?.find(g=>g.id===state.settings.gymId);
  const gearFor = id => gymProfile()?.items?.[id] || {};
  const planWeek = () => tr.weekPlan(state.routines.filter(r=>!r.archived),state.workouts,state.settings.planner);
  function coachModal(title,body) {
    openModal(`<div class="modal-header"><h3>${esc(title)}</h3><button class="btn btn-ghost btn-xs" id="coachClose">${esc(t('btnClose'))}</button></div>
      <div class="coach-form">${body}</div>`);
    byId('coachClose').onclick=closeModal;
  }

  function renderWeek(week) {
    const box = byId('weeklyPlan');
    box.innerHTML = `<div class="plan-head">
      <button id="planEdit">${say('Target hari','Training days')} · ${week.count}/${week.goal} <span>✎</span></button>
      <button id="myGym">${esc(gymProfile()?.name || 'My Gym')}</button></div>
      <div class="plan-days">${week.slots.map(({date,routine,done,matched},i)=>
        `<button data-weekday="${i}" aria-current="${i===week.index?'date':'false'}" class="${done?'logged':''}"
          aria-label="${esc(date.toLocaleDateString(localeTag(),{weekday:'long',day:'numeric'})+' · '+(routine?.name || say('Istirahat','Rest'))+(done?say(' · selesai',' · completed'):''))}"
          title="${esc(routine?.name || say('Istirahat','Rest'))}">
          <small>${date.toLocaleDateString(localeTag(),{weekday:'short'})}</small>
          <b>${done?'✓':date.getDate()}</b>
          <span>${done&&!matched?say('Sesi','Done'):routine?esc(routine.name.split(/[•|]/).pop().trim().replace(/^(Legs|Kaki) & Core$/i,'$1')):'—'}</span></button>`).join('')}</div>`;
    byId('planEdit').onclick=()=>editWeek();
    byId('myGym').onclick=()=>openGym();
    box.querySelectorAll('[data-weekday]').forEach(b=>b.onclick=()=>editWeek(+b.dataset.weekday));
  }

  function editWeek(day) {
    const week=planWeek(), prefs=state.settings.planner||{};
    const once=day!=null || prefs.week===week.monday;
    coachModal(say('Jadwal latihan','Workout planner'),`
      <label>${say('Jadwal','Schedule')}<select class="input" id="scope">
        <option value="base">${say('Setiap minggu','Repeat weekly')}</option>
        <option value="once" ${once?'selected':''}>${say('Hanya minggu ini','This week only')}</option></select></label>
      <div class="muted">${say('Pindahkan sesi dengan mengganti hari asal dan tujuan. Target dan mode berlaku setiap minggu.','To move a session, change both days. Goal and mode apply every week.')}</div>
      ${week.slots.map(({date},i)=>`<label class="plan-line">${date.toLocaleDateString(localeTag(),{weekday:'short',day:'numeric'})}
        <select class="input" id="day${i}"><option value="">${say('Istirahat','Rest')}</option>
        ${state.routines.filter(r=>!r.archived&&r.exercises.length).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>`).join('')}
      <label class="plan-line">${say('Target hari','Day goal')}<input class="input" type="number" min="1" max="7" id="weekGoal" value="${esc(week.goal)}"></label>
      <label><input id="sequence" type="checkbox" ${prefs.sequence?'checked':''}> ${say('Ikuti urutan sesi, abaikan hari','Follow routine order instead of weekdays')}</label>
      <button class="btn btn-primary" id="weekSave">${esc(t('btnSave'))}</button>`);
    const fill = () => week.slots.forEach((s,i)=>byId('day'+i).value=(byId('scope').value==='once'?s.routine?.id:week.base[i])||'');
    byId('scope').onchange=fill;
    fill();
    if(day!=null) byId('day'+day).focus();
    byId('weekSave').onclick=()=>{
      const days=week.slots.map((_,i)=>byId('day'+i).value);
      const single=byId('scope').value==='once';
      if(!byId('weekGoal').reportValidity()) return;
      state.settings.planner={days:single?week.base:days,goal:+byId('weekGoal').value||3,sequence:byId('sequence').checked,
        ...(single?{week:week.monday,override:days}:{})};
      saveState(); closeModal(); renderLaunch();
    };
  }

  function exerciseSearch(exercises,select) {
    const list=byId('gearList'), input=byId('gearSearch');
    const draw=()=>{
      const words=input.value.toLowerCase().trim().split(/\s+/);
      const options=exercises.filter(e=>words.every(w=>(e.name+' '+e.equipment+' '+e.muscle).toLowerCase().includes(w))).slice(0,50);
      list.innerHTML=options.map((e,i)=>`<button class="gear-option" data-pick="${i}">
        <b>${esc(e.name)}</b><small>${esc(e.equipment)} ${gearFor(e.id).unavailable?'×':gymProfile()?.items?.[e.id]?'✓':''}</small></button>`).join('') || esc(say('Tidak ditemukan','No matches'));
      list.querySelectorAll('button').forEach(b=>b.onclick=()=>select(options[+b.dataset.pick]));
    };
    input.oninput=draw; draw();
  }
  const searchBox = () => `<input class="input" id="gearSearch" type="search" placeholder="${say('Cari gerakan atau alat','Search exercise or equipment')}"><div id="gearList"></div>`;
  function openGym(item) {
    const gym=gymProfile(), gyms=state.settings.gyms||[];
    coachModal('My Gym',`
      ${gyms.length?`<select class="input" aria-label="Gym" id="gymSelect">${gyms.map(g=>`<option value="${esc(g.id)}" ${g===gym?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`:''}
      <form id="newGym" class="gym-create">
        <input class="input" required maxlength="38" placeholder="${say('Nama lokasi','Gym name')}" id="gymName">
        <button class="btn btn-secondary">+ ${say('Lokasi','Location')}</button></form>
      <p class="muted">${say('Pilih gerakan untuk menyimpan alat, beban dan posisi di lokasi ini.','Choose an exercise to save its equipment, weights and setup at this gym.')}</p>
      ${gym?searchBox():''}`);
    const activate=id=>{
      state.settings.gymId=id; saveState(); renderLaunch();
      if(state.activeWorkout) renderActiveWorkout();
      if(item) editGear(item); else openGym();
    };
    byId('newGym').onsubmit=e=>{
      e.preventDefault();
      const name=byId('gymName').value.trim();
      if(!name) return;
      const id=uid('gym');
      state.settings.gyms=[...gyms,{id,name,items:{}}];
      activate(id);
    };
    if(!gym) return;
    byId('gymSelect').onchange=e=>activate(e.target.value);
    const used=new Set(state.routines.flatMap(r=>r.exercises.map(x=>x.exerciseId)));
    const rank=e=>gym.items?.[e.id]?0:used.has(e.id)?1:2;
    exerciseSearch([...state.exercises].sort((a,b)=>rank(a)-rank(b)),editGear);
  }

  function editGear(ex) {
    const gym=gymProfile();
    if(!gym) return openGym(ex);
    const item=gearFor(ex.id);
    const key='gym-photo:'+gym.id+':'+ex.id;
    let photo=localStorage.getItem(key)||'';
    const previous=tr.working(previousExercise(ex.id));
    coachModal(ex.name,`
      <button class="btn btn-secondary" id="gearBack">← ${esc(gym.name)}</button>
      ${previous.length?`<small>PREV · ${esc(previous.map(s=>formatSetSummary(ex,s)).join(' / '))}</small>`:''}
      <form class="coach-form" id="gearForm">
        <label><input type="checkbox" id="available" ${item.unavailable?'':'checked'}> ${say('Alat tersedia','Equipment available')}</label>
        <div class="gear-cols">${[['step',say('Interval','Increment')],['base',say('Beban awal','Starting load')]].map(([k,label])=>`
          <label>${label} (kg)<input class="input" id="gear-${k}" type="number" min="${k==='step'?0.01:0}" step="any" placeholder="${k==='step'?2.5:0}" value="${esc(item[k]??'')}"></label>`).join('')}</div>
        <label>${say('Pilihan beban (kg), pisahkan dengan koma','Available weights (kg), comma separated')}
          <input class="input" id="gearWeights" placeholder="5, 7.5, 10, 12.5" value="${esc((item.weights||[]).join(', '))}"></label>
        <label>${say('Posisi kursi, pin dan pegangan','Seat, pin and grip')}<input class="input" id="setup" maxlength="180" value="${esc(item.note||'')}"></label>
        <label>${say('Foto alat · hanya perangkat ini','Equipment photo · this device only')}<input class="input" type="file" accept="image/*" id="gearPhoto"></label>
        <img id="gearThumb" alt="" width="140" hidden>
        <button class="btn btn-ghost" type="button" id="clearPhoto">${say('Hapus foto','Remove photo')}</button>
        <button id="gearSave" class="btn btn-primary">${esc(t('btnSave'))}</button>
      </form>`);
    byId('gearBack').onclick=()=>openGym();
    const preview=()=>{
      const img=byId('gearThumb');
      img.hidden=byId('clearPhoto').hidden=!photo;
      if(photo) img.src=photo;
    };
    preview();
    byId('clearPhoto').onclick=()=>{photo='';byId('gearPhoto').value='';preview();};
    byId('gearPhoto').onchange=async e=>{
      const file=e.target.files[0], save=byId('gearSave');
      if(!file) return;
      save.disabled=true;
      try {
        const bitmap=await createImageBitmap(file);
        const canvas=document.createElement('canvas'), scale=Math.min(1,420/Math.max(bitmap.width,bitmap.height));
        canvas.width=bitmap.width*scale; canvas.height=bitmap.height*scale;
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        bitmap.close();
        if(save.isConnected){photo=canvas.toDataURL('image/jpeg',0.7);preview();}
      }catch{uiAlert(say('Foto tidak dapat dibaca','Cannot read image'));}
      finally{save.disabled=false;}
    };
    byId('gearForm').onsubmit=e=>{
      e.preventDefault();
      const raw=byId('gearWeights').value.trim();
      const weights=raw?raw.split(',').map(n=>+n.trim()):[];
      if(weights.some(n=>!Number.isFinite(n)||n<=0)) return uiAlert(say('Periksa beban','Check available weights'));
      const entry={note:byId('setup').value.trim(),unavailable:!byId('available').checked,
        step:+byId('gear-step').value||2.5,base:+byId('gear-base').value||0,weights:[...new Set(weights)].sort((a,b)=>a-b)};
      const old=gym.items[ex.id];
      try {
        gym.items[ex.id]=entry; saveState();
        if(photo) localStorage.setItem(key,photo); else localStorage.removeItem(key);
      }catch{
        if(old) gym.items[ex.id]=old; else delete gym.items[ex.id];
        saveState(); return uiAlert(say('Penyimpanan penuh. Coba tanpa foto.','Storage full. Try without a photo.'));
      }
      if(state.activeWorkout){closeModal();renderActiveWorkout();}else openGym();
    };
  }

  // Keep short-lived undo history scoped to the current workout.
  let undoFor, undoStack=[];
  function checkpoint(routine=null) {
    const wk=state.activeWorkout;
    if(!wk) return;
    if(undoFor!==wk){undoFor=wk;undoStack=[];}
    undoStack.push({restEndTime,exercises:structuredClone(wk.exercises),routine:routine && structuredClone(routine)});
    if(undoStack.length>30) undoStack.shift();
    byId('sessionUndo').disabled=false;
  }

  function sessionTools(wk) {
    byId('sessionTools').innerHTML=`
      <button id="fillPrevious">${say('Salin semua PREV','Fill previous')}</button>
      <button id="fillTargets">${say('Terapkan target','Apply all targets')}</button>
      <button id="sessionUndo" ${undoFor===wk&&undoStack.length?'':'disabled'}>↶ ${say('Urungkan','Undo')}</button>`;
    byId('sessionUndo').onclick=()=>{
      const snap=undoStack.pop();
      if(!snap || undoFor!==wk) return;
      const routine=snap.routine && state.routines.find(r=>r.id===snap.routine.id);
      if(routine) {routine.exercises=snap.routine.exercises;renderRoutines();}
      wk.exercises=snap.exercises;
      awardEvent('undo');
      if(snap.restEndTime!==restEndTime) {
        stopRestTimer();
        if(snap.restEndTime>Date.now()) startRestTimer(5,snap.restEndTime);
      }
      saveState();renderActiveWorkout();
    };
    const fill=targets=>{
      const draft=structuredClone(wk.exercises);
      let changed=0;
      for(const entry of draft) {
        const meta=getExerciseById(entry.exerciseId);
        if(gearFor(meta.id).unavailable) continue;
        const source=targets?goalsFor(entry,meta):tr.working(previousExercise(meta.id));
        changed+=tr.fillSets(entry.sets,source,meta.type);
      }
      if(!changed) return uiAlert(say('Tidak ada set kosong dengan riwayat yang cocok.','No empty sets with matching history.'));
      checkpoint();wk.exercises=draft;saveState();renderActiveWorkout();
    };
    byId('fillPrevious').onclick=()=>fill(false);
    byId('fillTargets').onclick=()=>fill(true);
  }

  function goalsFor(entry,meta) {
    const plan=state.routines.find(r=>r.id===state.activeWorkout.routineId)?.exercises.find(e=>e.exerciseId===entry.exerciseId);
    const history=state.workouts.map(w=>w.exercises.find(e=>e.exerciseId===entry.exerciseId && tr.working(e).length)).filter(Boolean).slice(0,2);
    const goals=tr.setGoals(meta.type,history,plan,gearFor(meta.id));
    const prev=tr.working(history[0]);
    return goals.map((goal,i)=>goal && ({...goal,type:prev[i].type}));
  }

  function swapExercise(index) {
    const wk=state.activeWorkout, entry=wk.exercises[index];
    const meta=getExerciseById(entry.exerciseId);
    const routine=state.routines.find(r=>r.id===wk.routineId);
    const slot=!entry.swappedOut && routine?.exercises.find(e=>e.exerciseId===(entry.originalId||meta.id));
    const checked=entry.sets.filter(s=>s.completed);
    const count=entry.sets.filter(s=>!s.completed && s.type!=='warmup').length || 1;
    const options=state.exercises.filter(e=>!wk.exercises.some(x=>x.exerciseId===e.id) && !gearFor(e.id).unavailable);
    const rank=e=>(e.muscle===meta.muscle?0:e.muscleGroup===meta.muscleGroup?4:8)+(gymProfile()?.items[e.id]?0:2)+(e.type===meta.type?0:1);
    options.sort((a,b)=>rank(a)-rank(b));
    coachModal(say('Ganti gerakan','Swap exercise'),`
      <b>${esc(meta.name)}</b>
      <div class="muted">${say('Set selesai tetap di gerakan asal. Set belum selesai akan direset.','Completed sets stay with the original exercise. Unfinished sets will be reset.')}</div>
      ${slot?`<label><input type="checkbox" id="updatePlan"> ${say('Ubah juga rutinitas','Also update routine')} · ${esc(routine.name)}</label>`:''}
      ${searchBox()}`);
    exerciseSearch(options,async replacement=>{
      const permanent=!!byId('updatePlan')?.checked;
      const filled=entry.sets.some(s=>!s.completed && tr.fields.some(k=>s[k]!=null && s[k]!==''));
      if((permanent||filled) && !await uiConfirm(say('Ganti dengan ','Swap for ')+replacement.name+'?',{danger:false})) return;
      if(state.activeWorkout!==wk || wk.exercises[index]!==entry) return;
      if(permanent && !await snapshot(say('Sebelum ganti gerakan','Before routine swap'))) return;
      checkpoint(permanent?routine:null);
      const fresh={exerciseId:replacement.id,originalId:permanent?replacement.id:entry.originalId||meta.id,
        supersetGroup:entry.supersetGroup,sets:Array.from({length:count},()=>makeEmptySet(replacement.type))};
      if(checked.length){entry.swappedOut=true;entry.sets=checked;wk.exercises.splice(index+1,0,fresh);}
      else wk.exercises[index]=fresh;
      if(permanent){slot.exerciseId=replacement.id;renderRoutines();}
      awardEvent('swap');
      noteActivity();saveState();closeModal();renderActiveWorkout();
    });
  }

  function compareSets(w,ex,meta) {
    const past=state.workouts.slice(state.workouts.indexOf(w)+1);
    const prior=past.find(p=>p.exercises.some(e=>e.exerciseId===meta.id && tr.working(e).length));
    if(!prior) return '';
    const old=tr.working(prior.exercises.find(e=>e.exerciseId===meta.id)), current=tr.working(ex);
    if(!current.length) return '';
    const delta=(a,b,unit)=>{
      const change=+(b-a).toFixed(2);
      return change?(change>0?'+':'')+change+' '+unit:'';
    };
    const diff=(a,b)=>{
      if(!a||!b) return a?'—':say('Baru','New');
      if(meta.type==='duration') return delta(a.durationSec,b.durationSec,'s')||'=';
      if(meta.type==='distance_duration') return [delta(a.distance,b.distance,'km'),delta(a.durationMin,b.durationMin,'min')].filter(Boolean).join(' · ')||'=';
      return [delta(mass(a.weight||0),mass(b.weight||0),state.settings.unit),delta(a.reps,b.reps,'reps')].filter(Boolean).join(' · ')||'=';
    };
    const describe=s=>s?esc(formatSetSummary(meta,s)):'—';
    return `<details class="comparison"><summary>${say('Bandingkan','Compare')} · ${formatDate(prior.date)}</summary>
      <table><thead><tr><th>#</th><th>PREV</th><th>${say('Sesi ini','This session')}</th><th>Δ</th></tr></thead>
      <tbody>${Array.from({length:Math.max(old.length,current.length)},(_,i)=>`<tr><td>${i+1}</td><td>${describe(old[i])}</td>
      <td>${describe(current[i])}</td><td>${esc(diff(old[i],current[i]))}</td></tr>`).join('')}</tbody></table></details>`;
  }

  function renderLaunch() {
    const week=planWeek();
    renderWeek(week);
    const next=week.next;
    const estimate=tr.estimateMinutes(next,state.workouts);
    const active = state.activeWorkout;
    if(!active) byId('quickWorkout').querySelector('span').textContent=t('sessionLabel');
    const item = active || next;
    const last = next && state.workouts.find(w => w.routineId === next.id && w.durationSec >= 60);
    const box = document.getElementById('launchPad');
    const count = item?.exercises.reduce((n,e) => n + (e.sets?.length ?? (+e.targetSets || 3)),0);
    const folder = state.folders.find(f => f.id === next?.folderId);
    const title = item?.name || (week.sequence ? say('Latihan bebas','Free workout') : say('Hari istirahat','Rest day'));
    const parts = title.match(/^(.+?)\s+(\([^()]+\))$/);
    const heading = active ? say('Sesi aktif','In progress') : week.sequence ? say('Latihan berikutnya','Next workout') :
      week.slots[week.index].matched ? say('Hari ini · selesai','Today · completed') : say('Hari ini','Today');
    box.innerHTML = `
      <img class="launch-art" src="./dumbbell.svg" width="140" height="104" alt="">
      <div class="launch-copy">
        <div class="quest-label">${heading}${!active && folder ? ' · ' + esc(folder.name) : ''}</div>
        <h3>${parts ? esc(parts[1]) + ' <span>' + esc(parts[2]) + '</span>' : esc(title)}</h3>
        <p>${item ? `${item.exercises.length} ${say('gerakan','exercises')} · ${count} ${say('set',count===1?'set':'sets')}` : say('Pilih gerakan saat latihan','Add exercises as you go')}</p>
        ${estimate && !active ? `<small>${say('Estimasi','Estimate')} · ~${estimate} min</small>` : ''}
        ${last && !active ? `<small>${say('Durasi terakhir','Last session')} · ${formatDuration(last.durationSec)}</small>` : ''}
      </div>
      <button class="btn btn-primary btn-block"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1.5 14 8 3 14.5Z"/></svg>${active ? say('Lanjutkan latihan','Resume workout') : !next ? say('Latihan bebas','Free workout') : say('Mulai latihan','Start workout')}</button>`;
    box.querySelector('button').onclick = () => active ? openActiveWorkoutSheet() : next ? startWorkoutFromRoutine(next.id) : startEmptyWorkout();
    document.getElementById('freeSession').textContent = say('+ Latihan bebas','+ Free workout');
    document.getElementById('startEmptyWorkoutBtn').textContent = say('Pilih rutinitas','Pick routine');
  }

  function awardsForPlayer(){
    return GymAwards.evaluate(state,tr,scoreSet);
  }

  function playerStats(awards=awardsForPlayer()){
    const base=tr.reward(state.workouts,getWeekKey);
    const xp=base.xp+awards.xp;
    return {...base,xp,level:1+Math.floor(xp/300)};
  }

  function awardOptions(){
    return state.settings.awards??={};
  }

  function awardEvent(key){
    const options=awardOptions();
    options.events??={};
    if(options.events[key]) return;
    options.events[key]=new Date().toISOString();
    saveState();
    renderPlayer();
    const item=GymAwards.catalog.find(a=>a.key===key);
    if(item) announceAwards([item]);
  }

  function checkCollection(){
    const options=state.settings.awards;
    if(!options?.events?.custom && state.exercises.some(e=>!defaultTypes.has(e.id))) awardEvent('custom');
    if(!options?.events?.architect && state.routines.filter(r=>!DEFAULT_ROUTINES.some(d=>d.id===r.id)).length>=5) awardEvent('architect');
    const week=planWeek();
    if(!week.sequence && !week.slots[week.index].routine) awardEvent('rest');
  }

  let initialAwards=true;
  function announceAwards(items){
    if(initialAwards || !items.length) return;
    byId('awardToast')?.remove();
    const el=document.createElement('div');
    el.id='awardToast';el.setAttribute('role','status');
    el.style.setProperty('--rare',GymAwards.colors[items[0].rank]);
    const points=items.reduce((n,a)=>n+a.points,0);
    el.innerHTML=AwardArt.icon(items[0])+`<div><small>${say('Pencapaian baru','Achievement unlocked')} · +${points} XP</small>
      <b>${esc(items[0].name)}${items.length>1?' +'+(items.length-1):''}</b></div>`;
    document.body.append(el);
    setTimeout(()=>el.remove(),3800);
    if(state.settings.awards?.sound===false) return;
    // Single synthesized arcade chirp.
    try{
      const audio=new AudioContext(),wave=audio.createOscillator(),gain=audio.createGain();
      wave.type='square';wave.frequency.setValueAtTime(340,audio.currentTime);
      wave.frequency.exponentialRampToValueAtTime(1320,audio.currentTime+.14);
      gain.gain.setValueAtTime(.025,audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.24);
      wave.connect(gain).connect(audio.destination);wave.onended=()=>audio.close();
      wave.start();wave.stop(audio.currentTime+.25);
    }catch{}
  }

  const awardName=a=>a.name.split(' · ')[0];
  const rarityLabel=a=>GymAwards.rarity[a.rank];
  function awardText(a){
    const [en,id]=a.description.split('|');
    return say((/^\d/.test(id)?'':en.match(/^[\d,]+ /)?.[0]?.replaceAll(',','.')||'')+id,en);
  }
  function awardPins(won){
    const ids=state.settings.awards?.pins||[];
    return won.filter(a=>ids.includes(a.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).slice(0,3);
  }

  function awardBar(awards) {
    const {list,won}=awards;
    const title=won.find(a=>a.id===state.settings.awards?.title);
    const pins=awardPins(won);
    return `<button id="openAwards" class="award-bar">
      <span><b>${say('Pencapaian','Achievements')} · ${won.length}/${list.length}</b>
      <small>${title?esc(awardName(title)):'+'+awards.xp.toLocaleString(localeTag())+' XP'}</small></span>
      <span class="pin-strip">${(pins.length?pins:won.slice(0,3)).map(a=>AwardArt.icon(a)).join('')}</span>
      <span aria-hidden="true">›</span></button>`;
  }

  function openAwards(){
    const options=awardOptions(), root=byId('modalContent');
    let awards=awardsForPlayer(),filter='all',status='all',rarity='all',query='',scroll=0;
    const groups=curLang()==='en'?GymAwards.groups:['Perjalanan','Konsistensi','Kekuatan','Volume','Otot','Gerakan','Gaya hidup','Rahasia'];
    const secret=a=>a.rank===6 && !a.date;
    const shownBySection = new Map();
    const row=a=>{
      const hidden=secret(a);
      const percent=Math.min(100,100*a.value/a.goal);
      const selected=awardPins(awards.won).includes(a);
      const number=n=>Math.floor(n).toLocaleString(localeTag());
      return `<button data-award="${a.id}" class="award-row ${a.date?'earned':''}" style="--rare:${GymAwards.colors[a.rank]}">
        <span class="award-tile">${AwardArt.icon(a,hidden)}</span>
        <span class="award-copy"><small>${rarityLabel(a)}${a.date?' · ✓':''}${selected?' · ★':''}</small>
        <b>${hidden?'???':esc(a.name)}</b>
        ${hidden?`<span>${say('Syarat tersembunyi','Hidden challenge')}</span>`:
          a.date?`<span>${new Date(a.date).toLocaleDateString(localeTag(),{month:'short',day:'numeric',year:'numeric'})}</span>`:
          `<span>${esc(awardText(a))}</span><span class="award-meter"><i style="width:${percent}%"></i></span>`}
        </span>
        <span class="award-amount">${a.date?'+'+a.points+' XP':hidden?'?':number(a.value)+'/'+number(a.goal)}</span></button>`;
    };
    function renderRows(){
      const results=awards.list.filter(a=>(filter==='all'||a.group===+filter)
        &&(rarity==='all'||a.rank===+rarity)
        &&(status==='all'||(status==='won')===!!a.date)
        && (!query||(!secret(a)&&[a.name,awardText(a),rarityLabel(a)].join(' ').toLowerCase().includes(query))));
      const collected=awards.won.filter(a=>results.includes(a));
      const locked=results.filter(a=>!a.date&&!secret(a)).sort((a,b)=>b.value/b.goal-a.value/a.goal);
      const hidden=results.filter(secret);
      const close=locked.filter(a=>a.value>0).slice(0,3);
      const section = (key, name, items) => {
        if (!items.length) return '';
        const end = Math.min(shownBySection.get(key) ?? 12, items.length);
        return `<section><h4>${esc(name)} · ${items.length}</h4><div class="badge-grid">${items.slice(0, end).map(row).join('')}</div>
          ${end < items.length ? moreButton(end, items.length, key) : ''}</section>`;
      };
      byId('awardResults').innerHTML=results.length?
        section('recent',say('Baru terbuka','Recently unlocked'),collected.slice(0,3))+
        section('close',say('Hampir tercapai','Almost there'),close)+
        section('earned',say('Koleksi','Collection'),collected.slice(3))+
        section('locked',say('Belum terbuka','Locked'),locked.slice(close.length))+
        section('secret',say('Rahasia','Secret'),hidden):
        `<p class="muted">${say('Tidak ada pencapaian yang cocok.','No matching achievements.')}</p>`;
    }
    function draw(){
      const {won,list,xp}=awards;
      const pins=awardPins(won);
      const title=won.find(a=>a.id===options.title);
      openModal(`<div class="modal-header"><h3>${say('Pencapaian','Achievements')}</h3><button class="btn btn-ghost btn-xs" id="awardClose">${esc(t('btnClose'))}</button></div>
        <div id="awardHub">
          <div class="award-hero">
            <div><small>${title?esc(awardName(title)):say('Koleksi pribadi','My collection')}</small>
            <strong>${won.length}<span> / ${list.length}</span></strong>
            <span>+${xp.toLocaleString(localeTag())} XP</span></div>
            <div class="award-slots">${[0,1,2].map(i=>pins[i]?`<button data-award="${pins[i].id}" aria-label="${esc(pins[i].name)}">${AwardArt.icon(pins[i])}</button>`:'<span>☆</span>').join('')}</div>
            <progress value="${won.length}" max="${list.length}" aria-label="Achievements"></progress>
          </div>
          <details class="award-prefs"><summary>${say('Profil dan hadiah','Profile & rewards')}</summary>
            <p>${say('Buka badge yang diraih untuk memasang gelar atau hingga tiga favorit. Profil menampilkan tiga badge terbaru bila belum ada favorit.','Open a badge you earned to equip a title or pin up to three favorites. Your latest badges appear until you pin one.')}</p>
            <label><input id="awardSound" type="checkbox" ${options.sound!==false?'checked':''}> ${say('Efek suara','Sound effect')}</label>
            <form id="awardBirthday">
              <label>${say('Ulang tahun opsional · hari dan bulan','Optional birthday · day and month')}</label>
              <div><input class="input" aria-label="${say('Hari','Day')}" type="number" min="1" max="31" placeholder="DD" value="${esc(options.birthday?.split('-')[1]||'')}">
              <input class="input" aria-label="${say('Bulan','Month')}" type="number" min="1" max="12" placeholder="MM" value="${esc(options.birthday?.split('-')[0]||'')}">
              <button class="btn btn-secondary">${esc(t('btnSave'))}</button></div></form>
            <div class="award-values">${GymAwards.rarity.map((r,i)=>`<span>${r} · ${[25,50,100,250,500,1000,100][i]} XP</span>`).join('')}</div>
          </details>
          <div class="award-filters">
            <input class="input" type="search" id="awardQuery" placeholder="${say('Cari pencapaian','Search achievements')}" value="${esc(query)}">
            <select id="awardFilter" class="input" aria-label="${say('Kategori','Category')}"><option value="all">${say('Semua kategori','All categories')}</option>
            ${groups.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
            <select class="input" id="awardStatus" aria-label="Status"><option value="all">${say('Semua','All')}</option>
            <option value="won">${say('Diraih','Earned')}</option><option value="lost">${say('Terkunci','Locked')}</option></select>
            <select class="input" id="rarityFilter" aria-label="Rarity"><option value="all">${say('Semua tingkat','All rarities')}</option>
            ${GymAwards.rarity.map((r,i)=>`<option value="${i}">${r}</option>`).join('')}</select>
          </div><div id="awardResults"></div>
        </div>`);
      byId('awardClose').onclick=closeModal;
      byId('awardSound').onchange=e=>{options.sound=e.target.checked;saveState();};
      byId('awardBirthday').onsubmit=e=>{
        e.preventDefault();
        const [d,m]=[...e.target.querySelectorAll('input')].map(el=>+el.value);
        if((d||m)&&(!d||!m||d>new Date(2000,m,0).getDate())) return uiAlert(say('Periksa tanggal.','Check the date.'));
        options.birthday=m?m+'-'+d:'';
        saveState();renderPlayer();awards=awardsForPlayer();draw();
      };
      const resetResults = () => {
        shownBySection.clear();
        renderRows();
      };
      byId('rarityFilter').value=rarity;
      byId('rarityFilter').onchange=e=>{rarity=e.target.value;resetResults();};
      byId('awardFilter').value=filter;
      byId('awardStatus').value=status;
      byId('awardFilter').onchange=e=>{filter=e.target.value;resetResults();};
      byId('awardStatus').onchange=e=>{status=e.target.value;resetResults();};
      byId('awardQuery').oninput=e=>{query=e.target.value.toLowerCase().trim();resetResults();};
      byId('awardHub').onclick=e=>{
        const more = e.target.closest('[data-award-section]');
        if (more) {
          const firstNew = Number(more.dataset.showMore);
          const sectionIndex = [...byId('awardResults').children].indexOf(more.closest('section'));
          shownBySection.set(more.dataset.awardSection, firstNew + 12);
          renderRows();
          byId('awardResults').children[sectionIndex].querySelectorAll('[data-award]')[firstNew]?.focus();
          return;
        }
        const button=e.target.closest('[data-award]');
        if(!button) return;
        scroll=root.scrollTop;
        detail(list.find(a=>a.id===button.dataset.award));
      };
      renderRows();root.scrollTop=scroll;
    }
    function detail(a){
      const pinned=awardPins(awards.won).map(x=>x.id),isPin=pinned.includes(a.id),equipped=options.title===a.id;
      const hidden=secret(a);
      openModal(`<div class="modal-header"><button class="btn btn-ghost" id="awardBack">← ${say('Koleksi','Collection')}</button>
        <button class="btn btn-ghost" id="awardClose">${esc(t('btnClose'))}</button></div>
        <div class="award-detail" style="--rare:${GymAwards.colors[a.rank]}">
          <span class="award-tile">${AwardArt.icon(a,hidden)}</span>
          <small>${groups[a.group]} · ${rarityLabel(a)} · +${a.points} XP</small>
          <h3>${hidden?'???':esc(a.name)}</h3>
          <p>${hidden?say('Syarat muncul setelah badge diraih.','Revealed when earned.'):esc(awardText(a))}</p>
          ${a.date?`<b>✓ ${formatDate(a.date)}</b>
            <button class="btn btn-primary" id="pinAward">${isPin?say('Lepas favorit','Unpin'):say('Pasang favorit','Pin to profile')} · ${pinned.length}/3</button>
            <button class="btn btn-secondary" id="titleAward">${equipped?say('Lepas gelar','Remove title'):say('Pakai gelar','Equip title')} · ${esc(awardName(a))}</button>`:
            hidden?'':`<progress max="${a.goal}" value="${a.value}"></progress><b>${Math.floor(a.value)} / ${a.goal}</b>`}
        </div>`);
      root.scrollTop=0;
      byId('awardClose').onclick=closeModal;
      byId('awardBack').onclick=draw;
      if(!a.date) return;
      byId('pinAward').onclick=()=>{
        if(!isPin && pinned.length>=3) return uiAlert(say('Lepas satu favorit terlebih dahulu.','Unpin a badge first.'));
        options.pins=isPin?pinned.filter(id=>id!==a.id):[...pinned,a.id];
        saveState();renderPlayer();detail(a);
      };
      byId('titleAward').onclick=()=>{
        options.title=equipped?'':a.id;
        saveState();renderPlayer();detail(a);
      };
    }
    draw();
  }

  function renderPlayer() {
    const expanded = document.querySelector('#playerCard details')?.open;
    const awards=awardsForPlayer();
    const {xp, level, sessions} = playerStats(awards);
    const rank=tr.tiers[tr.tier(level)][1];
    document.getElementById('playerCard').innerHTML = `
      <div class="player-top">${pixelArt(level)}
        <div><b>Lv. ${level} · ${rank}</b><small>${xp} XP</small>
        <progress max="300" value="${xp % 300}" aria-label="XP"></progress>
        <span>${300 - xp%300} XP ${say('ke level berikutnya','to next level')}</span></div>
      </div>
      <div class="quest-line"><strong>${say('Bonus 3 sesi','3-session bonus')}</strong>
        <span>${sessions>=3?'✓ +100 XP':say('Sisa '+(3-sessions)+' sesi',''+(3-sessions)+' left')+' · +100 XP'}</span></div>
      ${awardBar(awards)}
      <details ${expanded?'open':''}><summary>${say('Evolusi karakter','Character evolution')}</summary>
        <div class="tier-line">${tr.tiers.map(([n,label])=>`<div class="${level<n?'locked':''}">${pixelArt(n)}<small>Lv. ${n}<br>${label}</small></div>`).join('')}</div>
        <p class="muted">${say('50 XP per sesi, 5 per set, 20 per PR. Bonus misi dihitung sekali tiap minggu mulai Senin.','50 XP per workout, 5 per set, 20 per PR. Quest bonus earned once per week starting Monday.')}</p>
      </details>`;
    byId('openAwards').onclick=openAwards;
    document.getElementById('progressPanel').hidden = !state.workouts.length;
  }

  function renderRecovery() {
    const last = new Map();
    for (const w of state.workouts) {
      for (const ex of w.exercises) {
        if (!tr.working(ex).length) continue;
        const meta = getExerciseById(ex.exerciseId);
        for (const m of [meta.muscle, ...(meta.secondary || [])]) {
          if (!last.has(m)) last.set(m,new Date(w.date));
        }
      }
    }
    const cells = [...last].map(([m,date]) => {
      const h = Math.max(0,Math.floor((Date.now()-date)/3600000));
      return `<div data-age="${h<24?'recent':h<48?'mid':'past'}">${esc(tMuscle(m))}
        <b>${h<1?'<1':h} ${say('jam','h')}</b></div>`;
    }).join('');
    document.getElementById('recovery').innerHTML = `<strong>${say('Peta aktivitas otot','Muscle activity map')}</strong>
      <p class="muted">${say('Jam sejak set terakhir untuk otot utama dan pendukung. Warna lebih terang berarti lebih baru.','Hours since last set for primary and secondary muscles. Brighter marks are more recent.')}</p>
      <div class="muscle-map">${cells || say('Belum ada sesi.','No sessions yet.')}</div>`;
  }

  function renderDashboardBento() {
    refreshRecords();
    renderPlayer();
    renderLaunch();
    const recent=byId('recentSessions');
    recent.hidden=!state.workouts.length;
    recent.innerHTML='<h3>'+say('Sesi terbaru','Recent workouts')+'</h3>'+state.workouts.slice(0,3).map((w,i)=>
      `<button data-recent="${i}"><b>${esc(w.name)}</b><span>${esc(formatDate(w.date))} ›</span></button>`).join('');
    recent.querySelectorAll('button').forEach(b=>b.onclick=()=>openWorkoutDetailModal(state.workouts[+b.dataset.recent].id,false));
    const kpiEl = document.getElementById('dashboardKpiGrid');
    const weeklyEl = document.getElementById('weeklyVolumeCard');
    const streakEl = document.getElementById('heroStreakBadge');
    const heroDescEl = document.getElementById('heroDesc');
    const streak = calculateWeeklyStreak();
    if (streakEl) {
      streakEl.classList.toggle('hidden', streak <= 0);
      if (streak > 0) {
        streakEl.innerHTML = `${gIcon('local_fire_department', 'g-icon-sm')}<span>${esc(t('heroStreak', { n: streak }))}</span>`;
      }
    }
    if (heroDescEl) {
      heroDescEl.textContent = state.workouts.length > 0
        ? t('heroLastSession', { name: state.workouts[0].name, date: formatDate(state.workouts[0].date) })
        : t('heroNoSession');
    }

    const dateEl = document.getElementById('summaryDateLabel');
    if (dateEl) {
      dateEl.dataset.day=new Date().toDateString();
      dateEl.textContent = new Date().toLocaleDateString(localeTag(), {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      });
    }

    const ringsEl = document.getElementById('activityRingsBody');
    const focusEl = document.getElementById('muscleFocusCard');
    let weekSets = 0;
    let weekMin = 0;
    let lastWeekVol = 0;
    const now = new Date();
    const startOfWeek = new Date(now);
    const dowOffset = (now.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
    startOfWeek.setDate(now.getDate() - dowOffset);
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfWeek.getDate() - 7);

    const dayVols = [0, 0, 0, 0, 0, 0, 0];
    const daySets = [0, 0, 0, 0, 0, 0, 0];
    const muscleCounts = {};
    let totalMuscleUnits = 0;
    let weekWorkouts = 0;
    let weekVol = 0;
    let totalVol = 0;
    let totalSets = 0;
    let totalDurSec = 0;
    let totalPrs = 0;
    let latestPrName = '';

    for (const w of state.workouts) {
      const vol = volume(w);
      totalVol += vol;
      totalSets += w.totalSets || 0;
      totalDurSec += w.durationSec || 0;
      if (w.prs && w.prs.length) {
        totalPrs += w.prs.length;
        if (!latestPrName) latestPrName = String(w.prs[0]).split(' (')[0];
      }
      if (new Date(w.date) >= startOfWeek) for (const ex of (w.exercises || [])) {
        const meta = getExerciseById(ex.exerciseId);
        const working = (ex.sets || []).filter((s) => (s.type || 'normal') !== 'warmup').length;
        if (working > 0) {
          muscleCounts[meta.muscle] = (muscleCounts[meta.muscle] || 0) + working;
          totalMuscleUnits += working;
        }
      }
      const d = new Date(w.date);
      if (d >= startOfWeek) {
        weekWorkouts++;
        weekVol += vol;
        weekSets += w.totalSets || 0;
        weekMin += Math.round((w.durationSec || 0) / 60);
        const idx = (d.getDay() + 6) % 7;
        dayVols[idx] += vol;
        daySets[idx] += w.totalSets || 0;
      } else if (d >= startOfLastWeek && d < startOfWeek) {
        lastWeekVol += vol;
      }
    }

    const unit = state.settings.unit;
    const fmtVol = (v) => {
      if (v >= 1000) return `${(v / 1000).toFixed(1)}k ${unit}`;
      return `${Math.round(v).toLocaleString(localeTag())} ${unit}`;
    };
    const avgMin = state.workouts.length ? Math.round((totalDurSec / state.workouts.length) / 60) : 0;

    if (ringsEl) {
      const days = t('dowShortList').split(',');
      const calendar = days.map((day,index)=>{
        const date = new Date(startOfWeek);
        date.setDate(date.getDate()+index);
        const label = date.toLocaleDateString(localeTag(),{weekday:'long',day:'numeric',month:'short'});
        return `<div class="week-day${daySets[index]?' trained':''}" ${index===dowOffset?'aria-current="date"':''} title="${esc(label)} · ${daySets[index]} set">
          <span>${esc(day)}</span><b>${date.getDate()}</b></div>`;
      }).join('');
      const metric = (label,value,total,goal) => `<div>
        <span>${esc(label)}</span><strong>${esc(String(value))}</strong>
        <progress value="${Math.min(total,goal)}" max="${goal}" aria-label="${esc(label)}" aria-valuetext="${esc(String(value))} / ${Math.round(goal)}" title="${Math.round(total)} / ${Math.round(goal)}"></progress></div>`;
      ringsEl.innerHTML = `
        <div class="week-heading"><h3>${say('Minggu ini','This week')}</h3>
          <span>${weekWorkouts} ${say('sesi',weekWorkouts===1?'session':'sessions')}</span></div>
        <div class="week-days">${calendar}</div>
        <div class="week-metrics">
          ${metric(t('ringMoveLabel'),fmtVol(weekVol),weekVol,mass(5000))}
          ${metric(t('ringExLabel'),weekMin+' min',weekMin,150)}
          ${metric(t('ringStandLabel'),weekSets,weekSets,45)}
        </div>`;
    }

    if (kpiEl) {
      kpiEl.innerHTML = `
        <button type="button" class="bento-kpi-card" data-kpi-detail="workouts">
          <span class="af-kpi-top"><span class="bento-kpi-label">${esc(t('kpiWorkouts'))}</span><span class="af-chevron" aria-hidden="true">›</span></span>
          <span class="bento-kpi-val purple tabular">${state.workouts.length}</span>
          <span class="bento-kpi-sub" style="color:var(--muted)">${esc(t('kpiWorkoutsSub', { n: weekWorkouts }))}</span>
        </button>
        <button type="button" class="bento-kpi-card" data-kpi-detail="volume">
          <span class="af-kpi-top"><span class="bento-kpi-label">${esc(t('kpiTotalVol'))}</span><span class="af-chevron" aria-hidden="true">›</span></span>
          <span class="bento-kpi-val stand tabular">${esc(fmtVol(totalVol))}</span>
          <span class="bento-kpi-sub" style="color:var(--muted)">${esc(t('kpiTotalVolSub', { vol: fmtVol(weekVol) }))}</span>
        </button>
        <button type="button" class="bento-kpi-card" data-kpi-detail="prs">
          <span class="af-kpi-top"><span class="bento-kpi-label">${esc(t('kpiPrs'))}</span><span class="af-chevron" aria-hidden="true">›</span></span>
          <span class="bento-kpi-val move tabular">${totalPrs}</span>
          <span class="bento-kpi-sub" style="color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(latestPrName || t('kpiPrsSubEmpty'))}</span>
        </button>
        <button type="button" class="bento-kpi-card" data-kpi-detail="duration">
          <span class="af-kpi-top"><span class="bento-kpi-label">${esc(t('kpiAvgDur'))}</span><span class="af-chevron" aria-hidden="true">›</span></span>
          <span class="bento-kpi-val exercise tabular">${avgMin} min</span>
          <span class="bento-kpi-sub" style="color:var(--muted)">${esc(t('kpiAvgDurSub', { sets: totalSets }))}</span>
        </button>
      `;
      kpiEl.querySelectorAll('[data-kpi-detail]').forEach((card) => {
        card.addEventListener('click', () => openKpiDetailModal(card.dataset.kpiDetail));
      });
    }

  function openKpiDetailModal(metric) {
    const isEn = curLang() === 'en';
    const unit = state.settings.unit;
    const workouts = state.workouts || [];

    const buildWeeklyTrend = (valueFn) => {
      const weeks = [];
      const curMon = new Date();
      curMon.setHours(0, 0, 0, 0);
      curMon.setDate(curMon.getDate() - ((curMon.getDay() + 6) % 7));
      for (let i = 7; i >= 0; i--) {
        const ws = new Date(curMon);
        ws.setDate(curMon.getDate() - i * 7);
        const key = getWeekKey(ws);
        const label = `${ws.getDate()}/${ws.getMonth() + 1}`;
        const list = workouts.filter((w) => getWeekKey(w.date) === key);
        weeks.push({ label, val: valueFn(list), isCur: i === 0 });
      }
      return weeks;
    };

    const renderBarChartSvg = (weeks, colorVar, fmtVal) => {
      const W = 320, H = 128, padB = 22, padT = 18;
      const plotH = H - padB - padT;
      const maxV = Math.max(...weeks.map((w) => w.val), 1);
      const colW = W / weeks.length;
      const bars = weeks.map((w, i) => {
        const cx = i * colW + colW / 2;
        const bh = w.val > 0 ? Math.max(8, Math.round((w.val / maxV) * plotH)) : 4;
        const by = padT + plotH - bh;
        const fill = w.val > 0 ? colorVar : 'var(--bar-muted)';
        const op = w.isCur ? 1 : (w.val > 0 ? 0.72 : 0.45);
        return `
          <rect x="${(cx - 10).toFixed(1)}" y="${by.toFixed(1)}" width="20" height="${bh}" rx="6" fill="${fill}" opacity="${op}" />
          ${w.val > 0 ? `<text x="${cx.toFixed(1)}" y="${(by - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--text)">${esc(fmtVal(w.val))}</text>` : ''}
          <text x="${cx.toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="9" font-weight="${w.isCur ? '700' : '500'}" fill="${w.isCur ? 'var(--text)' : 'var(--muted)'}">${esc(w.label)}</text>
        `;
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${bars}</svg>`;
    };

    let title = '';
    let bodyHtml = '';

    if (metric === 'workouts') {
      title = t('kpiWorkouts');
      const weeks = buildWeeklyTrend((list) => list.length);
      const totalSets = workouts.reduce((s, w) => s + (w.totalSets || 0), 0);
      const streak = calculateWeeklyStreak();
      const recent = workouts.slice(0, 5).map((w) => `
        <div class="list-card" style="padding:10px 12px;cursor:pointer" data-kd-wk="${esc(w.id)}">
          <div class="list-card-top">
            <strong style="font-size:0.9rem">${esc(w.name)}</strong>
            <span class="muted" style="font-size:0.78rem">${formatDate(w.date)}</span>
          </div>
          <div class="muted" style="font-size:0.78rem">${w.totalSets || 0} set • ${Math.round(volume(w))} ${esc(unit)} • ${formatDuration(w.durationSec || 0)}</div>
        </div>
      `).join('');
      bodyHtml = `
        <div class="summary-grid">
          <div class="stat-box"><span class="stat-value tabular" style="color:var(--ring-purple)">${workouts.length}</span><span class="stat-label">${isEn ? 'Total' : 'Total Sesi'}</span></div>
          <div class="stat-box"><span class="stat-value tabular">${streak}w</span><span class="stat-label">Streak</span></div>
          <div class="stat-box"><span class="stat-value tabular">${totalSets}</span><span class="stat-label">${isEn ? 'Sets' : 'Total Set'}</span></div>
        </div>
        <div class="card" style="padding:12px">
          <div class="muted" style="font-size:0.76rem;margin-bottom:6px">${isEn ? 'Workouts per Week (Last 8 Weeks)' : 'Sesi per Minggu (8 Minggu Terakhir)'}</div>
          ${renderBarChartSvg(weeks, 'var(--ring-purple)', (v) => String(v))}
        </div>
        <div class="stack-list">${recent || `<div class="empty-state">${esc(t('historyEmptyAll'))}</div>`}</div>
      `;
    } else if (metric === 'volume') {
      title = t('kpiTotalVol');
      const totalVol = workouts.reduce((s, w) => s + (volume(w)), 0);
      const avgVol = workouts.length ? Math.round(totalVol / workouts.length) : 0;
      const bestVol = workouts.reduce((m, w) => Math.max(m, volume(w)), 0);
      const weeks = buildWeeklyTrend((list) => Math.round(list.reduce((s, w) => s + (volume(w)), 0)));
      const exVol = new Map();
      workouts.forEach((w) => w.exercises.forEach((ex) => {
        const meta = getExerciseById(ex.exerciseId);
        const v = ex.sets.reduce((s, st) => s + calcSetVolume(meta, st), 0);
        exVol.set(meta.name, (exVol.get(meta.name) || 0) + v);
      }));
      const topEx = [...exVol.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      const topMax = topEx[0]?.[1] || 1;
      const topHtml = topEx.map(([name, val]) => `
        <div style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:3px">
            <strong>${esc(name)}</strong>
            <span class="muted tabular">${Math.round(val).toLocaleString(localeTag())} ${esc(unit)}</span>
          </div>
          <div style="height:6px;border-radius:999px;background:var(--bar-muted);overflow:hidden">
            <div style="height:100%;width:${Math.max(8, Math.round((val / topMax) * 100))}%;background:var(--ring-stand);border-radius:999px"></div>
          </div>
        </div>
      `).join('');
      bodyHtml = `
        <div class="summary-grid">
          <div class="stat-box"><span class="stat-value tabular" style="color:var(--ring-stand)">${Math.round(totalVol).toLocaleString(localeTag())}</span><span class="stat-label">${esc(unit)} Total</span></div>
          <div class="stat-box"><span class="stat-value tabular">${avgVol.toLocaleString(localeTag())}</span><span class="stat-label">${isEn ? 'Avg/Session' : 'Rata-rata'}</span></div>
          <div class="stat-box"><span class="stat-value tabular">${Math.round(bestVol).toLocaleString(localeTag())}</span><span class="stat-label">${isEn ? 'Best' : 'Tertinggi'}</span></div>
        </div>
        <div class="card" style="padding:12px">
          <div class="muted" style="font-size:0.76rem;margin-bottom:6px">${isEn ? `Weekly Volume (${unit})` : `Volume Mingguan (${unit})`}</div>
          ${renderBarChartSvg(weeks, 'var(--ring-stand)', (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
        </div>
        <div class="card" style="padding:12px">
          <strong style="display:block;font-size:0.84rem;margin-bottom:8px">${isEn ? 'Top Exercises by Volume' : 'Latihan dengan Volume Tertinggi'}</strong>
          ${topHtml || `<p class="muted" style="margin:0">${isEn ? 'No volume data yet.' : 'Belum ada data volume.'}</p>`}
        </div>
      `;
    } else if (metric === 'prs') {
      title = t('kpiPrs');
      const allPrs = [];
      workouts.forEach((w) => {
        (w.prs || []).forEach((prName) => {
          allPrs.push({ prName, wkId: w.id, wkName: w.name, date: w.date });
        });
      });
      const prRows = allPrs.slice(0, 20).map((item) => `
        <div class="list-card" style="padding:10px 12px;cursor:pointer" data-kd-wk="${esc(item.wkId)}">
          <div class="list-card-top">
            <strong style="font-size:0.88rem;color:var(--ring-move)">${esc(item.prName)}</strong>
            <span class="muted" style="font-size:0.75rem">${formatDate(item.date)}</span>
          </div>
          <div class="muted" style="font-size:0.78rem">${esc(item.wkName)}</div>
        </div>
      `).join('');
      bodyHtml = `
        <div class="summary-grid" style="grid-template-columns:repeat(2,1fr)">
          <div class="stat-box"><span class="stat-value tabular" style="color:var(--ring-move)">${allPrs.length}</span><span class="stat-label">${isEn ? 'Total PRs' : 'Total Rekor PR'}</span></div>
          <div class="stat-box"><span class="stat-value tabular">${workouts.filter((w) => w.prs && w.prs.length).length}</span><span class="stat-label">${isEn ? 'PR Sessions' : 'Sesi dengan PR'}</span></div>
        </div>
        <div class="stack-list" style="max-height:48vh;overflow-y:auto">${prRows || `<div class="empty-state">${esc(t('kpiPrsSubEmpty'))}</div>`}</div>
      `;
    } else {
      title = t('kpiAvgDur');
      const totalSec = workouts.reduce((s, w) => s + (w.durationSec || 0), 0);
      const avgMin = workouts.length ? Math.round(totalSec / workouts.length / 60) : 0;
      const maxMin = workouts.reduce((m, w) => Math.max(m, Math.round((w.durationSec || 0) / 60)), 0);
      const weeks = buildWeeklyTrend((list) => list.length ? Math.round(list.reduce((s, w) => s + (w.durationSec || 0), 0) / list.length / 60) : 0);
      const recent = workouts.slice(0, 5).map((w) => `
        <div class="list-card" style="padding:10px 12px;cursor:pointer" data-kd-wk="${esc(w.id)}">
          <div class="list-card-top">
            <strong style="font-size:0.9rem">${esc(w.name)}</strong>
            <span class="tabular" style="color:var(--ring-exercise);font-weight:700">${formatDuration(w.durationSec || 0)}</span>
          </div>
          <div class="muted" style="font-size:0.78rem">${formatDate(w.date)} • ${w.totalSets || 0} set</div>
        </div>
      `).join('');
      bodyHtml = `
        <div class="summary-grid">
          <div class="stat-box"><span class="stat-value tabular" style="color:var(--ring-exercise)">${avgMin}m</span><span class="stat-label">${isEn ? 'Avg' : 'Rata-rata'}</span></div>
          <div class="stat-box"><span class="stat-value tabular">${Math.round(totalSec / 60)}m</span><span class="stat-label">${isEn ? 'Total' : 'Total Menit'}</span></div>
          <div class="stat-box"><span class="stat-value tabular">${maxMin}m</span><span class="stat-label">${isEn ? 'Longest' : 'Terlama'}</span></div>
        </div>
        <div class="card" style="padding:12px">
          <div class="muted" style="font-size:0.76rem;margin-bottom:6px">${isEn ? 'Avg Duration per Week (min)' : 'Rata-rata Durasi per Minggu (menit)'}</div>
          ${renderBarChartSvg(weeks, 'var(--ring-exercise)', (v) => `${v}m`)}
        </div>
        <div class="stack-list">${recent || `<div class="empty-state">${esc(t('historyEmptyAll'))}</div>`}</div>
      `;
    }

    openModal(`
      <div class="modal-header">
        <h3>${esc(title)}</h3>
        <button type="button" class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      ${bodyHtml}
      <button type="button" class="btn btn-secondary btn-sm btn-block" id="kdGoHistoryBtn">${isEn ? 'Open Full History' : 'Buka Semua History'}</button>
    `);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.querySelectorAll('[data-kd-wk]').forEach((el) => {
      el.addEventListener('click', () => openWorkoutDetailModal(el.dataset.kdWk, false));
    });
    document.getElementById('kdGoHistoryBtn').addEventListener('click', () => {
      closeModal();
      const btn = document.querySelector('.nav-item[data-tab="history"]');
      if (btn) btn.click();
    });
  }

    if (weeklyEl) {
      weeklyEl.hidden = !weekVol;
      const maxBar = Math.max(...dayVols, 1);
      const dayLabels = t('dowShortList').split(',');
      const barsHtml = dayVols.map((v, idx) => {
        const isToday = idx === dowOffset;
        const pct = v > 0 ? Math.max(4, Math.round((v / maxBar) * 100)) : 0;
        return `
          <div class="weekly-bar-col">
            <div class="weekly-bar-track">
              <div class="weekly-bar-fill ${v > 0 ? 'has-val' : ''} ${isToday ? 'today' : ''}" style="height:${pct}%" title="${Math.round(v)} ${esc(unit)}"></div>
            </div>
            <span class="weekly-bar-day ${isToday ? 'today' : ''}">${esc(dayLabels[idx] || '')}</span>
          </div>
        `;
      }).join('');

      weeklyEl.innerHTML = `
        <div class="weekly-hdr">
          <strong style="font-size:0.95rem">${esc(t('weeklyVolTitle'))}</strong>
          <span class="badge tabular">${esc(t('weeklyVolTotal', { vol: fmtVol(weekVol) }))}</span>
        </div>
        <div class="weekly-bars-grid">${barsHtml}</div>
      `;
    }

    if (focusEl) {
      focusEl.hidden = !totalMuscleUnits;
      const trendLabel = lastWeekVol > 0
        ? (weekVol >= lastWeekVol ? `↑ ${t('trendUp')}` : `↓ ${t('trendDown')}`)
        : t('trendSteady');
      const sortedMuscles = Object.entries(muscleCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const donutColors = ['var(--ring-move)', 'var(--ring-exercise)', 'var(--ring-stand)', 'var(--ring-purple)', 'var(--warning)'];
      const r = 38;
      const circ = 2 * Math.PI * r;
      let offset = 0;
      const arcs = totalMuscleUnits > 0
        ? sortedMuscles.map(([, val], idx) => {
            const frac = val / totalMuscleUnits;
            const len = Math.max(4, frac * circ);
            const seg = `<circle cx="48" cy="48" r="${r}" fill="none" stroke="${donutColors[idx % donutColors.length]}" stroke-width="11" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 48 48)" />`;
            offset += frac * circ;
            return seg;
          }).join('')
        : `<circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="11" />`;

      const legendHtml = sortedMuscles.length
        ? sortedMuscles.map(([m, val], idx) => {
            const pct = Math.round((val / totalMuscleUnits) * 100);
            return `
              <div class="af-legend-row">
                <div class="af-legend-left">
                  <span class="af-legend-dot" style="background:${donutColors[idx % donutColors.length]}"></span>
                  <span class="af-legend-name">${esc(tMuscle(m))}</span>
                </div>
                <span class="muted tabular">${pct}%</span>
              </div>
            `;
          }).join('')
        : `<p class="muted" style="margin:0">${esc(t('muscleFocusEmpty'))}</p>`;

      focusEl.innerHTML = `
        <div class="weekly-hdr" style="margin-bottom:0">
          <strong style="font-size:0.95rem">${esc(t('muscleFocusTitle'))}</strong>
          <span class="badge">${esc(trendLabel)}</span>
        </div>
        <div class="af-donut-body">
          <svg viewBox="0 0 96 96" width="96" height="96" style="flex-shrink:0" aria-hidden="true">${arcs}</svg>
          <div class="af-donut-legend">${legendHtml}</div>
        </div>
      `;
    }
  }

  function renderAll() {
    renderHeaderStats();
    refreshSyncStatusUI();
    renderDashboardBento();
    const page=document.querySelector('.tab-panel.active')?.id;
    if(page==='tab-routines') renderRoutines();
    if(page==='tab-history') renderHistory();
    if(page==='tab-exercises') renderExercisesTab();
    if(page==='tab-body') renderBodyTab();
  }

  // --- Routines & Folders ---
  function renderRoutineCard(r) {
    const names = r.exercises.map((item) => esc(getExerciseById(item.exerciseId).name)).join(', ');
    return `
      <div class="list-card">
        <div class="list-card-top" style="align-items:center">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <span class="af-icon-circle">${gIcon('fitness_center')}</span>
            <div style="min-width:0">
              <h4 class="list-card-title">${esc(r.name)}</h4>
              <p class="muted" style="margin:3px 0 0">${esc(t('exCountLabel', { count: r.exercises.length }))} • ${names || esc(t('emptyWord'))}</p>
            </div>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary btn-sm" data-start-routine="${esc(r.id)}">${esc(t('btnStart'))}</button>
          <details class="routine-more"><summary aria-label="${esc(t('btnEdit'))}">•••</summary><div>
          <button class="btn btn-secondary btn-sm" data-edit-routine="${esc(r.id)}">${esc(t('btnEdit'))}</button>
          <button class="btn btn-ghost btn-sm" data-dup-routine="${esc(r.id)}">${esc(t('btnDup'))}</button>
          <button class="btn btn-secondary btn-sm" data-archive="${esc(r.id)}">${r.archived?say('Pulihkan','Restore'):say('Arsipkan','Archive')}</button>
          <button class="btn btn-danger-ghost btn-sm" data-delete-routine="${esc(r.id)}">${esc(t('btnDelete'))}</button></div></details>
        </div>
      </div>
    `;
  }

  function renderRoutines() {
    renderLaunch();
    const list = document.getElementById('routinesList');
    if (!state.routines.length && !state.folders.length) {
      list.innerHTML = `<div class="empty-state">${esc(t('emptyRoutines'))}</div>`;
      return;
    }

    const active=new Set(planWeek().slots.map(s=>s.routine?.id).filter(Boolean));
    const available=state.routines.filter(r=>!r.archived);
    const archived=state.routines.filter(r=>r.archived);
    const templates=available.filter(r=>!active.has(r.id)&&DEFAULT_ROUTINES.some(d=>d.id===r.id));
    const personal=available.filter(r=>!templates.includes(r));
    const group=(label,items)=>items.length?`<details class="routine-shelf"><summary>${label} · ${items.length}</summary>${items.map(renderRoutineCard).join('')}</details>`:'';
    let html='';
    for (const folder of state.folders) {
      const items=personal.filter(r=>r.folderId===folder.id);
      if(!items.length&&templates.some(r=>r.folderId===folder.id)&&DEFAULT_FOLDERS.some(f=>f.id===folder.id)) continue;
      html += `
        <div class="folder-box">
          <div class="folder-head" data-toggle-folder="${esc(folder.id)}">
            <div style="display:flex;align-items:center;gap:6px">
              ${gIcon('folder', 'g-icon-sm')}
              <strong>${esc(folder.name)}</strong>
              <span class="muted">(${items.length})</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <button class="btn btn-ghost btn-xs" data-rename-folder="${esc(folder.id)}" title="Rename">${gIcon('edit', 'g-icon-sm')}</button>
              <button class="btn btn-danger-ghost btn-xs" data-del-folder="${esc(folder.id)}" title="${esc(t('btnDelete'))}">${gIcon('close', 'g-icon-sm')}</button>
              <span class="muted">${gIcon(folder.collapsed ? 'chevron_right' : 'expand_more', 'g-icon-sm')}</span>
            </div>
          </div>
          ${folder.collapsed ? '' : `
            <div class="folder-body">
              ${items.length ? items.map(renderRoutineCard).join('') : `<div class="muted" style="padding:6px">${esc(t('emptyFolder'))}</div>`}
            </div>
          `}
        </div>
      `;
    }

    const folderIds = new Set(state.folders.map((f) => f.id));
    const uncategorized = personal.filter((r) => !r.folderId || !folderIds.has(r.folderId));
    if (uncategorized.length) {
      html += uncategorized.map(renderRoutineCard).join('');
    }

    list.innerHTML=html+group(say('Templat','Templates'),templates)+group(say('Arsip','Archived'),archived);
    list.querySelectorAll('[data-start-routine]').forEach(b=>{
      if(active.has(b.dataset.startRoutine)) b.after(Object.assign(document.createElement('span'),{className:'badge',textContent:say('Terjadwal','Scheduled')}));
      if(archived.some(r=>r.id===b.dataset.startRoutine)) b.hidden=true;
    });
    list.querySelectorAll('[data-archive]').forEach(b=>b.onclick=async()=>{
      const r=state.routines.find(x=>x.id===b.dataset.archive);
      if(!r) return;
      if(active.has(r.id)&&!await uiConfirm(say('Arsipkan dan sembunyikan dari jadwal?','Archive and hide from the schedule?'),{danger:false,confirmText:say('Arsipkan','Archive')})) return;
      r.archived=!r.archived;
      saveState();
      renderRoutines();
    });

    list.querySelectorAll('[data-toggle-folder]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const f = state.folders.find((item) => item.id === el.dataset.toggleFolder);
        if (f) {
          f.collapsed = !f.collapsed;
          saveState();
          renderRoutines();
        }
      });
    });

    list.querySelectorAll('[data-rename-folder]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const f = state.folders.find((item) => item.id === btn.dataset.renameFolder);
        if (!f) return;
        const name = await uiPrompt(t('promptRenameFolder'), f.name);
        if (name && name.trim()) {
          f.name = name.trim();
          saveState();
          renderRoutines();
        }
      });
    });

    list.querySelectorAll('[data-del-folder]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!(await uiConfirm(t('confirmDelFolder')))) return;
        if(!await snapshot(say('Sebelum hapus folder','Before folder deletion'))) return;
        const fid = btn.dataset.delFolder;
        state.folders = state.folders.filter((f) => f.id !== fid);
        state.routines.forEach((r) => { if (r.folderId === fid) r.folderId = null; });
        saveState();
        renderRoutines();
      });
    });

    list.querySelectorAll('[data-start-routine]').forEach((btn) => {
      btn.addEventListener('click', () => startWorkoutFromRoutine(btn.dataset.startRoutine));
    });
    list.querySelectorAll('[data-edit-routine]').forEach((btn) => {
      btn.addEventListener('click', () => openRoutineModal(btn.dataset.editRoutine));
    });
    list.querySelectorAll('[data-dup-routine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orig = state.routines.find((r) => r.id === btn.dataset.dupRoutine);
        if (!orig) return;
        const copy = JSON.parse(JSON.stringify(orig));
        copy.id = uid('rt');
        copy.archived=false;
        copy.name = `${orig.name} ${t('copySuffix')}`;
        state.routines.push(copy);
        checkCollection();
        saveState();
        renderRoutines();
      });
    });
    list.querySelectorAll('[data-delete-routine]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (await uiConfirm(t('confirmDelRoutine'))) {
          if(!await snapshot(say('Sebelum hapus rutinitas','Before routine deletion'))) return;
          state.routines = state.routines.filter((r) => r.id !== btn.dataset.deleteRoutine);
          saveState();
          renderRoutines();
        }
      });
    });
  }

  async function createNewFolder() {
    const name = await uiPrompt(t('promptNewFolder'));
    if (!name || !name.trim()) return;
    state.folders.push({ id: uid('fld'), name: name.trim(), collapsed: false });
    saveState();
    renderRoutines();
  }

  // --- Active Workout ---
  function makeEmptySet(exType) {
    return {
      type: 'normal',
      weight: '',
      reps: '',
      durationSec: '',
      distance: '',
      durationMin: '',
      rpe: '',
      completed: false
    };
  }

  function openStartWorkoutModal() {
    const isEn = curLang() === 'en';
    const folderMap = new Map((state.folders || []).map((f) => [f.id, f.name]));
    const routineCards = state.routines.filter(r=>!r.archived).map((r) => {
      const fName = r.folderId ? folderMap.get(r.folderId) : '';
      const exNames = (r.exercises || []).slice(0, 3).map((item) => getExerciseById(item.exerciseId).name).join(', ');
      const extra = (r.exercises || []).length > 3 ? ` +${r.exercises.length - 3}` : '';
      return `
        <div class="list-card" style="padding:12px;cursor:pointer" data-sw-routine="${esc(r.id)}">
          <div class="list-card-top">
            <div>
              <strong style="font-size:0.95rem">${esc(r.name)}</strong>
              ${fName ? `<span class="badge" style="margin-left:6px">${esc(fName)}</span>` : ''}
            </div>
            <span class="btn btn-primary btn-xs">${isEn ? 'Start' : 'Mulai'}</span>
          </div>
          <p class="muted" style="margin:4px 0 0;font-size:0.8rem">${(r.exercises || []).length} ${isEn ? 'exercises' : 'latihan'}${exNames ? ` • ${esc(exNames + extra)}` : ''}</p>
        </div>
      `;
    }).join('');

    openModal(`
      <div class="modal-header">
        <h3>${isEn ? 'Start Workout' : 'Mulai Latihan'}</h3>
        <button type="button" class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="swEmptyBtn">
        ${gIcon('add', 'g-icon-sm')}<span>${isEn ? 'Start Empty Workout' : 'Mulai Latihan Kosong'}</span>
      </button>
      <div style="margin-top:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong style="font-size:0.86rem">${esc(t('routinesHeading'))}</strong>
          <button type="button" class="btn btn-ghost btn-xs" id="swNewRoutineBtn">${esc(t('newRoutineBtn'))}</button>
        </div>
        <div class="stack-list" style="max-height:46vh;overflow-y:auto">
          ${routineCards || `<div class="empty-state">${isEn ? 'No routine templates yet.' : 'Belum ada template routine.'}</div>`}
        </div>
      </div>
    `);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('swEmptyBtn').addEventListener('click', () => {
      closeModal();
      startEmptyWorkout();
    });
    document.getElementById('swNewRoutineBtn').addEventListener('click', () => {
      openRoutineModal(null);
    });
    document.querySelectorAll('[data-sw-routine]').forEach((el) => {
      el.addEventListener('click', () => {
        const rId = el.dataset.swRoutine;
        closeModal();
        startWorkoutFromRoutine(rId);
      });
    });
  }

  async function startEmptyWorkout() {
    if (state.activeWorkout && !(await uiConfirm(t('confirmReplaceActive'), { danger: false }))) return;
    stopRestTimer();
    state.activeWorkout = {
      id: uid('wk'),
      name: t('newWorkoutDefault'),
      routineId: null,
      startedAt: Date.now(),
      exercises: []
    };
    saveState();
    openActiveWorkoutSheet();
  }

  async function startWorkoutFromRoutine(routineId) {
    if (state.activeWorkout && !(await uiConfirm(t('confirmReplaceRoutine'), { danger: false }))) return;
    const routine = state.routines.find((r) => r.id === routineId);
    if (!routine) return;

    stopRestTimer();
    state.activeWorkout = {
      id: uid('wk'),
      name: routine.name,
      routineId: routine.id,
      startedAt: Date.now(),
      exercises: routine.exercises.map((item) => {
        const count = Math.max(1, Number(item.targetSets) || 3);
        const exMeta = getExerciseById(item.exerciseId);
        const sets = [];
        for (let i = 0; i < count; i++) sets.push(makeEmptySet(exMeta.type));
        return {
          exerciseId: item.exerciseId,
          supersetGroup: item.supersetGroup || null,
          sets
        };
      })
    };
    saveState();
    openActiveWorkoutSheet();
  }

  function openActiveWorkoutSheet() {
    if (!state.activeWorkout) return;
    document.querySelector('.sheet-footer').prepend(document.getElementById('restTimerPill'));
    document.getElementById('activeWorkoutSheet').classList.remove('hidden');
    document.getElementById('minimizedWorkoutBar').classList.add('hidden');
    document.getElementById('activeWorkoutName').value = state.activeWorkout.name;
    byId('finishPrompt').hidden=true;
    renderActiveWorkout(true);
    startWorkoutTicker();
  }

  function minimizeActiveWorkout() {
    document.querySelector('.app-shell').append(document.getElementById('restTimerPill'));
    renderLaunch();
    document.getElementById('activeWorkoutSheet').classList.add('hidden');
    if (state.activeWorkout) {
      document.getElementById('minimizedWorkoutBar').classList.remove('hidden');
      document.getElementById('minWorkoutTitle').textContent = state.activeWorkout.name;
    }
  }

  function startWorkoutTicker() {
    if (workoutTicker) clearInterval(workoutTicker);
    const update = () => {
      if (!state.activeWorkout) {
        clearInterval(workoutTicker);
        return;
      }
      const elapsed = Math.floor((Date.now() - state.activeWorkout.startedAt) / 1000);
      const formatted = formatDuration(elapsed);
      document.getElementById('activeWorkoutTimer').textContent = formatted;
      document.getElementById('minWorkoutTimer').textContent = formatted;
      if(byId('activeWorkoutSheet').classList.contains('hidden')) byId('quickWorkout').querySelector('span').textContent=formatted;
    };
    update();
    workoutTicker = setInterval(() => { update(); checkWorkoutClock(); }, 1000);
  }

  function updateActiveWorkoutStats() {
    if (!state.activeWorkout) return;
    let vol = 0;
    let completedSets = 0, total=0;
    for (const ex of state.activeWorkout.exercises) {
      const exMeta = getExerciseById(ex.exerciseId);
      total+=ex.sets.length;
      for (const s of ex.sets) {
        if (s.completed) {
          completedSets++;
          vol += calcSetVolume(exMeta, s);
        }
      }
    }
    document.getElementById('activeWorkoutVolume').textContent = `${mass(vol)} ${state.settings.unit}`;
    byId('activeWorkoutSets').textContent = `${completedSets}/${total} set`;
    byId('sessionProgress').max=total||1;
    byId('sessionProgress').value=completedSets;
    const ready=total>0 && total===completedSets && state.activeWorkout.exercises.every(e=>e.sets.length);
    if(!ready) byId('finishPrompt').hidden=true;
    return ready;
  }

  function getSetTypeDisplay(setObj, normalIndex) {
    const typeKey = setObj.type || 'normal';
    if (typeKey === 'warmup') return { label: 'W', cls: 'warmup', title: t('setTypeWarmup') };
    if (typeKey === 'dropset') return { label: 'D', cls: 'dropset', title: t('setTypeDropset') };
    if (typeKey === 'failure') return { label: 'F', cls: 'failure', title: t('setTypeFailure') };
    return { label: String(normalIndex), cls: '', title: t('setTypeNormal') };
  }

  function getSupersetClass(group) {
    if (!group) return '';
    const idx = SUPERSET_LABELS.indexOf(group);
    return idx >= 0 ? `superset-${idx % 4}` : 'superset-0';
  }

  function renderSetColumns(exMeta, exIdx, s, setIdx) {
    const type = exMeta.type || 'weight_reps';
    if (type === 'reps_only') {
      return `
        <td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" placeholder="0" value="${esc(s.reps)}" data-ex="${exIdx}" data-set="${setIdx}" data-field="reps" /></td>
      `;
    }
    if (type === 'duration') {
      return `
        <td><input type="number" step="5" min="0" class="set-input" inputmode="decimal" placeholder="60" value="${esc(s.durationSec)}" data-ex="${exIdx}" data-set="${setIdx}" data-field="durationSec" /></td>
      `;
    }
    if (type === 'distance_duration') {
      return `
        <td><input type="number" step="0.1" min="0" class="set-input" inputmode="decimal" placeholder="0" value="${esc(s.distance)}" data-ex="${exIdx}" data-set="${setIdx}" data-field="distance" /></td>
        <td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" placeholder="0" value="${esc(s.durationMin)}" data-ex="${exIdx}" data-set="${setIdx}" data-field="durationMin" /></td>
      `;
    }
    return `
      <td><input type="number" step="0.5" min="0" class="set-input" inputmode="decimal" placeholder="0" value="${esc(mass(s.weight))}" data-ex="${exIdx}" data-set="${setIdx}" data-field="weight" /></td>
      <td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" placeholder="0" value="${esc(s.reps)}" data-ex="${exIdx}" data-set="${setIdx}" data-field="reps" /></td>
    `;
  }

  function renderTableHeaders(exMeta) {
    const type = exMeta.type || 'weight_reps';
    const unit = state.settings.unit;
    const isPr = prevColMode === 'pr';
    const prevTh = `<th><button type="button" class="th-prev-toggle ${isPr ? 'is-pr' : ''}" data-toggle-prev-mode title="${esc(curLang() === 'en' ? 'Click to switch between Prev & PR' : 'Klik untuk ganti antara Prev & PR')}">${esc(isPr ? 'PR' : t('thPrev'))}</button></th>`;
    if (type === 'reps_only') return `<th>${esc(t('thSet'))}</th>${prevTh}<th>${esc(t('thReps'))}</th><th>✓</th><th></th>`;
    if (type === 'duration') return `<th>${esc(t('thSet'))}</th>${prevTh}<th>${esc(t('thSec'))}</th><th>✓</th><th></th>`;
    if (type === 'distance_duration') return `<th>${esc(t('thSet'))}</th>${prevTh}<th>${esc(t('thKm'))}</th><th>${esc(t('thMin'))}</th><th>✓</th><th></th>`;
    const weightCol = type === 'weighted_bodyweight' ? `+${unit}` : type === 'assisted_bodyweight' ? `-${unit}` : unit;
    return `<th>${esc(t('thSet'))}</th>${prevTh}<th>${esc(weightCol)}</th><th>${esc(t('thReps'))}</th><th>✓</th><th></th>`;
  }

  function previousExercise(id) {
    for (const w of state.workouts) {
      const ex = w.exercises.find(e => e.exerciseId === id && tr.working(e).length);
      if (ex) return ex;
    }
  }

  function quickTools(entry, i, meta, weighted) {
    const previous = previousExercise(entry.exerciseId);
    const gear=gearFor(meta.id);
    const next=entry.sets.findIndex(s=>!s.completed && s.type!=='warmup');
    const position=entry.sets.slice(0,next).filter(s=>s.type!=='warmup').length;
    const goals=goalsFor(entry,meta);
    const target=gear.unavailable?null:goals[position];
    const pattern=weighted?tr.loadPattern(tr.working(previous)):'';
    if (next < 0) return '';
    const step=gear.weights?.length?'':mass(gear.step||2.5);
    const actions = weighted ? `<button data-step="-1">−${step}</button><button data-step="1">+${step}</button>` : '';
    const copy = previous ? `<button data-copy>${say('Salin PREV','Copy PREV')}</button>` : '';
    const hint = target ? `<details class="target-hint"><summary>${pattern?pattern+' · ':''}Set ${next+1} → <b>${esc(formatSetSummary(meta,target))}</b></summary>
      ${goals.map((s,n)=>s?`<div>${say('Set kerja','Working set')} ${n+1} · ${esc(formatSetSummary(meta,s))}</div>`:'').join('')}
      <small>${say('Berdasarkan maksimal dua sesi terakhir. Sesuaikan bila perlu.','Based on up to two recent sessions. Adjust as needed.')}</small></details>` : '';
    return `${hint}<div class="adjust" data-adjust="${i}" data-row="${next}">
      ${copy || actions ? `<span>Set ${next+1}</span>${copy}${actions}` : ''}
    </div>`;
  }

  function bindQuickTools(container, wk) {
    for (const group of container.querySelectorAll('[data-adjust]')) {
      const i = +group.dataset.adjust;
      const entry = wk.exercises[i];
      const block = group.closest('.exercise-block');
      block.querySelectorAll('.set-input').forEach(input => {
        input.setAttribute('aria-label', `Set ${+input.dataset.set+1} · ${input.dataset.field === 'weight' ? state.settings.unit : input.dataset.field}`);
        input.onfocus = () => {
          if (!group.firstElementChild) return;
          group.dataset.row = input.dataset.set;
          group.firstElementChild.textContent = `Set ${+input.dataset.set+1}`;
        };
      });
      group.onclick = event => {
        const button = event.target.closest('button');
        if (!button) return;
        const j = +group.dataset.row;
        const s = entry.sets[j];
        if (button.hasAttribute('data-copy')) {
          const prior = tr.working(previousExercise(entry.exerciseId));
          const position = entry.sets.slice(0,j).filter(row => row.type !== 'warmup').length;
          const from = prior[position];
          if (!from || s.type === 'warmup') return uiAlert(say('Tidak ada set kerja yang cocok di sesi sebelumnya.', 'No matching working set in the previous session.'));
          checkpoint();
          for (const k of tr.fields) s[k] = from[k] ?? '';
        } else {
          checkpoint();
          s.weight=tr.stepLoad(+s.weight||0,+button.dataset.step,gearFor(entry.exerciseId),getExerciseById(entry.exerciseId).type);
        }
        if (!tr.valid(getExerciseById(entry.exerciseId).type,s)) s.completed = false;
        saveState();
        renderActiveWorkout();
        const fresh = container.querySelector(`[data-adjust="${i}"]`);
        if (fresh?.firstElementChild) {
          fresh.dataset.row = j;
          fresh.firstElementChild.textContent = `Set ${j+1}`;
        }
      };
    }
  }

  function compareWorkout(w) {
    const past = state.workouts.slice(state.workouts.indexOf(w)+1);
    const match = past.find(other => w.routineId ? other.routineId === w.routineId :
      !other.routineId && w.exercises.length === other.exercises.length &&
      w.exercises.every(ex => other.exercises.some(o => o.exerciseId === ex.exerciseId)));
    if (!match) return '';
    const sign = n => (n>0?'+':'') + n;
    const changes = [
      `${sign(mass(w.totalVolume-match.totalVolume))} ${state.settings.unit}`,
      `${sign(w.totalSets-match.totalSets)} set`,
      `${sign(w.totalReps-match.totalReps)} reps`,
      `${sign(Math.round((w.durationSec-match.durationSec)/60))} min`
    ];
    return `<div class="list-card"><b>${say('Dibanding sesi','Compared with')} ${formatDate(match.date)}</b>
      <p class="muted">${changes.join(' · ')}</p></div>`;
  }

  async function shareWorkout(w, button) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a1124';
    ctx.fillRect(0,0,1080,1920);
    ctx.fillStyle = '#142348';
    for(let y=0;y<1920;y+=40) for(let x=0;x<1080;x+=40) ctx.fillRect(x,y,4,4);
    const line = (value,y,size,color='#f5f8ff') => {
      ctx.fillStyle = color;
      ctx.font = `bold ${size}px system-ui`;
      ctx.fillText(value,90,y,900);
    };
    line('8BitGym',210,66,'#62bcff');
    line(formatDate(w.date),310,44);
    line(w.name,530,86);
    const level = playerStats().level;
    const pixel = new Image();
    pixel.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pixelArt(level).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '));
    try {
      await pixel.decode();
      ctx.drawImage(pixel,815,140,160,160);
    } catch (_) { /* The workout details remain available without the avatar. */ }
    const metrics = [
      ['VOLUME',`${volume(w)} ${state.settings.unit}`],
      [say('DURASI','TIME'),formatDuration(w.durationSec)],
      ['SET',String(w.totalSets)],
      [say('REKOR BARU','NEW RECORDS'),String(w.prs.length)]
    ];
    metrics.forEach(([label,value],i) => {
      line(label,710+240*i,38,'#85a2cc');
      line(value,830+240*i,100);
    });
    ctx.fillStyle='#428cff';
    for(let i=0;i<15;i++) ctx.fillRect(90+i*60,1640,48,24);
    line(say('Latihan selesai','Workout complete'),1750,46,'#68edd5');
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if (!blob) return uiAlert(say('Gagal membuat PNG','Could not create PNG'));
    const file = new File([blob],'8bitgym.png',{type:'image/png'});
    if (button.dataset.share && navigator.canShare?.({files:[file]})) {
      try { await navigator.share({files:[file]}); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.download = file.name;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }

  function markNextSet(container) {
    container.querySelector('.next-set')?.classList.remove('next-set');
    container.querySelector('.set-row:not(.completed)')?.classList.add('next-set');
  }

  // Keep the other cards, scroll position, open tools and input selection intact.
  function updateSetCard(btn,i) {
    const block=btn.closest('[data-ex-block]');
    const entry=state.activeWorkout.exercises[i];
    const meta=getExerciseById(entry.exerciseId);
    const weighted=!['reps_only','duration','distance_duration'].includes(meta.type);
    block.querySelector('.set-tools').innerHTML=quickTools(entry,i,meta,weighted);
    block.querySelectorAll('.set-input').forEach(input=>input.onfocus=null);
    bindQuickTools(block,state.activeWorkout);
    markNextSet(byId('activeExercisesContainer'));
  }

  function renderActiveWorkout(opening=false) {
    const container = document.getElementById('activeExercisesContainer');
    const wk = state.activeWorkout;
    if (!wk) return;

    sessionTools(wk);
    if(updateActiveWorkoutStats() && opening===true){
      byId('finishPrompt').hidden=false;
      byId('finishPrompt').querySelector('strong').textContent=say('Semua set selesai','All sets complete');
    }

    if (!wk.exercises.length) {
      container.innerHTML = `<div class="empty-state">${t('emptyActiveWk')}</div>`;
      return;
    }

    container.innerHTML = wk.exercises.map((exItem, exIdx) => {
      const exMeta = getExerciseById(exItem.exerciseId);
      const pinnedNote = state.pinnedNotes[exItem.exerciseId] || '';
      const exRest = state.exerciseRestTimers[exItem.exerciseId] || state.settings.defaultRestSec;
      const ssClass = getSupersetClass(exItem.supersetGroup);
      const ssPrevSame = Boolean(exItem.supersetGroup && exIdx > 0 && wk.exercises[exIdx - 1].supersetGroup === exItem.supersetGroup);
      const ssNextSame = Boolean(exItem.supersetGroup && exIdx < wk.exercises.length - 1 && wk.exercises[exIdx + 1].supersetGroup === exItem.supersetGroup);
      const ssPosClass = ssPrevSame && ssNextSame ? 'ss-mid' : ssNextSame ? 'ss-start' : ssPrevSame ? 'ss-end' : '';
      const ssBadge = exItem.supersetGroup ? `<span class="superset-badge ${ssClass}">${esc(t('btnSuperset'))} ${esc(exItem.supersetGroup)}</span>` : '';
      const dbHint = (state.settings.dumbbellPerHand && exMeta.equipment === 'Dumbbell') ? ` ${esc(t('perHandVol'))}` : '';
      let normalCounter = 0;

      const isPrMode = prevColMode === 'pr';
      const prText = isPrMode ? getExercisePRSet(exItem.exerciseId) : '';

      const rows = exItem.sets.map((s, setIdx) => {
        const setType = s.type || 'normal';
        if (setType !== 'warmup') normalCounter++;
        const badge = getSetTypeDisplay(s, normalCounter || setIdx + 1);
        const refVal = isPrMode ? prText : setType === 'warmup' ? '—' : getPreviousSet(exItem.exerciseId, normalCounter - 1);
        return `
          <tr class="set-row ${s.completed ? 'completed' : ''}">
            <td><button class="set-type-btn ${badge.cls}" data-cycle-type="${exIdx}:${setIdx}" title="${esc(badge.title)}">${badge.label}</button></td>
            <td class="prev-cell ${isPrMode && refVal !== '—' ? 'is-pr' : ''}">${esc(refVal)}</td>
            ${renderSetColumns(exMeta, exIdx, s, setIdx)}
            <td><button class="check-btn ${s.completed ? 'checked' : ''}" data-toggle-set="${exIdx}:${setIdx}" aria-pressed="${!!s.completed}" title="${esc(t('titleToggleSet'))}">${gIcon('check', 'g-icon-sm')}</button></td>
            <td><button class="del-set-btn" data-del-set="${exIdx}:${setIdx}" title="${esc(t('titleDelSet'))}">${gIcon('close', 'g-icon-sm')}</button></td>
          </tr>${effort(s,exIdx,setIdx)}
        `;
      }).join('');

      const showCalc = !['reps_only', 'duration', 'distance_duration'].includes(exMeta.type || 'weight_reps');

      return `
        <div class="exercise-block ${ssClass} ${ssPosClass}" data-ex-block="${exIdx}">
          <div class="exercise-block-head">
            <div class="ex-head-main">
              <button type="button" class="ex-head-thumb" data-demo-ex="${esc(exItem.exerciseId)}" title="${esc(t('btnDemo'))}">
                ${renderThumbHtml(exMeta, 40)}
              </button>
              <div class="ex-head-info">
                <h4>${esc(exMeta.name)}${ssBadge}</h4>
                <div class="ex-head-sub">
                  <span class="muted">${esc(tMuscle(exMeta.muscle))} • ${esc(tEquip(exMeta.equipment))}${dbHint}</span>
                  <button type="button" class="ex-rest-inline" data-ex-rest="${esc(exItem.exerciseId)}">${gIcon('timer', 'g-icon-sm')}<span>${exRest}s</span></button>
                </div>
              </div>
            </div>
            <div class="ex-head-actions">
              <button type="button" class="ex-icon-btn drag-handle-btn" data-drag-ex="${exIdx}" title="${curLang() === 'en' ? 'Hold & drag to reorder' : 'Tahan & geser untuk urutkan'}" ${wk.exercises.length < 2 ? 'disabled' : ''}>${gIcon('drag_indicator', 'g-icon-sm')}</button>
              <button type="button" class="ex-icon-btn ex-icon-danger" data-remove-ex="${exIdx}" title="${esc(t('btnClose'))}">${gIcon('close', 'g-icon-sm')}</button>
            </div>
          </div>
          <div class="gear-row">
            <button data-swap="${exIdx}">⇄ ${say('Ganti','Swap')}</button>
            <button data-gear="${exIdx}">${esc(gymProfile()?.name||'My Gym')} · ${gearFor(exMeta.id).unavailable?say('Tidak tersedia','Unavailable'):esc(gearFor(exMeta.id).note||say('Atur alat','Setup'))}</button>
          </div>
          <input type="text" class="pinned-note-input" placeholder="${esc(t('pinnedNotePh'))}"
            value="${esc(pinnedNote)}" data-pinned-note="${esc(exItem.exerciseId)}" />
          <details class="advanced"><summary>${say('Alat latihan','Workout tools')}${exItem.supersetGroup?' · SS':''}</summary>
          <div class="ex-tools-row">
            <button type="button" class="ex-chip-btn ${exItem.supersetGroup ? 'active' : ''}" data-toggle-ss="${exIdx}">${gIcon('link', 'g-icon-sm')}<span>${exItem.supersetGroup ? `SS ${exItem.supersetGroup}` : esc(t('btnSuperset'))}</span></button>
            ${showCalc ? `<button type="button" class="ex-chip-btn" data-plate-calc="${exIdx}">${gIcon('fitness_center', 'g-icon-sm')}<span>${esc(t('btnPlate'))}</span></button>` : ''}
            ${showCalc ? `<button type="button" class="ex-chip-btn" data-warmup-calc="${exIdx}">${gIcon('local_fire_department', 'g-icon-sm')}<span>${esc(t('btnWarmup'))}</span></button>` : ''}
          </div></details>
          <div class="set-tools">${quickTools(exItem,exIdx,exMeta,showCalc)}</div>
          <table class="sets-table">
            <thead><tr>${renderTableHeaders(exMeta)}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <button class="btn-add-set" data-add-set="${exIdx}">${esc(t('btnAddSet'))}</button>
        </div>
      `;
    }).join('');

    markNextSet(container);
    bindEffort(container,wk,renderActiveWorkout,true);
    bindQuickTools(container,wk);
    container.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>swapExercise(+b.dataset.swap));
    container.querySelectorAll('[data-gear]').forEach(b=>b.onclick=()=>editGear(getExerciseById(wk.exercises[+b.dataset.gear].exerciseId)));
    container.querySelectorAll('.set-input').forEach(input=>{
      input.addEventListener('beforeinput',()=>{if(!input.dataset.editing){checkpoint();input.dataset.editing='1';}});
      input.onblur=()=>delete input.dataset.editing;
    });
    // Bindings inside active workout
    container.querySelectorAll('[data-toggle-prev-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        prevColMode = prevColMode === 'prev' ? 'pr' : 'prev';
        renderActiveWorkout();
      });
    });

    container.querySelectorAll('[data-pinned-note]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const exId = inp.dataset.pinnedNote;
        if (inp.value.trim()) state.pinnedNotes[exId] = inp.value;
        else delete state.pinnedNotes[exId];
        saveState();
      });
    });

    container.querySelectorAll('[data-cycle-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [exIdx, setIdx] = btn.dataset.cycleType.split(':').map(Number);
        const s = state.activeWorkout.exercises[exIdx].sets[setIdx];
        const currIdx = SET_TYPES.indexOf(s.type || 'normal');
        checkpoint();
        s.type = SET_TYPES[(currIdx + 1) % SET_TYPES.length];
        saveState();
        renderActiveWorkout();
      });
    });

    container.querySelectorAll('[data-drag-ex]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        const arr = state.activeWorkout.exercises;
        if (arr.length < 2) return;
        e.preventDefault();
        const fromIdx = Number(btn.dataset.dragEx);
        const blocks = [...container.querySelectorAll('.exercise-block[data-ex-block]')];
        const draggedBlock = blocks[fromIdx];
        if (!draggedBlock) return;

        const startY = e.clientY;
        const rects = blocks.map((b) => b.getBoundingClientRect());
        const dragStep = rects[fromIdx].height + (fromIdx + 1 < rects.length ? Math.max(0, rects[fromIdx + 1].top - rects[fromIdx].bottom) : 12);
        let targetIdx = fromIdx;
        draggedBlock.classList.add('dragging');
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}

        const applyShifts = (tIdx) => {
          blocks.forEach((b, i) => {
            if (i === fromIdx) return;
            if (fromIdx < tIdx && i > fromIdx && i <= tIdx) {
              b.style.transform = `translateY(${-dragStep}px)`;
            } else if (fromIdx > tIdx && i >= tIdx && i < fromIdx) {
              b.style.transform = `translateY(${dragStep}px)`;
            } else {
              b.style.transform = '';
            }
          });
        };

        const onMove = (ev) => {
          const dy = ev.clientY - startY;
          draggedBlock.style.transform = `translateY(${dy}px) scale(1.015)`;

          let nextTarget = fromIdx;
          if (ev.clientY <= rects[0].top + rects[0].height / 2) {
            nextTarget = 0;
          } else {
            for (let i = 0; i < rects.length; i++) {
              const mid = rects[i].top + rects[i].height / 2;
              if (ev.clientY > mid) nextTarget = i;
            }
          }
          if (nextTarget !== targetIdx) {
            targetIdx = nextTarget;
            applyShifts(targetIdx);
          }
        };

        const cleanup = () => {
          draggedBlock.classList.remove('dragging');
          blocks.forEach((b) => { b.style.transform = ''; });
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerup', onUp);
          btn.removeEventListener('pointercancel', onUp);
        };

        const onUp = () => {
          cleanup();
          if (targetIdx !== fromIdx) {
            checkpoint();
            const [moved] = arr.splice(fromIdx, 1);
            arr.splice(targetIdx, 0, moved);
            saveState();
            renderActiveWorkout();
          }
        };

        btn.addEventListener('pointermove', onMove);
        btn.addEventListener('pointerup', onUp);
        btn.addEventListener('pointercancel', onUp);
      });
    });

    container.querySelectorAll('[data-toggle-ss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSupersetModal(Number(btn.dataset.toggleSs));
      });
    });

    container.querySelectorAll('[data-demo-ex]').forEach((btn) => {
      btn.addEventListener('click', () => openExerciseDemoModal(btn.dataset.demoEx));
    });
    container.querySelectorAll('[data-ex-rest]').forEach((btn) => {
      btn.addEventListener('click', () => openExerciseRestModal(btn.dataset.exRest));
    });
    container.querySelectorAll('[data-plate-calc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exItem = state.activeWorkout.exercises[Number(btn.dataset.plateCalc)];
        const sampleWeight = mass(exItem.sets.find((s) => Number(s.weight) > 0)?.weight || 60);
        openPlateCalculatorModal(sampleWeight);
      });
    });
    container.querySelectorAll('[data-warmup-calc]').forEach((btn) => {
      btn.addEventListener('click', () => openWarmupCalculatorModal(Number(btn.dataset.warmupCalc)));
    });

    container.querySelectorAll('.set-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const exIdx = Number(inp.dataset.ex);
        const setIdx = Number(inp.dataset.set);
        const entry = state.activeWorkout.exercises[exIdx];
        const row = entry.sets[setIdx];
        row[inp.dataset.field] = inp.dataset.field === 'weight' ? toKg(inp.value) : inp.value;
        const wasCompleted=row.completed;
        if (row.completed && !tr.valid(getExerciseById(entry.exerciseId).type, row)) {
          row.completed = false;
          inp.closest('tr').classList.remove('completed');
          const check=inp.closest('tr').querySelector('.check-btn');
          check.classList.remove('checked');
          check.setAttribute('aria-pressed','false');
          delete row.completedAt;
          row.rpe=null;
          updateSetCard(check,exIdx);
        }
        saveState();
        if(wasCompleted) updateActiveWorkoutStats();
      });
    });

    container.querySelectorAll('[data-toggle-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [exIdx, setIdx] = btn.dataset.toggleSet.split(':').map(Number);
        const exItem = state.activeWorkout.exercises[exIdx];
        const set = exItem.sets[setIdx];
        const type = getExerciseById(exItem.exerciseId).type;
        if (!set.completed && !tr.valid(type, set)) {
          const msg = type === 'duration' ? say('Isi durasi.', 'Enter duration.')
            : type === 'distance_duration' ? say('Isi jarak dan durasi.', 'Enter distance and time.')
            : type === 'reps_only' ? say('Isi repetisi dengan bilangan bulat positif.', 'Enter positive whole reps.')
            : say('Periksa beban dan jumlah repetisi. Gunakan repetisi bulat positif.', 'Check the weight and enter positive whole reps.');
          return uiAlert(msg);
        }
        checkpoint();
        set.completed = !set.completed;
        if (set.completed) set.completedAt = Date.now();
        else {delete set.completedAt; set.rpe=null;}
        noteActivity();
        saveState();
        if(SHOW_EFFORT) renderActiveWorkout();
        else {
          btn.closest('tr').classList.toggle('completed',set.completed);
          btn.classList.toggle('checked',set.completed);
          btn.setAttribute('aria-pressed',String(set.completed));
          updateSetCard(btn,exIdx);
        }
        const ready=updateActiveWorkoutStats();
        if(set.completed&&state.settings.haptic) navigator.vibrate?.(12);
        if(set.completed && ready){
          stopRestTimer();
          const prompt=byId('finishPrompt');
          prompt.querySelector('strong').textContent=say('Semua set selesai','All sets complete');
          prompt.hidden=false;
        } else if (set.completed) {
          let shouldStartRest = true;
          if (exItem.supersetGroup) {
            const groupExercises = state.activeWorkout.exercises.filter((e) => e.supersetGroup === exItem.supersetGroup);
            if (groupExercises.length > 1) {
              shouldStartRest = groupExercises.every((e) => !e.sets[setIdx] || e.sets[setIdx].completed);
            }
          }
          if (shouldStartRest) {
            const restSec = state.exerciseRestTimers[exItem.exerciseId] || state.settings.defaultRestSec;
            startRestTimer(restSec);
          }
        }
      });
    });

    container.querySelectorAll('[data-del-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [exIdx, setIdx] = btn.dataset.delSet.split(':').map(Number);
        checkpoint();
        state.activeWorkout.exercises[exIdx].sets.splice(setIdx, 1);
        saveState();
        renderActiveWorkout();
      });
    });

    container.querySelectorAll('[data-add-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exIdx = Number(btn.dataset.addSet);
        const sets = state.activeWorkout.exercises[exIdx].sets;
        const last = sets[sets.length - 1];
        checkpoint();
        sets.push({
          ...makeEmptySet(),
          weight: last ? last.weight : '',
          reps: last ? last.reps : '',
          durationSec: last ? last.durationSec : '',
          distance: last ? last.distance : '',
          durationMin: last ? last.durationMin : ''
        });
        saveState();
        renderActiveWorkout();
      });
    });

    container.querySelectorAll('[data-remove-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        checkpoint();
        state.activeWorkout.exercises.splice(Number(btn.dataset.removeEx), 1);
        saveState();
        renderActiveWorkout();
      });
    });
  }

  function noteActivity() {
    const wk = state.activeWorkout;
    if (!wk) return;
    if (wk.reminded && navigator.serviceWorker?.controller) {
      navigator.serviceWorker.ready.then(reg => reg.getNotifications({tag:'8bitgym-idle'}))
        .then(list => list.forEach(n => n.close())).catch(() => {});
    }
    wk.lastActivityAt = Date.now();
    wk.reminded = false;
    document.getElementById('workoutReminder')?.remove();
  }

  function checkWorkoutClock() {
    const wk = state.activeWorkout;
    if (!wk || document.getElementById('uiDialogBackdrop') ||
        !document.getElementById('modalBackdrop').classList.contains('hidden')) return;
    const clock = tr.workoutClock(wk, state.settings, Date.now());
    if (clock.prompt && !document.hidden) return reviewFinish(wk, clock);
    if (!clock.remind) return;
    wk.reminded = true;
    saveState();
    const title = say('Masih latihan?', 'Still training?');
    const body = say('Buka sesi untuk melanjutkan atau menyelesaikan latihan.', 'Open your session to continue or finish.');
    const reminder = document.createElement('button');
    reminder.id = 'workoutReminder';
    reminder.className = 'btn btn-primary';
    reminder.textContent = title + ' · ' + say('Buka sesi', 'Open session');
    reminder.onclick = () => {
      reminder.remove();
      openActiveWorkoutSheet();
      if (wk === state.activeWorkout && tr.workoutClock(wk, state.settings, Date.now()).hasSets)
        reviewFinish(wk, tr.workoutClock(wk, state.settings, Date.now()));
    };
    document.body.append(reminder);
    if (window.Notification?.permission === 'granted') {
      const opts = { body, tag: '8bitgym-idle', icon: './icon.svg' };
      if (navigator.serviceWorker?.controller)
        navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(() => {});
      else try { new Notification(title, opts); } catch (_) {}
    }
  }

  function reviewFinish(wk, clock) {
    const now = Date.now();
    const stamp = ms => new Date(ms).toLocaleString(localeTag(), {dateStyle:'medium', timeStyle:'short'});
    const local = ms => new Date(ms - new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16);
    const elapsed = ms => formatDuration(Math.floor((ms - wk.startedAt)/1000));
    document.getElementById('workoutReminder')?.remove();
    openModal(`
      <div class="finish-review">
        <h3>Smart Finish</h3>
        <strong>${esc(wk.name)}</strong>
        <div>${say('Mulai','Started')} · ${stamp(wk.startedAt)}</div>
        ${clock.long ? '<strong>'+say('Durasi sudah lebih dari 3 jam. Periksa jam selesai.', 'Over 3 hours elapsed. Check the finish time.')+'</strong>' : ''}
        ${clock.last ? `<div>${say('Set terakhir','Last set')} · ${stamp(clock.last)}</div>
          <button class="btn btn-primary" id="finishLast">${say('Selesai pada set terakhir','Finish at last set')} · ${elapsed(clock.last)}</button>` : ''}
        <label for="finishTime">${say('Atur waktu selesai','Set finish time')}</label>
        <input type="datetime-local" class="input" id="finishTime" min="${local(wk.startedAt)}" value="${local(clock.last || now)}">
        <button class="btn btn-secondary" id="finishCustom"></button>
        <button class="btn btn-secondary" id="finishNow">${say('Selesai sekarang','Finish now')} · ${elapsed(now)}</button>
        <button class="btn btn-ghost" id="finishContinue">${say('Lanjutkan latihan','Continue workout')}</button>
      </div>`);
    const input = document.getElementById('finishTime');
    const custom = document.getElementById('finishCustom');
    const chosen = () => input.value === local(clock.last || now) ? clock.last || now : new Date(input.value).getTime();
    input.oninput = () => {
      const time = tr.workoutTime(wk.startedAt, chosen(), Date.now());
      custom.disabled = !time;
      custom.textContent = time ? say('Simpan durasi','Save duration') + ' · ' + formatDuration(time.durationSec)
        : say('Pilih waktu antara mulai dan sekarang','Choose a time between start and now');
    };
    input.oninput();
    const submit = end => {
      if (wk !== state.activeWorkout) return closeModal();
      closeModal();
      finishWorkout(end);
    };
    document.getElementById('finishLast')?.addEventListener('click', () => submit(clock.last));
    custom.onclick = () => submit(chosen());
    document.getElementById('finishNow').onclick = () => submit(Date.now());
    document.getElementById('finishContinue').onclick = () => { closeModal(); openActiveWorkoutSheet(); };
  }

  async function finishWorkout(end) {
    const wk = state.activeWorkout;
    if (!wk) return;

    const now = Date.now();
    const clock = tr.workoutClock(wk, state.settings, now);
    if (end == null && clock.hasSets && (clock.prompt || clock.long)) return reviewFinish(wk, clock);
    const time = tr.workoutTime(wk.startedAt, end ?? now, now);
    if (!time) return uiAlert(say('Waktu selesai tidak valid.', 'Invalid finish time.'));
    let pending = 0;
    for (const ex of wk.exercises) {
      const meta = getExerciseById(ex.exerciseId);
      for (const s of ex.sets) {
        if (s.completed && !tr.valid(meta.type, s)) return uiAlert(say('Periksa set di ', 'Check sets in ') + meta.name);
        if (!s.completed && tr.fields.some(k => s[k] !== '' && s[k] != null)) pending++;
      }
    }
    const cleanedExercises = wk.exercises
      .map((ex) => {
        const exMeta = getExerciseById(ex.exerciseId);
        const type = exMeta.type || 'weight_reps';
        const validSets = ex.sets.filter(s => s.completed && tr.valid(type, s)).map((s) => ({
          type: s.type || 'normal',
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
          durationSec: Number(s.durationSec) || 0,
          distance: Number(s.distance) || 0,
          durationMin: Number(s.durationMin) || 0,
          rpe: s.rpe ? Number(s.rpe) : null,
          completed: true
        }));
        return { exerciseId: ex.exerciseId, supersetGroup: ex.supersetGroup || null, sets: validSets };
      })
      .filter((ex) => ex.sets.length > 0);

    if (!cleanedExercises.length) {
      await uiAlert(t('alertNeedOneSet'));
      return;
    }

    if (pending && !(await uiConfirm(say(
      pending + ' set sudah diisi tetapi belum dicentang. Simpan hanya set yang dicentang?',
      pending + ' filled sets are unchecked. Save checked sets only?'
    ), { danger: false, confirmText: say('Simpan yang dicentang', 'Save checked only') }))) return;
    if (wk !== state.activeWorkout) return;
    let totalVolume = 0;
    let totalSets = 0;
    let totalReps = 0;
    for (const ex of cleanedExercises) {
      const meta = getExerciseById(ex.exerciseId);
      for (const s of ex.sets) {
        totalSets++;
        totalReps += s.reps;
        totalVolume += calcSetVolume(meta, s);
      }
    }

    const completedWorkout = {
      id: wk.id,
      name: wk.name.trim() || 'Workout',
      routineId: wk.routineId,
      ...time,
      totalVolume,
      totalSets,
      totalReps,
      prs: [],
      exercises: cleanedExercises
    };

    const prior=awardsForPlayer();
    const previousIds=new Set(prior.won.map(a=>a.id));
    const plan=tr.weekPlan(state.routines.filter(r=>!r.archived),state.workouts,state.settings.planner,new Date(wk.startedAt));
    completedWorkout.awardPlan={goal:plan.goal,ids:plan.slots.map(s=>s.routine?.id||null),
      hit:GymAwards.matches(completedWorkout,state.routines.find(r=>r.id===wk.routineId))};
    if(end!=null && (clock.long||end<now-60000)){
      const events=awardOptions().events??={};
      events.forgot??=new Date(now).toISOString();
    }
    state.workouts.unshift(completedWorkout);
    refreshRecords();
    state.activeWorkout = null;
    stopRestTimer();
    saveState();

    document.getElementById('activeWorkoutSheet').classList.add('hidden');
    document.getElementById('minimizedWorkoutBar').classList.add('hidden');
    renderHeaderStats();
    renderDashboardBento();
    if(byId('tab-history').classList.contains('active')) renderHistory();
    if(byId('tab-exercises').classList.contains('active')) renderExercisesTab();
    const unlocked=awardsForPlayer().won.filter(a=>!previousIds.has(a.id));
    openWorkoutDetailModal(completedWorkout.id, true, unlocked);
    announceAwards(unlocked);
    if (getCloudUser()) pushToDrive(true);
  }

  async function discardWorkout() {
    if (!(await uiConfirm(t('confirmDiscardWk')))) return;
    state.activeWorkout = null;
    renderLaunch();
    stopRestTimer();
    saveState();
    document.getElementById('activeWorkoutSheet').classList.add('hidden');
    document.getElementById('minimizedWorkoutBar').classList.add('hidden');
  }

  // --- Rest Timer (Timestamp-based so it never freezes in background + PWA Notifications) ---
  function postSwMessage(msg) {
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage(msg);
      }
    } catch (_) {}
  }

  function ensureNotificationPermission() {
    if (typeof Notification === 'undefined') return Promise.resolve('denied');
    if (Notification.permission === 'granted') return Promise.resolve('granted');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return Notification.requestPermission().catch(() => 'denied');
  }

  async function showRestNotification(title, body, { silent = true, renotify = false, actions = [] } = {}) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const opts = {
      body,
      icon: './icon.svg',
      badge: './icon.svg',
      tag: '8bitgym-rest-timer',
      silent,
      renotify
    };
    if (!silent) opts.vibrate = [200, 100, 200];
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          if (actions.length) opts.actions = actions;
          await reg.showNotification(title, opts);
          return;
        }
      }
      new Notification(title, opts);
    } catch (_) {}
  }

  function notifyRestOngoing() {
    if (!restEndTime || restRemaining <= 0) return;
    const isEn = curLang() === 'en';
    const endStr = new Date(restEndTime).toLocaleTimeString(localeTag(), {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const title = isEn
      ? 'Rest timer — 8BitGym'
      : 'Waktu istirahat — 8BitGym';
    const body = isEn
      ? `Ends at ${endStr} • Tap to return to workout`
      : `Selesai pukul ${endStr} • Ketuk untuk kembali ke workout`;
    showRestNotification(title, body, {
      silent: true,
      renotify: false,
      actions: [{ action: 'skip', title: isEn ? 'Skip' : 'Lewati' }]
    });
  }

  function notifyRestComplete() {
    const isEn = curLang() === 'en';
    const title = isEn ? 'Rest Complete! — 8BitGym' : 'Istirahat Selesai! — 8BitGym';
    const body = isEn ? 'Time for your next set!' : 'Waktunya lanjut set berikutnya!';
    showRestNotification(title, body, { silent: false, renotify: true });
  }

  // Schedule only the next displayed second. Re-sync against wall time on resume.
  function scheduleRestTick(){
    clearTimeout(restInterval);
    restInterval=setTimeout(syncRestTimerTick,Math.max(1,restEndTime-Date.now()-(restRemaining-1)*1000));
  }

  function syncRestTimerTick() {
    if (!restEndTime) return;
    const nextRem = Math.max(0, Math.ceil((restEndTime - Date.now()) / 1000));
    if (nextRem <= 0) {
      stopRestTimer(false);
      playRestBeep();
      notifyRestComplete();
      return;
    }
    if (nextRem !== restRemaining) {
      restRemaining = nextRem;
      updateRestDisplay();
    }
    scheduleRestTick();
  }

  function startRestTimer(seconds, customEndTime = null) {
    const dur = Math.max(5, Number(seconds) || 60);
    restEndTime = customEndTime || (Date.now() + dur * 1000);
    restRemaining = Math.max(1, Math.ceil((restEndTime - Date.now()) / 1000));
    try { localStorage.setItem(REST_STORAGE_KEY, String(restEndTime)); } catch (_) {}
    document.getElementById('restTimerPill').classList.remove('hidden');
    updateRestDisplay();

    scheduleRestTick();

    ensureNotificationPermission().then((perm) => {
      if (perm === 'granted' && restEndTime) {
        notifyRestOngoing();
        postSwMessage({ type: 'REST_TIMER_SCHEDULE', endTime: restEndTime, lang: curLang() });
      }
    });
  }

  function adjustRestTimer(deltaSec) {
    if (!restEndTime) return;
    const minEnd = Date.now() + 5000;
    restEndTime = Math.max(minEnd, restEndTime + deltaSec * 1000);
    restRemaining = Math.max(5, Math.ceil((restEndTime - Date.now()) / 1000));
    try { localStorage.setItem(REST_STORAGE_KEY, String(restEndTime)); } catch (_) {}
    updateRestDisplay();
    scheduleRestTick();
    notifyRestOngoing();
    postSwMessage({ type: 'REST_TIMER_SCHEDULE', endTime: restEndTime, lang: curLang() });
  }

  function updateRestDisplay() {
    document.getElementById('restTimerDisplay').textContent = formatDuration(restRemaining);
  }

  function stopRestTimer(cancelNotif = true) {
    clearTimeout(restInterval);
    restInterval = null;
    restRemaining = 0;
    restEndTime = 0;
    try { localStorage.removeItem(REST_STORAGE_KEY); } catch (_) {}
    document.getElementById('restTimerPill').classList.add('hidden');
    if (cancelNotif) {
      postSwMessage({ type: 'REST_TIMER_CANCEL' });
    }
  }

  // --- History, Monthly Report, Calendar, Streak & Muscle Distribution ---
  function getWeekKey(dateObj) {
    const d = new Date(dateObj);
    d.setHours(0, 0, 0, 0);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return dateDayKey(d);
  }

  function calculateWeeklyStreak() {
    if (!state.workouts.length) return 0;
    const weekSet = new Set(state.workouts.map((w) => getWeekKey(w.date)));
    let streak = 0;
    const cursor = new Date();
    if (!weekSet.has(getWeekKey(cursor))) cursor.setDate(cursor.getDate() - 7);
    while (weekSet.has(getWeekKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
  }

  function showWrapped(date=new Date()) {
    const stats=tr.monthStats(state.workouts,date,getExerciseById);
    const month=date.toLocaleDateString(localeTag(),{month:'long',year:'numeric'});
    coachModal('Monthly Wrapped',`
      <div class="ins-row"><button class="btn btn-secondary" id="prevReport" aria-label="${say('Sebelumnya','Previous')}">‹</button><b>${month}</b>
      <button class="btn btn-secondary" id="nextReport" aria-label="${say('Berikutnya','Next')}">›</button></div>
      <canvas id="wrapped" width="1080" height="1920" aria-label="${esc(month)} · ${stats.count} ${say('sesi','sessions')}"></canvas>
      <button class="btn btn-primary" id="wrappedSave">${say('Unduh PNG','Save PNG')} · 1080 × 1920</button>`);
    const year=date.getFullYear(),m=date.getMonth();
    byId('prevReport').onclick=()=>showWrapped(new Date(year,m-1,1));
    byId('nextReport').onclick=()=>showWrapped(new Date(year,m+1,1));
    byId('nextReport').disabled=new Date(year,m+1,1)>new Date();
    const canvas=byId('wrapped'),ctx=canvas.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,850,1920);
    bg.addColorStop(0,'#142f64');bg.addColorStop(.55,'#0c1935');bg.addColorStop(1,'#081125');
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const text=(value,x,y,size,color='#fff',max=915)=>{
      ctx.font='bold '+size+'px system-ui';ctx.fillStyle=color;ctx.fillText(String(value),x,y,max);
    };
    const mint='#6ef2c6',sky='#97c3ff',blue='#3974ff';
    rect(0,0,1080,1920,bg);
    for(let i=0;i<9;i++) for(let j=0;j<9;j++) if((i+j)%2===0 && i+j>6) rect(742+i*39,j*39,34,34,'#21468a');
    text('8BitGym   /   WRAPPED',78,109,38,mint);
    text(month,78,225,84);
    text(stats.count,72,428,185);
    text(say('SESI LATIHAN','WORKOUTS'),80,494,40,sky);
    const weeks=new Set([...stats.days].map(d=>getWeekKey(new Date(year,m,d))));
    text(weeks.size+' '+say('minggu aktif','active weeks'),562,464,42,mint,424);
    const metrics=[[stats.sets,'SET'],[stats.prs,'PR'],[Math.round(stats.seconds/60),'MIN'],
      [Math.round(mass(stats.volume)).toLocaleString(localeTag()),state.settings.unit.toUpperCase()]];
    metrics.forEach(([n,label],i)=>{
      const x=78+i*233;
      rect(x,552,219,165,'#1b3766');text(n,x+15,634,53,'white',190);text(label,x+15,688,29,sky);
    });
    const start=(new Date(year,m,1).getDay()+6)%7;
    for(let i=0;i<7;i++) text(new Date(2024,0,1+i).toLocaleDateString(localeTag(),{weekday:'short'}),95+i*132,822,32,sky);
    for(let day=1;day<=new Date(year,m+1,0).getDate();day++){
      const i=start+day-1,x=78+(i%7)*132,y=849+Math.floor(i/7)*77;
      rect(x,y,117,63,stats.days.has(day)?blue:'#192a49');
      text(day,x+16,y+45,34,stats.days.has(day)?'white':sky);
    }
    const rows=[
      [say('GERAKAN TERFAVORIT','MOST LOGGED'),stats.favorite?stats.favorite.name+' × '+stats.favorite.count:'—'],
      [say('VOLUME OTOT TERBANYAK','MOST TRAINED'),stats.muscle?tMuscle(stats.muscle):'—'],
      [say('KENAIKAN BEBAN PUNCAK · AWAL KE AKHIR','TOP LOAD GAIN · FIRST TO LAST'),stats.gain?stats.gain.name+' +'+mass(stats.gain.gain)+' '+state.settings.unit:'—']
    ];
    rows.forEach(([label,value],i)=>{text(label,78,1378+i*140,29,sky);text(value,78,1441+i*140,49);});
    rect(78,1790,917,4,'#334e79');
    text(stats.days.size+' '+say('hari latihan','training days'),78,1862,37,mint);
    text('8BITGYM',781,1862,38);
    byId('wrappedSave').onclick=()=>{
      const link=document.createElement('a');
      canvas.toBlob(blob=>{
        if(!blob) return uiAlert(say('Gagal membuat PNG','Could not create PNG'));
        link.download='8bitgym-'+year+'-'+(m+1)+'.png';
        const url=URL.createObjectURL(blob);
        link.href=url;
        document.body.append(link);
        link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      },'image/png');
    };
  }

  function trends() {
    const rows=tr.plateaus(state.workouts,getExerciseById);
    byId('trends').innerHTML=`<button class="btn btn-secondary btn-block" id="volumeOpen">${say('Volume otot mingguan','Weekly muscle volume')} · 3D</button>
      <details class="comparison"><summary>${say('Performa tetap','Plateau check')} · ${rows.length}</summary>
      <small class="muted">${say('Beban dan repetisi set terbaik sama dalam empat sesi terakhir gerakan tersebut. Set lain bisa tetap meningkat.','The top load and reps matched in the last four sessions for this exercise. Other sets may still be improving.')}</small>
      ${rows.map(([id,history],i)=>`<details class="plateau"><summary>${esc(getExerciseById(id).name)} · ${esc(formatSetSummary(getExerciseById(id),history[0].best))}</summary>
        ${history.map(h=>`<p>${formatDate(h.date)} · ${esc(formatSetSummary(getExerciseById(id),h.best))}</p>`).join('')}
        <button class="btn btn-secondary" data-trend="${i}">${say('Lihat grafik','View chart')}</button></details>`).join('')}</details>`;
    byId('volumeOpen').onclick=()=>weeklyVolume();
    byId('trends').querySelectorAll('[data-trend]').forEach(b=>b.onclick=()=>{
      selectedExerciseForChart=rows[+b.dataset.trend][0];
      document.querySelector('[data-tab="exercises"]').click();
      renderExerciseProgressCard();byId('exerciseProgressCard').scrollIntoView({block:'start'});
    });
  }

  function effort(s,i,j) {
    if (!SHOW_EFFORT) return '';
    if(!s.completed || s.type==='warmup') return '';
    return `<tr><td colspan="6"><div class="effort"><span>RIR</span>
      ${[0,1,2,3,4].map(n=>`<button type="button" data-effort="${i}:${j}:${n}" aria-pressed="${+s.rpe===10-n}">${n===4?'4+':n}</button>`).join('')}
      <small>${s.rpe?(s.rpe==6?'RPE ≤6':'RPE '+esc(s.rpe)):say('Sisa repetisi','Reps left')}</small></div></td></tr>`;
  }
  function bindEffort(container,wk,render,active) {
    if (!SHOW_EFFORT) return;
    container.querySelectorAll('[data-effort]').forEach(b=>b.onclick=()=>{
      const [i,j,n]=b.dataset.effort.split(':').map(Number);
      const s=wk.exercises[i].sets[j];
      if(active) checkpoint();
      s.rpe=+s.rpe===10-n?null:10-n;
      if(active) saveState();
      const scroller=active ? container : container.querySelector('.stack-list');
      const scroll=scroller?.scrollTop||0;
      render();
      const updated=active ? container : container.querySelector('.stack-list');
      if(updated) updated.scrollTop=scroll;
    });
  }

  const regions=['chest','lats','upper_back','lower_back','traps','shoulders','biceps','triceps','forearms','quads','hamstrings','glutes','calves','adductors','abductors','abs'];
  const colors=['#9daabb','#4196fa','#39cb87','#ff9b32','#f44759'];
  const regionNames=['Chest','Lats','Upper Back','Lower Back','Traps','Shoulders','Biceps','Triceps','Forearms','Quadriceps','Hamstrings','Glutes','Calves','Adductors','Abductors','Abdominals'];
  function weeklyVolume(offset=0,focus) {
    const cursor=new Date();
    cursor.setDate(cursor.getDate()-7*offset);
    const totals=()=>tr.muscleTotals(state.workouts.filter(w=>getWeekKey(w.date)===getWeekKey(cursor)),getExerciseById);
    const now=totals();
    cursor.setDate(cursor.getDate()-7);
    const prior=totals(),goal=m=>+state.settings.muscleGoals?.[m]||10;
    const amount=m=>now.get(m)?.total||0;
    const palette=Object.fromEntries(regions.map((id,i)=>[id,colors[tr.band(amount(regionNames[i]),goal(regionNames[i]))]]));
    const names=[...regionNames].sort((a,b)=>amount(b)-amount(a));
    coachModal(say('Volume otot','Muscle volume'),`
      <div class="ins-row"><button class="btn btn-secondary" id="volumeWeek">${offset?say('Minggu ini','This week'):say('Minggu lalu','Last week')}</button>
        <b>${offset?say('Minggu lalu','Last week'):say('Minggu ini','This week')}</b></div>
      <div id="volumeModel">${say('Memuat model…','Loading model…')}</div>
      <div class="ins-row"><button class="btn btn-secondary" id="faceFront">${say('Depan','Front')}</button>
        <span class="muted">${say('Putar atau ketuk otot','Rotate or tap a muscle')}</span><button class="btn btn-secondary" id="faceBack">${say('Belakang','Back')}</button></div>
      <div class="ins-scale">${['0','<100%','100–120%','>120–150%','>150%'].map((x,i)=>`<span><i style="background:${colors[i]}"></i>${x}</span>`).join('')}</div>
      <div id="volumeDetail"></div>
      <div class="ins-grid">${names.map((m,i)=>`<button data-muscle="${i}"><i style="background:${palette[regions[regionNames.indexOf(m)]]}"></i>${esc(tMuscle(m))} <b>${amount(m)}</b></button>`).join('')}</div>
      <small class="muted">${say('Set kerja utama × 1, pendukung × 0,5. Target awal 10 per otot dapat diubah.','Primary working sets × 1, secondary × 0.5. Edit the default goal of 10 per muscle.')}</small>`);
    const detail=m=>{
      const row=now.get(m),last=prior.get(m)?.total||0;
      const items=[...(row?.items||[])].map(([name,n])=>esc(name)+' · '+n).join('<br>');
      const latest=state.workouts.find(w=>tr.muscleTotals([w],getExerciseById).has(m));
      byId('volumeDetail').innerHTML=`<strong>${esc(tMuscle(m))} · ${amount(m)}/${goal(m)}</strong>
        <p>${say('Pekan sebelumnya','Previous week')} · ${last} &nbsp; Δ ${amount(m)>last?'+':''}${amount(m)-last}</p>
        <small>${row?.direct||0} ${say('utama','primary')} + ${row?.assist||0} × 0.5 ${say('pendukung','secondary')}</small>
        <p>${latest?say('Terakhir','Last session')+' · '+formatDate(latest.date):'—'}</p>
        <small>${items}</small>
        <form class="ins-row"><label for="muscleGoal">Target</label><input type="number" class="input" min="1" max="150" required id="muscleGoal" value="${goal(m)}"><button class="btn btn-secondary">${esc(t('btnSave'))}</button></form>`;
      byId('volumeDetail').querySelector('form').onsubmit=e=>{
        e.preventDefault();
        state.settings.muscleGoals={...state.settings.muscleGoals,[m]:+byId('muscleGoal').value};
        saveState();weeklyVolume(offset,m);
      };
    };
    detail(focus||names[0]);
    byId('volumeWeek').onclick=()=>weeklyVolume(1-offset);
    byId('modalContent').querySelectorAll('[data-muscle]').forEach(b=>b.onclick=()=>detail(names[+b.dataset.muscle]));
    const el=byId('volumeModel');
    ensure3DLoaded().then(engine=>{
      if(!el.isConnected) return;
      try{
        if(!engine) throw Error();
        el.textContent='';
        engine.mount(el,{volumeColors:palette},{onMuscle:key=>detail(regionNames[regions.indexOf(key)])});
        byId('faceFront').onclick=()=>engine.faceVolume(false);
        byId('faceBack').onclick=()=>engine.faceVolume(true);
      }catch(error){
        console.warn('Volume model:',error.stack || error.message);
        engine?.stop();
        el.textContent=say('3D tidak tersedia. Pilih otot dari daftar.','3D unavailable. Select a muscle below.');
        el.style.height='auto';el.nextElementSibling.remove();
      }
    });
  }

  // Keep snapshots outside the active localStorage record and out of cloud sync.
  async function versions(action, record) {
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('8bitgym-versions',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('history',{keyPath:'id',autoIncrement:true});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try {
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('history',action==='add'?'readwrite':'readonly');
        const store=tx.objectStore('history');
        let result;
        if(action==='add'){
          store.add(record);
          const keys=store.getAllKeys();
          keys.onsuccess=()=>keys.result.slice(0,-20).forEach(key=>store.delete(key));
        }else{
          const request=store.getAll();
          request.onsuccess=()=>{result=request.result.reverse();};
        }
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>reject(tx.error);
      });
    }finally{db.close();}
  }

  function snapshot(reason) {
    const {googleEmail,googleClientId,lastSyncAt,cloudBaseline,...settings}=state.settings;
    return saveBackupVersion(reason,{...state,settings,activeWorkout:null,massUnit:'kg',exercises:customExercises()});
  }

  async function saveBackupVersion(reason, data) {
    try {
      await versions('add',{reason,date:Date.now(),data:structuredClone(data)});
      return true;
    }catch{
      await uiAlert(say('Cadangan gagal. Perubahan dibatalkan.','Backup failed. Changes cancelled.'));return false;
    }
  }

  async function openVersions() {
    let records;
    try{records=await versions('list');}
    catch{return uiAlert(say('Penyimpanan cadangan tidak tersedia','Backup storage unavailable'));}
    coachModal(say('Versi lokal','Local versions'),`
      <p class="muted">${say('20 versi terakhir di browser ini. Tidak termasuk foto alat atau sesi aktif.','Last 20 versions in this browser. Excludes equipment photos and active sessions.')}</p>
      <button class="btn btn-primary" id="makeSnapshot">${say('Buat cadangan','Create backup')}</button>
      ${records.map(({reason,date,data},i)=>`<div class="list-card"><b>${esc(reason)}</b>
        <p class="muted">${new Date(date).toLocaleString(localeTag())} · ${data.workouts?.length ?? 0} ${say('sesi','sessions')} · ${data.routines?.length ?? 0} ${say('rutinitas','routines')}</p>
        <button class="btn btn-secondary" data-revert="${i}">${say('Pulihkan','Restore')}</button></div>`).join('')}`);
    byId('makeSnapshot').onclick=async()=>{
      if(await snapshot(say('Manual','Manual'))) awardEvent('backup');
      openVersions();
    };
    byId('modalContent').querySelectorAll('[data-revert]').forEach(b=>b.onclick=async()=>{
      if(state.activeWorkout) return uiAlert(say('Selesaikan sesi aktif dulu.','Finish the active session first.'));
      const {data,date}=records[+b.dataset.revert];
      if(!await uiConfirm(say('Ganti data lokal dengan versi ','Replace local data with version ')+new Date(date).toLocaleString(localeTag())+'?',{danger:true,confirmText:say('Pulihkan','Restore')})) return;
      if(!await snapshot(say('Sebelum pemulihan','Before restore'))) return;
      const {googleEmail,googleClientId}=state.settings;
      const restored={...data,settings:{...data.settings,googleEmail,googleClientId,lastSyncAt:null}};
      try{localStorage.setItem(STORAGE_KEY,JSON.stringify(restored));}
      catch{return uiAlert(say('Penyimpanan penuh','Storage full'));}
      location.reload();
    });
  }

  function renderMonthlyReportCard() {
    const card = document.getElementById('monthlyReportCard');
    if (!card) return;
    const now = calendarCursor;
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    const thisMonthWorkouts = state.workouts.filter((w) => {
      const d = new Date(w.date);
      return d.getMonth() === curMonth && d.getFullYear() === curYear;
    });

    const monthName = now.toLocaleDateString(localeTag(), { month: 'long', year: 'numeric' });
    const count = thisMonthWorkouts.length;
    const sets = thisMonthWorkouts.reduce((a, w) => a + (w.totalSets || 0), 0);
    const vol = mass(thisMonthWorkouts.reduce((a, w) => a + (w.totalVolume || 0), 0));
    const dur = thisMonthWorkouts.reduce((a, w) => a + (w.durationSec || 0), 0);
    const prs = thisMonthWorkouts.reduce((a, w) => a + (w.prs ? w.prs.length : 0), 0);

    card.innerHTML = `
      <div class="modal-header">
        <strong style="display:inline-flex;align-items:center;gap:6px">${gIcon('bar_chart', 'g-icon-sm')}<span>${esc(t('monthlyReportTitle', { month: monthName }))}</span></strong>
        <span class="badge">${prs} PR</span>
      </div>
      <p class="muted" style="margin:6px 0 0">
        ${t('monthlyReportLine', {
          count,
          sets,
          vol: vol.toLocaleString(localeTag()),
          unit: esc(state.settings.unit),
          mins: Math.round(dur / 60)
        })}
      </p>
      <button class="btn btn-secondary btn-block" id="monthStory">Monthly Wrapped ↗</button>
    `;
    byId('monthStory').onclick=()=>showWrapped(calendarCursor);
  }

  function renderCalendarCard() {
    const card = document.getElementById('calendarCard');
    if (!card) return;
    const year = calendarCursor.getFullYear();
    const month = calendarCursor.getMonth();
    const monthLabel = calendarCursor.toLocaleDateString(localeTag(), { month: 'long', year: 'numeric' });

    const activeDates = new Map();
    for (const w of state.workouts) {
      const key = dateDayKey(w.date);
      activeDates.set(key, (activeDates.get(key) || 0) + w.totalSets);
    }
    const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayKey = dateDayKey(new Date());
    const streak = calculateWeeklyStreak();

    let cells = t('dowList').split(',')
      .map((d) => `<div class="cal-dow">${esc(d)}</div>`).join('');

    for (let i = 0; i < firstDow; i++) cells += `<div></div>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${month}-${day}`;
      const isToday = key === todayKey;
      const isActive = activeDates.has(key);
      const isSel = selectedCalendarDateKey === key;
      cells += `<button title="${activeDates.get(key)||0} set" data-load="${activeDates.get(key)>=15?3:activeDates.get(key)>=8?2:1}" class="cal-day ${isToday ? 'today' : ''} ${isActive ? 'active-day' : ''} ${isSel ? 'selected-day' : ''}" data-cal-key="${key}">${day}</button>`;
    }

    card.innerHTML = `
      <div class="cal-header">
        <div>
          <strong style="text-transform:capitalize">${esc(monthLabel)}</strong>
          <span class="badge" style="margin-left:6px;gap:4px">${gIcon('local_fire_department', 'g-icon-sm')}<span>${esc(t('weekStreakBadge', { n: streak }))}</span></span>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-xs" id="calPrevBtn">‹</button>
          <button class="btn btn-ghost btn-xs" id="calNextBtn">›</button>
        </div>
      </div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-key"><i></i>1–7 <i></i>8–14 <i></i>15+ set</div>
    `;

    const visitMonth = (offset, buttonId) => {
      calendarCursor = new Date(year, month + offset, 1);
      renderCalendarCard();
      if (byId('historyInsights').open) renderMonthlyReportCard();
      byId(buttonId).focus({ preventScroll: true });
    };
    byId('calPrevBtn').onclick = () => visitMonth(-1, 'calPrevBtn');
    byId('calNextBtn').onclick = () => visitMonth(1, 'calNextBtn');
    card.querySelectorAll('[data-cal-key]').forEach((el) => {
      el.addEventListener('click', () => {
        const key = el.dataset.calKey;
        selectedCalendarDateKey = selectedCalendarDateKey === key ? null : key;
        byId('historyRoutine').value='';
        renderCalendarCard();
        renderSessionList();
        if(selectedCalendarDateKey) byId('clearDateFilterBtn').scrollIntoView({block:'center'});
      });
    });
  }

  function renderMuscleDistCard() {
    const card = document.getElementById('muscleDistCard');
    if (!card) return;
    const counts = {};
    let totalUnits = 0;
    for (const w of state.workouts) {
      for (const ex of w.exercises) {
        const meta = getExerciseById(ex.exerciseId);
        const working = ex.sets.filter((s) => (s.type || 'normal') !== 'warmup').length;
        if (working > 0) {
          counts[meta.muscle] = (counts[meta.muscle] || 0) + working;
          totalUnits += working;
          for (const sec of (meta.secondary || [])) {
            counts[sec] = (counts[sec] || 0) + working * 0.5;
            totalUnits += working * 0.5;
          }
        }
      }
    }

    if (!totalUnits) {
      card.innerHTML = `<strong>${esc(t('muscleDistEmptyTitle'))}</strong><p class="muted" style="margin:6px 0 0">${esc(t('muscleDistEmptyDesc'))}</p>`;
      return;
    }

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const rows = sorted.map(([muscle, val]) => {
      const pct = Math.round((val / totalUnits) * 100);
      return `
        <div class="dist-row">
          <span class="dist-label">${esc(tMuscle(muscle))}</span>
          <div class="dist-bar-bg"><div class="dist-bar-fill" style="width:${pct}%"></div></div>
          <span class="dist-val tabular">${val % 1 === 0 ? val : val.toFixed(1)} (${pct}%)</span>
        </div>
      `;
    }).join('');

    card.innerHTML = `<strong>${esc(t('muscleDistTitle'))}</strong>${rows}`;
  }

  function moreButton(shown, total, section = '') {
    return `<button type="button" class="btn btn-secondary page-more" data-show-more="${shown}" ${section ? `data-award-section="${esc(section)}"` : ''}>${say('Tampilkan lagi', 'Show more')} · ${shown}/${total}</button>`;
  }

  function appendPage(button, fragment) {
    const firstCard = fragment.firstElementChild;
    button.replaceWith(fragment);
    if (firstCard) {
      firstCard.tabIndex = -1;
      firstCard.focus();
    }
  }

  function renderHistory() {
    renderCalendarCard();
    renderSessionList();
    const insights = byId('historyInsights');
    let rendered = false;
    const renderInsights = () => {
      if (rendered || !insights.open) return;
      renderMonthlyReportCard();
      trends();
      renderRecovery();
      renderMuscleDistCard();
      rendered = true;
    };
    insights.ontoggle = renderInsights;
    renderInsights();
  }

  function renderSessionList(){
    const listEl=byId('historyList'), clearBtn=byId('clearDateFilterBtn');
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !selectedCalendarDateKey);
      if (selectedCalendarDateKey) {
        const [year, month, day] = selectedCalendarDateKey.split('-').map(Number);
        clearBtn.textContent = formatDate(new Date(year, month, day)) + ' ×';
      }
    }

    const selector=byId('historyRoutine'), previous=selector.value;
    const names=[...new Set(state.workouts.map(w=>w.name).filter(Boolean))];
    selector.replaceChildren(new Option(say('Semua latihan','All workouts'),''),...names.map(n=>new Option(n,n)));
    selector.hidden=!names.length;
    selector.setAttribute('aria-label',t('routinesHeading'));
    selector.value=names.includes(previous)?previous:'';
    selector.onchange=renderSessionList;
    const visibleWorkouts = state.workouts.filter(w=>(!selectedCalendarDateKey||dateDayKey(w.date)===selectedCalendarDateKey)
      &&(!selector.value||selector.value===w.name));

    if (!visibleWorkouts.length) {
      listEl.innerHTML = `<div class="empty-state">${esc(selectedCalendarDateKey ? t('historyEmptyDate') : t('historyEmptyAll'))}</div>`;
      return;
    }

    const workoutCard = (w) => {
      const prBadge = w.prs && w.prs.length ? `<span class="badge badge-pr" style="gap:4px">${gIcon('emoji_events', 'g-icon-sm')}<span>${w.prs.length} PR</span></span>` : '';
      return `
        <div class="list-card">
          <div class="list-card-top">
            <div>
              <h4 class="list-card-title">${esc(w.name)}</h4>
              <p class="muted" style="margin:3px 0 0">${formatDate(w.date)} • ${formatSessionDuration(w.durationSec)}</p>
              ${w.durationSec > 10800 ? '<span class="badge">'+say('Periksa durasi · lebih dari 3 jam','Review duration · over 3h')+'</span>' : ''}
            </div>
            ${prBadge}
          </div>
          <p class="muted" style="margin:0">${esc(t('exCountLabel', { count: w.exercises.length }))} • ${w.totalSets} set • ${volume(w)} ${esc(state.settings.unit)}</p>
          <div class="card-actions">
            <button class="btn btn-secondary btn-sm" data-view-wk="${esc(w.id)}">${esc(t('btnDetail'))}</button>
            <button class="btn btn-secondary btn-sm" data-edit-wk="${esc(w.id)}">${curLang() === 'en' ? 'Edit' : 'Edit'}</button>
            <button class="btn btn-danger-ghost btn-sm" data-del-wk="${esc(w.id)}">${esc(t('btnDelete'))}</button>
          </div>
        </div>
      `;
    };
    const renderPage = (start) => {
      const end = Math.min(start + 12, visibleWorkouts.length);
      return visibleWorkouts.slice(start, end).map(workoutCard).join('') +
        (end < visibleWorkouts.length ? moreButton(end, visibleWorkouts.length) : '');
    };
    listEl.innerHTML = renderPage(0);
    listEl.onclick = async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const { showMore, viewWk, editWk, delWk } = button.dataset;
      if (showMore) appendPage(button, document.createRange().createContextualFragment(renderPage(Number(showMore))));
      if (viewWk) openWorkoutDetailModal(viewWk, false);
      if (editWk) openEditWorkoutModal(editWk);
      if (delWk && await uiConfirm(t('confirmDelWorkout'))) {
        if (!await snapshot(say('Sebelum hapus sesi','Before deleting workout'))) return;
        state.workouts = state.workouts.filter(w => w.id !== delWk);
        refreshRecords();
        saveState();
        renderHeaderStats();
        renderDashboardBento();
        renderHistory();
      }
    };
  }

  // --- Exercises & 3-PR Progress Tab ---
  function populateExerciseFilters() {
    const scope=byId('exerciseScope'), old=scope.value;
    scope.replaceChildren(new Option(say('Semua gerakan','All exercises'),'all'),new Option(say('Favorit','Favorites'),'fav'),
      new Option(say('10 sesi terakhir','Last 10 workouts'),'recent'),new Option(say('Di rutinitas','In routines'),'routine'),
      new Option(say('Tersedia di gym','Available at gym'),'gym'));
    scope.value=old||'all';
    const mSel = document.getElementById('muscleFilterSelect');
    const eSel = document.getElementById('equipmentFilterSelect');
    if (mSel) {
      const prevM = mSel.value || 'all';
      const validGroup = prevM === 'all' || BODY_GROUPS.some((g) => g.id === prevM);
      mSel.innerHTML = `<option value="all">${esc(t('allGroupsOpt', { count: BODY_GROUPS.length }))}</option>` +
        BODY_GROUPS.map((g) => `<option value="${esc(g.id)}">${esc(tBodyGroup(g.id))}</option>`).join('');
      mSel.value = validGroup ? prevM : 'all';
      if (!validGroup) selectedExerciseSub = 'all';
    }
    if (eSel) {
      const prevE = eSel.value || 'all';
      eSel.innerHTML = `<option value="all">${esc(t('allEquipOpt', { count: EQUIPMENT_LIST.length }))}</option>` +
        EQUIPMENT_LIST.map((eq) => `<option value="${esc(eq)}">${esc(tEquip(eq))}</option>`).join('');
      eSel.value = prevE;
    }
  }

  function renderMuscleChips(included) {
    const bar = document.getElementById('muscleChipsBar');
    const subBar = document.getElementById('subMuscleChipsBar');
    const mSel = document.getElementById('muscleFilterSelect');
    if (!bar || !mSel) return;
    const activeGroup = mSel.value || 'all';

    byId('only3dLabel').textContent=say('Dengan 3D','With 3D');

    const groupCounts = {};
    const subCounts = {};
    for (const ex of included) {
      const tax = getExTaxonomy(ex);
      groupCounts[tax.muscleGroup] = (groupCounts[tax.muscleGroup] || 0) + 1;
      subCounts[tax.subMuscle] = (subCounts[tax.subMuscle] || 0) + 1;
    }

    const groupIds = ['all', ...BODY_GROUPS.map((g) => g.id)];
    bar.innerHTML = groupIds.map((gId) => {
      const label = gId === 'all' ? t('chipAll') : tBodyGroup(gId);
      const cnt = gId === 'all' ? included.length : (groupCounts[gId] || 0);
      return `<button type="button" class="chip-btn ${activeGroup === gId ? 'active' : ''}" data-group-chip="${esc(gId)}">${esc(label)}<span class="chip-count">${cnt}</span></button>`;
    }).join('');

    bar.querySelectorAll('[data-group-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextGroup = btn.dataset.groupChip;
        mSel.value = nextGroup;
        selectedExerciseSub = 'all';
        renderExercisesTab();
      });
    });

    // Tier-2 Sub-Muscle Chips
    if (!subBar) return;
    const grpDef = BODY_GROUPS.find((g) => g.id === activeGroup);
    if (!grpDef || !grpDef.subs.length) {
      subBar.classList.add('hidden');
      subBar.innerHTML = '';
      selectedExerciseSub = 'all';
      return;
    }

    if (selectedExerciseSub !== 'all' && !grpDef.subs.includes(selectedExerciseSub)) {
      selectedExerciseSub = 'all';
    }

    subBar.classList.remove('hidden');
    const allSubLabel = t('allSubOpt', { group: tBodyGroup(grpDef.id) });
    const allSubCount = groupCounts[grpDef.id] || 0;
    subBar.innerHTML = [
      `<button type="button" class="chip-btn ${selectedExerciseSub === 'all' ? 'active' : ''}" data-sub-chip="all">${esc(allSubLabel)}<span class="chip-count">${allSubCount}</span></button>`,
      ...grpDef.subs.map((subId) => {
        const cnt = subCounts[subId] || 0;
        return `<button type="button" class="chip-btn ${selectedExerciseSub === subId ? 'active' : ''}" data-sub-chip="${esc(subId)}">${esc(tSubMuscle(subId))}<span class="chip-count">${cnt}</span></button>`;
      })
    ].join('');

    subBar.querySelectorAll('[data-sub-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedExerciseSub = btn.dataset.subChip;
        renderExercisesTab();
      });
    });
  }

  function hasModel(ex) {
    return Boolean(demos.getPattern(ex.referenceId ? getExerciseById(ex.referenceId) : ex));
  }

  function renderAnimationStatus(status, compact = false) {
    const labels = {
      verified: ['', say('3D · Cuplikan ditinjau', '3D · Keyframes reviewed')],
      approximate: ['!', say('3D · Belum ditinjau', '3D · Not yet reviewed')],
      missing: ['–', say('Belum ada animasi 3D', 'No 3D animation yet')],
    };
    const [icon, label] = labels[status];
    const shortLabels = {
      verified: say('3D · Ditinjau', '3D · Reviewed'),
      approximate: say('3D · Pratinjau', '3D · Preview'),
      missing: say('Tanpa 3D', 'No 3D')
    };
    return `<span class="animation-status animation-status--${status}" title="${esc(label)}"><span aria-hidden="true">${icon}</span> ${esc(compact ? shortLabels[status] : label)}</span>`;
  }

  function exerciseAnimationStatus(ex) {
    return demos.status(ex.referenceId ? getExerciseById(ex.referenceId) : ex);
  }

  const thumbnailCache = new Map();
  function renderThumbHtml(ex, size = 50) {
    const ref = ex.referenceId ? getExerciseById(ex.referenceId) : ex;
    const pattern = demos.getPattern(ref);
    if (pattern && window.IRONLOG_3D) {
      if (!thumbnailCache.has(ref.id)) {
        const phase = window.IRONLOG_3D.cyclic.has(pattern) ? 0.25 : 0.6;
        const svg = window.IRONLOG_3D.diagram(ref,phase).replace(/-?\d+\.\d+/g,n=>String(+Number(n).toFixed(3)));
        thumbnailCache.set(ref.id,svg);
      }
      return `<span aria-hidden="true" class="ex-thumb pose-thumb" style="width:${size}px;height:${size}px">${thumbnailCache.get(ref.id)}</span>`;
    }
    if (pattern && !window.IRONLOG_3D) {
      if (!threeLoadPromise) ensure3DLoaded().then(engine=>{
        if (!engine) return;
        document.querySelectorAll('[data-thumb-id]').forEach(node=>{
          node.outerHTML=renderThumbHtml(getExerciseById(node.dataset.thumbId), Number(node.dataset.thumbSize));
        });
      });
      return `<span class="ex-thumb library-icon" data-thumb-id="${esc(ref.id)}" data-thumb-size="${size}" style="width:${size}px;height:${size}px">${gIcon('view_in_ar')}</span>`;
    }
    const icon = demos.guide(ref) ? 'menu_book' : 'fitness_center';
    return `<span class="ex-thumb library-icon" style="width:${size}px;height:${size}px">${gIcon(icon)}</span>`;
  }

  function renderExerciseCardHtml(ex) {
    const tax = getExTaxonomy(ex);
    const status = exerciseAnimationStatus(ex);
    return `
      <div class="list-card catalog-row">
        <div class="list-card-top" style="align-items:center">
          <div class="ex-card-left">
            <button class="picker-thumb-btn" data-demo-ex="${esc(ex.id)}" title="${esc(t('btnVisualTitle'))}">${renderThumbHtml(ex, 50)}</button>
            <div style="min-width:0">
              <h4 class="list-card-title">${esc(ex.name)}</h4>
              <div class="ex-meta-row">
                <span class="catalog-meta">${esc(tSubMuscle(tax.subMuscle))} · ${esc(tEquip(ex.equipment))}</span>
                ${renderAnimationStatus(status, true)}
              </div>
            </div>
          </div>
          <div class="catalog-actions">
            <button class="star-ex" aria-label="${say('Favorit','Favorite')} · ${esc(ex.name)}" aria-pressed="${!!state.settings.starredExercises?.includes(ex.id)}" data-star="${esc(ex.id)}"></button>
            <button class="btn btn-secondary btn-sm" data-demo-ex="${esc(ex.id)}" title="${esc(t('btnVisualTitle'))}" style="color:var(--accent)">${status === 'verified' ? '3D' : say('Detail','Details')}</button>
            <button class="btn btn-ghost btn-sm" data-chart-ex="${esc(ex.id)}" title="${esc(t('btnProgress'))}" aria-label="${esc(t('btnProgress'))} · ${esc(ex.name)}"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="M2 16V4M2 16H18M5 12l4-4 3 2 5-6"/></svg><span>${esc(t('btnProgress'))}</span></button>
          </div>
        </div>
      </div>
    `;
  }

  function buildGroupedSections(items, mode, groupFilter) {
    const sections = [];
    if (mode === 'sub') {
      const grpDef = BODY_GROUPS.find((g) => g.id === groupFilter);
      const subOrder = grpDef ? grpDef.subs : [];
      const buckets = new Map();
      for (const s of subOrder) buckets.set(s, []);
      for (const ex of items) {
        const tax = getExTaxonomy(ex);
        if (!buckets.has(tax.subMuscle)) buckets.set(tax.subMuscle, []);
        buckets.get(tax.subMuscle).push(ex);
      }
      for (const [subId, list] of buckets.entries()) {
        if (!list.length) continue;
        sections.push({
          key: `sub:${groupFilter}:${subId}`,
          title: tSubMuscle(subId),
          items: list
        });
      }
    } else {
      const buckets = new Map();
      for (const g of BODY_GROUPS) buckets.set(g.id, []);
      for (const ex of items) {
        const tax = getExTaxonomy(ex);
        if (!buckets.has(tax.muscleGroup)) buckets.set(tax.muscleGroup, []);
        buckets.get(tax.muscleGroup).push(ex);
      }
      for (const [grpId, list] of buckets.entries()) {
        if (!list.length) continue;
        const grpDef = BODY_GROUPS.find((g) => g.id === grpId);
        const subRank = new Map((grpDef ? grpDef.subs : []).map((s, idx) => [s, idx]));
        list.sort((a, b) => {
          const ra = subRank.has(getExTaxonomy(a).subMuscle) ? subRank.get(getExTaxonomy(a).subMuscle) : 99;
          const rb = subRank.has(getExTaxonomy(b).subMuscle) ? subRank.get(getExTaxonomy(b).subMuscle) : 99;
          return ra - rb;
        });
        sections.push({
          key: `grp:${grpId}`,
          title: tBodyGroup(grpId),
          items: list
        });
      }
    }
    return sections;
  }

  function renderGroupedSectionsHtml(sections, expandedSet, renderItemFn, autoExpand = false, renderItems = items => items.map(renderItemFn).join('')) {
    const itemsByKey = new Map();
    const html = sections.map((sec) => {
      itemsByKey.set(sec.key, sec.items);
      const isExpanded = autoExpand || expandedSet.has(sec.key);
      return `
        <div class="ex-group-section ${isExpanded ? '' : 'collapsed'}" data-section-key="${esc(sec.key)}">
          <button type="button" class="ex-group-header" data-toggle-section="${esc(sec.key)}" aria-expanded="${isExpanded}">
            <span class="ex-group-header-left">
              <span class="ex-group-accent"></span>
              <span>${esc(sec.title)}</span>
            </span>
            <span class="ex-group-header-right">
              <span class="badge">${sec.items.length}</span>
              <span class="ex-group-chevron">${gIcon('expand_more', 'g-icon-sm')}</span>
            </span>
          </button>
          <div class="ex-group-body" data-rendered="${isExpanded ? '1' : '0'}">${isExpanded ? renderItems(sec.items) : ''}</div>
        </div>
      `;
    }).join('');
    return { html, itemsByKey };
  }

  function renderExercisesTab() {
    const query = document.getElementById('exerciseSearchInput').value.trim().toLowerCase();
    const group = document.getElementById('muscleFilterSelect').value;
    const sub = selectedExerciseSub || 'all';
    const equip = document.getElementById('equipmentFilterSelect').value;
    const listEl = document.getElementById('exercisesList');

    const only3d = document.getElementById('only3d').checked;
    const scope=byId('exerciseScope');
    const phase=scope.value||'all';
    const ids=phase==='recent'||phase==='routine'?new Set((phase==='recent'?state.workouts.slice(0,10):state.routines)
      .flatMap(w=>w.exercises.map(e=>e.exerciseId))):null;
    const eligible=[], scoredLocal=[];
    for (const ex of state.exercises) {
      if(ids&&!ids.has(ex.id)) continue;
      if(phase==='fav'&&!state.settings.starredExercises?.includes(ex.id)) continue;
      if(phase==='gym'&&gearFor(ex.id).unavailable) continue;
      if (only3d && !hasModel(ex)) continue;
      if (equip !== 'all' && ex.equipment !== equip) continue;
      const sc = query ? scoreExerciseSearch(ex, query) : 1;
      if(sc<=0) continue;
      eligible.push(ex);
      if(matchesExerciseGroupFilter(ex,group,sub)) scoredLocal.push({ex,sc});
    }
    renderMuscleChips(eligible);
    if (query) scoredLocal.sort((a, b) => b.sc - a.sc);
    const filtered = scoredLocal.map((item) => item.ex);
    const countBadge = document.getElementById('exercisesCountBadge');
    if (countBadge) {
      countBadge.textContent = filtered.length===1&&curLang()==='en'?'1 movement':t('exMovementsBadge', { count: filtered.length });
    }

    const pageSize = 24;
    const renderPage = (items, start = 0) => {
      const end = Math.min(start + pageSize, items.length);
      const cards = items.slice(start, end).map(renderExerciseCardHtml).join('');
      return cards + (end < items.length ? moreButton(end, items.length) : '');
    };

    const bindCardActions = (container) => {
      container.querySelectorAll('[data-demo-ex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.demoEx;
          openExerciseDemoModal(id);
        });
      });
      container.querySelectorAll('[data-chart-ex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.chartEx;
          selectedExerciseForChart = id;
          renderExerciseProgressCard();
          document.getElementById('exerciseProgressCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    };

    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state">${esc(t('emptyExercises'))}</div>`;
    } else {
      let sectionItemsMap = null;
      const autoExpand = (query.length>0 || phase!=='all') && filtered.length<=60;
      const expanded=query && !autoExpand ? new Set() : expandedExSections;
      if (group !== 'all' && sub === 'all') {
        const sections = buildGroupedSections(filtered, 'sub', group);
        const res = renderGroupedSectionsHtml(sections, expanded, renderExerciseCardHtml, autoExpand, renderPage);
        listEl.innerHTML = res.html;
        sectionItemsMap = res.itemsByKey;
      } else if (group === 'all') {
        const sections = buildGroupedSections(filtered, 'group', 'all');
        const res = renderGroupedSectionsHtml(sections, expanded, renderExerciseCardHtml, autoExpand, renderPage);
        listEl.innerHTML = res.html;
        sectionItemsMap = res.itemsByKey;
      } else {
        listEl.innerHTML = renderPage(filtered);
      }

      bindCardActions(listEl);
      listEl.onclick = event => {
        const button = event.target.closest('[data-show-more]');
        if (!button) return;
        const section = button.closest('[data-section-key]');
        const items = section ? sectionItemsMap.get(section.dataset.sectionKey) : filtered;
        const fragment = document.createRange().createContextualFragment(renderPage(items, Number(button.dataset.showMore)));
        bindCardActions(fragment);
        appendPage(button, fragment);
      };

      if (sectionItemsMap) {
        listEl.querySelectorAll('[data-toggle-section]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const key = btn.dataset.toggleSection;
            const wrap = btn.closest('.ex-group-section');
            const body = wrap && wrap.querySelector('.ex-group-body');
            const willExpand = wrap && wrap.classList.contains('collapsed');
            if (willExpand) {
              expandedExSections.add(key);
              if (body && body.dataset.rendered !== '1') {
                const secItems = sectionItemsMap.get(key) || [];
                body.innerHTML = renderPage(secItems);
                body.dataset.rendered = '1';
                bindCardActions(body);
              }
              wrap.classList.remove('collapsed');
              btn.setAttribute('aria-expanded', 'true');
            } else if (wrap) {
              expandedExSections.delete(key);
              wrap.classList.add('collapsed');
              btn.setAttribute('aria-expanded', 'false');
            }
          });
        });
      }
    }

    renderExerciseProgressCard();
  }

  function renderExerciseProgressCard() {
    const card = document.getElementById('exerciseProgressCard');
    if (!selectedExerciseForChart) {
      card.classList.add('hidden');
      return;
    }

    const exMeta = getExerciseById(selectedExerciseForChart);
    const points = [];
    let bestWeight = 0;
    let best1RM = 0;
    let bestSetVol = 0;

    for (let i = state.workouts.length - 1; i >= 0; i--) {
      const w = state.workouts[i];
      const found = w.exercises.find((e) => e.exerciseId === selectedExerciseForChart);
      if (found && found.sets.length) {
        let sess1RM = 0;
        let sessMaxW = 0;
        let sessVol = 0;
        for (const s of found.sets) {
          if ((s.type || 'normal') === 'warmup') continue;
          const val1RM = mass(calc1RM(s.weight, s.reps));
          const wVal = mass(s.weight || 0);
          const setV = mass(calcSetVolume(exMeta, s));
          sess1RM = Math.max(sess1RM, val1RM);
          sessMaxW = Math.max(sessMaxW, wVal);
          sessVol += setV;
          bestWeight = Math.max(bestWeight, wVal);
          best1RM = Math.max(best1RM, val1RM);
          bestSetVol = Math.max(bestSetVol, setV);
        }
        const yVal = chartMetric === 'weight' ? sessMaxW : chartMetric === 'volume' ? Math.round(sessVol) : Math.round(sess1RM);
        points.push({ date: w.date, val: yVal });
      }
    }

    card.classList.remove('hidden');
    const secHtml = exMeta.secondary && exMeta.secondary.length
      ? `<p class="muted" style="margin:2px 0 6px">${esc(t('secMusclesLabel', { list: exMeta.secondary.map(tMuscle).join(', ') }))} • ${esc(t('exTypeLabel', { label: getExerciseTypeLabel(exMeta.type) }))}</p>`
      : `<p class="muted" style="margin:2px 0 6px">${esc(t('exTypeLabel', { label: getExerciseTypeLabel(exMeta.type) }))}</p>`;

    if (!points.length) {
      card.innerHTML = `
        <div class="modal-header">
          <h3>${esc(exMeta.name)}</h3>
          <button class="btn btn-ghost btn-xs" id="closeChartBtn">${esc(t('btnClose'))}</button>
        </div>
        ${secHtml}
        <p class="muted" style="margin:8px 0 0">${esc(t('exNoData'))}</p>
      `;
    } else {
      const unit = state.settings.unit;
      card.innerHTML = `
        <div class="modal-header">
          <h3>${esc(exMeta.name)}</h3>
          <button class="btn btn-ghost btn-xs" id="closeChartBtn">${esc(t('btnClose'))}</button>
        </div>
        ${secHtml}
        <div class="pr-grid">
          <div class="pr-box"><strong>${Math.round(best1RM)} ${esc(unit)}</strong><span>${esc(t('best1RM'))}</span></div>
          <div class="pr-box"><strong>${bestWeight} ${esc(unit)}</strong><span>${esc(t('bestWeight'))}</span></div>
          <div class="pr-box"><strong>${Math.round(bestSetVol)} ${esc(unit)}</strong><span>${esc(t('bestSetVol'))}</span></div>
        </div>
        <div class="chip-row" style="margin-top:8px">
          <button class="chip-btn ${chartMetric === '1rm' ? 'active' : ''}" data-metric="1rm">${esc(t('metric1RM'))}</button>
          <button class="chip-btn ${chartMetric === 'weight' ? 'active' : ''}" data-metric="weight">${esc(t('metricWeight'))}</button>
          <button class="chip-btn ${chartMetric === 'volume' ? 'active' : ''}" data-metric="volume">${esc(t('metricVolume'))}</button>
        </div>
        <div class="chart-wrap">${buildSvgChart(points)}</div>
      `;

      card.querySelectorAll('[data-metric]').forEach((b) => {
        b.addEventListener('click', () => {
          chartMetric = b.dataset.metric;
          renderExerciseProgressCard();
        });
      });
    }

    document.getElementById('closeChartBtn').addEventListener('click', () => {
      selectedExerciseForChart = null;
      card.classList.add('hidden');
    });
  }

  function buildSvgChart(points) {
    const W = 440;
    const H = 160;
    const padX = 28;
    const padY = 22;
    const vals = points.map((p) => p.val ?? p.est1RM ?? 0);
    const minVal = Math.min(...vals) * 0.9;
    const maxVal = Math.max(...vals, minVal + 10) * 1.05;

    const coords = points.map((p, idx) => {
      const v = p.val ?? p.est1RM ?? 0;
      const x = points.length === 1 ? W / 2 : padX + (idx / (points.length - 1)) * (W - padX * 2);
      const y = H - padY - ((v - minVal) / (maxVal - minVal || 1)) * (H - padY * 2);
      return { x, y, val: v };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPoints = coords.length > 1
      ? `${coords[0].x.toFixed(1)},${H - padY} ${polyline} ${coords[coords.length - 1].x.toFixed(1)},${H - padY}`
      : '';
    const dots = coords.map((c) => `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--surface)" stroke="var(--primary)" stroke-width="2.5" />
      <text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" fill="var(--muted)" font-size="10" font-weight="600">${c.val}</text>
    `).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="160" style="background:var(--chart-bg);border-radius:14px;border:1px solid var(--border)">
        <defs>
          <linearGradient id="nordicBlueArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.32" />
            <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        ${coords.length > 1 ? `<polygon fill="url(#nordicBlueArea)" points="${areaPoints}" />` : ''}
        ${coords.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />` : ''}
        ${dots}
      </svg>
    `;
  }

  // --- Body Measurements Tab ---
  let selectedBodyMetric = 'weight';

  function renderBodyChart(chartCard) {
    const metrics = [
      ['weight', t('lblBW'), state.settings.unit],
      ['bodyFat', t('lblBF'), '%'],
      ['waist', t('lblWaist'), 'cm'],
      ['chest', t('lblChest'), 'cm'],
      ['arms', t('lblArms'), 'cm'],
      ['thigh', t('lblThigh'), 'cm']
    ];
    const available = metrics.filter(([key]) => state.measurements.some(m => Number(m[key]) > 0));
    chartCard.hidden = !available.length;
    chartCard.replaceChildren();
    if (!available.length) return;

    const [key, label, unit] = available.find(([key]) => key === selectedBodyMetric) || available[0];
    selectedBodyMetric = key;
    const points = state.measurements
      .filter(m => Number(m[key]) > 0)
      .map(m => ({ date: m.date, val: key === 'weight' ? Number(mass(m.weight)) : Number(m[key]) }))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-12);
    const latest = points.at(-1);
    const previous = points.at(-2);
    const number = value => value.toLocaleString(localeTag(), { maximumFractionDigits: 2 });
    const difference = previous ? Number((latest.val - previous.val).toFixed(2)) : 0;
    chartCard.innerHTML = `
      <div class="body-chart-head">
        <label for="bodyMetric">${say('Grafik pengukuran','Measurement chart')}</label>
        <select class="input" id="bodyMetric">${available.map(([id, title]) =>
          `<option value="${id}" ${id === key ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select>
      </div>
      <div class="body-chart-value"><strong>${number(latest.val)} ${esc(unit)}</strong>
        ${previous ? `<small>${difference > 0 ? '+' : ''}${number(difference)} ${key === 'bodyFat' ? say('poin persentase','percentage points') : esc(unit)} · ${say('dari catatan sebelumnya','from previous entry')}</small>` : ''}
      </div>
      <div class="chart-wrap" role="img" aria-label="${esc(label)} · ${esc(formatDate(points[0].date))} – ${esc(formatDate(latest.date))}">${buildSvgChart(points)}</div>
      <div class="body-chart-dates"><span>${esc(formatDate(points[0].date))}</span>${previous ? `<span>${esc(formatDate(latest.date))}</span>` : ''}</div>`;
    byId('bodyMetric').onchange = event => {
      selectedBodyMetric = event.target.value;
      renderBodyChart(chartCard);
      byId('bodyMetric').focus();
    };
  }

  function renderBodyTab() {
    const chartCard = document.getElementById('bodyWeightChartCard');
    const listEl = document.getElementById('measurementsList');
    if (!chartCard || !listEl) return;

    renderBodyChart(chartCard);

    if (!state.measurements.length) {
      listEl.innerHTML = `<div class="empty-state body-intro">${pixelArt(1)}<h3>${esc(t('bodyTrendTitle'))}</h3>${esc(t('bodyEmptyChart'))}</div>`;
      return;
    }

    listEl.innerHTML = state.measurements.map((m) => {
      const parts = [];
      if (m.weight) parts.push(`${esc(t('lblBW'))}: <strong>${mass(m.weight)} ${esc(state.settings.unit)}</strong>`);
      if (m.bodyFat) parts.push(`${esc(t('lblBF'))}: ${m.bodyFat}%`);
      if (m.waist) parts.push(`${esc(t('lblWaist'))}: ${m.waist} cm`);
      if (m.chest) parts.push(`${esc(t('lblChest'))}: ${m.chest} cm`);
      if (m.arms) parts.push(`${esc(t('lblArms'))}: ${m.arms} cm`);
      if (m.thigh) parts.push(`${esc(t('lblThigh'))}: ${m.thigh} cm`);
      return `
        <div class="list-card">
          <div class="list-card-top">
            <div>
              <h4 class="list-card-title">${formatDate(m.date)}</h4>
              <p class="muted" style="margin:4px 0 0">${parts.join(' • ') || '—'}</p>
            </div>
            <button class="btn btn-danger-ghost btn-xs" data-del-meas="${esc(m.id)}">${esc(t('btnDelete'))}</button>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-del-meas]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.measurements = state.measurements.filter((m) => m.id !== btn.dataset.delMeas);
        saveState();
        renderBodyTab();
      });
    });
  }

  function openAddMeasurementModal() {
    openModal(`
      <div class="modal-header">
        <h3>${esc(t('modalMeasTitle'))}</h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnCancel'))}</button>
      </div>
      <div class="form-group">
        <label for="measWeight">${esc(t('lblWeightUnit', { unit: state.settings.unit }))}</label>
        <input type="number" step="0.1" id="measWeight" class="input" placeholder="${esc(t('phWeight'))}" />
      </div>
      <div class="form-group">
        <label for="measBf">${esc(t('lblBodyFat'))}</label>
        <input type="number" step="0.1" id="measBf" class="input" placeholder="${esc(t('phOptional'))}" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label for="measWaist">${esc(t('lblWaistCm'))}</label><input type="number" step="0.5" id="measWaist" class="input" placeholder="${esc(t('phOptional'))}" /></div>
        <div class="form-group"><label for="measChest">${esc(t('lblChestCm'))}</label><input type="number" step="0.5" id="measChest" class="input" placeholder="${esc(t('phOptional'))}" /></div>
        <div class="form-group"><label for="measArms">${esc(t('lblArmsCm'))}</label><input type="number" step="0.5" id="measArms" class="input" placeholder="${esc(t('phOptional'))}" /></div>
        <div class="form-group"><label for="measThigh">${esc(t('lblThighCm'))}</label><input type="number" step="0.5" id="measThigh" class="input" placeholder="${esc(t('phOptional'))}" /></div>
      </div>
      <button class="btn btn-primary btn-block" id="saveMeasBtn">${esc(t('btnSaveEntry'))}</button>
    `);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('saveMeasBtn').addEventListener('click', async () => {
      const entry = {
        id: uid('ms'),
        date: new Date().toISOString(),
        weight: toKg(document.getElementById('measWeight').value) || null,
        bodyFat: document.getElementById('measBf').value || null,
        waist: document.getElementById('measWaist').value || null,
        chest: document.getElementById('measChest').value || null,
        arms: document.getElementById('measArms').value || null,
        thigh: document.getElementById('measThigh').value || null
      };
      if (!entry.weight && !entry.bodyFat && !entry.waist && !entry.chest && !entry.arms && !entry.thigh) {
        await uiAlert(t('alertNeedOneMeas'));
        return;
      }
      state.measurements.unshift(entry);
      saveState();
      renderBodyTab();
      closeModal();
      if (getCloudUser()) pushToDrive(true);
    });
  }

  // --- Gym Utilities: Per-Exercise Rest, Plate Calc, Warmup Calc ---
  function openExerciseRestModal(exerciseId) {
    const exMeta = getExerciseById(exerciseId);
    const current = state.exerciseRestTimers[exerciseId] || state.settings.defaultRestSec;
    openModal(`
      <div class="modal-header">
        <h3>${esc(t('modalExRestTitle', { name: exMeta.name }))}</h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      <div class="form-group">
        <label for="exRestInput">${esc(t('lblRestSec'))}</label>
        <input type="number" id="exRestInput" class="input" min="15" max="600" step="15" value="${current}" />
      </div>
      <div class="card-actions">
        ${[60, 90, 120, 180].map((s) => `<button class="btn btn-secondary btn-sm" data-preset-rest="${s}">${s}s</button>`).join('')}
      </div>
      <button class="btn btn-primary btn-block" id="saveExRestBtn">${esc(t('btnSave'))}</button>
    `);
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.querySelectorAll('[data-preset-rest]').forEach((b) => {
      b.addEventListener('click', () => { document.getElementById('exRestInput').value = b.dataset.presetRest; });
    });
    document.getElementById('saveExRestBtn').addEventListener('click', () => {
      state.exerciseRestTimers[exerciseId] = Math.max(15, Number(document.getElementById('exRestInput').value) || 90);
      saveState();
      renderActiveWorkout();
      closeModal();
    });
  }

  function openSupersetModal(exIdx) {
    const wk = state.activeWorkout;
    if (!wk || !wk.exercises[exIdx]) return;
    const arr = wk.exercises;
    const curr = arr[exIdx];
    const exMeta = getExerciseById(curr.exerciseId);
    const isEn = curLang() === 'en';
    const colors = { A: '#38bdf8', B: '#a855f7', C: '#f59e0b', D: '#10b981' };

    const renderPicker = () => {
      const selected = curr.supersetGroup || '';
      const groupBtns = SUPERSET_LABELS.map((lbl) => {
        const active = selected === lbl;
        const col = colors[lbl];
        const count = arr.filter((e) => e.supersetGroup === lbl).length;
        return `
          <button type="button" class="ss-group-btn ${active ? 'active' : ''}" data-pick-ss="${lbl}"
            style="--ss-col:${col}">
            <strong>Superset ${lbl}</strong>
            <span>${count ? `${count} ${isEn ? 'ex' : 'latihan'}` : (isEn ? 'Empty' : 'Kosong')}</span>
          </button>
        `;
      }).join('');

      const partnerRows = arr.map((item, idx) => {
        if (idx === exIdx) return '';
        const meta = getExerciseById(item.exerciseId);
        const inSame = Boolean(selected && item.supersetGroup === selected);
        const otherTag = item.supersetGroup && !inSame
          ? `<span class="superset-badge ${getSupersetClass(item.supersetGroup)}">SS ${esc(item.supersetGroup)}</span>`
          : '';
        return `
          <label class="ss-partner-item ${inSame ? 'checked' : ''}">
            <input type="checkbox" data-ss-partner="${idx}" ${inSame ? 'checked' : ''} ${!selected ? 'disabled' : ''} />
            <span>${esc(meta.name)}${otherTag}</span>
          </label>
        `;
      }).join('');

      openModal(`
        <div class="modal-header">
          <h3>${isEn ? 'Superset Group' : 'Atur Superset'}</h3>
          <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
        </div>
        <p class="muted" style="margin:0 0 12px">${esc(exMeta.name)}</p>
        <div class="ss-group-grid">${groupBtns}</div>
        <div style="margin-top:14px">
          <strong style="display:block;font-size:0.85rem;margin-bottom:8px">
            ${selected
              ? (isEn ? `Pair with exercises in Superset ${selected}:` : `Gabungkan dengan latihan di Superset ${selected}:`)
              : (isEn ? 'Select a group (A–D) above to pair exercises' : 'Pilih grup (A–D) di atas untuk menggabungkan latihan')}
          </strong>
          <div class="ss-partner-list">${partnerRows || `<p class="muted" style="margin:0">${isEn ? 'Add another exercise to pair.' : 'Tambah latihan lain untuk digabung.'}</p>`}</div>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px">
          ${selected ? `<button type="button" class="btn btn-danger-ghost btn-sm" id="clearSsBtn" style="flex:1">${isEn ? 'Remove Superset' : 'Lepas Superset'}</button>` : ''}
          <button type="button" class="btn btn-primary btn-sm" id="doneSsBtn" style="flex:1">${isEn ? 'Done' : 'Selesai'}</button>
        </div>
      `);

      document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
      document.getElementById('doneSsBtn').addEventListener('click', closeModal);
      const clearBtn = document.getElementById('clearSsBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          checkpoint();
          curr.supersetGroup = null;
          saveState();
          renderActiveWorkout();
          closeModal();
        });
      }

      document.querySelectorAll('[data-pick-ss]').forEach((b) => {
        b.addEventListener('click', () => {
          checkpoint();
          curr.supersetGroup = b.dataset.pickSs;
          saveState();
          renderActiveWorkout();
          renderPicker();
        });
      });

      document.querySelectorAll('[data-ss-partner]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const pIdx = Number(cb.dataset.ssPartner);
          if (!curr.supersetGroup) return;
          checkpoint();
          arr[pIdx].supersetGroup = cb.checked ? curr.supersetGroup : null;
          saveState();
          renderActiveWorkout();
          renderPicker();
        });
      });
    };

    renderPicker();
  }

  function openPlateCalculatorModal(initialWeight = 60) {
    const isLbs = state.settings.unit === 'lbs';
    const defaultBar = isLbs ? 45 : 20;
    const availablePlates = isLbs ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];

    openModal(`
      <div class="modal-header">
        <h3 style="display:inline-flex;align-items:center;gap:6px">${gIcon('fitness_center')}<span>${esc(t('modalPlateTitle'))}</span></h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label for="plateTargetInput">${esc(t('lblTargetWeight', { unit: state.settings.unit }))}</label><input type="number" step="0.5" id="plateTargetInput" class="input" value="${initialWeight}" /></div>
        <div class="form-group"><label for="plateBarInput">${esc(t('lblBarWeight', { unit: state.settings.unit }))}</label><input type="number" step="0.5" id="plateBarInput" class="input" value="${defaultBar}" /></div>
      </div>
      <div id="plateResultArea"></div>
    `);

    const renderPlates = () => {
      const target = Number(document.getElementById('plateTargetInput').value) || 0;
      const bar = Number(document.getElementById('plateBarInput').value) || 0;
      const area = document.getElementById('plateResultArea');
      if (target <= bar) {
        area.innerHTML = `<p class="muted">${esc(t('plateLowMsg', { bar, unit: state.settings.unit }))}</p>`;
        return;
      }
      let perSide = (target - bar) / 2;
      const chosen = [];
      for (const p of availablePlates) {
        while (perSide >= p - 0.001) {
          chosen.push(p);
          perSide -= p;
        }
      }
      const visualChips = chosen.map((p) => `<span class="plate-chip">${p}</span>`).join('');
      const summary = chosen.length
        ? t('platePerSide', { list: chosen.join(' + '), unit: esc(state.settings.unit) })
        : esc(t('plateStandardErr'));
      const remTxt = perSide > 0.1 ? esc(t('plateRem', { rem: perSide.toFixed(2), unit: state.settings.unit })) : '';
      area.innerHTML = `
        <p style="margin:0 0 8px">${summary}${remTxt}</p>
        <div class="plate-visual"><div class="plate-bar-core"></div>${visualChips}</div>
      `;
    };
    renderPlates();
    document.getElementById('plateTargetInput').addEventListener('input', renderPlates);
    document.getElementById('plateBarInput').addEventListener('input', renderPlates);
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  }

  function openWarmupCalculatorModal(exIdx) {
    const exItem = state.activeWorkout.exercises[exIdx];
    const exMeta = getExerciseById(exItem.exerciseId);
    const guess = mass(exItem.sets.find((s) => Number(s.weight) > 0)?.weight || 60);

    openModal(`
      <div class="modal-header">
        <h3 style="display:inline-flex;align-items:center;gap:6px">${gIcon('local_fire_department')}<span>${esc(t('modalWarmupTitle'))}</span></h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnCancel'))}</button>
      </div>
      <p class="muted" style="margin:0">${esc(exMeta.name)}</p>
      <div class="form-group">
        <label for="warmupTargetInput">${esc(t('lblWarmupTarget', { unit: state.settings.unit }))}</label>
        <input type="number" step="2.5" id="warmupTargetInput" class="input" value="${guess}" />
      </div>
      <div id="warmupPreview" class="stack-list"></div>
      <button class="btn btn-primary btn-block" id="insertWarmupBtn">${esc(t('btnInsertWarmup'))}</button>
    `);

    const buildWarmups = () => {
      const target = Number(document.getElementById('warmupTargetInput').value) || 0;
      const roundTo = (v) => Math.max(0, Math.round(v / 2.5) * 2.5);
      return [
        { ...makeEmptySet(), type: 'warmup', weight: String(roundTo(target * 0.4)), reps: '10' },
        { ...makeEmptySet(), type: 'warmup', weight: String(roundTo(target * 0.6)), reps: '6' },
        { ...makeEmptySet(), type: 'warmup', weight: String(roundTo(target * 0.8)), reps: '3' }
      ];
    };

    const renderPreview = () => {
      const sets = buildWarmups();
      document.getElementById('warmupPreview').innerHTML = sets.map((s, idx) => `
        <div class="picker-item" style="cursor:default">
          <span>${esc(t('warmupStep', { n: idx + 1 }))}</span>
          <strong>${s.weight} ${esc(state.settings.unit)} × ${s.reps} reps</strong>
        </div>
      `).join('');
    };
    renderPreview();
    document.getElementById('warmupTargetInput').addEventListener('input', renderPreview);
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('insertWarmupBtn').addEventListener('click', () => {
      checkpoint();
      state.activeWorkout.exercises[exIdx].sets.unshift(...buildWarmups().filter(s => +s.weight > 0).map(s => ({ ...s, weight: toKg(s.weight) })));
      saveState();
      renderActiveWorkout();
      closeModal();
    });
  }

  // --- Modals: Visual Demo, Picker, Routine, Custom Exercise, Workout Detail, Settings ---
  function stopDemoInterval() {
    document.querySelector('.user-media')?.releaseMedia?.();
    if (window.IRONLOG_3D) {
      window.IRONLOG_3D.stop();
    }
  }

  function openModal(html) {
    stopDemoInterval();
    document.getElementById('modalContent').innerHTML = html;
    document.getElementById('modalBackdrop').classList.remove('hidden');
  }

  function closeModal() {
    if (document.getElementById('finishContinue')) { noteActivity(); saveState(); }
    stopDemoInterval();
    document.getElementById('modalBackdrop').classList.add('hidden');
    document.getElementById('modalContent').innerHTML = '';
  }

  function showUiDialog({ mode = 'alert', title = '', message = '', defaultValue = '', placeholder = '', danger = false, confirmText = '', cancelText = '' }) {
    return new Promise((resolve) => {
      const isEn = curLang() === 'en';
      const existing = document.getElementById('uiDialogBackdrop');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'uiDialogBackdrop';
      backdrop.className = 'ui-dialog-backdrop';

      const okLabel = confirmText || (mode === 'confirm' && danger ? (isEn ? 'Delete' : 'Hapus') : (isEn ? 'OK' : 'OK'));
      const cancelLabel = cancelText || (isEn ? 'Cancel' : 'Batal');
      const okClass = danger ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm';
      const titleHtml = title ? `<h4 class="ui-dialog-title">${esc(title)}</h4>` : '';
      const inputHtml = mode === 'prompt'
        ? `<input type="text" id="uiDialogInput" class="input" style="margin-bottom:14px" value="${esc(defaultValue)}" placeholder="${esc(placeholder)}" />`
        : '';
      const cancelBtnHtml = mode !== 'alert'
        ? `<button type="button" class="btn btn-secondary btn-sm" id="uiDialogCancel">${esc(cancelLabel)}</button>`
        : '';

      backdrop.innerHTML = `
        <div class="ui-dialog-card" role="dialog" aria-modal="true">
          ${titleHtml}
          <p class="ui-dialog-msg">${esc(message)}</p>
          ${inputHtml}
          <div class="ui-dialog-actions">
            ${cancelBtnHtml}
            <button type="button" class="${okClass}" id="uiDialogOk">${esc(okLabel)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const inputEl = document.getElementById('uiDialogInput');
      const okBtn = document.getElementById('uiDialogOk');
      const cancelBtn = document.getElementById('uiDialogCancel');

      const finish = (val) => {
        window.removeEventListener('keydown', onKey);
        backdrop.remove();
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') finish(mode === 'confirm' ? false : mode === 'prompt' ? null : undefined);
        else if (e.key === 'Enter' && (mode === 'prompt' || mode === 'alert')) {
          e.preventDefault();
          finish(mode === 'prompt' ? (inputEl ? inputEl.value : '') : undefined);
        }
      };

      window.addEventListener('keydown', onKey);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) finish(mode === 'confirm' ? false : mode === 'prompt' ? null : undefined);
      });
      okBtn.addEventListener('click', () => {
        if (mode === 'confirm') finish(true);
        else if (mode === 'prompt') finish(inputEl ? inputEl.value : '');
        else finish();
      });
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => finish(mode === 'confirm' ? false : null));
      }

      setTimeout(() => {
        if (inputEl) { inputEl.focus(); inputEl.select(); }
        else okBtn.focus();
      }, 10);
    });
  }

  function uiAlert(message, title = '') {
    const isEn = curLang() === 'en';
    return showUiDialog({ mode: 'alert', title: title || (isEn ? 'Notice' : 'Info'), message });
  }

  function uiConfirm(message, opts = {}) {
    const isEn = curLang() === 'en';
    return showUiDialog({
      mode: 'confirm',
      title: opts.title || (isEn ? 'Confirm' : 'Konfirmasi'),
      message,
      danger: opts.danger !== false,
      confirmText: opts.confirmText || (opts.danger === false ? (isEn ? 'Continue' : 'Lanjutkan') : '')
    });
  }

  function uiPrompt(message, defaultValue = '', placeholder = '') {
    return showUiDialog({ mode: 'prompt', title: message, message: '', defaultValue, placeholder });
  }

  function openExerciseDemoModal(exerciseId, onReturn = null) {
    const entry = getExerciseById(exerciseId);
    const exMeta = entry.referenceId ? getExerciseById(entry.referenceId) : entry;
    const dbItem = demos.guide(exMeta);
    const pattern = demos.getPattern(exMeta);
    const status = demos.status(exMeta);
    const closeLabel = onReturn ? say('← Kembali','← Back') : t('btnClose');
    const last = previousExercise(exerciseId);
    const alternatives = state.exercises.filter(e=>e.id!==entry.id && e.id!==exMeta.id &&
      e.muscle===entry.muscle && e.subMuscle===entry.subMuscle && e.type===entry.type)
      .sort((a,b)=>Number(b.equipment===entry.equipment)-Number(a.equipment===entry.equipment)).slice(0,3);
    const guide = window.GYM_CUES[exMeta.id];
    const source = dbItem?.instructions || [];
    const list = steps=>`<ol class="instructions-list">${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>`;
    const tips = guide ? guide[curLang()==='en'?1:0].split('|') : [];
    const sourceGuide = source.length ? `<details class="guide-source" ${!tips.length?'open':''}>
      <summary>${say('Langkah gerakan','Instructions')} · EN</summary>${list(source)}</details>` : '';
    const refLink = dbItem ? `<a class="demo-source" target="_blank" rel="noopener noreferrer"
      href="https://github.com/yuhonas/free-exercise-db/tree/main/exercises/${encodeURIComponent(dbItem.id)}">${say('Foto dan sumber','Photos and source')} · ${esc(dbItem.name)} ↗</a>` : '';
    const reference = entry.referenceId ? `<p class="muted">${say('Referensi pilihan','Selected reference')} · ${esc(exMeta.name)}</p>` : '';
    let mode = status==='verified' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? '3d' : pattern ? 'frames' : 'muscles';
    let demoSpeed = 1;
    let highlight = true;

    const renderBody = () => {
      const modes = [
        ...(pattern ? [['frames', say('Posisi','Poses')],['3d','3D']] : []),
        ['muscles',say('Otot','Muscles')],['media','Media']
      ];
      const buttons = modes.map(([key,title])=>`<button type="button" class="btn btn-xs ${key===mode?'btn-primary':'btn-ghost'}" aria-pressed="${mode===key}" data-set-mode="${key}">${title}</button>`).join('');
      const muscleBlock = `<div class="target-muscles">
        <div><small>${say('Utama','Primary')}</small><b>${esc(tMuscle(exMeta.muscle))}</b></div>
        <div><small>${say('Pendukung','Secondary')}</small><b>${exMeta.secondary?.map(m=>esc(tMuscle(m))).join(' · ')||'—'}</b></div>
      </div>`;
      const buildMetaChips = (dbItem) => {
      const tax = getExTaxonomy(exMeta);
      const chips = [
        `<span class="badge">${esc(tBodyGroup(tax.muscleGroup))}</span>`,
        `<span class="ex-sub-badge">${esc(tSubMuscle(tax.subMuscle))}</span>`,
        `<span class="badge">${esc(tEquip(exMeta.equipment))}</span>`
      ];
      if (dbItem?.level) chips.push(`<span class="badge">${esc(I18N ? I18N.tLevel(dbItem.level, curLang()) : dbItem.level)}</span>`);
      if (dbItem?.mechanic) chips.push(`<span class="badge">${esc(I18N ? I18N.tMech(dbItem.mechanic, curLang()) : dbItem.mechanic)}</span>`);
      return chips.join('');
    };

      let stageHtml = '';
      if (mode === '3d') {
        const muscleTitle = String(exMeta.muscle || 'MUSCLE').toUpperCase();
        stageHtml = `
          <label class="muscle-switch"><input id="demoHighlight" type="checkbox" ${highlight ? 'checked' : ''}>
            ${say('Sorot otot','Highlight muscles')}
            <span>${say('Utama','Primary')}</span>
            <span>${say('Pendukung','Secondary')}</span>
          </label>
          <div class="demo-stage">
            <div class="demo-3d-box" id="demo3dMount">
              <div class="demo-cam-overlay">
                <span class="demo-cam-hint" id="demo3dGripBadge">${esc(t('modalDemoHint'))}</span>
                <div style="display:flex;gap:4px">
                  <button class="btn btn-ghost btn-xs demo-cam-btn" data-cam-preset="iso" aria-pressed="true">${esc(t('cam34'))}</button>
                  <button class="btn btn-ghost btn-xs demo-cam-btn" data-cam-preset="side">${esc(t('camSide'))}</button>
                  <button class="btn btn-ghost btn-xs demo-cam-btn" data-cam-preset="front">${esc(t('camFront'))}</button>
                </div>
              </div>
              <div class="demo-hud-bottom">
                <span class="demo-phase-pill"><span class="demo-phase-dot"></span><span id="demo3dPhaseTxt">Concentric</span></span>
                <div class="demo-tension-hud">
                  <span class="demo-tension-lbl" id="demo3dMuscleLbl">${esc(muscleTitle)}</span>
                  <div class="demo-tension-track"><div class="demo-tension-fill" id="demo3dTensionFill" style="width:50%"></div></div>
                </div>
              </div>
              ${!window.IRONLOG_3D ? `<div id="demo3dLoading" class="muted" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">${esc(t('demoLoading3D'))}</div>` : ''}
            </div>
            <div class="demo-bp-toolbar">
              <div class="demo-bp-left">
                <button class="btn btn-secondary btn-xs" id="demo3dPauseBtn" title="Play / Pause">${gIcon('pause', 'g-icon-sm')}</button>
                <button class="btn btn-ghost btn-xs demo-spd-btn ${demoSpeed === 0.5 ? 'active' : ''}" data-3d-speed="0.5">0.5×</button>
                <button class="btn btn-ghost btn-xs demo-spd-btn ${demoSpeed === 1 ? 'active' : ''}" data-3d-speed="1">1×</button>
                <button class="btn btn-ghost btn-xs demo-spd-btn ${demoSpeed === 1.5 ? 'active' : ''}" data-3d-speed="1.5">1.5×</button>
              </div>
              <input type="range" id="demo3dPhaseRange" class="demo-bp-range" min="0" max="100" value="0" aria-label="Phase" />

            </div>
          </div>
        `;
      }
      if (mode === 'frames') stageHtml = `<div class="pose-frames">${esc(t('demoLoading3D'))}</div>`;
      if (mode === 'muscles') stageHtml = muscleBlock;
      if (mode === 'media') stageHtml = `<div class="user-media">
        <div class="local-preview"></div>
        <label>${say('Tambahkan referensi sendiri','Add your own reference')}
          <input type="file" accept="image/jpeg,image/webp,image/png,image/gif,video/webm,video/mp4" multiple>
        </label>
        <small>${say('Satu video atau dua foto. Hanya tersimpan di browser ini.','One video or up to two photos. Only stored in this browser.')}</small>
        <button hidden>${say('Lepas media','Remove media')}</button>
      </div>`;
      const addAllowed = !onReturn && document.getElementById('activeWorkoutSheet').classList.contains('hidden');
      openModal(`
        <div class="modal-header"><h3>${esc(entry.name)}</h3>
          <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(closeLabel)}</button>
        </div>
        ${reference}
        <div class="chip-row demo-meta">${renderAnimationStatus(status)}${buildMetaChips(dbItem)}</div>
        ${status === 'approximate' ? `<p class="animation-status-note">${say('Gerakan 3D ini masih berupa ilustrasi perkiraan.', 'This 3D animation is an approximation.')}</p>` : ''}
        <div class="mode-tabs">${buttons}</div>
        ${stageHtml}
        ${pattern && mode==='3d' ? muscleBlock : ''}
        <section class="cue-block">
          ${tips.length ? `<strong>${say('Fokus gerakan','Movement cue')}</strong><p>${esc(tips[0])}</p>`:''}
          ${tips[1]?`<strong>${say('Hindari','Avoid')}</strong><p>${esc(tips[1])}</p>`:''}
          ${sourceGuide}
          ${!tips.length&&!source.length?`<p class="muted">${say('Panduan khusus belum tersedia.','No specific guide yet.')}</p>`:''}
          ${refLink}
        </section>
        <div class="demo-history">
          <strong>${say('Set kerja terakhir','Last working sets')}</strong>
          <p class="muted">${last?tr.working(last).map(s=>esc(formatSetSummary(entry,s))).join(' · '):say('Belum ada catatan','No history yet')}</p>
        </div>
        ${alternatives.length?`<details class="related"><summary>${say('Alternatif untuk kelompok otot ini','Other exercises for this muscle group')}</summary>
          ${alternatives.map(e=>`<button class="btn btn-secondary btn-sm" data-related="${esc(e.id)}">${esc(e.name)}</button>`).join('')}</details>`:''}
        ${addAllowed?`<button id="detailAdd" class="btn btn-primary btn-block">${say('+ Tambahkan ke latihan','+ Add to workout')}</button>`:''}
      `);
      const content = document.getElementById('modalContent');
      content.scrollTop=0;
      content.querySelector('#modalCloseBtn').onclick=()=>onReturn ? onReturn() : closeModal();
      content.querySelectorAll('[data-related]').forEach(b=>b.onclick=()=>openExerciseDemoModal(b.dataset.related,onReturn));
      if(addAllowed) content.querySelector('#detailAdd').onclick=async()=>{
        closeModal();
        if (!state.activeWorkout) await startEmptyWorkout();
        if (!state.activeWorkout) return;
        checkpoint();
        state.activeWorkout.exercises.push({exerciseId, supersetGroup:null,sets:[makeEmptySet(entry.type)]});
        saveState();
        openActiveWorkoutSheet();
        document.getElementById('activeExercisesContainer').lastElementChild?.scrollIntoView({block:'nearest'});
      };
      if (mode==='media') window.GymMedia.bind(content.querySelector('.user-media'),entry.id,say);
      const frames=content.querySelector('.pose-frames');
      if (frames) ensure3DLoaded().then(d3=>{
        if (!frames.isConnected) return;
        if (!d3) {frames.textContent=say('Ilustrasi tidak tersedia','Illustration unavailable');return;}
        const phases = ['wall_sit','dead_hang','plank'].includes(pattern)?[0]:
          pattern==='box_jump'?[0.2,0.55,0.95]:['jumping_jack','jump_rope'].includes(pattern)?[0,0.5]:
          d3.cyclic.has(pattern)?[0.25,0.75]:[0,1];
        const front = ['jumping_jack','upright_row','lateral_raise','alternate_curl','around_world'].includes(pattern);
        frames.innerHTML=phases.map((p,i)=>`<figure>${d3.diagram(exMeta,p,front?0.2:1.09)}<figcaption>${phases.length===1?say('Tahan','Hold'):say('Posisi ','Pose ')+(i+1)}</figcaption></figure>`).join('');
      });

      if (mode === '3d') {
        const rangeEl = document.getElementById('demo3dPhaseRange');
        document.getElementById('demoHighlight').onchange = event => {
          highlight = event.target.checked;
          window.IRONLOG_3D?.setHighlight(highlight);
        };
        const pauseBtn = document.getElementById('demo3dPauseBtn');
        const phaseTxt = document.getElementById('demo3dPhaseTxt');
        const tensionFill = document.getElementById('demo3dTensionFill');
        const gripBadge = document.getElementById('demo3dGripBadge');
        const isEn = curLang() === 'en';

        const mountEl = document.getElementById('demo3dMount');
        const mount3DIfOpen = (d3) => {
          const backdrop = document.getElementById('modalBackdrop');
          if (!mountEl || !mountEl.isConnected || backdrop.classList.contains('hidden') || mode !== '3d') return;
          const loaderEl = document.getElementById('demo3dLoading');
          if (loaderEl) loaderEl.remove();
          try {
            if (!d3) throw Error('WebGL');
            d3.mount(mountEl, exMeta, {
              speed: demoSpeed, highlight,
              onFrame: (info) => {
                if (rangeEl && document.activeElement !== rangeEl) {
                  rangeEl.value = Math.round((info.phase || 0) * 100);
                }
                if (tensionFill) {
                  tensionFill.style.width = `${Math.round(Math.max(12, Math.min(100, (info.tension || 0.5) * 100)))}%`;
                }
                if (phaseTxt) {
                  const dirMap = isEn
                    ? { first:'Phase 1', second:'Phase 2', hold:'Hold', concentric: 'Concentric', eccentric: 'Eccentric', peak: 'Peak Hold', stretch: 'Stretch' }
                    : { first:'Fase 1', second:'Fase 2', hold:'Tahan', concentric: 'Kontraksi', eccentric: 'Turun / Kontrol', peak: 'Peak Hold', stretch: 'Stretch' };
                  phaseTxt.textContent = dirMap[info.dir] || 'Active';
                }
              }
            });
            const grip = d3.getGripInfo && d3.getGripInfo();
            if (gripBadge && grip && exMeta.equipment!=='Bodyweight') {
              gripBadge.textContent = `Grip: ${isEn ? grip.en : grip.id}`;
            }
          } catch (err) {
            d3?.stop();
            mountEl.textContent=say('3D tidak tersedia di perangkat ini. Buka Posisi.', '3D unavailable here. Open Poses.');
            mountEl.nextElementSibling?.classList.add('hidden');
          }
        };

        if (window.IRONLOG_3D) {
          mount3DIfOpen(window.IRONLOG_3D);
        } else {
          ensure3DLoaded().then((d3) => mount3DIfOpen(d3));
        }

        document.querySelectorAll('[data-cam-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            content.querySelectorAll('[data-cam-preset]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
            window.IRONLOG_3D?.setCameraPreset(b.dataset.camPreset);
          });
        });

        if (pauseBtn) {
          pauseBtn.addEventListener('click', () => {
            if (!window.IRONLOG_3D) return;
            const pState = window.IRONLOG_3D.togglePause();
            pauseBtn.innerHTML = gIcon(pState ? 'play_arrow' : 'pause', 'g-icon-sm');
          });
        }

        document.querySelectorAll('[data-3d-speed]').forEach((b) => {
          b.addEventListener('click', () => {
            demoSpeed = Number(b.dataset['3dSpeed']) || 1;
            if (window.IRONLOG_3D && window.IRONLOG_3D.setSpeed) window.IRONLOG_3D.setSpeed(demoSpeed);
            document.querySelectorAll('[data-3d-speed]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
          });
        });

        if (rangeEl) {
          rangeEl.addEventListener('input', () => {
            if (window.IRONLOG_3D && window.IRONLOG_3D.setPhase) {
              window.IRONLOG_3D.setPhase(Number(rangeEl.value) / 100);
              if (pauseBtn) pauseBtn.innerHTML = gIcon('play_arrow', 'g-icon-sm');
            }
          });
        }
      }

      document.querySelectorAll('[data-set-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          mode = b.dataset.setMode;
          renderBody();
        });
      });
    };
    renderBody();
  }

  function openExercisePickerModal(onPick) {
    const isEn = curLang() === 'en';
    const selectedIds = [];
    const selectedSet = new Set();
    const expandedPickerSections = new Set();
    let pickerGroup = 'all';
    let pickerSub = 'all';
    let pickerQuery = '';
    let pickerEquip = 'all';
    let pickerScrollTop = 0;

    const mountPickerUI = () => {
      openModal(`
        <div class="modal-header">
          <h3>${esc(t('modalPickerTitle'))}</h3>
          <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
        </div>
        <div class="filter-bar" style="margin-bottom:0">
          <div class="filter-search-row">
            <input type="search" id="pickerSearch" class="input" placeholder="${esc(t('phPickerSearch'))}" value="${esc(pickerQuery)}" autofocus />
            <select id="pickerEquip" class="input select-sm">
              <option value="all">${esc(t('allEquipOpt', { count: EQUIPMENT_LIST.length }))}</option>
              ${EQUIPMENT_LIST.map((eq) => `<option value="${esc(eq)}" ${pickerEquip === eq ? 'selected' : ''}>${esc(tEquip(eq))}</option>`).join('')}
            </select>
          </div>
          <div id="pickerGroupChips" class="chip-scroll"></div>
          <div id="pickerSubChips" class="chip-scroll sub-chip-scroll hidden"></div>
          <select id="pickerMuscle" class="input select-sm hidden" aria-hidden="true" tabindex="-1">
            <option value="all">${esc(t('allGroupsOpt', { count: BODY_GROUPS.length }))}</option>
            ${BODY_GROUPS.map((g) => `<option value="${esc(g.id)}">${esc(tBodyGroup(g.id))}</option>`).join('')}
          </select>
        </div>
        <div id="pickerList" class="stack-list" style="max-height:45vh;overflow-y:auto;gap:8px"></div>
        <div class="picker-footer">
          <button type="button" class="btn btn-primary btn-block" id="pickerConfirmBtn" disabled>
            ${isEn ? 'Select exercises above' : 'Pilih latihan di atas'}
          </button>
        </div>
      `);

      renderPickerChips();
      renderPicker();
      updateConfirmBtn();

      const listEl = document.getElementById('pickerList');
      if (listEl && pickerScrollTop > 0) {
        listEl.scrollTop = pickerScrollTop;
      }

      document.getElementById('pickerSearch').addEventListener('input', (ev) => {
        pickerQuery = ev.target.value;
        renderPicker();
      });
      document.getElementById('pickerMuscle').addEventListener('change', (ev) => {
        pickerGroup = ev.target.value;
        pickerSub = 'all';
        renderPickerChips();
        renderPicker();
      });
      document.getElementById('pickerEquip').addEventListener('change', (ev) => {
        pickerEquip = ev.target.value;
        renderPicker();
      });
      document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
      document.getElementById('pickerConfirmBtn').addEventListener('click', () => {
        if (!selectedIds.length) return;
        const picked = [...selectedIds];
        closeModal();
        onPick(picked);
      });
    };

    const updateConfirmBtn = () => {
      const btn = document.getElementById('pickerConfirmBtn');
      if (!btn) return;
      const n = selectedIds.length;
      btn.disabled = n === 0;
      btn.textContent = n === 0
        ? (isEn ? 'Select exercises above' : 'Pilih latihan di atas')
        : (isEn ? `+ Add ${n} Exercise${n > 1 ? 's' : ''}` : `+ Tambah ${n} Latihan`);
    };

    const renderPickerChips = () => {
      const grpBar = document.getElementById('pickerGroupChips');
      const subBar = document.getElementById('pickerSubChips');
      const mSel = document.getElementById('pickerMuscle');
      if (mSel) mSel.value = pickerGroup;
      if (grpBar) {
        const groupIds = ['all', ...BODY_GROUPS.map((g) => g.id)];
        grpBar.innerHTML = groupIds.map((gId) => {
          const label = gId === 'all' ? t('chipAll') : tBodyGroup(gId);
          return `<button type="button" class="chip-btn ${pickerGroup === gId ? 'active' : ''}" data-pgrp="${esc(gId)}">${esc(label)}</button>`;
        }).join('');
        grpBar.querySelectorAll('[data-pgrp]').forEach((btn) => {
          btn.addEventListener('click', () => {
            pickerGroup = btn.dataset.pgrp;
            pickerSub = 'all';
            renderPickerChips();
            renderPicker();
          });
        });
      }
      if (!subBar) return;
      const grpDef = BODY_GROUPS.find((g) => g.id === pickerGroup);
      if (!grpDef || !grpDef.subs.length) {
        subBar.classList.add('hidden');
        subBar.innerHTML = '';
        pickerSub = 'all';
        return;
      }
      subBar.classList.remove('hidden');
      const allSubLabel = t('allSubOpt', { group: tBodyGroup(grpDef.id) });
      subBar.innerHTML = [
        `<button type="button" class="chip-btn ${pickerSub === 'all' ? 'active' : ''}" data-psub="all">${esc(allSubLabel)}</button>`,
        ...grpDef.subs.map((s) => `<button type="button" class="chip-btn ${pickerSub === s ? 'active' : ''}" data-psub="${esc(s)}">${esc(tSubMuscle(s))}</button>`)
      ].join('');
      subBar.querySelectorAll('[data-psub]').forEach((btn) => {
        btn.addEventListener('click', () => {
          pickerSub = btn.dataset.psub;
          renderPickerChips();
          renderPicker();
        });
      });
    };

    const renderPickerItemHtml = (e) => {
      const isSel = selectedSet.has(e.id);
      const tax = getExTaxonomy(e);
      return `
        <div class="picker-item ${isSel ? 'selected' : ''}" data-pick-id="${esc(e.id)}">
          <div class="ex-card-left">
            <button type="button" class="picker-thumb-btn" data-picker-demo="${esc(e.id)}" title="${esc(t('btnVisualTitle'))}">
              ${renderThumbHtml(e, 40)}
            </button>
            <div style="min-width:0">
              <strong>${esc(e.name)}</strong>
              <div class="ex-meta-row" style="margin-top:2px">
                <span class="ex-sub-badge">${esc(tSubMuscle(tax.subMuscle))}</span>
                <span class="muted">${esc(tEquip(e.equipment))}</span>
                ${renderAnimationStatus(exerciseAnimationStatus(e))}
              </div>
            </div>
          </div>
          <span class="badge ${isSel ? 'badge-selected' : ''}">${isSel ? '✓' : esc(t('btnPick'))}</span>
        </div>
      `;
    };

    const renderPicker = () => {
      const query = document.getElementById('pickerSearch').value.trim().toLowerCase();
      const equip = document.getElementById('pickerEquip').value;
      const scoredPicker = [];
      for (const e of state.exercises) {
        if (!matchesExerciseGroupFilter(e, pickerGroup, pickerSub)) continue;
        if (equip !== 'all' && e.equipment !== equip) continue;
        const sc = query ? scoreExerciseSearch(e, query) : 1;
        if (sc > 0) scoredPicker.push({ e, sc });
      }
      if (query) scoredPicker.sort((a, b) => b.sc - a.sc);
      const items = scoredPicker.map((item) => item.e);
      const list = document.getElementById('pickerList');

      const bindPickerItems = (container) => {
        container.querySelectorAll('[data-picker-demo]').forEach((thumbBtn) => {
          thumbBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const demoId = thumbBtn.dataset.pickerDemo;
            const searchEl = document.getElementById('pickerSearch');
            const equipEl = document.getElementById('pickerEquip');
            const listEl = document.getElementById('pickerList');
            pickerQuery = searchEl ? searchEl.value : pickerQuery;
            pickerEquip = equipEl ? equipEl.value : pickerEquip;
            pickerScrollTop = listEl ? listEl.scrollTop : 0;
            openExerciseDemoModal(demoId, () => mountPickerUI());
          });
        });

        container.querySelectorAll('[data-pick-id]').forEach((el) => {
          el.addEventListener('click', () => {
            const pickId = el.dataset.pickId;
            if (selectedSet.has(pickId)) {
              selectedSet.delete(pickId);
              const idx = selectedIds.indexOf(pickId);
              if (idx !== -1) selectedIds.splice(idx, 1);
            } else {
              selectedSet.add(pickId);
              selectedIds.push(pickId);
            }
            const badge = el.querySelector('.badge');
            const nowSel = selectedSet.has(pickId);
            el.classList.toggle('selected', nowSel);
            if (badge) {
              badge.classList.toggle('badge-selected', nowSel);
              badge.textContent = nowSel ? '✓' : t('btnPick');
            }
            updateConfirmBtn();
          });
        });
      };

      if (!items.length) {
        list.innerHTML = `<div class="empty-state">${esc(t('notFound'))}</div>`;
      } else {
        let pickerMap = null;
        const autoExpand = query.length > 0;
        if (pickerGroup !== 'all' && pickerSub === 'all') {
          const sections = buildGroupedSections(items, 'sub', pickerGroup);
          const res = renderGroupedSectionsHtml(sections, expandedPickerSections, renderPickerItemHtml, autoExpand);
          list.innerHTML = res.html;
          pickerMap = res.itemsByKey;
        } else if (pickerGroup === 'all') {
          const sections = buildGroupedSections(items, 'group', 'all');
          const res = renderGroupedSectionsHtml(sections, expandedPickerSections, renderPickerItemHtml, autoExpand);
          list.innerHTML = res.html;
          pickerMap = res.itemsByKey;
        } else {
          list.innerHTML = items.map(renderPickerItemHtml).join('');
        }

        bindPickerItems(list);

        if (pickerMap) {
          list.querySelectorAll('[data-toggle-section]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const key = btn.dataset.toggleSection;
              const wrap = btn.closest('.ex-group-section');
              const body = wrap && wrap.querySelector('.ex-group-body');
              const willExpand = wrap && wrap.classList.contains('collapsed');
              if (willExpand) {
                expandedPickerSections.add(key);
                if (body && body.dataset.rendered !== '1') {
                  const secItems = pickerMap.get(key) || [];
                  body.innerHTML = secItems.map(renderPickerItemHtml).join('');
                  body.dataset.rendered = '1';
                  bindPickerItems(body);
                }
                wrap.classList.remove('collapsed');
                btn.setAttribute('aria-expanded', 'true');
              } else if (wrap) {
                expandedPickerSections.delete(key);
                wrap.classList.add('collapsed');
                btn.setAttribute('aria-expanded', 'false');
              }
            });
          });
        }
      }
    };

    mountPickerUI();
  }

  function openRoutineOptimizer(draft, onReturn) {
    const exercises = draft.exercises;
    const labels = {
      fixed: say('Posisi dikunci.', 'Position locked.'),
      priorityCompound: say('Gerakan multi-sendi untuk otot prioritas.', 'Multi-joint exercise for your priority muscle.'),
      compound: say('Gerakan multi-sendi sebelum isolasi.', 'Multi-joint exercise before isolation work.'),
      priorityIsolation: say('Isolasi otot prioritas setelah gerakan multi-sendi.', 'Priority muscle isolation after multi-joint work.'),
      isolation: say('Isolasi setelah gerakan multi-sendi.', 'Isolation after multi-joint work.'),
      other: say('Gerakan tambahan.', 'Accessory exercise.'),
      conditioning: say('Kardio di akhir sesi kekuatan.', 'Cardio after strength work.')
    };
    const muscles = [...new Set(exercises.map(item => getExerciseById(item.exerciseId).muscle))]
      .filter(muscle => MUSCLE_GROUPS.includes(muscle) && muscle !== 'Cardio');
    const gymItems = Object.entries(gymProfile()?.items || {});
    const gymOptions = {
      unavailable: gymItems.filter(([, gear]) => gear.unavailable).map(([id]) => id),
      equipped: gymItems.filter(([, gear]) => !gear.unavailable).map(([id]) => id)
    };

    coachModal(say('Optimalkan Workout', 'Optimize Workout'), `
      <button type="button" class="btn btn-ghost optimizer-action" id="optimizerBack">← ${say('Kembali ke rutinitas', 'Back to routine')}</button>
      <div class="form-group">
        <label for="optimizerPriority">${say('Otot prioritas', 'Priority muscle')}</label>
        <select id="optimizerPriority" class="input">
          <option value="">${say('Seimbang', 'Balanced')}</option>
          ${muscles.map(muscle => `<option value="${esc(muscle)}">${esc(tMuscle(muscle))}</option>`).join('')}
        </select>
      </div>
      <details class="optimizer-locks">
        <summary>${say('Kunci gerakan dan posisinya', 'Lock exercises in place')}</summary>
        ${exercises.map((item, index) => `<label><input type="checkbox" data-opt-lock="${index}" ${item.supersetGroup ? 'checked disabled' : ''}>
          ${index + 1}. ${esc(getExerciseById(item.exerciseId).name)}${item.supersetGroup ? ' · Superset' : ''}</label>`).join('')}
      </details>
      <ol class="optimizer-order" id="optimizerOrder"></ol>
      <div id="optimizerSwaps"></div>
      <button type="button" class="btn btn-primary btn-block optimizer-action" id="optimizerApply">${say('Terapkan ke draf', 'Apply to draft')}</button>
    `);

    const priority = byId('optimizerPriority');
    const order = byId('optimizerOrder');
    const swaps = byId('optimizerSwaps');
    const applyButton = byId('optimizerApply');
    const unavailable = new Set(gymOptions.unavailable);
    let plan = [];
    let proposed = exercises;
    let options;

    function renderOrder() {
      const accepted = new Map([...swaps.querySelectorAll('input:checked')].map(input =>
        [Number(input.dataset.optSwap), input.value]));
      const revised = exercises.map((item, index) =>
        accepted.has(index) ? { ...item, exerciseId: accepted.get(index) } : item);
      const finalPlan = accepted.size ? tr.optimizeRoutine(revised, state.exercises, options) : plan;
      proposed = finalPlan.map(row => revised[row.index]);
      order.innerHTML = finalPlan.map(row => {
        const item = revised[row.index];
        const exercise = getExerciseById(item.exerciseId);
        const warning = unavailable.has(item.exerciseId) ? say(' · Alat ditandai tidak tersedia di My Gym.', ' · Marked unavailable in My Gym.') : '';
        return `<li><strong>${esc(exercise.name)}</strong><small>${esc(labels[row.reason] + warning)}</small></li>`;
      }).join('');
      applyButton.disabled = proposed.every((item, index) => item === exercises[index]);
    }

    function refresh() {
      const locked = [...document.querySelectorAll('[data-opt-lock]:checked')].map(input => Number(input.dataset.optLock));
      const previouslyAccepted = new Set([...swaps.querySelectorAll('input:checked')].map(input => input.value));
      options = { ...gymOptions, priority: priority.value, locked };
      plan = tr.optimizeRoutine(exercises, state.exercises, options);
      const suggestions = plan.filter(row => row.issue);
      swaps.innerHTML = suggestions.length ? `<h4>${say('Pilihan pengganti', 'Optional swaps')}</h4>` + suggestions.map(row => {
        const name = getExerciseById(exercises[row.index].exerciseId).name;
        const other = row.overlapId ? getExerciseById(row.overlapId) : null;
        const movement = other && row.issue === 'overlap'
          ? say('Pola gerak mirip dengan ', 'Similar movement pattern to ') + other.name + '.'
          : say('Gerakan ini ditandai tidak tersedia di My Gym.', 'This exercise is marked unavailable in My Gym.');
        const equipment = other && row.issue === 'overlap' && other.equipment !== getExerciseById(exercises[row.index].exerciseId).equipment
          ? say(' Alatnya berbeda, jadi keduanya tetap bisa dipakai.', ' The equipment differs, so you can keep both.') : '';
        const message = movement + equipment;
        if (!row.replacementId) return `<p class="muted">${esc(name)} · ${esc(message)} ${say('Belum ada pengganti yang cocok.', 'No suitable replacement found.')}</p>`;
        const replacement = getExerciseById(row.replacementId);
        const gymNote = gymOptions.equipped.includes(replacement.id) ? ' · My Gym' : '';
        return `<label class="optimizer-swap"><input type="checkbox" data-opt-swap="${row.index}" value="${esc(replacement.id)}" ${previouslyAccepted.has(replacement.id) ? 'checked' : ''}>
          <span><strong>${esc(name)} → ${esc(replacement.name)}</strong><small>${esc(message + gymNote)}</small></span></label>`;
      }).join('') : '';
      renderOrder();
    }

    priority.onchange = refresh;
    document.querySelectorAll('[data-opt-lock]').forEach(input => { input.onchange = refresh; });
    swaps.onchange = renderOrder;
    byId('optimizerBack').onclick = onReturn;
    byId('coachClose').onclick = onReturn;
    applyButton.onclick = () => {
      draft.exercises = proposed;
      onReturn();
    };
    refresh();
  }

  function openRoutineModal(routineId = null) {
    const existing = routineId ? state.routines.find((r) => r.id === routineId) : null;
    const draft = existing
      ? JSON.parse(JSON.stringify(existing))
      : { id: uid('rt'), folderId: state.folders[0]?.id || null, name: '', exercises: [] };

    const renderRoutineEditor = () => {
      const folderOpts = `<option value="">${esc(t('optNoFolder'))}</option>` +
        state.folders.map((f) => `<option value="${esc(f.id)}" ${draft.folderId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('');

      const itemsHtml = draft.exercises.map((item, idx) => {
        const meta = getExerciseById(item.exerciseId);
        return `
          <div class="picker-item" style="cursor:default">
            <div>
              <strong>${esc(meta.name)}</strong>
              <div class="muted">${item.targetSets} set × ${esc(item.targetReps)}</div>
            </div>
            <div style="display:flex;gap:4px;align-items:center">
              <button class="btn btn-ghost btn-xs" data-rt-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="btn btn-ghost btn-xs" data-rt-move="${idx}:1" ${idx === draft.exercises.length - 1 ? 'disabled' : ''}>↓</button>
              <input type="number" min="1" max="12" value="${item.targetSets}" data-rt-sets="${idx}" class="set-input" style="max-width:48px" />
              <button class="del-set-btn" data-rt-del="${idx}">×</button>
            </div>
          </div>
        `;
      }).join('') || `<div class="empty-state">${esc(t('emptyRoutineEx'))}</div>`;

      openModal(`
        <div class="modal-header">
          <h3>${esc(existing ? t('modalEditRoutine') : t('modalNewRoutine'))}</h3>
          <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnCancel'))}</button>
        </div>
        <div class="form-group">
          <label for="routineNameInput">${esc(t('lblRoutineName'))}</label>
          <input type="text" id="routineNameInput" class="input" placeholder="${esc(t('phRoutineName'))}" value="${esc(draft.name)}" />
        </div>
        <div class="form-group">
          <label for="routineFolderSelect">${esc(t('lblFolder'))}</label>
          <select id="routineFolderSelect" class="input">${folderOpts}</select>
        </div>
        <div class="stack-list">${itemsHtml}</div>
        <button class="btn btn-secondary btn-block" id="routineAddExBtn">${esc(t('btnRoutineAddEx'))}</button>
        ${draft.exercises.length >= 2 ? `<button type="button" class="btn btn-secondary btn-block optimizer-action" id="optimizeRoutineBtn">${say('Optimalkan Workout', 'Optimize Workout')}</button>` : ''}
        <button class="btn btn-primary btn-block" id="saveRoutineBtn">${esc(t('btnSaveRoutine'))}</button>
      `);

      document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
      document.getElementById('routineNameInput').addEventListener('input', (e) => { draft.name = e.target.value; });
      document.getElementById('routineFolderSelect').addEventListener('change', (e) => { draft.folderId = e.target.value || null; });
      document.querySelectorAll('[data-rt-sets]').forEach((inp) => {
        inp.addEventListener('input', () => {
          draft.exercises[Number(inp.dataset.rtSets)].targetSets = Math.max(1, Number(inp.value) || 3);
        });
      });
      document.querySelectorAll('[data-rt-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [idx, dir] = btn.dataset.rtMove.split(':').map(Number);
          const target = idx + dir;
          if (target < 0 || target >= draft.exercises.length) return;
          [draft.exercises[idx], draft.exercises[target]] = [draft.exercises[target], draft.exercises[idx]];
          renderRoutineEditor();
        });
      });
      document.querySelectorAll('[data-rt-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.exercises.splice(Number(btn.dataset.rtDel), 1);
          renderRoutineEditor();
        });
      });
      document.getElementById('routineAddExBtn').addEventListener('click', () => {
        openExercisePickerModal((exIds) => {
          exIds.forEach((exId) => {
            draft.exercises.push({ exerciseId: exId, targetSets: 3, targetReps: '8-12' });
          });
          renderRoutineEditor();
        });
      });
      const optimizer = byId('optimizeRoutineBtn');
      if (optimizer) optimizer.onclick = () => openRoutineOptimizer(draft, renderRoutineEditor);
      document.getElementById('saveRoutineBtn').addEventListener('click', async () => {
        if (!draft.name.trim()) {
          await uiAlert(t('alertRoutineName'));
          return;
        }
        if (existing) {
          if(!await snapshot(say('Sebelum edit rutinitas','Before routine edit'))) return;
          const idx = state.routines.findIndex((r) => r.id === existing.id);
          if (idx !== -1) state.routines[idx] = draft;
        } else {
          state.routines.push(draft);
          checkCollection();
        }
        saveState();
        renderRoutines();
        closeModal();
      });
    };

    renderRoutineEditor();
  }

  function openNewExerciseModal() {
    const selectedSec = new Set();
    openModal(`
      <div class="modal-header">
        <h3>${esc(t('modalCustomExTitle'))}</h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      <div class="form-group">
        <label for="customExName">${esc(t('lblCustomExName'))}</label>
        <input type="text" id="customExName" class="input" placeholder="${esc(t('phCustomExName'))}" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group">
          <label for="customExMuscle">${esc(t('lblPrimaryMuscle'))}</label>
          <select id="customExMuscle" class="input">
            ${MUSCLE_GROUPS.map((m) => `<option value="${esc(m)}">${esc(tMuscle(m))}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="customExSubMuscle">${esc(t('lblSubMuscle'))}</label>
          <select id="customExSubMuscle" class="input"></select>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group">
          <label for="customExEquip">${esc(t('lblEquipment'))}</label>
          <select id="customExEquip" class="input">
            ${EQUIPMENT_LIST.map((eq) => `<option value="${esc(eq)}">${esc(tEquip(eq))}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="customExType">${esc(t('lblInputCategory'))}</label>
          <select id="customExType" class="input">
            ${EXERCISE_TYPES.map((tp) => `<option value="${esc(tp.id)}">${esc(tExType(tp.id))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label for="customReference">${say('Referensi gerakan (opsional)','Reference exercise (optional)')}</label>
        <input class="input" id="customReference" list="referenceNames" autocomplete="off"/>
        <datalist id="referenceNames">${DEFAULT_EXERCISES.map(ex=>`<option value="${esc(ex.name)}"></option>`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label>${esc(t('lblSecondaryMuscles'))}</label>
        <div class="chip-row" id="secMuscleChips">
          ${MUSCLE_GROUPS.map((m) => `<button type="button" class="chip-btn" data-sec-m="${esc(m)}">${esc(tMuscle(m))}</button>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-block" id="saveCustomExBtn">${esc(t('btnSaveEx'))}</button>
    `);

    const syncCustomSubOptions = () => {
      const mVal = document.getElementById('customExMuscle').value;
      const subSel = document.getElementById('customExSubMuscle');
      const subs = getSubMusclesForMuscle(mVal);
      subSel.innerHTML = subs.map((s) => `<option value="${esc(s)}">${esc(tSubMuscle(s))}</option>`).join('');
    };
    syncCustomSubOptions();
    document.getElementById('customExMuscle').addEventListener('change', syncCustomSubOptions);

    document.querySelectorAll('[data-sec-m]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.secM;
        if (selectedSec.has(m)) {
          selectedSec.delete(m);
          btn.classList.remove('active');
        } else {
          selectedSec.add(m);
          btn.classList.add('active');
        }
      });
    });

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('saveCustomExBtn').addEventListener('click', async () => {
      const name = document.getElementById('customExName').value.trim();
      const muscle = document.getElementById('customExMuscle').value;
      const subMuscle = document.getElementById('customExSubMuscle').value;
      const equipment = document.getElementById('customExEquip').value;
      const type = document.getElementById('customExType').value;
      if (!name) {
        await uiAlert(t('alertExName'));
        return;
      }
      const secondary = Array.from(selectedSec).filter((m) => m !== muscle);
      const tax = getExTaxonomy({ muscle, subMuscle, name });
      const refName = document.getElementById('customReference').value.trim();
      const ref = DEFAULT_EXERCISES.find(e => e.name.toLowerCase() === refName.toLowerCase());
      if (refName && !ref) return uiAlert(say('Pilih referensi dari daftar.', 'Choose a reference from the list.'));
      state.exercises.unshift({
        referenceId: ref?.id || null,
        id: uid('ex'),
        name,
        muscle,
        muscleGroup: tax.muscleGroup,
        subMuscle: tax.subMuscle,
        secondary,
        equipment,
        type
      });
      saveState();
      awardEvent('custom');
      renderHeaderStats();
      renderExercisesTab();
      closeModal();
    });
  }

  function openWorkoutDetailModal(workoutId, isJustFinished, unlocked=[]) {
    const w = state.workouts.find((item) => item.id === workoutId);
    if (!w) return;

    const prBlock = w.prs && w.prs.length
      ? `<div class="card ${isJustFinished ? 'pr-pop' : ''}" style="border-color:var(--warning);background:rgba(245,158,11,0.08)">
           <strong style="color:var(--warning);display:inline-flex;align-items:center;gap:6px">${pixelArt(1, "cup")}<span>${esc(t('prBanner'))}</span></strong>
           <ul style="margin:6px 0 0;padding-left:18px">${w.prs.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
         </div>`
      : '';

    const exHtml = w.exercises.map((ex) => {
      const meta = getExerciseById(ex.exerciseId);
      const ssTag = ex.supersetGroup ? ` <span class="superset-badge">SS ${esc(ex.supersetGroup)}</span>` : '';
      const setsText = ex.sets.map((s, idx) => {
        const typeTag = s.type && s.type !== 'normal' ? `[${s.type[0].toUpperCase()}] ` : '';
        return `Set ${idx + 1}: ${typeTag}${formatSetSummary(meta, s)}${SHOW_EFFORT && s.rpe ? ` (RPE ${s.rpe==6?'≤6':esc(s.rpe)})` : ''}`;
      }).join('<br>');
      return `
        <div class="list-card" style="padding:10px 12px">
          <strong>${esc(meta.name)}${ssTag}</strong>
          <div class="muted">${setsText}</div>
          ${compareSets(w,ex,meta)}
        </div>
      `;
    }).join('');

    const matchingRoutine = w.routineId ? state.routines.find((r) => r.id === w.routineId) : null;
    const updateRoutineBtn = isJustFinished && matchingRoutine
      ? `<button class="btn btn-secondary btn-block" id="updateRoutineFromWkBtn">${gIcon('sync', 'g-icon-sm')}<span>${esc(t('btnUpdateRoutine', { name: matchingRoutine.name }))}</span></button>`
      : '';

    const editHistBtn = !isJustFinished
      ? `<button class="btn btn-secondary btn-block" id="detailEditWkBtn">${gIcon('edit', 'g-icon-sm')}<span>${curLang() === 'en' ? 'Edit Workout' : 'Edit Riwayat Latihan'}</span></button>`
      : '';

    openModal(`
      <div class="modal-header">
        <h3 style="display:inline-flex;align-items:center;gap:6px">${isJustFinished ? `${gIcon('celebration')}<span>${esc(t('wkFinishedTitle'))}</span>` : esc(w.name)}</h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>
      <p class="muted" style="margin:0">${formatDate(w.date)} • ${formatSessionDuration(w.durationSec)} • ${volume(w)} ${esc(state.settings.unit)} • ${w.totalSets} set</p>
      ${isJustFinished ? `<strong class="xp-earned">+${tr.reward(state.workouts,getWeekKey).xp - tr.reward(state.workouts.filter(x=>x!==w),getWeekKey).xp} XP</strong>` : ''}
      ${unlocked.length?`<button class="award-loot" id="awardLoot"><b>${say('Pencapaian baru','New achievements')} · +${unlocked.reduce((sum,a)=>sum+a.points,0)} XP</b>
        ${unlocked.map(a=>`<span>${AwardArt.icon(a)} ${esc(a.name)}</span>`).join('')}</button>`:''}
      ${prBlock}
      ${compareWorkout(w)}
      <div class="quick-links">
        <button class="btn btn-secondary" id="shareSession" data-share="1">${say('Bagikan kartu','Share card')}</button>
        <button class="btn btn-secondary" id="saveCard">${say('Unduh PNG','Save PNG')}</button>
      </div>
      <div class="stack-list">${exHtml}</div>
      ${editHistBtn}
      ${updateRoutineBtn}
    `);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    if(byId('awardLoot')) byId('awardLoot').onclick=openAwards;
    for (const id of ['shareSession','saveCard']) {
      document.getElementById(id).onclick = e => shareWorkout(w,e.currentTarget);
    }
    const detailEditBtn = document.getElementById('detailEditWkBtn');
    if (detailEditBtn) {
      detailEditBtn.addEventListener('click', () => openEditWorkoutModal(w.id));
    }
    const updBtn = document.getElementById('updateRoutineFromWkBtn');
    if (updBtn && matchingRoutine) {
      updBtn.addEventListener('click', async () => {
        if(!await snapshot(say('Sebelum perubahan rutinitas','Before routine update'))) return;
        matchingRoutine.exercises = w.exercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          supersetGroup: ex.supersetGroup || null,
          targetSets: ex.sets.filter((s) => s.type !== 'warmup').length || ex.sets.length,
          targetReps: matchingRoutine.exercises.find(item => item.exerciseId === ex.exerciseId)?.targetReps || '8-12'
        }));
        saveState();
        renderRoutines();
        updBtn.textContent = t('btnRoutineUpdated');
        updBtn.disabled = true;
      });
    }
  }

  function openEditWorkoutModal(workoutId) {
    const orig = state.workouts.find((item) => item.id === workoutId);
    if (!orig) return;
    const isEn = curLang() === 'en';
    const draft = JSON.parse(JSON.stringify(orig));
    const unit = state.settings.unit;

    const toLocalInput = (iso) => {
      const d = new Date(iso || Date.now());
      const off = d.getTimezoneOffset();
      return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
    };

    let dateVal = toLocalInput(draft.date);
    let durMinVal = Math.max(1, Math.round((draft.durationSec || 60) / 60));

    const renderSetInputs = (exMeta, exIdx, s, setIdx) => {
      const type = exMeta.type || 'weight_reps';
      if (type === 'reps_only') {
        return `<td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" value="${esc(s.reps)}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="reps" /></td>`;
      }
      if (type === 'duration') {
        return `<td><input type="number" step="5" min="0" class="set-input" inputmode="decimal" value="${esc(s.durationSec)}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="durationSec" /></td>`;
      }
      if (type === 'distance_duration') {
        return `
          <td><input type="number" step="0.1" min="0" class="set-input" inputmode="decimal" value="${esc(s.distance)}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="distance" /></td>
          <td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" value="${esc(s.durationMin)}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="durationMin" /></td>
        `;
      }
      return `
        <td><input type="number" step="0.5" min="0" class="set-input" inputmode="decimal" value="${esc(mass(s.weight))}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="weight" /></td>
        <td><input type="number" step="1" min="0" class="set-input" inputmode="numeric" value="${esc(s.reps)}" data-he-ex="${exIdx}" data-he-set="${setIdx}" data-he-field="reps" /></td>
      `;
    };

    const renderHeaders = (exMeta) => {
      const type = exMeta.type || 'weight_reps';
      if (type === 'reps_only') return `<th>${esc(t('thSet'))}</th><th>${esc(t('thReps'))}</th><th></th>`;
      if (type === 'duration') return `<th>${esc(t('thSet'))}</th><th>${esc(t('thSec'))}</th><th></th>`;
      if (type === 'distance_duration') return `<th>${esc(t('thSet'))}</th><th>${esc(t('thKm'))}</th><th>${esc(t('thMin'))}</th><th></th>`;
      const weightCol = type === 'weighted_bodyweight' ? `+${unit}` : type === 'assisted_bodyweight' ? `-${unit}` : unit;
      return `<th>${esc(t('thSet'))}</th><th>${esc(weightCol)}</th><th>${esc(t('thReps'))}</th><th></th>`;
    };

    const renderEditor = () => {
      const exHtml = draft.exercises.map((ex, exIdx) => {
        const meta = getExerciseById(ex.exerciseId);
        let normalCounter = 0;
        const rows = ex.sets.map((s, setIdx) => {
          if ((s.type || 'normal') !== 'warmup') normalCounter++;
          const badge = getSetTypeDisplay(s, normalCounter || setIdx + 1);
          return `
            <tr class="set-row">
              <td><button type="button" class="set-type-btn ${badge.cls}" data-he-cycle="${exIdx}:${setIdx}">${badge.label}</button></td>
              ${renderSetInputs(meta, exIdx, s, setIdx)}
              <td><button type="button" class="del-set-btn" data-he-delset="${exIdx}:${setIdx}">${gIcon('close', 'g-icon-sm')}</button></td>
            </tr>${effort(s,exIdx,setIdx)}
          `;
        }).join('');

        return `
          <div class="exercise-block" style="padding:12px">
            <div class="exercise-block-head" style="margin-bottom:8px">
              <h4 style="margin:0;font-size:0.92rem">${esc(meta.name)}</h4>
              <button type="button" class="ex-icon-btn ex-icon-danger" data-he-delex="${exIdx}">${gIcon('close', 'g-icon-sm')}</button>
            </div>
            <table class="sets-table">
              <thead><tr>${renderHeaders(meta)}</tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <button type="button" class="btn-add-set" data-he-addset="${exIdx}">${esc(t('btnAddSet'))}</button>
          </div>
        `;
      }).join('');

      openModal(`
        <div class="modal-header">
          <h3>${isEn ? 'Edit Workout' : 'Edit Riwayat Latihan'}</h3>
          <button type="button" class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
        </div>
        <div class="form-group">
          <label for="heNameInput">${isEn ? 'Workout Name' : 'Nama Latihan'}</label>
          <input type="text" id="heNameInput" class="input" value="${esc(draft.name)}" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 110px;gap:8px">
          <div class="form-group" style="margin:0">
            <label for="heDateInput">${isEn ? 'Date & Time' : 'Tanggal & Jam'}</label>
            <input type="datetime-local" id="heDateInput" class="input" value="${esc(dateVal)}" />
          </div>
          <div class="form-group" style="margin:0">
            <label for="heDurInput">${isEn ? 'Duration (min)' : 'Durasi (mnt)'}</label>
            <input type="number" id="heDurInput" class="input" min="1" value="${esc(durMinVal)}" />
          </div>
        </div>
        <div class="stack-list" style="max-height:38vh;overflow-y:auto;margin:10px 0">${exHtml || `<div class="empty-state">${esc(t('emptyActiveWk'))}</div>`}</div>
        <button type="button" class="btn btn-secondary btn-sm btn-block" id="heAddExBtn">${esc(t('addExToWkBtn'))}</button>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="btn btn-ghost btn-sm" id="heCancelBtn" style="flex:1">${isEn ? 'Cancel' : 'Batal'}</button>
          <button type="button" class="btn btn-primary btn-sm" id="heSaveBtn" style="flex:1">${esc(t('btnSave'))}</button>
        </div>
      `);

      document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
      bindEffort(byId('modalContent'),draft,renderEditor,false);
      document.getElementById('heCancelBtn').addEventListener('click', closeModal);
      document.getElementById('heNameInput').addEventListener('input', (e) => { draft.name = e.target.value; });
      document.getElementById('heDateInput').addEventListener('change', (e) => { dateVal = e.target.value; });
      document.getElementById('heDurInput').addEventListener('input', (e) => { durMinVal = Math.max(1, Number(e.target.value) || 1); });

      document.querySelectorAll('[data-he-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const exIdx = Number(inp.dataset.heEx);
          const setIdx = Number(inp.dataset.heSet);
          const field = inp.dataset.heField;
          draft.exercises[exIdx].sets[setIdx][field] = field === 'weight' ? toKg(inp.value) : inp.value;
        });
      });

      document.querySelectorAll('[data-he-cycle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [exIdx, setIdx] = btn.dataset.heCycle.split(':').map(Number);
          const s = draft.exercises[exIdx].sets[setIdx];
          const currIdx = SET_TYPES.indexOf(s.type || 'normal');
          s.type = SET_TYPES[(currIdx + 1) % SET_TYPES.length];
          renderEditor();
        });
      });

      document.querySelectorAll('[data-he-delset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [exIdx, setIdx] = btn.dataset.heDelset.split(':').map(Number);
          draft.exercises[exIdx].sets.splice(setIdx, 1);
          renderEditor();
        });
      });

      document.querySelectorAll('[data-he-addset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const exIdx = Number(btn.dataset.heAddset);
          const sets = draft.exercises[exIdx].sets;
          const last = sets[sets.length - 1];
          const meta = getExerciseById(draft.exercises[exIdx].exerciseId);
          const newSet = last ? { ...last, type: 'normal', rpe:null, completed: true } : { ...makeEmptySet(meta.type), completed: true };
          sets.push(newSet);
          renderEditor();
        });
      });

      document.querySelectorAll('[data-he-delex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.exercises.splice(Number(btn.dataset.heEx || btn.dataset.heDelex), 1);
          renderEditor();
        });
      });

      document.getElementById('heAddExBtn').addEventListener('click', () => {
        openExercisePickerModal((exIds) => {
          exIds.forEach((exId) => {
            const meta = getExerciseById(exId);
            draft.exercises.push({
              exerciseId: exId,
              supersetGroup: null,
              sets: [{ ...makeEmptySet(meta.type), completed: true }]
            });
          });
          renderEditor();
        });
      });

      document.getElementById('heSaveBtn').addEventListener('click', async () => {
        if (draft.exercises.some(ex => ex.sets.some(s => !tr.valid(getExerciseById(ex.exerciseId).type, s)))) {
          return uiAlert(say('Periksa nilai setiap set atau hapus set kosong.', 'Check each set or remove empty sets.'));
        }
        const cleaned = draft.exercises
          .map((ex) => ({
            exerciseId: ex.exerciseId,
            supersetGroup: ex.supersetGroup || null,
            sets: ex.sets.map((s) => ({
              type: s.type || 'normal',
              weight: Number(s.weight) || 0,
              reps: Number(s.reps) || 0,
              durationSec: Number(s.durationSec) || 0,
              distance: Number(s.distance) || 0,
              durationMin: Number(s.durationMin) || 0,
              rpe: s.rpe ? Number(s.rpe) : null,
              completed: true
            }))
          }))
          .filter((ex) => ex.sets.length > 0);

        if (!cleaned.length) {
          await uiAlert(t('alertNeedOneSet'));
          return;
        }

        let totalVolume = 0;
        let totalSets = 0;
        let totalReps = 0;
        for (const ex of cleaned) {
          const meta = getExerciseById(ex.exerciseId);
          for (const s of ex.sets) {
            totalSets++;
            totalReps += Number(s.reps) || 0;
            totalVolume += calcSetVolume(meta, s);
          }
        }

        const parsedDate = new Date(dateVal);
        if(!await snapshot(say('Sebelum edit sesi','Before session edit'))) return;
        orig.name = draft.name.trim() || orig.name;
        if(dateVal!==toLocalInput(orig.date)) orig.date = Number.isNaN(parsedDate.getTime()) ? orig.date : parsedDate.toISOString();
        if(durMinVal!==Math.max(1,Math.round(orig.durationSec/60))) orig.durationSec = Math.max(60, Math.round(durMinVal * 60));
        orig.exercises = cleaned;
        orig.totalSets = totalSets;
        orig.totalReps = totalReps;
        orig.totalVolume = totalVolume;

        state.workouts.sort((a, b) => new Date(b.date) - new Date(a.date));
        refreshRecords();
        saveState();
        renderHeaderStats();
        renderDashboardBento();
        renderHistory();
        renderExercisesTab();
        closeModal();
      });
    };

    renderEditor();
  }

  function openSettingsModal() {
    const api = getCloudApi();
    const user = getCloudUser();
    const isConfigured = Boolean(api && api.isConfigured());
    const isSignedIn = Boolean(user);
    const displayLabel = user ? (user.displayName ? `${user.displayName} (${user.email})` : user.email) : '';
    const emailInfo = isSignedIn
      ? `<p class="muted" style="margin:0">${esc(t('accLabel'))}: <strong style="color:var(--text)">${esc(displayLabel)}</strong> <span class="badge" style="color:var(--success)">${esc(t('accActive'))}</span></p>`
      : `<p class="muted" style="margin:0">${esc(t('accNone'))}</p>`;
    const syncTimeInfo = state.settings.lastSyncAt
      ? `<p class="muted" style="margin:0">${esc(t('lastSyncLabel', { time: new Date(state.settings.lastSyncAt).toLocaleString(localeTag()) }))}</p>`
      : '';
    const configHint = !isConfigured
      ? `<p class="muted" style="margin:0;font-size:0.78rem">${t('firebaseNotReadyHint')}</p>`
      : '';

    openModal(`
      <div class="modal-header">
        <h3>${esc(t('modalSettingsTitle'))}</h3>
        <button class="btn btn-ghost btn-xs" id="modalCloseBtn">${esc(t('btnClose'))}</button>
      </div>

      <div class="card" style="background:var(--bg);display:flex;flex-direction:column;gap:10px">
        <strong style="color:var(--accent);display:inline-flex;align-items:center;gap:6px">${gIcon('cloud_upload', 'g-icon-sm')}<span>${esc(t('driveBoxTitle'))}</span></strong>
        ${emailInfo}
        ${syncTimeInfo}
        ${configHint}
        ${isSignedIn && cloudConflictUid===user.uid ? `<p role="status">${say('Cadangan cloud berbeda. Pilih Simpan ke Cloud untuk membandingkan versi atau Pulihkan dari Cloud untuk memulihkan data.', 'The cloud backup differs. Choose Save to Cloud to compare versions or Restore from Cloud to recover the backup.')}</p>` : ''}
        <div class="card-actions">
          ${isSignedIn
            ? `<button class="btn btn-primary btn-sm" id="pushDriveBtn">${esc(t('btnPushDrive'))}</button>
               <button class="btn btn-secondary btn-sm" id="pullDriveBtn">${esc(t('btnPullDrive'))}</button>
               <button class="btn btn-danger-ghost btn-sm" id="disconnectGoogleBtn">${esc(t('btnDisconnect'))}</button>`
            : `<button class="btn btn-primary btn-sm" id="connectGooglePushBtn" ${!isConfigured ? 'disabled' : ''}>${esc(t('btnLoginSave'))}</button>
               <button class="btn btn-secondary btn-sm" id="connectGooglePullBtn" ${!isConfigured ? 'disabled' : ''}>${esc(t('btnLoginPull'))}</button>`
          }
        </div>
      </div>

      <div class="form-group">
        <label for="settingTheme">${esc(t('lblTheme'))}</label>
        <select id="settingTheme" class="input">
          <option value="dark" ${curTheme() === 'dark' ? 'selected' : ''}>${esc(t('optThemeDark'))}</option>
          <option value="light" ${curTheme() === 'light' ? 'selected' : ''}>${esc(t('optThemeLight'))}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="settingLang">${esc(t('lblLanguage'))}</label>
        <select id="settingLang" class="input">
          <option value="id" ${curLang() === 'id' ? 'selected' : ''}>Bahasa Indonesia (ID)</option>
          <option value="en" ${curLang() === 'en' ? 'selected' : ''}>English (EN)</option>
        </select>
      </div>
      <div class="form-group">
        <label for="settingUnit">${esc(t('lblWeightUnitSetting'))}</label>
        <select id="settingUnit" class="input">
          <option value="kg" ${state.settings.unit === 'kg' ? 'selected' : ''}>${esc(t('optKg'))}</option>
          <option value="lbs" ${state.settings.unit === 'lbs' ? 'selected' : ''}>${esc(t('optLbs'))}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="settingRest">${esc(t('lblDefaultRest'))}</label>
        <input type="number" id="settingRest" class="input" min="15" max="600" step="15" value="${state.settings.defaultRestSec}" />
      </div>
      <div class="form-group">
        <label for="idleMinutes">${say('Pengingat setelah tidak aktif','Inactivity reminder')}</label>
        <select id="idleMinutes" class="input">
          ${[0,10,15,20,25].map(m => `<option value="${m}" ${(state.settings.reminderMinutes ?? 15) === m ? 'selected' : ''}>${m ? m + say(' menit',' min') : say('Mati','Off')}</option>`).join('')}
        </select>
      </div>
      ${typeof navigator.vibrate==='function'?`<label><input type="checkbox" id="setHaptic" ${state.settings.haptic?'checked':''}> ${say('Getar saat set selesai','Vibrate on set completion')}</label>`:''}
      <label><input type="checkbox" id="smartFinish" ${state.settings.smartFinish !== false ? 'checked' : ''}>
        ${say('Tawarkan Smart Finish setelah 30 menit tidak aktif','Offer Smart Finish after 30 minutes of inactivity')}</label>
      <label style="display:flex;align-items:center;gap:8px;font-size:0.88rem;cursor:pointer">
        <input type="checkbox" id="settingDbPerHand" ${state.settings.dumbbellPerHand ? 'checked' : ''} />
        <span>${esc(t('lblDbPerHand'))}</span>
      </label>
      <button class="btn btn-secondary btn-block" id="localVersions">${say('Versi cadangan lokal','Backup versions')}</button>
      <button class="btn btn-primary btn-block" id="saveSettingsBtn">${esc(t('btnSaveSettings'))}</button>
      <hr style="border:none;border-top:1px solid var(--border);width:100%;margin:4px 0" />
      <div class="card-actions">
        <button class="btn btn-secondary" style="flex:1" id="exportJsonBtn">${esc(t('btnExportJson'))}</button>
        <button class="btn btn-secondary" style="flex:1" id="importJsonBtn">${esc(t('btnImportJson'))}</button>
      </div>
    `);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);

    if (isSignedIn) {
      document.getElementById('pushDriveBtn').addEventListener('click', () => pushToDrive(false));
      document.getElementById('pullDriveBtn').addEventListener('click', async () => {
        if (await uiConfirm(t('confirmPullDrive'), { danger: false })) pullFromDrive(false);
      });
      document.getElementById('disconnectGoogleBtn').addEventListener('click', async () => {
        await disconnectGoogleAccount();
        openSettingsModal();
      });
    } else {
      document.getElementById('connectGooglePushBtn').addEventListener('click', () => connectGoogleAccount('sync'));
      document.getElementById('connectGooglePullBtn').addEventListener('click', () => connectGoogleAccount('pull'));
    }

    document.getElementById('idleMinutes').onchange = e => { if (+e.target.value) ensureNotificationPermission(); };
    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      state.settings.theme = document.getElementById('settingTheme').value === 'light' ? 'light' : 'dark';
      state.settings.lang = document.getElementById('settingLang').value === 'en' ? 'en' : 'id';
      state.settings.unit = document.getElementById('settingUnit').value;
      state.settings.defaultRestSec = Math.max(15, Number(document.getElementById('settingRest').value) || 90);
      state.settings.reminderMinutes = Number(document.getElementById('idleMinutes').value);
      if(byId('setHaptic')) state.settings.haptic=byId('setHaptic').checked;
      state.settings.smartFinish = document.getElementById('smartFinish').checked;
      if (!state.settings.reminderMinutes) document.getElementById('workoutReminder')?.remove();
      state.settings.dumbbellPerHand = document.getElementById('settingDbPerHand').checked;
      saveState();
      applyTheme();
      applyStaticTranslations();
      renderAll();
      if (state.activeWorkout) renderActiveWorkout();
      closeModal();
    });

    byId('localVersions').onclick=openVersions;
    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      awardEvent('backup');
      const {cloudBaseline,...settings}=state.settings;
      const blob = new Blob([JSON.stringify({ ...state, settings, massUnit: 'kg' }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `8bitgym-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('importJsonBtn').addEventListener('click', () => {
      document.getElementById('importFileInput').click();
    });
  }

  // --- Event Bindings ---
  function initEvents() {
    document.getElementById('freeSession').onclick = startEmptyWorkout;
    document.getElementById('startEmptyWorkoutBtn').addEventListener('click', openStartWorkoutModal);
    document.getElementById('newFolderBtn').addEventListener('click', createNewFolder);
    document.getElementById('newRoutineBtn').addEventListener('click', () => openRoutineModal(null));
    document.getElementById('newExerciseBtn').addEventListener('click', openNewExerciseModal);
    document.getElementById('addMeasurementBtn').addEventListener('click', openAddMeasurementModal);
    document.getElementById('settingsBtn').addEventListener('click', openSettingsModal);
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      setTheme(curTheme() === 'dark' ? 'light' : 'dark');
    });
    document.getElementById('langToggleBtn').addEventListener('click', () => {
      setLanguage(curLang() === 'id' ? 'en' : 'id');
    });
    document.getElementById('clearDateFilterBtn').addEventListener('click', () => {
      selectedCalendarDateKey = null;
      renderCalendarCard();
      renderSessionList();
    });

    document.getElementById('syncStatusBtn').addEventListener('click', () => {
      if (getCloudUser()) pushToDrive(false);
      else openSettingsModal();
    });

    document.getElementById('minimizeWorkoutBtn').addEventListener('click', minimizeActiveWorkout);
    document.getElementById('expandWorkoutBtn').addEventListener('click', openActiveWorkoutSheet);
    document.getElementById('resumeWorkoutBtn').addEventListener('click', openActiveWorkoutSheet);
    const sheet = document.getElementById('activeWorkoutSheet');
    sheet.addEventListener('input', noteActivity, true);
    sheet.addEventListener('click', event => {
      if (event.target.closest('button') && !event.target.closest('#finishWorkoutBtn,#finishPrompt .btn-primary')) noteActivity();
    }, true);
    document.getElementById('finishWorkoutBtn').addEventListener('click', () => finishWorkout());
    document.getElementById('discardWorkoutBtn').addEventListener('click', discardWorkout);

    document.getElementById('activeWorkoutName').addEventListener('input', (e) => {
      if (state.activeWorkout) {
        state.activeWorkout.name = e.target.value;
        saveState();
      }
    });

    document.getElementById('addExerciseToWorkoutBtn').addEventListener('click', () => {
      openExercisePickerModal((exIds) => {
        checkpoint();
        exIds.forEach((exId) => {
          const exMeta = getExerciseById(exId);
          state.activeWorkout.exercises.push({
            exerciseId: exId,
            supersetGroup: null,
            sets: [makeEmptySet(exMeta.type)]
          });
        });
        saveState();
        renderActiveWorkout();
      });
    });

    document.getElementById('restMinusBtn').addEventListener('click', () => {
      adjustRestTimer(-15);
    });
    document.getElementById('restPlusBtn').addEventListener('click', () => {
      adjustRestTimer(15);
    });
    document.getElementById('restSkipBtn').addEventListener('click', () => stopRestTimer(true));

    document.getElementById('only3d').onchange = ()=>{
      renderExercisesTab();
    };
    let searchDelay;
    byId('exerciseScope').onchange=renderExercisesTab;
    byId('exerciseSearchInput').oninput=()=>{
      clearTimeout(searchDelay);
      searchDelay=setTimeout(renderExercisesTab,120);
    };
    byId('exercisesList').addEventListener('click',e=>{
      const star=e.target.closest('[data-star]');
      if(!star) return;
      const ids=new Set(state.settings.starredExercises||[]);
      if(ids.has(star.dataset.star)) ids.delete(star.dataset.star);
      else ids.add(star.dataset.star);
      state.settings.starredExercises=[...ids];
      saveState();
      star.setAttribute('aria-pressed',String(ids.has(star.dataset.star)));
      if(byId('exerciseScope').value==='fav') renderExercisesTab();
    });
    document.getElementById('muscleFilterSelect').addEventListener('change', () => {
      selectedExerciseSub = 'all';
      renderExercisesTab();
    });
    document.getElementById('equipmentFilterSelect').addEventListener('change', renderExercisesTab);

    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    document.getElementById('importFileInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = tr.normalize(JSON.parse(reader.result));
          if (!parsed || !Array.isArray(parsed.workouts) || !Array.isArray(parsed.exercises)) {
            throw new Error(t('alertInvalidJson'));
          }
          if(state.activeWorkout) return uiAlert(say('Selesaikan sesi aktif dulu.','Finish the active session first.'));
          if(!await snapshot(say('Sebelum impor','Before import'))) return;
          state = {
            settings: {
              lang: curLang(),
              theme: curTheme(),
              unit: 'kg',
              defaultRestSec: 90,
              dumbbellPerHand: false,
              googleClientId: state.settings.googleClientId || '',
              googleEmail: state.settings.googleEmail || '',
              lastSyncAt: null,
              ...(parsed.settings || {})
            },
            exercises: mergeBuiltInExercises(parsed.exercises),
            folders: Array.isArray(parsed.folders) ? parsed.folders : [...DEFAULT_FOLDERS],
            routines: Array.isArray(parsed.routines) ? parsed.routines : [],
            workouts: parsed.workouts,
            pinnedNotes: parsed.pinnedNotes || {},
            exerciseRestTimers: parsed.exerciseRestTimers || {},
            measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
            activeWorkout: null
          };
          delete state.settings.cloudBaseline;
          state.settings.lastSyncAt = null;
          saveState();
          applyTheme();
          applyStaticTranslations();
          renderAll();
          closeModal();
          checkCollection();
          uiAlert(t('alertImportOk'));
        } catch (err) {
          uiAlert(t('alertImportErr', { msg: err.message }));
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    window.addEventListener('pagehide', () => {
      if (state.activeWorkout) saveState();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (state.activeWorkout) saveState();
        if (restEndTime) notifyRestOngoing();
      } else if (document.visibilityState === 'visible') {
        if (restEndTime) syncRestTimerTick();
        if (state.activeWorkout) { startWorkoutTicker(); checkWorkoutClock(); }
        checkCollection();
        if(byId('tab-history').classList.contains('active')) renderRecovery();
        if(byId('activeWorkoutSheet').classList.contains('hidden')){
          renderLaunch();
          renderPlayer();
        }
      }
    });

    window.addEventListener('focus', () => {
      if (restEndTime) syncRestTimerTick();
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (ev) => {
        if (ev.data && ev.data.type === 'SKIP_REST_TIMER') {
          stopRestTimer(true);
        }
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.getElementById('installBtn').classList.remove('hidden');
    });

    document.getElementById('installBtn').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      document.getElementById('installBtn').classList.add('hidden');
    });
  }

  // --- Boot ---
  function init() {
    initNavigation();
    applyTheme();
    applyStaticTranslations();
    initEvents();
    renderAll();
    checkCollection();
    initialAwards=false;

    if (state.activeWorkout) {
      openActiveWorkoutSheet();
    }

    checkWorkoutClock();
    // Resume active rest timer if still running after app reload / background resume
    try {
      const savedRestEnd = Number(localStorage.getItem(REST_STORAGE_KEY) || 0);
      if (savedRestEnd > Date.now() + 500) {
        startRestTimer(Math.ceil((savedRestEnd - Date.now()) / 1000), savedRestEnd);
      } else if (savedRestEnd) {
        localStorage.removeItem(REST_STORAGE_KEY);
      }
    } catch (_) {}

    const bindCloudAuth = () => {
      const api = getCloudApi();
      if (!api) return;
      api.onAuthChange((user) => {
        if (user && user.email) {
          state.settings.googleEmail = user.email;
          saveState();
        }
        refreshSyncStatusUI();
      });
    };
    if (getCloudApi()) bindCloudAuth();
    else window.addEventListener('eightbitcloud:ready', bindCloudAuth, { once: true });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker gagal didaftarkan:', err);
      });
    }
  }

  init();
})();
