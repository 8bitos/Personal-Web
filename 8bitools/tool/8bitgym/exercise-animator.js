// Resolve motion, instructions and media independently. Unknown ids never inherit a pose.
window.IRONLOG_ANIMATOR = (() => {
  const records = new Map(window.GYM_LIBRARY.map(d => [d.id, d]));
  const assigned = new Set();
  const catalog = window.IRONLOG_CATALOG;
  // Both keyframes visually reviewed against the named action. This flag
  // describes the illustration, not a biomechanical or clinical certification.
  const reviewedPatterns = {
    "ex-smith-incline": "smith_incline",
    "ex-cable-rev-curl": "curl_cable",
    "ex-overhead-cable-ext": "rope_overhead",
    "ex-smith-squat": "smith_squat",
    "ex-cable-lat-raise": "cable_lateral",
    "ex-mach-shoulder-press": "machine_ohp",
    "ex-smith-standing-calf": "smith_calf",
    "ex-smith-bench": "smith_bench",
    "ex-cable-oh-bar-ext": "bar_overhead",
    "ex-standing-calf": "machine_calf",
    "ex-mach-crunch": "machine_crunch",
    "ex-decline-crunch": "decline_crunch",
    "ex-mach-hip-thrust": "machine_thrust",
    "fdb-Press_Sit-Up": "press_situp",
    "fdb-Seated_Dumbbell_Press": "ohp_seated",
    "ex-bench": "bench_bb",
    "ex-incline-bb-bench": "incline_bb",
    "ex-decline-bb-bench": "decline_bb",
    "ex-wide-bb-bench": "bench_bb",
    "ex-spoto-press": "spoto",
    "ex-bb-floor-press": "floor_press",
    "ex-db-bench": "bench_db",
    "ex-incline-db": "incline_db",
    "ex-decline-db-bench": "decline_bb",
    "ex-neutral-db-bench": "bench_db",
    "ex-hex-press": "bench_db",
    "ex-db-floor-press": "floor_press",
    "ex-one-arm-db-bench": "single_bench",
    "ex-db-fly": "fly_db",
    "ex-incline-db-fly": "incline_fly_db",
    "ex-around-the-world": "around_world",
    "ex-cable-fly": "cable_fly",
    "ex-low-cable-fly": "low_cable_fly",
    "ex-pec-deck": "pec_deck",
    "ex-chest-press-mach": "chest_press_mach",
    "ex-pushup": "pushup",
    "ex-wide-pushup": "pushup",
    "ex-pullup": "pullup",
    "ex-wide-pullup": "pullup",
    "ex-chinup": "pullup",
    "ex-lat-pulldown": "pulldown",
    "ex-close-lat-pulldown": "pulldown",
    "ex-rev-lat-pulldown": "pulldown",
    "ex-vbar-lat-pulldown": "pulldown",
    "ex-straight-arm-pulldown": "straight_arm_pd",
    "ex-pullover-db": "pullover_db",
    "ex-bb-row": "row_bb",
    "ex-underhand-bb-row": "row_bb",
    "ex-one-arm-db-row": "row_db",
    "ex-two-arm-db-row": "row_db",
    "ex-chest-supported-row": "row_incline",
    "ex-wide-cable-row": "seated_row",
    "ex-face-pull": "face_pull",
    "ex-inverted-row": "inverted_row",
    "ex-deadlift": "deadlift",
    "ex-back-extension": "back_ext",
    "ex-good-morning": "good_morning",
    "ex-bb-shrug": "shrug",
    "ex-db-shrug": "shrug",
    "ex-rack-pull": "rack_pull",
    "ex-ohp": "ohp_bb",
    "ex-db-shoulder-press": "ohp_seated",
    "ex-standing-db-ohp": "ohp_bb",
    "ex-lat-raise": "lateral_raise",
    "ex-front-raise": "front_raise",
    "ex-rear-delt-fly": "rear_delt",
    "ex-upright-row": "upright_row",
    "ex-bb-upright-row": "upright_row",
    "ex-ez-upright-row": "upright_row",
    "ex-db-upright-row": "upright_row",
    "ex-cable-ext-rot": "external_rotation",
    "ex-bb-curl": "curl_bb",
    "ex-wide-bb-curl": "curl_bb",
    "ex-close-bb-curl": "curl_bb",
    "ex-ez-curl": "curl_bb",
    "ex-close-ez-curl": "curl_bb",
    "ex-preacher-curl": "preacher_curl",
    "ex-db-curl": "curl_db",
    "ex-alt-db-curl": "alternate_curl",
    "ex-incline-db-curl": "incline_curl",
    "ex-hammer-curl": "curl_db",
    "ex-conc-curl": "conc_curl",
    "ex-cable-curl": "curl_cable",
    "ex-tricep-bar-push": "tricep_pushdown",
    "ex-tricep-vbar-push": "tricep_pushdown",
    "ex-rev-tricep-push": "tricep_pushdown",
    "ex-skullcrusher": "skullcrusher",
    "ex-bb-skullcrusher": "skullcrusher",
    "ex-db-skullcrusher": "skullcrusher",
    "ex-db-overhead-ext": "tricep_overhead",
    "ex-db-kickback": "tricep_kickback",
    "ex-close-bench": "close_bench",
    "ex-diamond-pushup": "pushup",
    "ex-tricep-dip": "dip",
    "ex-bench-dip": "bench_dip",
    "ex-wrist-curl": "wrist_curl",
    "ex-db-wrist-curl": "wrist_curl",
    "ex-rev-curl": "curl_bb",
    "ex-bb-rev-curl": "curl_bb",
    "ex-db-rev-curl": "curl_db",
    "ex-dead-hang": "dead_hang",
    "ex-squat": "squat_back",
    "ex-front-squat": "squat_front",
    "ex-leg-press": "leg_press",
    "ex-leg-ext": "leg_ext",
    "ex-goblet-squat": "goblet_squat",
    "ex-kb-goblet-squat": "goblet_squat",
    "ex-bulgarian-split": "bulgarian_split",
    "ex-bb-bulgarian-split": "bulgarian_split",
    "ex-bw-split-squat": "lunge",
    "ex-walking-lunge": "walking_lunge",
    "ex-bb-walking-lunge": "walking_lunge",
    "ex-bw-lunge": "lunge",
    "ex-bw-squat": "goblet_squat",
    "ex-wall-sit": "wall_sit",
    "ex-rdl": "rdl",
    "ex-db-rdl": "rdl",
    "ex-leg-curl": "seated_leg_curl",
    "ex-lying-leg-curl": "lying_leg_curl",
    "ex-hip-thrust": "hip_thrust",
    "ex-bb-glute-bridge": "glute_bridge",
    "ex-bw-glute-bridge": "glute_bridge",
    "ex-cable-pull-through": "pull_through",
    "ex-sumo-deadlift": "sumo_deadlift",
    "ex-bb-standing-calf": "calf_standing",
    "ex-db-standing-calf": "calf_standing",
    "ex-seated-calf": "calf_seated",
    "ex-legpress-calf": "legpress_calf",
    "ex-hip-adduction": "hip_adduction",
    "ex-hip-abduction": "hip_abduction",
    "ex-cable-crunch": "cable_crunch",
    "ex-hanging-leg-raise": "hanging_leg_raise",
    "ex-lying-leg-raise": "lying_leg_raise",
    "ex-reverse-crunch": "reverse_crunch",
    "ex-dead-bug": "dead_bug",
    "ex-ab-wheel": "ab_wheel",
    "ex-crunch": "crunch",
    "ex-bicycle-crunch": "bicycle_crunch",
    "ex-plank": "plank",
    "ex-mountain-climber": "mountain_climber",
    "ex-bw-russian-twist": "russian_twist",
    "ex-pallof-press": "pallof",
    "ex-db-side-bend": "side_bend",
    "ex-treadmill": "treadmill",
    "ex-stationary-bike": "bike",
    "ex-rowing-mach": "rowing_mach",
    "ex-stairmaster": "stairmaster",
    "ex-jump-rope": "jump_rope",
    "ex-jumping-jacks": "jumping_jack",
    "ex-high-knees": "high_knees",
    "ex-box-jump": "box_jump",
    "ex-kb-swing": "kb_swing",
    "ex-burpee": "burpee",
    "ex-clean-press": "clean_press",
    "ex-farmer-walk": "farmer_walk",
    "ex-rev-grip-bench": "bench_bb",
    "ex-incline-hammer-curl": "incline_curl",
    "ex-shadow-boxing": "boxing"
  };
  function getPattern(ex) {
    // Legacy custom entries can specify Barbell even though their name specifies dumbbells.
    if (ex?.muscle === 'Chest' && /^close[- ]grip dumbbell chest press$/i.test(ex.name?.trim())) return 'close_db_bench';
    // This machine also exists as a custom exercise in older imports.
    if (ex?.equipment === 'Machine' && /^(ab\s*coaster)(\s*\(machine\))?$/i.test(ex.name?.trim())) return 'ab_coaster';
    // Library entries, including an older import now catalogued as ex-db-shoulder-press.
    if (ex?.id === 'fdb-Seated_Dumbbell_Press') return 'ohp_seated';
    if (ex?.id === 'fdb-Press_Sit-Up') return 'press_situp';
    return Object.hasOwn(window.GYM_MAP,ex?.id) ? window.GYM_MAP[ex.id][0] : null;
  }
  function status(ex) {
    if (!getPattern(ex)) return 'missing';
    return reviewedPatterns[ex.id] === getPattern(ex) ? 'verified' : 'approximate';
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
