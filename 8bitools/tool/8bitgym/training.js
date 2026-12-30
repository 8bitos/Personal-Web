// All stored weights and volumes use kilograms. Convert only at UI boundaries.
const GymTraining = (() => {
  const fields = ['weight', 'reps', 'durationSec', 'durationMin', 'distance'];
  const factor = unit => unit === 'lbs' ? 0.45359237 : 1;
  const kg = (value, unit) => value === '' ? '' : Number(value) * factor(unit);
  const display = (value, unit) => value === '' || value == null ? '' : Number((value / factor(unit)).toFixed(2));

  function normalize(data) {
    if (data.massUnit === 'kg' || data.settings?.massUnit === 'kg') return data;
    if (data.settings?.unit === 'lbs') {
      const convert = obj => {
        if (obj.weight != null) obj.weight = kg(obj.weight, 'lbs');
      };
      for (const w of [...(data.workouts || []), data.activeWorkout].filter(Boolean)) {
        if (w.totalVolume != null) w.totalVolume = kg(w.totalVolume, 'lbs');
        for (const ex of w.exercises || []) ex.sets.forEach(convert);
      }
      (data.measurements || []).forEach(convert);
    }
    data.massUnit = 'kg';
    return data;
  }

  const positive = n => Number.isFinite(+n) && +n > 0;
  function valid(type, s) {
    if (type === 'duration') return positive(s.durationSec);
    if (type === 'distance_duration') return positive(s.distance) && positive(s.durationMin);
    if (!positive(s.reps) || !Number.isInteger(+s.reps)) return false;
    if (type === 'reps_only') return true;
    return positive(s.weight) || (['weighted_bodyweight','assisted_bodyweight'].includes(type)
      && String(s.weight).trim() === '0');
  }

  function nextRoutine(routines, workouts) {
    const available = routines.filter(r => r.exercises.length);
    const last = workouts.map(w => available.find(r => r.id === w.routineId)).find(Boolean);
    if (!last) return available[0];
    const group = available.filter(r => r.folderId === last.folderId);
    return group[(group.indexOf(last) + 1) % group.length];
  }

  function working(ex) {
    return ex?.sets.filter(s => s.completed && s.type !== 'warmup') || [];
  }

  function target(type, previous, plan) {
    const sets = working(previous).filter(s => valid(type, s));
    if (!sets.length) return null;
    const sample = sets[0];
    if (type === 'duration') return { durationSec: +sample.durationSec + 5 };
    if (type === 'distance_duration') return { distance: +(+sample.distance + 0.1).toFixed(2), durationMin: sample.durationMin };
    const range = String(plan?.targetReps || '').match(/^(\d+)\s*[-–]\s*(\d+)$/);
    const [low, high] = range ? range.slice(1).map(Number) : [8, 12];
    if (type === 'reps_only') return { reps: +sample.reps + 1 };
    const ready = sets.length >= (plan?.targetSets || sets.length)
      && sets.every(s => +s.reps >= high && +s.weight === +sample.weight);
    const assisted = type === 'assisted_bodyweight';
    if (ready && (!assisted || +sample.weight > 0)) {
      return { weight: Math.max(0, +sample.weight + (assisted ? -2.5 : 2.5)), reps: low };
    }
    return { weight: sample.weight, reps: Math.max(1, +sample.reps + (+sample.reps < high || assisted && !+sample.weight ? 1 : 0)) };
  }

  function reward(workouts, weekKey, now = new Date()) {
    const week = weekKey(now);
    const counts = new Map();
    let xp = 0, prs = 0;
    for (const w of workouts) {
      const key = weekKey(w.date);
      counts.set(key, (counts.get(key) || 0) + 1);
      prs += w.prs?.length || 0;
      xp += 50 + 5 * (w.totalSets || 0) + 20 * (w.prs?.length || 0);
    }
    const wins = [...counts.values()].filter(n => n >= 3).length;
    xp += wins * 100;
    return { xp, prs, wins, level: 1 + Math.floor(xp / 300), sessions: counts.get(week) || 0 };
  }
  function workoutClock(wk, settings, now) {
    let last = 0, hasSets = false;
    for (const ex of wk.exercises) for (const set of ex.sets) {
      if (!set.completed) continue;
      hasSets = true;
      if (set.completedAt >= wk.startedAt && set.completedAt <= now)
        last = Math.max(last, set.completedAt);
    }
    const idle = now - Math.max(wk.startedAt, last, wk.lastActivityAt || 0);
    const minutes = settings.reminderMinutes ?? 15;
    return {
      last, hasSets,
      remind: minutes > 0 && idle >= minutes * 60000 && !wk.reminded,
      prompt: settings.smartFinish !== false && hasSets && idle >= 30 * 60000,
      long: now - wk.startedAt > 10800000
    };
  }

  function workoutTime(start, end, now) {
    if (!Number.isFinite(end) || end < start || end > now) return null;
    return { date: new Date(start).toISOString(), durationSec: Math.floor((end - start) / 1000) };
  }

  // Monday-first, local calendar dates. A one-week edit never changes the recurring plan.
  function weekPlan(routines, workouts, prefs = {}, today = new Date()) {
    prefs = prefs || {};
    const index = (today.getDay()+6)%7;
    const days = Array.from({length:7}, (_,i) =>
      new Date(today.getFullYear(),today.getMonth(),today.getDate()+i-index,12));
    const key = d => [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
    const monday = key(days[0]);
    const labels = ['senin|mon(day)?','selasa|tue(sday)?','rabu|wed(nesday)?','kamis|thu(rsday)?','jumat|fri(day)?','sabtu|sat(urday)?','minggu|sun(day)?'];
    const available = routines.filter(r=>r.exercises.length);
    const inferred = labels.map(s=>available.find(r=>new RegExp('^('+s+')\\b','i').test(r.name.trim()))?.id || '');
    const base = prefs.days || inferred;
    const ids = prefs.week === monday ? prefs.override || base : base;
    const slots = days.map((date,i)=>{
      const routine = available.find(r=>r.id===ids[i]);
      const sessions = workouts.filter(w=>key(new Date(w.date))===key(date));
      return {date,routine,done:sessions.length>0, matched:!!routine && sessions.some(w=>w.routineId===routine.id)};
    });
    const scheduled = slots.filter(s=>s.routine);
    const sequence = Boolean(prefs.sequence || (!prefs.days && !scheduled.length));
    const cycle = [...new Set(scheduled.map(s=>s.routine))];
    const prior = workouts.find(w=>cycle.some(r=>r.id===w.routineId));
    const nextCycle = cycle[(cycle.findIndex(r=>r.id===prior?.routineId)+1)%cycle.length];
    const next = sequence ? nextCycle || nextRoutine(available,workouts) : slots[index].routine;
    return {slots,base,monday,index,next,sequence,goal:prefs.goal || scheduled.length || 3,
      count:slots.filter(s=>s.done).length};
  }

  function estimateMinutes(routine, workouts) {
    if (!routine) return 0;
    const recent = workouts.filter(w=>w.durationSec>=60 && w.durationSec<=10800 && w.totalSets);
    const same = recent.filter(w=>w.routineId===routine.id).slice(0,5);
    const sample = same.length ? same : recent.slice(0,15);
    if (!sample.length) return 0;
    const sets = routine.exercises.reduce((n,e)=>n+(+e.targetSets||3),0);
    return Math.round(sample.reduce((n,w)=>n+w.durationSec*(same.length ? 1 : sets/w.totalSets),0)/sample.length/60);
  }

  function loadPattern(sets) {
    if (sets.some(s=>s.type==='dropset')) return 'Drop set';
    if (sets.length<2) return '';
    if (sets.every(s=>s.weight===sets[0].weight)) return 'Straight';
    if (sets.every((s,i)=>!i || s.weight>=sets[i-1].weight)) return 'Pyramid';
    if (sets.every((s,i)=>!i || s.weight<=sets[i-1].weight)) return 'Reverse pyramid';
    return 'Mixed';
  }

  function stepLoad(weight, direction, gear={}, type='weight_reps') {
    const options = gear.weights || [];
    if (options.length) {
      const choices = options.filter(n=>direction>0 ? n>weight : n<weight);
      return choices.length ? (direction>0 ? Math.min(...choices) : Math.max(...choices)) : weight;
    }
    const step = +gear.step || 2.5;
    const base = +gear.base||0;
    const floor = base || (type==='weight_reps'?step:0);
    const offset = (weight-base)/step;
    const index = direction>0 ? Math.floor(offset+1e-8)+1 : Math.ceil(offset-1e-8)-1;
    const result = +(base+index*step).toFixed(4);
    return result < floor ? (direction<0 ? Math.min(weight,floor) : floor) : result;
  }

  // Align by working-set position. Progress only after two comparable performances.
  function setGoals(type, history, plan, gear={}) {
    const [prev=[],older=[]] = history.slice(0,2).map(working);
    const range = String(plan?.targetReps || '').match(/^(\d+)\s*[-–]\s*(\d+)$/);
    const [lo,hi] = range ? range.slice(1).map(Number) : [8,12];
    const pattern = loadPattern(prev);
    return prev.map((s,i)=>{
      if (gear.unavailable || !valid(type,s)) return null;
      if (['duration','distance_duration','reps_only'].includes(type)) return target(type,{sets:[s]},plan);
      const weight = +s.weight, reps = +s.reps;
      const unchanged = {weight,reps};
      if (s.rpe>=10) return unchanged;
      const assisted=type==='assisted_bodyweight';
      const choices=gear.weights || [];
      if (choices.length && !choices.includes(weight)) {
        const available=choices.filter(n=>assisted?n>=weight:n<=weight);
        if(!available.length) return null;
        return {weight:assisted?Math.min(...available):Math.max(...available),reps};
      }
      if (!choices.length && gear.step) {
        const steps=(weight-(gear.base||0))/gear.step;
        if(steps<0 || Math.abs(steps-Math.round(steps))>1e-6) {
          const compatible=stepLoad(weight,assisted?1:-1,gear,type);
          return compatible===weight ? null : {weight:compatible,reps};
        }
      }
      if (['failure','dropset'].includes(s.type)) return unchanged;
      const hardest = type==='assisted_bodyweight' ? Math.min : Math.max;
      const top = hardest(...prev.filter(x=>x.type!=='dropset').map(x=>+x.weight));
      if (weight!==top) return unchanged;
      const ready = j => older[j] && older[j].weight===prev[j].weight && older[j].reps>=hi &&
        prev[j].reps>=hi && !(prev[j].rpe>=10 || older[j].rpe>=10) && !['failure','dropset'].includes(older[j].type);
      const advance = pattern==='Straight' ? prev.length >= (plan?.targetSets||1) && prev.every((_,j)=>ready(j)) : ready(i);
      const next = advance ? stepLoad(weight,type==='assisted_bodyweight'?-1:1,gear,type) : weight;
      if (next!==weight) return {weight:next,reps:lo};
      return {weight,reps:reps<hi ? reps+1 : reps};
    });
  }

  function fillSets(rows, source, type) {
    let index=0, changed=0;
    for (const row of rows) {
      if (row.type==='warmup') continue;
      const from=source[index++];
      if (row.completed || !from || !valid(type,from) || fields.some(k=>row[k]!=null && row[k]!=='')) continue;
      for (const key of fields) row[key]=from[key]??'';
      if (from.type && (!row.type || row.type==='normal')) row.type=from.type;
      changed++;
    }
    return changed;
  }

  const tiers = [[1,'Rookie'],[10,'Fighter'],[25,'Warrior'],[50,'Champion'],[100,'Legend']];
  const tier = level => tiers.filter(([n])=>level>=n).length-1;
  function muscleTotals(workouts, lookup) {
    const totals = new Map();
    for (const w of workouts) for (const ex of w.exercises) {
      const count=working(ex).length;
      if (!count) continue;
      const meta=lookup(ex.exerciseId);
      for (const muscle of new Set([meta.muscle,...(meta.secondary||[])])) {
        const row=totals.get(muscle)||{direct:0,assist:0,total:0,latest:null,items:new Map()};
        const primary=muscle===meta.muscle;
        row[primary?'direct':'assist']+=count;
        const units=primary?count:count*.5;
        row.total+=units;
        if(!row.latest || Date.parse(w.date)>Date.parse(row.latest)) row.latest=w.date;
        row.items.set(meta.name,(row.items.get(meta.name)||0)+units);
        totals.set(muscle,row);
      }
    }
    return totals;
  }

  function band(sets,goal) {
    return !sets ? 0 : sets<goal ? 1 : sets<=goal*1.2 ? 2 : sets<=goal*1.5 ? 3 : 4;
  }

  // A plateau flag means the best working set was identical in four successive appearances.
  function plateaus(workouts,lookup) {
    const log=new Map();
    for (const w of workouts) {
      const seen=new Set();
      for (const ex of w.exercises) {
        const id=ex.exerciseId, type=lookup(id).type;
        if(seen.has(id)||['distance_duration','duration'].includes(type)) continue;
        const sets=working(ex).filter(s=>s.type!=='dropset' && valid(type,s));
        if (!sets.length) continue;
        seen.add(id);
        const sign=type==='assisted_bodyweight'?-1:1;
        const best=sets.sort((a,b)=>sign*(b.weight-a.weight)||b.reps-a.reps)[0];
        if (!log.has(id)) log.set(id,[]);
        if(log.get(id).length<4) log.get(id).push({date:w.date,best});
      }
    }
    return [...log].filter(([,list])=>list.length===4 && list.every(({best})=>
      +best.reps===+list[0].best.reps && +(best.weight||0)===+(list[0].best.weight||0)));
  }

  function monthStats(workouts,month,lookup) {
    const sessions=workouts.filter(w=>{
      const date=new Date(w.date);
      return date.getMonth()===month.getMonth() && date.getFullYear()===month.getFullYear();
    }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    const days=new Set(), exercises=new Map();
    let seconds=0,volume=0,prs=0,sets=0;
    for(const w of sessions){
      days.add(new Date(w.date).getDate());
      seconds+=w.durationSec||0; volume+=w.totalVolume||0; prs+=w.prs?.length||0; sets+=w.totalSets||0;
      for(const id of new Set(w.exercises.map(e=>e.exerciseId))){
        const meta=lookup(id);
        const values=w.exercises.filter(e=>e.exerciseId===id).flatMap(working);
        if(!values.length) continue;
        const row=exercises.get(id)||{count:0,name:meta.name};
        row.count++;
        if(meta.type==='weight_reps'){
          const top=Math.max(...values.map(s=>+s.weight));
          row.first??=top;
          row.gain=top-row.first;
        }
        exercises.set(id,row);
      }
    }
    const rows=[...exercises.values()];
    return {days,seconds,volume,prs,sets,count:sessions.length,
      favorite:rows.sort((a,b)=>b.count-a.count)[0],
      gain:rows.filter(r=>r.gain>0).sort((a,b)=>b.gain-a.gain)[0],
      muscle:[...muscleTotals(sessions,lookup)].sort((a,b)=>b[1].total-a[1].total)[0]?.[0]};
  }

  function exerciseRole(exercise) {
    if (exercise.muscle === 'Cardio' || exercise.type === 'distance_duration') return 'conditioning';
    if (exercise.subMuscle === 'overhead_press') return 'compound';

    const name = exercise.name.toLowerCase();
    if (/\b(fly|flye|raise|curl|extension|pushdown|kickback|pullover|pec deck|butterfly)\b/.test(name)) return 'isolation';
    if (/\b(press|squat|deadlift|row|pulldown|lunge|dip|step[- ]up|pull[- ]?up|chin[- ]?up|push[- ]?up|hip thrust)\b/.test(name)) return 'compound';
    return 'other';
  }

  function exercisePattern(exercise) {
    const name = exercise.name.toLowerCase();
    const { muscle, subMuscle } = exercise;
    if (muscle === 'Chest') {
      if (/\b(fly|flye|pec deck|butterfly)\b/.test(name)) return 'chest-fly';
      if (/\b(press|bench)\b/.test(name) && ['upper_chest', 'mid_chest', 'lower_chest'].includes(subMuscle)) {
        return 'chest-press:' + subMuscle;
      }
    }
    if (subMuscle === 'overhead_press') return 'overhead-press';
    if (subMuscle === 'side_delt' && /\blateral raise\b/.test(name)) return 'lateral-raise';
    if (muscle === 'Triceps' && /\bpushdown\b/.test(name)) return 'pushdown';
    if (muscle === 'Triceps' && /\boverhead\b.*\bextension\b/.test(name)) return 'overhead-extension';
    if (muscle === 'Lats' && /\b(pulldown|pull[- ]?up|chin[- ]?up)\b/.test(name)) return 'vertical-pull';
    const isBackRow = ['Lats', 'Upper Back', 'Lower Back', 'Traps', 'Back'].includes(muscle)
      && /\brow(?:s)?\b/.test(name) && !/upright|rear[- ]delt|high[- ]row/i.test(name);
    if (isBackRow) return 'horizontal-row';
    return 'exercise:' + exercise.id;
  }

  function optimizeRoutine(entries, catalog, { priority = '', locked = [], unavailable = [], equipped = [] } = {}) {
    const byId = new Map(catalog.map(exercise => [exercise.id, exercise]));
    const lockedPositions = new Set(locked);
    const blocked = new Set(unavailable);
    const owned = new Set(equipped);
    const selected = new Set(entries.map(entry => entry.exerciseId));

    const rows = entries.map((entry, index) => ({
      index,
      exercise: byId.get(entry.exerciseId),
      fixed: Boolean(entry.supersetGroup) || lockedPositions.has(index) || !byId.has(entry.exerciseId)
    }));
    const occupiedPatterns = new Set(rows.filter(row => row.exercise).map(row => exercisePattern(row.exercise)));
    const keptPatterns = new Map(rows.filter(row => row.fixed && row.exercise).map(row => [exercisePattern(row.exercise), row.exercise.id]));
    for (const row of rows) {
      if (!row.exercise) continue;
      const { exercise } = row;
      const pattern = exercisePattern(exercise);
      const unavailableHere = blocked.has(exercise.id);
      const overlap = keptPatterns.has(pattern);
      if (overlap) row.overlapId = keptPatterns.get(pattern);
      else keptPatterns.set(pattern, exercise.id);
      if (row.fixed || (!overlap && !unavailableHere)) continue;

      const role = exerciseRole(exercise);
      let bestScore = -Infinity;
      for (const candidate of catalog) {
        if (selected.has(candidate.id) || blocked.has(candidate.id) ||
            candidate.muscle !== exercise.muscle || candidate.type !== exercise.type) continue;
        const candidatePattern = exercisePattern(candidate);
        if (overlap && (candidatePattern.startsWith('exercise:') ||
            occupiedPatterns.has(candidatePattern) ||
            keptPatterns.has(candidatePattern))) continue;

        const score = (owned.has(candidate.id) ? 8 : 0) +
          (candidatePattern === pattern ? 4 : 0) +
          (exerciseRole(candidate) === role ? 2 : 0) +
          (candidate.subMuscle === exercise.subMuscle ? 1 : 0);
        if (score > bestScore) {
          bestScore = score;
          row.replacement = candidate;
        }
      }
      row.issue = unavailableHere ? 'unavailable' : 'overlap';
      if (row.replacement) {
        selected.add(row.replacement.id);
        keptPatterns.set(exercisePattern(row.replacement), row.replacement.id);
      }
    }

    const rank = row => {
      const role = exerciseRole(row.exercise);
      const isPriority = row.exercise.muscle === priority;
      if (role === 'compound') return isPriority ? 0 : 1;
      if (role === 'isolation') return isPriority ? 2 : 3;
      return role === 'conditioning' ? 5 : 4;
    };
    const movable = rows.filter(row => !row.fixed).sort((a, b) => rank(a) - rank(b));
    let next = 0;
    return rows.map(row => row.fixed ? row : movable[next++]).map(row => ({
      index: row.index,
      reason: row.fixed ? 'fixed' : ['priorityCompound', 'compound', 'priorityIsolation', 'isolation', 'other', 'conditioning'][rank(row)],
      issue: row.issue,
      overlapId: row.overlapId,
      replacementId: row.replacement?.id
    }));
  }

  return { optimizeRoutine, tiers, tier, muscleTotals, band, plateaus, monthStats, weekPlan, estimateMinutes, loadPattern, stepLoad, setGoals, fillSets, workoutClock, workoutTime, fields, kg, display, normalize, valid, nextRoutine, working, target, reward };
})();
if (typeof module !== 'undefined') module.exports = GymTraining;
