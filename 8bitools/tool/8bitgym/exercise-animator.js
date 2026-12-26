// Resolve motion, instructions and media independently. Unknown ids never inherit a pose.
window.IRONLOG_ANIMATOR = (() => {
  const records = new Map(window.GYM_LIBRARY.map(d => [d.id, d]));
  const assigned = new Set();
  const catalog = window.IRONLOG_CATALOG;
  // Both keyframes visually reviewed against the named action. This flag
  // describes the illustration, not a biomechanical or clinical certification.
  const verified = new Set([
    'ex-bench','ex-db-bench','ex-incline-bb-bench','ex-incline-db','ex-bb-floor-press',
    'ex-db-floor-press','ex-spoto-press','ex-one-arm-db-bench','ex-db-fly',
    'ex-bb-row','ex-two-arm-db-row','ex-deadlift','ex-bb-shrug','ex-db-shrug',
    'ex-db-shoulder-press','ex-lat-raise','ex-front-raise','ex-bb-upright-row',
    'ex-db-upright-row','ex-bb-curl','ex-db-curl','ex-alt-db-curl','ex-incline-db-curl',
    'ex-close-bench','ex-bench-dip','ex-squat','ex-front-squat','ex-leg-ext',
    'ex-goblet-squat','ex-bw-squat','ex-wall-sit','ex-rdl','ex-db-rdl','ex-leg-curl',
    'ex-hip-thrust','ex-bw-glute-bridge','ex-dead-bug','ex-crunch','ex-pallof-press',
    'ex-kb-swing','ex-farmer-walk'
  ]);
  function getPattern(ex) {
    return Object.hasOwn(window.GYM_MAP,ex?.id) ? window.GYM_MAP[ex.id][0] : null;
  }
  function status(ex) {
    if (!getPattern(ex)) return 'missing';
    return verified.has(ex.id) ? 'verified' : 'approximate';
  }
  function guide(ex) {
    const entry = window.GYM_MAP[ex.id];
    return records.get(entry ? entry[1] : ex.id.startsWith('fdb-') ? ex.id.slice(4) : null);
  }
  for (const ex of catalog.EXERCISES) {
    const id = window.GYM_MAP[ex.id]?.[1];
    if (id) assigned.add(id);
    ex.freeDbId = id || null;
  }
  const muscles = { 'middle back':'Upper Back', 'lower back':'Lower Back', neck:'Traps' };
  const equipment = { 'body only':'Bodyweight', 'e-z curl bar':'EZ Bar', kettlebells:'Kettlebell',
    bands:'Resistance Band', 'medicine ball':'Medicine Ball', 'exercise ball':'Swiss Ball / Ab Wheel', 'foam roll':'Foam Roller' };
  const capitalize = s => s ? s.charAt(0).toUpperCase()+s.slice(1) : 'Other';
  const muscle = m => muscles[m] || capitalize(m);
  if (!catalog.EQUIPMENT_LIST.includes('Foam Roller')) catalog.EQUIPMENT_LIST.push('Foam Roller');
  for (const d of records.values()) {
    if (assigned.has(d.id)) continue;
    const cardio = d.category === 'cardio';
    const timed = d.category === 'stretching' || /\b(hold|isometric|balance|smr)\b/i.test(d.name);
    const equip = equipment[d.equipment] || capitalize(d.equipment);
    const primary = cardio ? 'Cardio' : muscle(d.primaryMuscles[0]);
    const ex = {
      id:'fdb-'+d.id, freeDbId:d.id, name:d.name, muscle:primary, equipment:equip,
      secondary:[...new Set([...d.primaryMuscles.slice(1),...d.secondaryMuscles].map(muscle))].filter(m=>m!==primary),
      type:timed || cardio ? 'duration' : ['Bodyweight','Other','Resistance Band','Foam Roller','Swiss Ball / Ab Wheel'].includes(equip) ? 'reps_only' : 'weight_reps'
    };
    Object.assign(ex,catalog.resolveExerciseTaxonomy(ex));
    catalog.EXERCISES.push(ex);
  }

  const dictionary = {
    squat:'jongkok jongkokan', bench:'bangku', press:'dorong tekan', curl:'tekuk', pushup:'push up pompa',
    pullup:'pull up gelantung', fly:'flyes bukaan', deadlift:'angkat mati', lunge:'langkah tekuk lutut',
    plank:'papan', chin:'dagu', row:'dayung tarik', pulldown:'tarik bawah', raise:'angkat',
    lateral:'samping', front:'depan', reverse:'terbalik balik', seated:'duduk', standing:'berdiri',
    lying:'berbaring tidur', overhead:'atas kepala', leg:'kaki', single:'satu', arm:'lengan', knee:'lutut',
    stretch:'peregangan kelenturan mobilitas mobility', stretching:'peregangan mobilitas mobility',
    plyometrics:'pliometrik conditioning', cardio:'kardio conditioning', jump:'lompat loncat', jumping:'lompat loncat', jumps:'lompat loncat', rope:'tali',
    walking:'jalan', running:'lari', run:'lari', bicycle:'sepeda', bike:'sepeda', climber:'pendaki',
    dumbbell:'db dumbel', barbell:'bb barbel', cable:'kabel', bodyweight:'kalistenik calisthenics berat badan',
    machine:'mesin', band:'karet', crunch:'perut', extension:'ekstensi', hip:'pinggul', donkey:'keledai', jack:'bintang', jacks:'bintang', stairs:'tangga', kick:'tendang', bridge:'jembatan', hanging:'gantung', crunches:'perut', calf:'betis'
  };
  function aliases(ex) {
    const d = guide(ex);
    const keys = [ex.name,ex.equipment,d?.name,d?.category].join(' ').toLowerCase().split(/[^a-z]+/);
    return [d?.name,d?.category,...keys.map(k=>dictionary[k])].filter(Boolean).join(' ');
  }
  return {getPattern,guide,status,aliases};
})();
