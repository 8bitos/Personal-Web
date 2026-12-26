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
  return { fields, kg, display, normalize, valid, nextRoutine, working, target, reward };
})();
if (typeof module !== 'undefined') module.exports = GymTraining;
