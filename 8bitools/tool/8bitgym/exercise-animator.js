window.IRONLOG_ANIMATOR = (() => {
  'use strict';

  // =========================================================================
  // 8BitGym — 2.5D Kinesiology Telemetry Blueprint Engine (60fps 2-Bone IK)
  // Unified renderer for both interactive 60fps Canvas Demo & crisp 46x46 SVG thumbs
  // =========================================================================

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const deg = (r) => (r * 180) / Math.PI;

  // Realistic lifting tempo curve (concentric -> brief peak hold -> controlled eccentric -> brief stretch)
  function evalRepCycle(u) {
    const x = ((u % 1) + 1) % 1;
    if (x < 0.44) {
      return { p: 0.5 - 0.5 * Math.cos(Math.PI * (x / 0.44)), dir: 'concentric' };
    }
    if (x < 0.54) {
      return { p: 1, dir: 'peak' };
    }
    if (x < 0.94) {
      return { p: 0.5 + 0.5 * Math.cos(Math.PI * ((x - 0.54) / 0.40)), dir: 'eccentric' };
    }
    return { p: 0, dir: 'stretch' };
  }

  // Exact 2-bone analytical Inverse Kinematics
  function solveIK(ax, ay, bx, by, l1, l2, bendDir = 1) {
    const dx = bx - ax;
    const dy = by - ay;
    const rawD = Math.hypot(dx, dy) || 0.001;
    const minD = Math.abs(l1 - l2) + 0.5;
    const maxD = l1 + l2 - 0.5;
    const d = clamp(rawD, minD, maxD);
    const baseA = Math.atan2(dy, dx);
    const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const a = baseA + bendDir * Math.acos(cosA);
    return {
      jx: ax + Math.cos(a) * l1,
      jy: ay + Math.sin(a) * l1,
      ex: ax + (dx / rawD) * d,
      ey: ay + (dy / rawD) * d
    };
  }

  function jointAngleDeg(ax, ay, jx, jy, bx, by) {
    const v1x = ax - jx, v1y = ay - jy;
    const v2x = bx - jx, v2y = by - jy;
    const dot = v1x * v2x + v1y * v2y;
    const m = (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1;
    return Math.round(deg(Math.acos(clamp(dot / m, -1, 1))));
  }

  // =========================================================================
  // PATTERN CLASSIFIER FOR ALL 510+ EXERCISES
  // =========================================================================
  const EXERCISE_RIG_MAP = {
    // Explicit high-priority overrides for special patterns
    'ex-bench': 'bench_bb',
    'ex-incline-bb-bench': 'incline_bb',
    'ex-decline-bb-bench': 'decline_bb',
    'ex-bb-floor-press': 'floor_press',
    'ex-db-bench': 'bench_db',
    'ex-incline-db': 'incline_db',
    'ex-decline-db-bench': 'decline_bb',
    'ex-db-floor-press': 'floor_press',
    'ex-db-fly': 'fly_db',
    'ex-incline-db-fly': 'incline_fly_db',
    'ex-decline-db-fly': 'fly_db',
    'ex-cable-fly': 'cable_fly',
    'ex-high-cable-fly': 'cable_fly',
    'ex-low-cable-fly': 'low_cable_fly',
    'ex-pec-deck': 'pec_deck',
    'ex-chest-press-mach': 'chest_press_mach',
    'ex-pushup': 'pushup',
    'ex-chest-dip': 'dip',
    'ex-pullup': 'pullup',
    'ex-scapular-pullup': 'dead_hang',
    'ex-lat-pulldown': 'pulldown',
    'ex-straight-arm-pulldown': 'straight_arm_pd',
    'ex-pullover-db': 'pullover_db',
    'ex-bb-row': 'row_bb',
    'ex-tbar-row': 'tbar_row',
    'ex-one-arm-db-row': 'row_db',
    'ex-chest-supported-row': 'row_incline',
    'ex-seated-cable-row': 'seated_row',
    'ex-face-pull': 'face_pull',
    'ex-inverted-row': 'inverted_row',
    'ex-deadlift': 'deadlift',
    'ex-back-extension': 'back_ext',
    'ex-good-morning': 'good_morning',
    'ex-bb-shrug': 'shrug',
    'ex-rack-pull': 'rack_pull',
    'ex-ohp': 'ohp_bb',
    'ex-db-shoulder-press': 'ohp_seated',
    'ex-lat-raise': 'lateral_raise',
    'ex-front-raise': 'front_raise',
    'ex-rev-pec-deck': 'rear_delt',
    'ex-upright-row': 'upright_row',
    'ex-bb-curl': 'curl_bb',
    'ex-preacher-curl': 'preacher_curl',
    'ex-db-curl': 'curl_db',
    'ex-incline-db-curl': 'incline_curl',
    'ex-conc-curl': 'conc_curl',
    'ex-cable-curl': 'curl_cable',
    'ex-tricep-push': 'tricep_pushdown',
    'ex-overhead-cable-ext': 'tricep_overhead',
    'ex-skullcrusher': 'skullcrusher',
    'ex-db-kickback': 'tricep_kickback',
    'ex-close-bench': 'close_bench',
    'ex-bench-dip': 'bench_dip',
    'ex-wrist-curl': 'wrist_curl',
    'ex-dead-hang': 'dead_hang',
    'ex-squat': 'squat_back',
    'ex-front-squat': 'squat_front',
    'ex-leg-press': 'leg_press',
    'ex-leg-ext': 'leg_ext',
    'ex-goblet-squat': 'goblet_squat',
    'ex-bulgarian-split': 'bulgarian_split',
    'ex-walking-lunge': 'lunge',
    'ex-rdl': 'rdl',
    'ex-leg-curl': 'seated_leg_curl',
    'ex-lying-leg-curl': 'lying_leg_curl',
    'ex-hip-thrust': 'hip_thrust',
    'ex-glute-bridge': 'glute_bridge',
    'ex-cable-kickback': 'kickback',
    'ex-sumo-deadlift': 'sumo_deadlift',
    'ex-standing-calf': 'calf_standing',
    'ex-seated-calf': 'calf_seated',
    'ex-legpress-calf': 'legpress_calf',
    'ex-hip-adduction': 'hip_adduction',
    'ex-hip-abduction': 'hip_abduction',
    'ex-cable-crunch': 'cable_crunch',
    'ex-hanging-leg-raise': 'hanging_leg_raise',
    'ex-lying-leg-raise': 'lying_leg_raise',
    'ex-ab-wheel': 'ab_wheel',
    'ex-crunch': 'crunch',
    'ex-plank': 'plank',
    'ex-russian-twist': 'russian_twist',
    'ex-db-side-bend': 'side_bend',
    'ex-treadmill': 'treadmill',
    'ex-stationary-bike': 'bike',
    'ex-rowing-mach': 'rowing_mach',
    'ex-stairmaster': 'stairmaster',
    'ex-jump-rope': 'jump_rope',
    'ex-kb-swing': 'kb_swing',
    'ex-burpee': 'burpee',
    'ex-clean-press': 'clean_press',
    'ex-farmer-walk': 'farmer_walk',
    'ex-shadow-boxing': 'boxing',
    'ex-heavy-bag': 'boxing',
    'ex-kickboxing-bag': 'boxing',
    'ex-swim-freestyle': 'swimming',
    'ex-swim-breaststroke': 'swimming',
    'ex-mach-hip-ext': 'kickback',
    'ex-glute-45-ext': 'back_ext',
    'ex-iso-leg-ext-hold': 'leg_ext',
    'ex-cable-leg-ext': 'leg_ext',
    'ex-band-leg-ext': 'leg_ext',
    'ex-bird-dog': 'plank',
    'ex-hollow-body-hold': 'lying_leg_raise',
    'ex-trx-body-saw': 'ab_wheel',
    'ex-stir-the-pot': 'plank',
    'ex-bear-plank': 'plank',
    'ex-bear-crawl': 'plank',
    'ex-inchworm': 'pushup',
    'ex-man-maker': 'burpee',
    'ex-turkish-getup': 'clean_press',
    'ex-tire-flip': 'deadlift',
    'ex-sled-pull': 'seated_row',
    'ex-sled-sprint': 'treadmill',
    'ex-trx-atomic-pushup': 'pushup',
    'ex-skierg': 'straight_arm_pd',
    'ex-battle-ropes': 'kb_swing',
    'ex-rot-medball-slam': 'russian_twist',
    'ex-med-ball-slam': 'kb_swing',
    'ex-wall-ball': 'clean_press'
  };

  function getPattern(ex) {
    if (!ex) return 'squat_back';
    if (ex.id && EXERCISE_RIG_MAP[ex.id]) return EXERCISE_RIG_MAP[ex.id];
    const name = String(ex.name || '').toLowerCase();
    const muscle = String(ex.muscle || '').toLowerCase();
    const equip = String(ex.equipment || '').toLowerCase();

    if (/boxing|muay thai|kickbox/.test(name)) return 'boxing';
    if (/swim/.test(name)) return 'swimming';
    if (/bike|cycling/.test(name)) return 'bike';
    if (/rowing/.test(name)) return 'rowing_mach';
    if (/jump rope|double under|jumping jack|skater|tuck jump|broad jump/.test(name)) return 'jump_rope';
    if (/stair|box jump|high knee|ladder|versaclimber|butt kick/.test(name)) return 'stairmaster';
    if (/burpee|devil|man maker/.test(name)) return 'burpee';
    if (muscle === 'cardio' || /treadmill|run|walk|sprint|elliptical|arc trainer|sled/.test(name)) return 'treadmill';
    if (/clean|snatch|thruster|wall ball|turkish/.test(name)) return 'clean_press';
    if (/farmer|carry|suit/.test(name)) return 'farmer_walk';
    if (/russian twist|woodchop|pallof|rotation/.test(name)) return 'russian_twist';
    if (/side bend/.test(name)) return 'side_bend';
    if (/plank|mountain climber|bird dog|bear crawl|stir the pot/.test(name)) return 'plank';
    if (/hang/.test(name) && !/leg|knee|wiper|oblique/.test(name)) return 'dead_hang';
    if (/ab wheel|rollout|body saw|fallout/.test(name)) return 'ab_wheel';
    if (/lying.*leg raise|reverse crunch|dragon flag|v-up|dead bug|flutter|scissor|wiper|hollow|toe touch/.test(name)) return 'lying_leg_raise';
    if (/leg raise|knee raise|toes to bar|l-sit/.test(name)) return 'hanging_leg_raise';
    if (/cable crunch|mach.*crunch/.test(name)) return 'cable_crunch';
    if (muscle === 'abdominals' || /crunch|sit-up|situp|heel touch/.test(name)) return 'crunch';
    if (/adduct/.test(name) || muscle === 'adductors') return 'hip_adduction';
    if (/abduct|clamshell/.test(name) || muscle === 'abductors') return 'hip_abduction';
    if (/hip thrust/.test(name)) return 'hip_thrust';
    if (/glute bridge|frog pump/.test(name)) return 'glute_bridge';
    if (/tricep.*kickback/.test(name) || (muscle === 'triceps' && /kickback/.test(name))) return 'tricep_kickback';
    if (/kickback|donkey kick|hip ext/.test(name)) return 'kickback';
    if (/lying.*curl|nordic|slider.*curl|trx.*ham/.test(name)) return 'lying_leg_curl';
    if (/leg curl|ham.*curl/.test(name)) return 'seated_leg_curl';
    if (/leg ext/.test(name)) return 'leg_ext';
    if (/leg press.*calf/.test(name)) return 'legpress_calf';
    if (/seated.*calf/.test(name)) return 'calf_seated';
    if (/calf|tibialis/.test(name)) return 'calf_standing';
    if (/leg press/.test(name)) return 'leg_press';
    if (/bulgarian/.test(name)) return 'bulgarian_split';
    if (/lunge|split squat|step up|step-up/.test(name)) return 'lunge';
    if (/goblet|pistol|air squat|jump squat|wall sit/.test(name)) return 'goblet_squat';
    if (/front squat|zercher|hack squat|pendulum|sissy|v-squat/.test(name)) return 'squat_front';
    if (/sumo/.test(name)) return 'sumo_deadlift';
    if (/squat/.test(name)) return 'squat_back';
    if (/good morning/.test(name)) return 'good_morning';
    if (/back ext|hyper|superman|ghr|roman chair/.test(name)) return 'back_ext';
    if (/rack pull|block pull/.test(name)) return 'rack_pull';
    if (/romanian|rdl|stiff-leg/.test(name)) return 'rdl';
    if (/deadlift|tire flip/.test(name)) return 'deadlift';
    if (/shrug|y-raise/.test(name)) return 'shrug';
    if (/floor press/.test(name)) return 'floor_press';
    if (/close-grip.*bench|jm press/.test(name)) return 'close_bench';
    if (/incline.*fly/.test(name)) return 'incline_fly_db';
    if (/incline.*press/.test(name)) return equip === 'dumbbell' ? 'incline_db' : 'incline_bb';
    if (/decline.*press/.test(name)) return 'decline_bb';
    if (/pec deck/.test(name)) return 'pec_deck';
    if (/low.*cable.*fly/.test(name)) return 'low_cable_fly';
    if (/cable.*fly|crossover/.test(name)) return 'cable_fly';
    if (/fly/.test(name) && muscle === 'chest') return 'fly_db';
    if (/chest press|svend|plate pinch|chest pass|landmine chest/.test(name)) return 'chest_press_mach';
    if (/push up|push-up|inchworm/.test(name)) return 'pushup';
    if (/bench press|hex press|larsen/.test(name)) return equip === 'dumbbell' ? 'bench_db' : 'bench_bb';
    if (/bench dip/.test(name)) return 'bench_dip';
    if (/dip/.test(name)) return 'dip';
    if (/pull up|pull-up|chin up/.test(name)) return 'pullup';
    if (/pullover/.test(name)) return 'pullover_db';
    if (/straight-arm|skierg/.test(name)) return 'straight_arm_pd';
    if (/pulldown/.test(name)) return 'pulldown';
    if (/face pull|pull-apart/.test(name)) return 'face_pull';
    if (/t-bar|landmine row/.test(name)) return 'tbar_row';
    if (/chest-supported|incline.*row|seal row|batwing/.test(name)) return 'row_incline';
    if (/seated.*row|cable row|machine row|low row|high row|kayak/.test(name)) return 'seated_row';
    if (/inverted row|trx.*row/.test(name)) return 'inverted_row';
    if (/row/.test(name)) return equip === 'dumbbell' ? 'row_db' : 'row_bb';
    if (/skullcrusher|tate press|lying.*tricep/.test(name)) return 'skullcrusher';
    if (/overhead.*ext|french press|katana|trx.*tricep|bodyweight.*tricep/.test(name)) return 'tricep_overhead';
    if (/pushdown|tricep/.test(name) || muscle === 'triceps') return 'tricep_pushdown';
    if (/wrist|finger|pronation/.test(name) || muscle === 'forearms') return 'wrist_curl';
    if (/concentration/.test(name)) return 'conc_curl';
    if (/incline.*curl|seated.*curl/.test(name)) return 'incline_curl';
    if (/preacher|spider/.test(name)) return 'preacher_curl';
    if (/curl/.test(name) || muscle === 'biceps') return equip === 'cable' ? 'curl_cable' : equip === 'dumbbell' ? 'curl_db' : 'curl_bb';
    if (/rear delt|reverse.*fly|reverse pec|external.*rot|t-fly/.test(name)) return 'rear_delt';
    if (/front raise/.test(name)) return 'front_raise';
    if (/lateral raise|lu raise/.test(name)) return 'lateral_raise';
    if (/upright row/.test(name)) return 'upright_row';
    if (/overhead|shoulder press|military|arnold|viking|bradford|z press|handstand|pike/.test(name) || muscle === 'shoulders') return equip === 'dumbbell' ? 'ohp_seated' : 'ohp_bb';
    if (/kettlebell swing|slam|battle rope/.test(name)) return 'kb_swing';
    return 'squat_back';
  }

  // =========================================================================
  // UNIFIED 2-BONE IK BIOMECHANICAL POSE ENGINE (280x280 space, floor y=236)
  // =========================================================================
  // Every rig returns standardized anatomy + equipment primitives + muscle highlight + angleCheck + trackPoint + tension
  function computeRig(pattern, p, exMeta) {
    const floorY = 236;
    const eq = String((exMeta && exMeta.equipment) || '').toLowerCase();
    const isDB = eq === 'dumbbell' || eq === 'kettlebell' || /_db$/.test(pattern);
    const isCable = eq === 'cable' || /cable|pulldown|pushdown|face_pull|seated_row|straight_arm/.test(pattern);

    // Helper: make simple standard side-view standing/hinged/seated pose
    // 1. HORIZONTAL PRESSES: bench_bb, close_bench, bench_db, floor_press, incline_bb, incline_db, decline_bb
    if (['bench_bb', 'close_bench', 'bench_db', 'floor_press', 'incline_bb', 'incline_db', 'decline_bb'].includes(pattern)) {
      const isFloor = pattern === 'floor_press';
      const isInc = pattern === 'incline_bb' || pattern === 'incline_db';
      const isDec = pattern === 'decline_bb';
      if (isFloor) {
        const head = { x: 64, y: 218 }, neck = { x: 82, y: 222 }, shoulder = { x: 100, y: 222 };
        const hip = { x: 168, y: 222 }, knee = { x: 196, y: 194 }, ankle = { x: 218, y: 228 }, foot = { x: 234, y: 232 };
        const hx = lerp(112, 102, p), hy = lerp(192, 149, p);
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 37, 37, 1);
        return {
          view: 'side', floorY, eqType: 'floor_press', isDB,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'chest', a: shoulder, b: { x: 130, y: 216 } }],
          tension: 0.3 + 0.7 * (1 - Math.abs(p - 0.18)),
          phases: ['Dorong', 'Turun']
        };
      }
      if (isInc) {
        const head = { x: 78, y: 104 }, neck = { x: 91, y: 117 }, shoulder = { x: 103, y: 127 };
        const hip = { x: 158, y: 170 }, knee = { x: 198, y: 176 }, ankle = { x: 198, y: 226 }, foot = { x: 218, y: 230 };
        const hx = lerp(124, 114, p), hy = lerp(116, 56, p);
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 36, 36, 1);
        return {
          view: 'side', floorY, eqType: 'incline_bench', isDB,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'chest', a: shoulder, b: { x: 125, y: 139 } }],
          tension: 0.32 + 0.68 * (1 - Math.abs(p - 0.16)),
          phases: ['Dorong', 'Turun']
        };
      }
      if (isDec) {
        const head = { x: 76, y: 174 }, neck = { x: 92, y: 170 }, shoulder = { x: 108, y: 165 };
        const hip = { x: 172, y: 146 }, knee = { x: 204, y: 158 }, ankle = { x: 200, y: 196 }, foot = { x: 214, y: 198 };
        const hx = lerp(124, 116, p), hy = lerp(146, 92, p);
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 36, 36, 1);
        return {
          view: 'side', floorY, eqType: 'decline_bench', isDB,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'chest', a: shoulder, b: { x: 136, y: 156 } }],
          tension: 0.32 + 0.68 * (1 - Math.abs(p - 0.16)),
          phases: ['Dorong', 'Turun']
        };
      }
      // Flat bench
      const head = { x: 75, y: 149 }, neck = { x: 92, y: 154 }, shoulder = { x: 109, y: 155 };
      const hip = { x: 175, y: 159 }, knee = { x: 205, y: 174 }, ankle = { x: 203, y: 226 }, foot = { x: 221, y: 230 };
      const hx = lerp(124, 111, p), hy = lerp(137, 83, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 37, 37, 1);
      return {
        view: 'side', floorY, eqType: 'flat_bench', isDB: isDB && pattern !== 'close_bench',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: pattern === 'close_bench'
          ? [{ type: 'seg', a: shoulder, b: { x: arm.jx, y: arm.jy }, w: 8 }, { type: 'chest', a: shoulder, b: { x: 134, y: 151 } }]
          : [{ type: 'chest', a: shoulder, b: { x: 136, y: 151 } }],
        tension: 0.34 + 0.66 * (1 - Math.abs(p - 0.15)),
        phases: ['Dorong', 'Turun']
      };
    }

    // 2. SEATED CHEST PRESS MACHINE
    if (pattern === 'chest_press_mach') {
      const hip = { x: 102, y: 162 }, shoulder = { x: 96, y: 104 }, neck = { x: 98, y: 94 }, head = { x: 102, y: 80 };
      const knee = { x: 148, y: 164 }, ankle = { x: 148, y: 226 }, foot = { x: 168, y: 230 };
      const hx = lerp(122, 166, p), hy = 104;
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 36, 36, 1);
      return {
        view: 'side', floorY, eqType: 'chest_mach', p,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'chest', a: shoulder, b: { x: 112, y: 112 } }],
        tension: 0.3 + 0.7 * p,
        phases: ['Dorong', 'Kembali']
      };
    }

    // 3. BILATERAL FRONT VIEW: fly_db, incline_fly_db, cable_fly, low_cable_fly, pec_deck, lateral_raise, hip_adduction, hip_abduction, jump_rope
    if (['fly_db', 'incline_fly_db', 'cable_fly', 'low_cable_fly', 'pec_deck', 'lateral_raise', 'hip_adduction', 'hip_abduction', 'jump_rope'].includes(pattern)) {
      if (pattern === 'fly_db' || pattern === 'incline_fly_db' || pattern === 'pec_deck' || pattern === 'cable_fly' || pattern === 'low_cable_fly') {
        const isCableF = pattern === 'cable_fly' || pattern === 'low_cable_fly';
        const isLow = pattern === 'low_cable_fly';
        const shL = { x: 114, y: 98 }, shR = { x: 166, y: 98 };
        const aL = lerp(isLow ? 2.15 : 2.85, 1.15, p);
        const aR = lerp(isLow ? 0.99 : 0.29, 1.99, p);
        const hL = { x: shL.x + Math.cos(aL) * 62, y: shL.y + Math.sin(aL) * (isLow ? 40 : 24) - (isLow ? p * 34 : 0) };
        const hR = { x: shR.x + Math.cos(aR) * 62, y: shR.y + Math.sin(aR) * (isLow ? 40 : 24) - (isLow ? p * 34 : 0) };
        const ikL = solveIK(shL.x, shL.y, hL.x, hL.y, 34, 34, -1);
        const ikR = solveIK(shR.x, shR.y, hR.x, hR.y, 34, 34, 1);
        return {
          view: 'front', floorY, eqType: isCableF ? (isLow ? 'cable_dual_low' : 'cable_dual_high') : (pattern === 'pec_deck' ? 'pec_deck' : 'bench_front'),
          head: { x: 140, y: 68 }, shL, shR, hipL: { x: 122, y: 158 }, hipR: { x: 158, y: 158 },
          kneeL: { x: 118, y: 194 }, kneeR: { x: 162, y: 194 }, ankL: { x: 116, y: 228 }, ankR: { x: 164, y: 228 },
          elbL: { x: ikL.jx, y: ikL.jy }, elbR: { x: ikR.jx, y: ikR.jy },
          handL: { x: ikL.ex, y: ikL.ey }, handR: { x: ikR.ex, y: ikR.ey },
          trackPoint: { x: ikR.ex, y: ikR.ey },
          angleCheck: { a: shR, j: { x: ikR.jx, y: ikR.jy }, b: { x: ikR.ex, y: ikR.ey } },
          muscles: [{ type: 'chest_front', x: 140, y: 108, rx: 24, ry: 12 }],
          tension: 0.25 + 0.75 * p,
          phases: ['Squeeze', 'Buka']
        };
      }
      if (pattern === 'lateral_raise') {
        const shL = { x: 114, y: 94 }, shR = { x: 166, y: 94 };
        const ang = lerp(1.42, 0.04, p);
        const hL = { x: shL.x - Math.cos(ang) * 64, y: shL.y + Math.sin(ang) * 64 };
        const hR = { x: shR.x + Math.cos(ang) * 64, y: shR.y + Math.sin(ang) * 64 };
        const ikL = solveIK(shL.x, shL.y, hL.x, hL.y, 34, 33, 1);
        const ikR = solveIK(shR.x, shR.y, hR.x, hR.y, 34, 33, -1);
        return {
          view: 'front', floorY, eqType: 'dumbbells_front',
          head: { x: 140, y: 66 }, shL, shR, hipL: { x: 124, y: 150 }, hipR: { x: 156, y: 150 },
          kneeL: { x: 122, y: 190 }, kneeR: { x: 158, y: 190 }, ankL: { x: 120, y: 228 }, ankR: { x: 160, y: 228 },
          elbL: { x: ikL.jx, y: ikL.jy }, elbR: { x: ikR.jx, y: ikR.jy },
          handL: { x: ikL.ex, y: ikL.ey }, handR: { x: ikR.ex, y: ikR.ey },
          trackPoint: { x: ikR.ex, y: ikR.ey },
          angleCheck: { a: { x: 166, y: 150 }, j: shR, b: { x: ikR.jx, y: ikR.jy } },
          muscles: [{ type: 'circle', x: shL.x - 4, y: shL.y, r: 9 }, { type: 'circle', x: shR.x + 4, y: shR.y, r: 9 }],
          tension: 0.22 + 0.78 * p,
          phases: ['Angkat', 'Turun']
        };
      }
      if (pattern === 'hip_adduction' || pattern === 'hip_abduction') {
        const isAdd = pattern === 'hip_adduction';
        const spread = isAdd ? lerp(50, 12, p) : lerp(14, 52, p);
        return {
          view: 'front', floorY, eqType: 'hip_mach',
          head: { x: 140, y: 74 }, shL: { x: 118, y: 102 }, shR: { x: 162, y: 102 },
          hipL: { x: 124, y: 156 }, hipR: { x: 156, y: 156 },
          elbL: { x: 108, y: 132 }, elbR: { x: 172, y: 132 },
          handL: { x: 106, y: 158 }, handR: { x: 174, y: 158 },
          kneeL: { x: 140 - spread, y: 186 }, kneeR: { x: 140 + spread, y: 186 },
          ankL: { x: 140 - spread * 0.9, y: 226 }, ankR: { x: 140 + spread * 0.9, y: 226 },
          trackPoint: { x: 140 + spread, y: 186 },
          angleCheck: { a: { x: 140, y: 156 }, j: { x: 156, y: 156 }, b: { x: 140 + spread, y: 186 } },
          muscles: [{ type: 'seg', a: { x: 124, y: 156 }, b: { x: 140 - spread, y: 186 }, w: 8 }, { type: 'seg', a: { x: 156, y: 156 }, b: { x: 140 + spread, y: 186 }, w: 8 }],
          tension: 0.25 + 0.75 * p,
          phases: [isAdd ? 'Rapatkan' : 'Buka', isAdd ? 'Buka' : 'Rapatkan']
        };
      }
      // jump_rope
      const hop = Math.sin(p * Math.PI) * 16;
      const ropeY = lerp(234, 34, p);
      return {
        view: 'front', floorY, eqType: 'jump_rope', ropeY,
        head: { x: 140, y: 66 - hop }, shL: { x: 118, y: 94 - hop }, shR: { x: 162, y: 94 - hop },
        hipL: { x: 126, y: 148 - hop }, hipR: { x: 154, y: 148 - hop },
        elbL: { x: 102, y: 126 - hop }, elbR: { x: 178, y: 126 - hop },
        handL: { x: 92, y: 140 - hop }, handR: { x: 188, y: 140 - hop },
        kneeL: { x: 124, y: 186 - hop * 0.85 }, kneeR: { x: 156, y: 186 - hop * 0.85 },
        ankL: { x: 124, y: 226 - hop }, ankR: { x: 156, y: 226 - hop },
        trackPoint: { x: 188, y: 140 - hop },
        muscles: [{ type: 'seg', a: { x: 124, y: 186 - hop * 0.85 }, b: { x: 124, y: 226 - hop }, w: 7 }, { type: 'seg', a: { x: 156, y: 186 - hop * 0.85 }, b: { x: 156, y: 226 - hop }, w: 7 }],
        tension: 0.35 + 0.65 * Math.sin(p * Math.PI),
        phases: ['Lompat', 'Mendarat']
      };
    }

    // 4. PUSH UP
    if (pattern === 'pushup') {
      const ankle = { x: 214, y: 226 }, foot = { x: 220, y: 232 };
      const hand = { x: 90, y: 230 };
      const ang = lerp(0.14, 0.42, p); // rad up from floor at toe
      const hip = { x: ankle.x - Math.cos(ang) * 76, y: ankle.y - Math.sin(ang) * 76 };
      const shoulder = { x: hip.x - Math.cos(ang) * 56, y: hip.y - Math.sin(ang) * 56 };
      const neck = { x: shoulder.x - Math.cos(ang) * 9, y: shoulder.y - Math.sin(ang) * 9 };
      const head = { x: neck.x - Math.cos(ang) * 14, y: neck.y - Math.sin(ang) * 14 };
      const knee = { x: lerp(ankle.x, hip.x, 0.5), y: lerp(ankle.y, hip.y, 0.5) };
      const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 35, 34, -1);
      return {
        view: 'side', floorY, eqType: 'floor',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'chest', a: shoulder, b: { x: shoulder.x + 22, y: shoulder.y + 10 } }],
        tension: 0.3 + 0.7 * (1 - p),
        phases: ['Dorong', 'Turun']
      };
    }

    // 5. DIP & BENCH DIP
    if (pattern === 'dip' || pattern === 'bench_dip') {
      const isBench = pattern === 'bench_dip';
      if (isBench) {
        const hand = { x: 102, y: 164 };
        const dy = lerp(26, 0, p);
        const shoulder = { x: 118, y: 122 + dy }, neck = { x: 120, y: 112 + dy }, head = { x: 122, y: 98 + dy };
        const hip = { x: 136, y: 174 + dy }, knee = { x: 178, y: 196 }, ankle = { x: 214, y: 228 }, foot = { x: 222, y: 220 };
        const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 33, 32, 1);
        return {
          view: 'side', floorY, eqType: 'bench_dip',
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: shoulder,
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'seg', a: shoulder, b: { x: arm.jx, y: arm.jy }, w: 8 }],
          tension: 0.3 + 0.7 * (1 - p),
          phases: ['Dorong', 'Turun']
        };
      }
      const hand = { x: 136, y: 130 };
      const dy = lerp(34, 0, p);
      const shoulder = { x: 142, y: 78 + dy }, neck = { x: 146, y: 68 + dy }, head = { x: 150, y: 55 + dy };
      const hip = { x: 130, y: 134 + dy }, knee = { x: 134, y: 180 + dy }, ankle = { x: 118, y: 212 + dy }, foot = { x: 112, y: 216 + dy };
      const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 34, 34, 1);
      return {
        view: 'side', floorY, eqType: 'dip_bars',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'chest', a: shoulder, b: { x: shoulder.x + 6, y: shoulder.y + 22 } }, { type: 'seg', a: shoulder, b: { x: arm.jx, y: arm.jy }, w: 7 }],
        tension: 0.3 + 0.7 * (1 - p),
        phases: ['Dorong', 'Turun']
      };
    }

    // 6. PULL UP & DEAD HANG
    if (pattern === 'pullup' || pattern === 'dead_hang') {
      const hand = { x: 140, y: 36 };
      const lift = pattern === 'dead_hang' ? lerp(0, 7, p) : lerp(0, 44, p);
      const shoulder = { x: 138, y: 100 - lift }, neck = { x: 140, y: 90 - lift }, head = { x: 142, y: 76 - lift };
      const hip = { x: 136, y: 156 - lift }, knee = { x: 142, y: 198 - lift }, ankle = { x: 132, y: 224 - lift * 0.7 }, foot = { x: 144, y: 228 - lift * 0.7 };
      const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 35, 34, -1);
      return {
        view: 'side', floorY, eqType: 'pullup_bar',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'lat', a: { x: shoulder.x - 4, y: shoulder.y + 8 }, b: { x: hip.x - 4, y: hip.y - 10 } }],
        tension: 0.3 + 0.7 * p,
        phases: ['Tarik', 'Turun']
      };
    }

    // 7. LAT PULLDOWN
    if (pattern === 'pulldown') {
      const hip = { x: 112, y: 162 }, knee = { x: 152, y: 164 }, ankle = { x: 150, y: 226 }, foot = { x: 170, y: 230 };
      const torsoA = lerp(0.08, -0.22, p);
      const shoulder = { x: hip.x + Math.sin(torsoA) * 58, y: hip.y - Math.cos(torsoA) * 58 };
      const neck = { x: shoulder.x + Math.sin(torsoA * 0.7) * 8, y: shoulder.y - Math.cos(torsoA * 0.7) * 8 };
      const head = { x: neck.x + Math.sin(torsoA * 0.5) * 14, y: neck.y - Math.cos(torsoA * 0.5) * 14 };
      const pulley = { x: 142, y: 28 };
      const hx = lerp(138, 126, p), hy = lerp(45, 110, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 35, 34, 1);
      return {
        view: 'side', floorY, eqType: 'pulldown', p, pulley,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'lat', a: { x: shoulder.x - 5, y: shoulder.y + 8 }, b: { x: hip.x - 4, y: hip.y - 12 } }],
        tension: 0.25 + 0.75 * p,
        phases: ['Tarik', 'Lepas']
      };
    }

    // 8. STRAIGHT-ARM PULLDOWN & PULLOVER
    if (pattern === 'straight_arm_pd' || pattern === 'pullover_db') {
      if (pattern === 'pullover_db') {
        const head = { x: 86, y: 149 }, neck = { x: 100, y: 154 }, shoulder = { x: 114, y: 156 };
        const hip = { x: 176, y: 159 }, knee = { x: 204, y: 174 }, ankle = { x: 202, y: 226 }, foot = { x: 220, y: 230 };
        const a = lerp(-2.75, -1.42, p);
        const hx = shoulder.x + Math.cos(a) * 66, hy = shoulder.y + Math.sin(a) * 66;
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 35, 34, -1);
        return {
          view: 'side', floorY, eqType: 'flat_bench', isDB: true,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: hip, j: shoulder, b: { x: arm.jx, y: arm.jy } },
          muscles: [{ type: 'lat', a: shoulder, b: { x: 148, y: 158 } }],
          tension: 0.28 + 0.72 * p,
          phases: ['Tarik', 'Regang']
        };
      }
      const ankle = { x: 116, y: 226 }, foot = { x: 136, y: 230 }, knee = { x: 122, y: 178 }, hip = { x: 108, y: 132 };
      const shoulder = { x: 132, y: 80 }, neck = { x: 138, y: 72 }, head = { x: 145, y: 60 };
      const pulley = { x: 204, y: 36 };
      const a = lerp(-0.35, 1.32, p);
      const hx = shoulder.x + Math.cos(a) * 64, hy = shoulder.y + Math.sin(a) * 64;
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 34, 33, 1);
      return {
        view: 'side', floorY, eqType: 'cable_high_right', p, pulley,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: hip, j: shoulder, b: { x: arm.jx, y: arm.jy } },
        muscles: [{ type: 'lat', a: { x: shoulder.x - 6, y: shoulder.y + 8 }, b: { x: hip.x - 2, y: hip.y - 8 } }],
        tension: 0.25 + 0.75 * p,
        phases: ['Tekan', 'Kembali']
      };
    }

    // 9. ROWS: row_bb, tbar_row, row_db, row_incline, seated_row, face_pull, inverted_row
    if (['row_bb', 'tbar_row', 'row_db', 'row_incline', 'seated_row', 'face_pull', 'inverted_row'].includes(pattern)) {
      if (pattern === 'seated_row' || pattern === 'face_pull') {
        const isFace = pattern === 'face_pull';
        const hip = { x: 102, y: isFace ? 132 : 178 }, knee = { x: isFace ? 112 : 148, y: isFace ? 180 : 186 };
        const ankle = { x: isFace ? 110 : 188, y: isFace ? 226 : 194 }, foot = { x: isFace ? 130 : 196, y: isFace ? 230 : 180 };
        const torsoA = lerp(0.12, -0.10, p);
        const shoulder = { x: hip.x + Math.sin(torsoA) * 56, y: hip.y - Math.cos(torsoA) * 56 };
        const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: shoulder.x + 5, y: shoulder.y - 22 };
        const pulley = { x: 212, y: isFace ? 76 : 158 };
        const hx = lerp(170, isFace ? 124 : 114, p), hy = isFace ? lerp(78, 66, p) : lerp(156, 152, p);
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 35, 34, 1);
        return {
          view: 'side', floorY, eqType: isFace ? 'cable_high_right' : 'seated_row', p, pulley,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'lat', a: { x: shoulder.x - 4, y: shoulder.y + 6 }, b: { x: hip.x - 2, y: hip.y - 16 } }],
          tension: 0.25 + 0.75 * p,
          phases: ['Tarik', 'Lepas']
        };
      }
      if (pattern === 'inverted_row') {
        const hand = { x: 118, y: 136 }, ankle = { x: 212, y: 228 }, foot = { x: 218, y: 216 };
        const ang = lerp(0.24, 0.56, p);
        const hip = { x: ankle.x - Math.cos(ang) * 74, y: ankle.y - Math.sin(ang) * 74 };
        const shoulder = { x: hip.x - Math.cos(ang) * 54, y: hip.y - Math.sin(ang) * 54 };
        const knee = { x: lerp(ankle.x, hip.x, 0.5), y: lerp(ankle.y, hip.y, 0.5) };
        const neck = { x: shoulder.x - 9, y: shoulder.y - 4 }, head = { x: shoulder.x - 20, y: shoulder.y - 10 };
        const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 34, 34, 1);
        return {
          view: 'side', floorY, eqType: 'low_bar',
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: shoulder,
          angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
          muscles: [{ type: 'lat', a: shoulder, b: hip }],
          tension: 0.28 + 0.72 * p,
          phases: ['Tarik', 'Turun']
        };
      }
      // Bent-over / DB / T-Bar / Incline Row
      const ankle = { x: 114, y: 226 }, foot = { x: 134, y: 230 }, knee = { x: 124, y: 178 }, hip = { x: 102, y: 134 };
      const shoulder = { x: 152, y: 98 }, neck = { x: 162, y: 92 }, head = { x: 174, y: 84 };
      const hx = lerp(156, 134, p), hy = lerp(162, 122, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 35, 34, -1);
      return {
        view: 'side', floorY, eqType: pattern === 'row_incline' ? 'incline_row' : (pattern === 'row_db' ? 'row_db' : 'barbell_free'),
        isDB: pattern === 'row_db' || pattern === 'row_incline' || isDB,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'lat', a: { x: shoulder.x - 10, y: shoulder.y + 4 }, b: { x: hip.x + 8, y: hip.y - 4 } }],
        tension: 0.25 + 0.75 * p,
        phases: ['Tarik', 'Turun']
      };
    }

    // 10. HINGES: deadlift, sumo_deadlift, rdl, rack_pull, good_morning
    if (['deadlift', 'sumo_deadlift', 'rdl', 'rack_pull', 'good_morning'].includes(pattern)) {
      const d = 1 - p; // p=0 bottom hinge, p=1 lockout standing
      const isRdl = pattern === 'rdl' || pattern === 'good_morning';
      const ankle = { x: 134, y: 226 }, foot = { x: 154, y: 230 };
      const shinA = lerp(0.05, isRdl ? 0.14 : 0.34, d);
      const thighA = lerp(-0.08, isRdl ? -0.58 : -1.04, d);
      const torsoA = lerp(0.05, isRdl ? 1.30 : 1.08, d);
      const knee = { x: ankle.x + Math.sin(shinA) * 51, y: ankle.y - Math.cos(shinA) * 51 };
      const hip = { x: knee.x + Math.sin(thighA) * 53, y: knee.y - Math.cos(thighA) * 53 };
      const shoulder = { x: hip.x + Math.sin(torsoA) * 60, y: hip.y - Math.cos(torsoA) * 60 };
      const neck = { x: shoulder.x + Math.sin(torsoA * 0.85) * 9, y: shoulder.y - Math.cos(torsoA * 0.85) * 9 };
      const head = { x: neck.x + Math.sin(torsoA * 0.72) * 14, y: neck.y - Math.cos(torsoA * 0.72) * 14 };
      const hand = pattern === 'good_morning'
        ? { x: shoulder.x - 4, y: shoulder.y - 4 }
        : { x: shoulder.x + 2, y: Math.min(212, shoulder.y + 66) };
      const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 35, 34, 1);
      return {
        view: 'side', floorY, eqType: pattern === 'good_morning' ? 'squat_rack' : 'barbell_free', isDB,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        bar: pattern === 'good_morning' ? hand : { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: hip, b: knee },
        muscles: [
          { type: 'seg', a: hip, b: knee, w: 10 },
          { type: 'lat', a: { x: lerp(shoulder.x, hip.x, 0.45), y: lerp(shoulder.y, hip.y, 0.45) }, b: hip }
        ],
        tension: 0.28 + 0.72 * d,
        phases: ['Angkat', 'Turun']
      };
    }

    // 11. BACK EXTENSION (45° Roman Chair)
    if (pattern === 'back_ext') {
      const ankle = { x: 84, y: 214 }, foot = { x: 74, y: 222 }, knee = { x: 104, y: 176 }, hip = { x: 126, y: 140 };
      const torsoA = lerp(2.15, 0.92, p); // rad from vertical up
      const shoulder = { x: hip.x + Math.sin(torsoA) * 58, y: hip.y - Math.cos(torsoA) * 58 };
      const neck = { x: shoulder.x + Math.sin(torsoA) * 9, y: shoulder.y - Math.cos(torsoA) * 9 };
      const head = { x: neck.x + Math.sin(torsoA) * 14, y: neck.y - Math.cos(torsoA) * 14 };
      const hand = { x: shoulder.x + Math.cos(torsoA) * 16, y: shoulder.y + Math.sin(torsoA) * 16 };
      const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 28, 28, 1);
      return {
        view: 'side', floorY, eqType: 'roman_chair',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: hip, b: knee },
        muscles: [{ type: 'lat', a: { x: lerp(shoulder.x, hip.x, 0.35), y: lerp(shoulder.y, hip.y, 0.35) }, b: hip }],
        tension: 0.25 + 0.75 * p,
        phases: ['Angkat', 'Turun']
      };
    }

    // 12. SHRUG
    if (pattern === 'shrug') {
      const lift = lerp(0, 11, p);
      const ankle = { x: 136, y: 226 }, foot = { x: 156, y: 230 }, knee = { x: 138, y: 176 }, hip = { x: 134, y: 128 };
      const shoulder = { x: 136, y: 74 - lift }, neck = { x: 136, y: 65 - lift * 0.4 }, head = { x: 138, y: 50 };
      const elbow = { x: 138, y: 108 - lift }, hand = { x: 140, y: 142 - lift };
      return {
        view: 'side', floorY, eqType: 'barbell_free', isDB,
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: shoulder,
        angleCheck: { a: neck, j: shoulder, b: elbow },
        muscles: [{ type: 'circle', x: shoulder.x - 2, y: shoulder.y - 4, r: 10 }],
        tension: 0.25 + 0.75 * p,
        phases: ['Angkat Bahu', 'Turun']
      };
    }

    // 13. SHOULDERS: ohp_bb, ohp_seated, front_raise, rear_delt, upright_row
    if (['ohp_bb', 'ohp_seated', 'front_raise', 'rear_delt', 'upright_row'].includes(pattern)) {
      if (pattern === 'rear_delt') {
        const ankle = { x: 116, y: 226 }, foot = { x: 136, y: 230 }, knee = { x: 124, y: 178 }, hip = { x: 104, y: 136 };
        const shoulder = { x: 154, y: 104 }, neck = { x: 164, y: 100 }, head = { x: 176, y: 94 };
        const a = lerp(1.55, 0.15, p);
        const hx = shoulder.x + Math.cos(a) * 60, hy = shoulder.y + Math.sin(a) * 60;
        const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 32, 31, -1);
        return {
          view: 'side', floorY, eqType: 'barbell_free', isDB: true,
          head, neck, shoulder, hip, knee, ankle, foot,
          elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
          trackPoint: { x: arm.ex, y: arm.ey },
          angleCheck: { a: hip, j: shoulder, b: { x: arm.jx, y: arm.jy } },
          muscles: [{ type: 'circle', x: shoulder.x - 4, y: shoulder.y - 2, r: 9 }],
          tension: 0.25 + 0.75 * p,
          phases: ['Buka', 'Turun']
        };
      }
      const isSeated = pattern === 'ohp_seated';
      const ankle = { x: isSeated ? 156 : 134, y: 226 }, foot = { x: isSeated ? 176 : 154, y: 230 };
      const knee = { x: isSeated ? 158 : 138, y: isSeated ? 168 : 176 };
      const hip = { x: isSeated ? 114 : 132, y: isSeated ? 166 : 128 };
      const shoulder = { x: isSeated ? 112 : 134, y: isSeated ? 108 : 74 };
      const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: shoulder.x + 5, y: shoulder.y - 22 };
      let hx, hy, bend = 1;
      if (pattern === 'front_raise') {
        const a = lerp(1.48, -0.05, p);
        hx = shoulder.x + Math.cos(a) * 62; hy = shoulder.y + Math.sin(a) * 62;
      } else if (pattern === 'upright_row') {
        hx = shoulder.x + 12; hy = lerp(shoulder.y + 62, shoulder.y + 6, p); bend = -1;
      } else {
        hx = shoulder.x + lerp(10, 4, p); hy = lerp(shoulder.y - 6, shoulder.y - 64, p);
      }
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 34, 33, bend);
      return {
        view: 'side', floorY, eqType: isSeated ? 'seated_bench' : 'barbell_free', isDB: isSeated || pattern === 'front_raise' || isDB,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'circle', x: shoulder.x, y: shoulder.y, r: 10 }],
        tension: 0.25 + 0.75 * p,
        phases: ['Angkat', 'Turun']
      };
    }

    // 14. BICEPS & FOREARMS: curl_bb, curl_db, curl_cable, incline_curl, preacher_curl, conc_curl, wrist_curl
    if (['curl_bb', 'curl_db', 'curl_cable', 'incline_curl', 'preacher_curl', 'conc_curl', 'wrist_curl'].includes(pattern)) {
      const isPreach = pattern === 'preacher_curl';
      const isInc = pattern === 'incline_curl';
      const isConc = pattern === 'conc_curl' || pattern === 'wrist_curl';
      const isSeated = isPreach || isInc || isConc;
      const hip = { x: isInc ? 124 : 112, y: isSeated ? 166 : 128 };
      const knee = { x: isSeated ? 156 : 136, y: isSeated ? 168 : 176 };
      const ankle = { x: isSeated ? 154 : 134, y: 226 }, foot = { x: isSeated ? 174 : 154, y: 230 };
      const shoulder = isInc ? { x: 96, y: 118 } : isPreach ? { x: 122, y: 108 } : { x: hip.x + 2, y: hip.y - 54 };
      const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: shoulder.x + 5, y: shoulder.y - 22 };
      const elbow = isPreach ? { x: 144, y: 132 } : isConc ? { x: 146, y: 158 } : { x: shoulder.x + (isInc ? -4 : 4), y: shoulder.y + 34 };
      const a = pattern === 'wrist_curl'
        ? lerp(0.35, -0.45, p)
        : isPreach ? lerp(0.55, -1.25, p) : lerp(1.38, -1.05, p);
      const hand = { x: elbow.x + Math.cos(a) * 34, y: elbow.y + Math.sin(a) * 34 };
      return {
        view: 'side', floorY,
        eqType: isPreach ? 'preacher' : isInc ? 'incline_bench' : pattern === 'curl_cable' ? 'cable_low_right' : isSeated ? 'seated_bench' : 'barbell_free',
        p, pulley: { x: 212, y: 216 }, isDB: pattern !== 'curl_bb' && pattern !== 'curl_cable',
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: hand,
        angleCheck: { a: shoulder, j: elbow, b: hand },
        muscles: pattern === 'wrist_curl'
          ? [{ type: 'seg', a: elbow, b: hand, w: 7 }]
          : [{ type: 'seg', a: shoulder, b: elbow, w: 9 }],
        tension: 0.22 + 0.78 * p,
        phases: ['Curl', 'Turun']
      };
    }

    // 15. TRICEPS: tricep_pushdown, tricep_overhead, skullcrusher, tricep_kickback
    if (['tricep_pushdown', 'tricep_overhead', 'skullcrusher', 'tricep_kickback'].includes(pattern)) {
      if (pattern === 'skullcrusher') {
        const head = { x: 76, y: 149 }, neck = { x: 92, y: 154 }, shoulder = { x: 109, y: 155 };
        const hip = { x: 175, y: 159 }, knee = { x: 205, y: 174 }, ankle = { x: 203, y: 226 }, foot = { x: 221, y: 230 };
        const elbow = { x: 102, y: 118 };
        const a = lerp(-2.75, -1.48, p);
        const hand = { x: elbow.x + Math.cos(a) * 35, y: elbow.y + Math.sin(a) * 35 };
        return {
          view: 'side', floorY, eqType: 'flat_bench', isDB,
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: hand,
          angleCheck: { a: shoulder, j: elbow, b: hand },
          muscles: [{ type: 'seg', a: shoulder, b: elbow, w: 9 }],
          tension: 0.25 + 0.75 * p,
          phases: ['Ekstensi', 'Tekuk']
        };
      }
      if (pattern === 'tricep_kickback') {
        const ankle = { x: 114, y: 226 }, foot = { x: 134, y: 230 }, knee = { x: 124, y: 178 }, hip = { x: 104, y: 136 };
        const shoulder = { x: 154, y: 104 }, neck = { x: 164, y: 100 }, head = { x: 176, y: 94 };
        const elbow = { x: 128, y: 110 };
        const a = lerp(1.65, 3.05, p);
        const hand = { x: elbow.x + Math.cos(a) * 34, y: elbow.y + Math.sin(a) * 34 };
        return {
          view: 'side', floorY, eqType: 'barbell_free', isDB: true,
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: hand,
          angleCheck: { a: shoulder, j: elbow, b: hand },
          muscles: [{ type: 'seg', a: shoulder, b: elbow, w: 9 }],
          tension: 0.22 + 0.78 * p,
          phases: ['Luruskan', 'Tekuk']
        };
      }
      const isOH = pattern === 'tricep_overhead';
      const ankle = { x: 124, y: 226 }, foot = { x: 144, y: 230 }, knee = { x: 128, y: 178 }, hip = { x: 122, y: 130 };
      const shoulder = { x: 128, y: 76 }, neck = { x: 130, y: 66 }, head = { x: 134, y: 54 };
      const elbow = isOH ? { x: 130, y: 42 } : { x: 136, y: 110 };
      const a = isOH ? lerp(2.75, -1.45, p) : lerp(-0.55, 1.38, p);
      const hand = { x: elbow.x + Math.cos(a) * 34, y: elbow.y + Math.sin(a) * 34 };
      return {
        view: 'side', floorY, eqType: isOH ? (isCable ? 'cable_low_left' : 'barbell_free') : 'cable_high_right',
        p, pulley: isOH ? { x: 64, y: 212 } : { x: 204, y: 36 }, isDB: isOH && !isCable,
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: hand,
        angleCheck: { a: shoulder, j: elbow, b: hand },
        muscles: [{ type: 'seg', a: shoulder, b: elbow, w: 9 }],
        tension: 0.22 + 0.78 * p,
        phases: ['Dorong', 'Tekuk']
      };
    }

    // 16. SQUATS: squat_back, squat_front, goblet_squat
    if (['squat_back', 'squat_front', 'goblet_squat'].includes(pattern)) {
      const d = 1 - p;
      const ankle = { x: 136, y: 226 }, foot = { x: 156, y: 230 };
      const shinA = lerp(0.08, 0.46, d);
      const thighA = lerp(-0.10, -1.44, d);
      const torsoA = lerp(0.06, pattern === 'squat_back' ? 0.56 : 0.34, d);
      const knee = { x: ankle.x + Math.sin(shinA) * 51, y: ankle.y - Math.cos(shinA) * 51 };
      const hip = { x: knee.x + Math.sin(thighA) * 53, y: knee.y - Math.cos(thighA) * 53 };
      const shoulder = { x: hip.x + Math.sin(torsoA) * 61, y: hip.y - Math.cos(torsoA) * 61 };
      const neck = { x: shoulder.x + Math.sin(torsoA * 0.7) * 9, y: shoulder.y - Math.cos(torsoA * 0.7) * 9 };
      const head = { x: neck.x + Math.sin(torsoA * 0.45) * 14, y: neck.y - Math.cos(torsoA * 0.45) * 14 };
      const bar = pattern === 'squat_back'
        ? { x: shoulder.x - 5, y: shoulder.y - 4 }
        : pattern === 'squat_front'
          ? { x: shoulder.x + 10, y: shoulder.y - 2 }
          : { x: shoulder.x + 22, y: shoulder.y + 18 };
      const arm = solveIK(shoulder.x, shoulder.y + 4, bar.x, bar.y, 28, 28, 1);
      return {
        view: 'side', floorY, eqType: pattern === 'goblet_squat' ? 'goblet' : 'squat_rack', isDB: pattern === 'goblet_squat',
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey }, bar,
        trackPoint: bar,
        angleCheck: { a: hip, j: knee, b: ankle },
        muscles: [{ type: 'quad', a: hip, b: knee }, { type: 'circle', x: hip.x - 6, y: hip.y + 2, r: 10 }],
        tension: 0.3 + 0.7 * d,
        phases: ['Naik', 'Turun']
      };
    }

    // 17. LEG PRESS & LEG PRESS CALF
    if (pattern === 'leg_press' || pattern === 'legpress_calf') {
      const hip = { x: 96, y: 184 }, shoulder = { x: 64, y: 138 }, neck = { x: 58, y: 130 }, head = { x: 50, y: 118 };
      const elbow = { x: 76, y: 170 }, hand = { x: 98, y: 176 };
      const ext = pattern === 'legpress_calf' ? lerp(0.84, 1.0, p) : p;
      const ankle = { x: lerp(136, 178, ext), y: lerp(144, 102, ext) };
      const foot = { x: ankle.x + 12, y: ankle.y - 12 };
      const leg = solveIK(hip.x, hip.y, ankle.x, ankle.y, 52, 50, 1);
      return {
        view: 'side', floorY, eqType: 'leg_press', ankle,
        head, neck, shoulder, hip, knee: { x: leg.jx, y: leg.jy }, ankle, foot, elbow, hand,
        trackPoint: ankle,
        angleCheck: { a: hip, j: { x: leg.jx, y: leg.jy }, b: ankle },
        muscles: pattern === 'legpress_calf'
          ? [{ type: 'seg', a: { x: leg.jx, y: leg.jy }, b: ankle, w: 9 }]
          : [{ type: 'quad', a: hip, b: { x: leg.jx, y: leg.jy } }],
        tension: 0.28 + 0.72 * (1 - ext * 0.5),
        phases: ['Dorong', 'Turun']
      };
    }

    // 18. LUNGE & BULGARIAN SPLIT SQUAT
    if (pattern === 'lunge' || pattern === 'bulgarian_split') {
      const d = 1 - p;
      const isBulg = pattern === 'bulgarian_split';
      const ankle = { x: 168, y: 226 }, foot = { x: 188, y: 230 };
      const hip = { x: 128, y: lerp(128, 168, d) };
      const knee = solveIK(hip.x, hip.y, ankle.x, ankle.y, 50, 50, -1);
      const shoulder = { x: hip.x + lerp(4, 10, d), y: hip.y - 58 };
      const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: shoulder.x + 4, y: shoulder.y - 22 };
      const farAnkle = isBulg ? { x: 76, y: 180 } : { x: 84, y: 226 };
      const farLeg = solveIK(hip.x, hip.y, farAnkle.x, farAnkle.y, 50, 50, -1);
      const elbow = { x: shoulder.x + 2, y: shoulder.y + 32 }, hand = { x: shoulder.x + 4, y: shoulder.y + 62 };
      return {
        view: 'side', floorY, eqType: isBulg ? 'rear_box' : 'barbell_free', isDB: true,
        head, neck, shoulder, hip, knee: { x: knee.jx, y: knee.jy }, ankle, foot,
        farKnee: { x: farLeg.jx, y: farLeg.jy }, farAnkle,
        elbow, hand,
        trackPoint: hip,
        angleCheck: { a: hip, j: { x: knee.jx, y: knee.jy }, b: ankle },
        muscles: [{ type: 'quad', a: hip, b: { x: knee.jx, y: knee.jy } }],
        tension: 0.28 + 0.72 * d,
        phases: ['Naik', 'Turun']
      };
    }

    // 19. LEG EXTENSION & SEATED/LYING LEG CURL
    if (pattern === 'leg_ext' || pattern === 'seated_leg_curl' || pattern === 'lying_leg_curl') {
      if (pattern === 'lying_leg_curl') {
        const head = { x: 72, y: 146 }, neck = { x: 88, y: 152 }, shoulder = { x: 102, y: 156 };
        const hip = { x: 150, y: 158 }, knee = { x: 196, y: 162 };
        const shinRad = lerp(0.05, -1.65, p);
        const ankle = { x: knee.x + Math.cos(shinRad) * 50, y: knee.y + Math.sin(shinRad) * 50 };
        const foot = { x: ankle.x + 8, y: ankle.y + 10 };
        const elbow = { x: 96, y: 174 }, hand = { x: 82, y: 184 };
        return {
          view: 'side', floorY, eqType: 'lying_curl_mach', p, pivot: knee, shinRad,
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: ankle,
          angleCheck: { a: hip, j: knee, b: ankle },
          muscles: [{ type: 'seg', a: hip, b: knee, w: 10 }],
          tension: 0.22 + 0.78 * p,
          phases: ['Curl', 'Luruskan']
        };
      }
      const isExt = pattern === 'leg_ext';
      const hip = { x: 105, y: 158 }, shoulder = { x: 91, y: 100 }, neck = { x: 94, y: 90 }, head = { x: 99, y: 76 };
      const knee = { x: 156, y: 160 }, pivot = { x: 156, y: 162 };
      const shinRad = isExt ? lerp(1.52, 0.12, p) : lerp(0.14, 1.56, p);
      const ankle = { x: knee.x + Math.cos(shinRad) * 54, y: knee.y + Math.sin(shinRad) * 54 };
      const foot = { x: ankle.x + Math.cos(shinRad - 1.35) * 16, y: ankle.y + Math.sin(shinRad - 1.35) * 16 };
      const hand = { x: 118, y: 166 }, arm = solveIK(shoulder.x, shoulder.y + 4, hand.x, hand.y, 35, 34, 1);
      return {
        view: 'side', floorY, eqType: isExt ? 'leg_ext' : 'seated_curl', p, pivot, shinRad,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: ankle,
        angleCheck: { a: hip, j: knee, b: ankle },
        muscles: isExt ? [{ type: 'quad', a: hip, b: knee }] : [{ type: 'seg', a: hip, b: knee, w: 10 }],
        tension: 0.22 + 0.78 * p,
        phases: [isExt ? 'Angkat' : 'Tarik', isExt ? 'Turun' : 'Luruskan']
      };
    }

    // 20. HIP THRUST & GLUTE BRIDGE
    if (pattern === 'hip_thrust' || pattern === 'glute_bridge') {
      const isThrust = pattern === 'hip_thrust';
      const shoulder = { x: 96, y: isThrust ? 158 : 220 }, neck = { x: 84, y: shoulder.y - 6 }, head = { x: 72, y: shoulder.y - 14 };
      const ankle = { x: 204, y: 226 }, foot = { x: 222, y: 230 };
      const hipY = isThrust ? lerp(206, 158, p) : lerp(224, 182, p);
      const hip = { x: 152, y: hipY };
      const knee = { x: 198, y: lerp(180, 166, p) };
      const elbow = { x: 116, y: shoulder.y + 12 }, hand = { x: hip.x - 4, y: hip.y - 4 };
      return {
        view: 'side', floorY, eqType: isThrust ? 'hip_thrust' : 'floor', bar: hand,
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: hip,
        angleCheck: { a: shoulder, j: hip, b: knee },
        muscles: [{ type: 'circle', x: hip.x - 2, y: hip.y + 4, r: 12 }],
        tension: 0.22 + 0.78 * p,
        phases: ['Dorong Pinggul', 'Turun']
      };
    }

    // 21. GLUTE KICKBACK / HIP EXTENSION
    if (pattern === 'kickback') {
      const ankle = { x: 146, y: 226 }, foot = { x: 164, y: 230 }, knee = { x: 148, y: 178 }, hip = { x: 144, y: 132 };
      const shoulder = { x: 176, y: 92 }, neck = { x: 184, y: 84 }, head = { x: 194, y: 74 };
      const hand = { x: 206, y: 108 }, elbow = { x: 192, y: 102 };
      const kA = lerp(1.55, 2.55, p);
      const farKnee = { x: hip.x + Math.cos(kA) * 48, y: hip.y + Math.sin(kA) * 48 };
      const farAnkle = { x: farKnee.x + Math.cos(kA) * 46, y: farKnee.y + Math.sin(kA) * 46 };
      return {
        view: 'side', floorY, eqType: 'cable_low_right', p, pulley: { x: 212, y: 216 },
        head, neck, shoulder, hip, knee, ankle, foot, farKnee, farAnkle, elbow, hand,
        trackPoint: farAnkle,
        angleCheck: { a: shoulder, j: hip, b: farKnee },
        muscles: [{ type: 'circle', x: hip.x - 6, y: hip.y + 2, r: 11 }],
        tension: 0.22 + 0.78 * p,
        phases: ['Tendang Belakang', 'Kembali']
      };
    }

    // 22. CALVES: calf_standing, calf_seated
    if (pattern === 'calf_standing' || pattern === 'calf_seated') {
      const isSeated = pattern === 'calf_seated';
      const lift = lerp(0, 14, p);
      if (isSeated) {
        const hip = { x: 108, y: 160 }, shoulder = { x: 106, y: 102 }, neck = { x: 108, y: 92 }, head = { x: 110, y: 78 };
        const knee = { x: 158, y: 160 - lift }, ankle = { x: 158, y: 216 - lift }, foot = { x: 176, y: 222 };
        const elbow = { x: 118, y: 136 }, hand = { x: 152, y: 150 - lift };
        return {
          view: 'side', floorY, eqType: 'calf_step',
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: ankle,
          angleCheck: { a: knee, j: ankle, b: foot },
          muscles: [{ type: 'seg', a: knee, b: ankle, w: 9 }],
          tension: 0.25 + 0.75 * p,
          phases: ['Jinjit', 'Turun']
        };
      }
      const ankle = { x: 136, y: 216 - lift }, foot = { x: 154, y: 222 };
      const knee = { x: 138, y: 168 - lift }, hip = { x: 134, y: 120 - lift };
      const shoulder = { x: 136, y: 66 - lift }, neck = { x: 136, y: 56 - lift }, head = { x: 138, y: 42 - lift };
      const elbow = { x: 142, y: 98 - lift }, hand = { x: 142, y: 130 - lift };
      return {
        view: 'side', floorY, eqType: 'calf_step',
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: ankle,
        angleCheck: { a: knee, j: ankle, b: foot },
        muscles: [{ type: 'seg', a: knee, b: ankle, w: 9 }],
        tension: 0.25 + 0.75 * p,
        phases: ['Jinjit', 'Turun']
      };
    }

    // 23. CORE: crunch, cable_crunch, hanging_leg_raise, lying_leg_raise, plank, ab_wheel, russian_twist, side_bend
    if (['crunch', 'cable_crunch', 'hanging_leg_raise', 'lying_leg_raise', 'plank', 'ab_wheel', 'russian_twist', 'side_bend'].includes(pattern)) {
      if (pattern === 'cable_crunch') {
        const ankle = { x: 96, y: 228 }, foot = { x: 84, y: 228 }, knee = { x: 134, y: 228 }, hip = { x: 120, y: 174 };
        const tA = lerp(0.28, 1.48, p);
        const shoulder = { x: hip.x + Math.sin(tA) * 56, y: hip.y - Math.cos(tA) * 56 };
        const neck = { x: shoulder.x + Math.sin(tA) * 8, y: shoulder.y - Math.cos(tA) * 8 };
        const head = { x: neck.x + Math.sin(tA) * 12, y: neck.y - Math.cos(tA) * 12 };
        const hand = { x: head.x + 6, y: head.y + 8 }, elbow = { x: shoulder.x + 16, y: shoulder.y + 18 };
        return {
          view: 'side', floorY, eqType: 'cable_high_right', p, pulley: { x: 196, y: 36 },
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: shoulder,
          angleCheck: { a: shoulder, j: hip, b: knee },
          muscles: [{ type: 'lat', a: shoulder, b: hip }],
          tension: 0.22 + 0.78 * p,
          phases: ['Crunch', 'Kembali']
        };
      }
      if (pattern === 'hanging_leg_raise') {
        const hand = { x: 134, y: 34 }, elbow = { x: 134, y: 64 }, shoulder = { x: 134, y: 94 };
        const neck = { x: 136, y: 84 }, head = { x: 138, y: 70 }, hip = { x: 132, y: 148 };
        const legA = lerp(1.52, -0.08, p);
        const knee = { x: hip.x + Math.cos(legA) * 48, y: hip.y + Math.sin(legA) * 48 };
        const ankle = { x: knee.x + Math.cos(legA) * 44, y: knee.y + Math.sin(legA) * 44 };
        const foot = { x: ankle.x + 10, y: ankle.y - 4 };
        return {
          view: 'side', floorY, eqType: 'pullup_bar',
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: ankle,
          angleCheck: { a: shoulder, j: hip, b: knee },
          muscles: [{ type: 'lat', a: { x: 136, y: 112 }, b: { x: 136, y: 148 } }],
          tension: 0.24 + 0.76 * p,
          phases: ['Angkat Kaki', 'Turun']
        };
      }
      if (pattern === 'lying_leg_raise') {
        const head = { x: 66, y: 218 }, neck = { x: 82, y: 222 }, shoulder = { x: 98, y: 222 }, hip = { x: 152, y: 222 };
        const elbow = { x: 114, y: 226 }, hand = { x: 142, y: 228 };
        const legA = lerp(-0.10, -1.48, p);
        const knee = { x: hip.x + Math.cos(legA) * 46, y: hip.y + Math.sin(legA) * 46 };
        const ankle = { x: knee.x + Math.cos(legA) * 44, y: knee.y + Math.sin(legA) * 44 };
        const foot = { x: ankle.x + 8, y: ankle.y - 10 };
        return {
          view: 'side', floorY, eqType: 'floor',
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: ankle,
          angleCheck: { a: shoulder, j: hip, b: knee },
          muscles: [{ type: 'lat', a: { x: 122, y: 218 }, b: hip }],
          tension: 0.24 + 0.76 * p,
          phases: ['Angkat Kaki', 'Turun']
        };
      }
      if (pattern === 'plank' || pattern === 'ab_wheel') {
        const isWheel = pattern === 'ab_wheel';
        if (isWheel) {
          const ankle = { x: 204, y: 226 }, foot = { x: 212, y: 230 }, knee = { x: 184, y: 228 };
          const hip = { x: lerp(176, 134, p), y: lerp(174, 206, p) };
          const shoulder = { x: lerp(138, 86, p), y: lerp(142, 200, p) };
          const neck = { x: shoulder.x - 9, y: shoulder.y - 4 }, head = { x: shoulder.x - 20, y: shoulder.y - 10 };
          const hand = { x: lerp(128, 52, p), y: 226 };
          const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 35, 34, -1);
          return {
            view: 'side', floorY, eqType: 'ab_wheel',
            head, neck, shoulder, hip, knee, ankle, foot,
            elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
            trackPoint: hand,
            angleCheck: { a: hip, j: shoulder, b: { x: arm.jx, y: arm.jy } },
            muscles: [{ type: 'lat', a: shoulder, b: hip }],
            tension: 0.28 + 0.72 * p,
            phases: ['Rollout', 'Tarik']
          };
        }
        const breath = Math.sin(p * Math.PI) * 3;
        const ankle = { x: 216, y: 226 }, foot = { x: 222, y: 232 };
        const knee = { x: 176, y: 206 - breath }, hip = { x: 142, y: 188 - breath };
        const shoulder = { x: 92, y: 184 - breath }, neck = { x: 80, y: 180 - breath }, head = { x: 66, y: 176 - breath };
        const elbow = { x: 94, y: 228 }, hand = { x: 66, y: 228 };
        return {
          view: 'side', floorY, eqType: 'floor',
          head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
          trackPoint: hip,
          angleCheck: { a: shoulder, j: hip, b: ankle },
          muscles: [{ type: 'lat', a: shoulder, b: hip }],
          tension: 0.62 + 0.25 * Math.sin(p * Math.PI),
          phases: ['Tahan Core', 'Stabil']
        };
      }
      if (pattern === 'russian_twist' || pattern === 'side_bend') {
        const isTwist = pattern === 'russian_twist';
        if (isTwist) {
          const hip = { x: 134, y: 222 }, shoulder = { x: 102, y: 174 }, neck = { x: 96, y: 164 }, head = { x: 90, y: 150 };
          const knee = { x: 176, y: 192 }, ankle = { x: 212, y: 212 }, foot = { x: 222, y: 202 };
          const hx = lerp(124, 158, p), hy = lerp(188, 174, p);
          const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 32, 30, 1);
          return {
            view: 'side', floorY, eqType: 'floor', isDB: true,
            head, neck, shoulder, hip, knee, ankle, foot,
            elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
            trackPoint: { x: arm.ex, y: arm.ey },
            angleCheck: { a: shoulder, j: hip, b: knee },
            muscles: [{ type: 'lat', a: shoulder, b: hip }],
            tension: 0.35 + 0.65 * Math.abs(p - 0.5) * 2,
            phases: ['Putar Kanan', 'Putar Kiri']
          };
        }
        // side_bend (front view)
        const tilt = lerp(-0.34, 0.34, p);
        const hipC = { x: 140, y: 148 };
        const shC = { x: hipC.x + Math.sin(tilt) * 56, y: hipC.y - Math.cos(tilt) * 56 };
        const shL = { x: shC.x - 22 * Math.cos(tilt), y: shC.y - 22 * Math.sin(tilt) };
        const shR = { x: shC.x + 22 * Math.cos(tilt), y: shC.y + 22 * Math.sin(tilt) };
        return {
          view: 'front', floorY, eqType: 'dumbbells_front',
          head: { x: shC.x + Math.sin(tilt) * 22, y: shC.y - Math.cos(tilt) * 22 },
          shL, shR, hipL: { x: 124, y: 148 }, hipR: { x: 156, y: 148 },
          kneeL: { x: 122, y: 190 }, kneeR: { x: 158, y: 190 }, ankL: { x: 120, y: 228 }, ankR: { x: 160, y: 228 },
          elbL: { x: shL.x - 4, y: shL.y + 30 }, elbR: { x: shR.x + 4, y: shR.y + 30 },
          handL: { x: shL.x - 4, y: shL.y + 62 }, handR: { x: shR.x + 4, y: shR.y + 62 },
          trackPoint: { x: shR.x + 4, y: shR.y + 62 },
          muscles: [{ type: 'seg', a: shR, b: { x: 156, y: 148 }, w: 8 }],
          tension: 0.25 + 0.75 * Math.abs(p - 0.5) * 2,
          phases: ['Tekuk Samping', 'Kembali']
        };
      }
      // crunch
      const hip = { x: 144, y: 222 }, knee = { x: 184, y: 182 }, ankle = { x: 214, y: 226 }, foot = { x: 230, y: 230 };
      const tA = lerp(0.08, 0.85, p);
      const shoulder = { x: hip.x - Math.cos(tA) * 54, y: hip.y - Math.sin(tA) * 54 };
      const neck = { x: shoulder.x - Math.cos(tA) * 9, y: shoulder.y - Math.sin(tA) * 9 };
      const head = { x: neck.x - Math.cos(tA) * 14, y: neck.y - Math.sin(tA) * 14 };
      const hand = { x: head.x + 8, y: head.y - 4 }, elbow = { x: shoulder.x + 12, y: shoulder.y - 20 };
      return {
        view: 'side', floorY, eqType: 'floor',
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: hip, b: knee },
        muscles: [{ type: 'lat', a: { x: lerp(shoulder.x, hip.x, 0.3), y: lerp(shoulder.y, hip.y, 0.3) - 4 }, b: hip }],
        tension: 0.22 + 0.78 * p,
        phases: ['Crunch', 'Turun']
      };
    }

    // 24. CARDIO & CONDITIONING: treadmill, stairmaster, bike, rowing_mach, kb_swing, burpee, clean_press, farmer_walk, boxing, swimming
    if (pattern === 'bike') {
      const hip = { x: 112, y: 142 }, shoulder = { x: 138, y: 92 }, neck = { x: 144, y: 84 }, head = { x: 152, y: 72 };
      const hand = { x: 176, y: 102 }, arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 32, 30, 1);
      const pedalC = { x: 140, y: 196 };
      const a1 = p * Math.PI * 2;
      const ankle = { x: pedalC.x + Math.cos(a1) * 18, y: pedalC.y + Math.sin(a1) * 18 };
      const farAnkle = { x: pedalC.x - Math.cos(a1) * 18, y: pedalC.y - Math.sin(a1) * 18 };
      const leg1 = solveIK(hip.x, hip.y, ankle.x, ankle.y, 44, 42, -1);
      const leg2 = solveIK(hip.x, hip.y, farAnkle.x, farAnkle.y, 44, 42, -1);
      return {
        view: 'side', floorY, eqType: 'bike', pedalC,
        head, neck, shoulder, hip,
        knee: { x: leg1.jx, y: leg1.jy }, ankle, foot: { x: ankle.x + 14, y: ankle.y + 4 },
        farKnee: { x: leg2.jx, y: leg2.jy }, farAnkle,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: ankle,
        angleCheck: { a: hip, j: { x: leg1.jx, y: leg1.jy }, b: ankle },
        muscles: [{ type: 'quad', a: hip, b: { x: leg1.jx, y: leg1.jy } }],
        tension: 0.45 + 0.45 * (0.5 + 0.5 * Math.sin(a1)),
        phases: ['Kayuh', 'Ritme']
      };
    }

    if (pattern === 'rowing_mach') {
      const slide = lerp(150, 96, p);
      const hip = { x: slide, y: 190 };
      const tA = lerp(0.32, -0.32, p);
      const shoulder = { x: hip.x + Math.sin(tA) * 54, y: hip.y - Math.cos(tA) * 54 };
      const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: shoulder.x + 4, y: shoulder.y - 22 };
      const ankle = { x: 186, y: 204 }, foot = { x: 196, y: 192 };
      const leg = solveIK(hip.x, hip.y, ankle.x, ankle.y, 48, 46, -1);
      const hx = lerp(184, shoulder.x + 16, p), hy = lerp(164, shoulder.y + 30, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 34, 32, 1);
      return {
        view: 'side', floorY, eqType: 'rower', pulley: { x: 212, y: 164 },
        head, neck, shoulder, hip, knee: { x: leg.jx, y: leg.jy }, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'lat', a: shoulder, b: hip }, { type: 'quad', a: hip, b: { x: leg.jx, y: leg.jy } }],
        tension: 0.25 + 0.75 * p,
        phases: ['Drive', 'Recovery']
      };
    }

    if (pattern === 'kb_swing') {
      const d = 1 - p;
      const ankle = { x: 132, y: 226 }, foot = { x: 152, y: 230 };
      const shinA = lerp(0.06, 0.22, d), thighA = lerp(-0.08, -0.74, d), torsoA = lerp(0.05, 0.96, d);
      const knee = { x: ankle.x + Math.sin(shinA) * 50, y: ankle.y - Math.cos(shinA) * 50 };
      const hip = { x: knee.x + Math.sin(thighA) * 52, y: knee.y - Math.cos(thighA) * 52 };
      const shoulder = { x: hip.x + Math.sin(torsoA) * 58, y: hip.y - Math.cos(torsoA) * 58 };
      const neck = { x: shoulder.x + 4, y: shoulder.y - 8 }, head = { x: neck.x + 6, y: neck.y - 13 };
      const armA = lerp(2.05, -0.08, p);
      const hand = { x: shoulder.x + Math.cos(armA) * 62, y: shoulder.y + Math.sin(armA) * 62 };
      const elbow = { x: lerp(shoulder.x, hand.x, 0.5), y: lerp(shoulder.y, hand.y, 0.5) };
      return {
        view: 'side', floorY, eqType: 'kettlebell',
        head, neck, shoulder, hip, knee, ankle, foot, elbow, hand,
        trackPoint: hand,
        angleCheck: { a: shoulder, j: hip, b: knee },
        muscles: [{ type: 'circle', x: hip.x - 5, y: hip.y + 2, r: 11 }, { type: 'seg', a: hip, b: knee, w: 9 }],
        tension: 0.25 + 0.75 * p,
        phases: ['Ayun', 'Hinge']
      };
    }

    if (pattern === 'clean_press') {
      const d = 1 - p;
      const ankle = { x: 136, y: 226 }, foot = { x: 156, y: 230 };
      const shinA = lerp(0.05, 0.34, d), thighA = lerp(-0.08, -1.05, d), torsoA = lerp(0.05, 0.72, d);
      const knee = { x: ankle.x + Math.sin(shinA) * 50, y: ankle.y - Math.cos(shinA) * 50 };
      const hip = { x: knee.x + Math.sin(thighA) * 52, y: knee.y - Math.cos(thighA) * 52 };
      const shoulder = { x: hip.x + Math.sin(torsoA) * 58, y: hip.y - Math.cos(torsoA) * 58 };
      const neck = { x: shoulder.x + 2, y: shoulder.y - 9 }, head = { x: neck.x + 4, y: neck.y - 13 };
      const hx = shoulder.x + lerp(12, 4, p);
      const hy = lerp(196, shoulder.y - 62, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 34, 34, 1);
      return {
        view: 'side', floorY, eqType: 'barbell_free', isDB,
        head, neck, shoulder, hip, knee, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'quad', a: hip, b: knee }, { type: 'circle', x: shoulder.x, y: shoulder.y, r: 9 }],
        tension: 0.3 + 0.7 * p,
        phases: ['Explosive', 'Reset']
      };
    }

    if (pattern === 'burpee') {
      // p=0 plank/floor -> p=1 jump overhead
      const hop = p > 0.7 ? (p - 0.7) * 60 : 0;
      const ankle = { x: lerp(210, 140, p), y: 226 - hop }, foot = { x: ankle.x + 14, y: ankle.y + 4 };
      const hip = { x: lerp(148, 138, p), y: lerp(192, 130 - hop, p) };
      const knee = solveIK(hip.x, hip.y, ankle.x, ankle.y, 48, 48, -1);
      const shoulder = { x: lerp(96, 140, p), y: lerp(182, 74 - hop, p) };
      const neck = { x: shoulder.x + lerp(-8, 2, p), y: shoulder.y - lerp(4, 9, p) };
      const head = { x: neck.x + lerp(-12, 2, p), y: neck.y - lerp(4, 13, p) };
      const hx = lerp(94, 144, p), hy = lerp(228, 24 - hop * 0.5, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 34, 34, -1);
      return {
        view: 'side', floorY, eqType: 'floor',
        head, neck, shoulder, hip, knee: { x: knee.jx, y: knee.jy }, ankle, foot,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: shoulder,
        angleCheck: { a: shoulder, j: hip, b: { x: knee.jx, y: knee.jy } },
        muscles: [{ type: 'quad', a: hip, b: { x: knee.jx, y: knee.jy } }, { type: 'chest', a: shoulder, b: { x: shoulder.x + 18, y: shoulder.y + 10 } }],
        tension: 0.35 + 0.65 * p,
        phases: ['Lompat', 'Turun']
      };
    }

    if (pattern === 'boxing') {
      const ankle = { x: 132, y: 226 }, foot = { x: 150, y: 230 }, knee = { x: 140, y: 178 }, hip = { x: 126, y: 130 };
      const farAnkle = { x: 96, y: 226 }, farKnee = { x: 108, y: 180 };
      const shoulder = { x: 134, y: 78 }, neck = { x: 138, y: 68 }, head = { x: 142, y: 55 };
      const hx = lerp(164, 206, p), hy = lerp(74, 68, p);
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 35, 34, 1);
      return {
        view: 'side', floorY, eqType: 'heavy_bag',
        head, neck, shoulder, hip, knee, ankle, foot, farKnee, farAnkle,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: shoulder, j: { x: arm.jx, y: arm.jy }, b: { x: arm.ex, y: arm.ey } },
        muscles: [{ type: 'circle', x: shoulder.x, y: shoulder.y, r: 10 }],
        tension: 0.3 + 0.7 * p,
        phases: ['Jab / Cross', 'Guard']
      };
    }

    if (pattern === 'swimming') {
      const shoulder = { x: 162, y: 134 }, neck = { x: 176, y: 132 }, head = { x: 190, y: 128 };
      const hip = { x: 106, y: 138 };
      const kick = Math.sin(p * Math.PI * 2) * 14;
      const knee = { x: 70, y: 142 + kick * 0.5 }, ankle = { x: 38, y: 146 + kick }, foot = { x: 26, y: 150 + kick };
      const farKnee = { x: 70, y: 142 - kick * 0.5 }, farAnkle = { x: 38, y: 146 - kick };
      const a = p * Math.PI * 2;
      const hx = shoulder.x + Math.cos(a) * 56, hy = shoulder.y + Math.sin(a) * 44;
      const arm = solveIK(shoulder.x, shoulder.y, hx, hy, 32, 30, 1);
      return {
        view: 'side', floorY, eqType: 'water',
        head, neck, shoulder, hip, knee, ankle, foot, farKnee, farAnkle,
        elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
        trackPoint: { x: arm.ex, y: arm.ey },
        angleCheck: { a: hip, j: shoulder, b: { x: arm.jx, y: arm.jy } },
        muscles: [{ type: 'lat', a: shoulder, b: hip }],
        tension: 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(a)),
        phases: ['Kayuh', 'Stroke']
      };
    }

    // Default Cardio stride: treadmill, stairmaster, farmer_walk
    const isStair = pattern === 'stairmaster';
    const isWalk = pattern === 'farmer_walk';
    const cyc = p * Math.PI * 2;
    const bounce = isWalk ? Math.abs(Math.sin(cyc)) * 3 : Math.abs(Math.sin(cyc)) * 7;
    const hip = { x: 132, y: 128 - bounce };
    const lean = isWalk ? 0.04 : 0.16;
    const shoulder = { x: hip.x + Math.sin(lean) * 56, y: hip.y - Math.cos(lean) * 56 };
    const neck = { x: shoulder.x + 3, y: shoulder.y - 9 }, head = { x: neck.x + 5, y: neck.y - 13 };
    const stride = isWalk ? 24 : 34;
    const lift1 = Math.max(0, Math.sin(cyc)) * (isStair ? 30 : 18);
    const lift2 = Math.max(0, -Math.sin(cyc)) * (isStair ? 30 : 18);
    const ank1 = { x: hip.x + Math.cos(cyc) * stride, y: 224 - lift1 };
    const ank2 = { x: hip.x - Math.cos(cyc) * stride, y: 224 - lift2 };
    const leg1 = solveIK(hip.x, hip.y, ank1.x, ank1.y, 49, 48, -1);
    const leg2 = solveIK(hip.x, hip.y, ank2.x, ank2.y, 49, 48, -1);
    const hand = isWalk
      ? { x: shoulder.x + 4, y: shoulder.y + 62 }
      : { x: shoulder.x + Math.cos(cyc + Math.PI) * 24 + 14, y: shoulder.y + 38 - Math.sin(cyc) * 10 };
    const arm = solveIK(shoulder.x, shoulder.y, hand.x, hand.y, 32, 30, 1);
    return {
      view: 'side', floorY, eqType: isWalk ? 'barbell_free' : isStair ? 'stairmaster' : 'treadmill', isDB: isWalk,
      head, neck, shoulder, hip,
      knee: { x: leg1.jx, y: leg1.jy }, ankle: ank1, foot: { x: ank1.x + 14, y: ank1.y + 4 },
      farKnee: { x: leg2.jx, y: leg2.jy }, farAnkle: ank2,
      elbow: { x: arm.jx, y: arm.jy }, hand: { x: arm.ex, y: arm.ey },
      trackPoint: isWalk ? shoulder : ank1,
      angleCheck: { a: hip, j: { x: leg1.jx, y: leg1.jy }, b: ank1 },
      muscles: [{ type: 'quad', a: hip, b: { x: leg1.jx, y: leg1.jy } }],
      tension: 0.42 + 0.52 * Math.abs(Math.sin(cyc)),
      phases: [isWalk ? 'Langkah' : 'Stride', 'Ritme']
    };
  }

  // =========================================================================
  // CANVAS 2.5D KINESIOLOGY TELEMETRY BLUEPRINT RENDERER (+ LIVE TENSION BAR!)
  // =========================================================================
  function isLightTheme() {
    return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light';
  }

  function getPalette(light) {
    if (light) {
      return {
        bg: '#f1f5f9',
        grid: 'rgba(15, 23, 42, 0.075)',
        floor: '#cbd5e1',
        primary: '#2563eb',
        accent: '#2563eb',
        text: '#09090b',
        muted: '#64748b',
        shellFill: 'rgba(15, 23, 42, 0.065)',
        shellStroke: 'rgba(15, 23, 42, 0.28)',
        bone: '#0f172a',
        boneFar: 'rgba(15, 23, 42, 0.32)',
        eqFill: 'rgba(15, 23, 42, 0.07)',
        eqPad: 'rgba(15, 23, 42, 0.13)',
        eqStroke: 'rgba(15, 23, 42, 0.34)',
        hudBg: 'rgba(255, 255, 255, 0.88)',
        barBg: 'rgba(15, 23, 42, 0.12)'
      };
    }
    return {
      bg: '#0c0c0f',
      grid: 'rgba(255, 255, 255, 0.055)',
      floor: '#27272a',
      primary: '#3b82f6',
      accent: '#60a5fa',
      text: '#fafafa',
      muted: '#9ca3af',
      shellFill: 'rgba(255, 255, 255, 0.065)',
      shellStroke: 'rgba(255, 255, 255, 0.24)',
      bone: '#e4e4e7',
      boneFar: 'rgba(228, 228, 231, 0.32)',
      eqFill: 'rgba(148, 163, 184, 0.06)',
      eqPad: 'rgba(148, 163, 184, 0.13)',
      eqStroke: 'rgba(148, 163, 184, 0.36)',
      hudBg: 'rgba(9, 9, 11, 0.84)',
      barBg: 'rgba(255, 255, 255, 0.12)'
    };
  }

  function drawTaperedLimb(ctx, ax, ay, bx, by, r1, r2) {
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(ax + nx * r1, ay + ny * r1);
    ctx.lineTo(bx + nx * r2, by + ny * r2);
    ctx.arc(bx, by, r2, ang + Math.PI / 2, ang - Math.PI / 2, true);
    ctx.lineTo(ax - nx * r1, ay - ny * r1);
    ctx.arc(ax, ay, r1, ang - Math.PI / 2, ang + Math.PI / 2, true);
    ctx.closePath();
  }

  function drawTorsoShape(ctx, sh, hp, chestR, waistR) {
    const dx = hp.x - sh.x, dy = hp.y - sh.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const mx = lerp(sh.x, hp.x, 0.45), my = lerp(sh.y, hp.y, 0.45);
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(sh.x + nx * chestR, sh.y + ny * chestR);
    ctx.quadraticCurveTo(mx + nx * (chestR * 0.9), my + ny * (chestR * 0.9), hp.x + nx * waistR, hp.y + ny * waistR);
    ctx.arc(hp.x, hp.y, waistR, ang + Math.PI / 2, ang - Math.PI / 2, true);
    ctx.quadraticCurveTo(mx - nx * (waistR * 0.85), my - ny * (waistR * 0.85), sh.x - nx * (chestR * 0.88), sh.y - ny * (chestR * 0.88));
    ctx.arc(sh.x, sh.y, chestR * 0.94, ang - Math.PI / 2, ang + Math.PI / 2, true);
    ctx.closePath();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBlueprintEquipmentBack(ctx, rig, theme) {
    ctx.save();
    // Floor baseline
    ctx.strokeStyle = theme.floor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, rig.floorY);
    ctx.lineTo(260, rig.floorY);
    ctx.stroke();

    const box = (x, y, w, h, r = 3, pad = false) => {
      drawRoundedRect(ctx, x, y, w, h, r);
      ctx.fillStyle = pad ? theme.eqPad : theme.eqFill;
      ctx.fill();
      ctx.strokeStyle = theme.eqStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    const t = rig.eqType;
    if (t === 'flat_bench') {
      box(68, 78, 8, 158, 2);
      box(86, 178, 9, 58, 2); box(174, 178, 9, 58, 2);
      box(58, 166, 134, 13, 4, true);
    } else if (t === 'incline_bench') {
      box(78, 180, 9, 56, 2); box(156, 180, 9, 56, 2);
      box(144, 174, 48, 11, 3, true);
      ctx.save(); ctx.translate(148, 176); ctx.rotate(0.72);
      box(-96, -12, 98, 12, 4, true); ctx.restore();
    } else if (t === 'decline_bench') {
      box(82, 178, 9, 58, 2); box(178, 164, 9, 72, 2);
      ctx.save(); ctx.translate(174, 154); ctx.rotate(-0.28);
      box(-114, 0, 122, 12, 4, true); ctx.restore();
    } else if (t === 'squat_rack') {
      box(58, 34, 8, 202, 2);
      box(66, 150, 38, 5, 2);
    } else if (t === 'chest_mach') {
      box(66, 62, 10, 174, 2);
      const lift = (rig.p || 0) * 28;
      box(42, 146 - lift, 22, 34, 3, true);
      box(80, 100, 12, 74, 4, true);
      box(86, 172, 62, 11, 4, true);
      box(112, 183, 9, 53, 2);
    } else if (t === 'pulldown') {
      box(196, 22, 10, 214, 2); box(132, 20, 74, 8, 2);
      const lift = (rig.p || 0) * 34;
      box(208, 136 - lift, 26, 40, 3, true);
      box(208, 180, 26, 50, 3);
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rig.hand.x, rig.hand.y); ctx.lineTo(rig.pulley.x, rig.pulley.y);
      ctx.lineTo(220, 26); ctx.lineTo(220, 136 - lift); ctx.stroke();
      box(92, 169, 64, 11, 4, true); box(116, 180, 9, 56, 2);
    } else if (t === 'leg_ext' || t === 'seated_curl') {
      box(44, 62, 8, 174, 2);
      const lift = (rig.p || 0) * 32;
      box(54, 144 - lift, 24, 34, 3, true);
      box(54, 182, 24, 48, 3);
      box(96, 176, 10, 60, 2); box(146, 176, 10, 60, 2);
      box(84, 166, 78, 12, 4, true);
      ctx.save(); ctx.translate(88, 168); ctx.rotate(-0.22);
      box(-12, -78, 13, 78, 4, true); ctx.restore();
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rig.pivot.x, rig.pivot.y + 8); ctx.lineTo(66, 170); ctx.lineTo(66, 144 - lift); ctx.stroke();
    } else if (t === 'lying_curl_mach') {
      box(54, 164, 146, 12, 4, true);
      box(78, 176, 10, 60, 2); box(172, 176, 10, 60, 2);
    } else if (t === 'seated_row' || t === 'cable_high_right' || t === 'cable_low_right' || t === 'cable_low_left') {
      const isLeft = t === 'cable_low_left';
      const tx = isLeft ? 54 : 210;
      box(tx, 26, 10, 210, 2);
      const lift = (rig.p || 0) * 30;
      box(isLeft ? 30 : 222, 144 - lift, 22, 34, 3, true);
      if (t === 'seated_row') {
        box(78, 190, 68, 10, 4, true); box(106, 200, 9, 36, 2);
      }
      if (rig.pulley) {
        const targetPt = (t === 'cable_low_right' && rig.farAnkle) ? rig.farAnkle : rig.hand;
        ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(targetPt.x, targetPt.y);
        ctx.lineTo(rig.pulley.x, rig.pulley.y);
        ctx.stroke();
      }
    } else if (t === 'cable_dual_high' || t === 'cable_dual_low') {
      box(34, 26, 10, 210, 2); box(236, 26, 10, 210, 2);
      const py = t === 'cable_dual_low' ? 214 : 46;
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(44, py); ctx.lineTo(rig.handL.x, rig.handL.y);
      ctx.moveTo(236, py); ctx.lineTo(rig.handR.x, rig.handR.y);
      ctx.stroke();
    } else if (t === 'pullup_bar') {
      box(86, 24, 8, 212, 2); box(186, 24, 8, 212, 2);
      box(86, 28, 108, 7, 3, true);
    } else if (t === 'dip_bars') {
      box(116, 126, 8, 110, 2); box(156, 126, 8, 110, 2);
      box(106, 124, 68, 7, 3, true);
    } else if (t === 'bench_dip' || t === 'hip_thrust' || t === 'rear_box') {
      const bx = t === 'rear_box' ? 50 : 54;
      const by = t === 'rear_box' ? 182 : 164;
      box(bx, by, 54, 236 - by, 4, true);
    } else if (t === 'roman_chair') {
      box(116, 140, 22, 12, 4, true);
      ctx.strokeStyle = theme.eqStroke; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(124, 152); ctx.lineTo(100, 234); ctx.moveTo(124, 152); ctx.lineTo(148, 234); ctx.stroke();
    } else if (t === 'preacher') {
      box(86, 174, 52, 10, 4, true); box(106, 184, 9, 52, 2);
      ctx.save(); ctx.translate(152, 146); ctx.rotate(-0.68);
      box(-32, -8, 42, 10, 4, true); ctx.restore();
      box(144, 148, 9, 88, 2);
    } else if (t === 'seated_bench' || t === 'bench_front' || t === 'pec_deck' || t === 'hip_mach') {
      box(86, 172, 68, 11, 4, true); box(114, 183, 9, 53, 2);
    } else if (t === 'low_bar') {
      box(114, 132, 8, 104, 2);
    } else if (t === 'incline_row') {
      ctx.save(); ctx.translate(120, 148); ctx.rotate(-0.68);
      box(-14, -46, 12, 68, 4, true); ctx.restore();
      box(134, 142, 9, 94, 2);
    } else if (t === 'leg_press') {
      ctx.strokeStyle = theme.eqStroke; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(116, 198); ctx.lineTo(222, 92); ctx.stroke();
      box(48, 134, 14, 62, 4, true); box(56, 192, 54, 12, 4, true);
      if (rig.ankle) {
        ctx.save(); ctx.translate(rig.ankle.x + 16, rig.ankle.y - 6); ctx.rotate(-0.78);
        box(-6, -24, 12, 48, 3, true); ctx.restore();
      }
    } else if (t === 'calf_step') {
      box(122, 224, 48, 12, 3, true);
    } else if (t === 'treadmill') {
      box(68, 226, 144, 10, 3, true); box(188, 126, 8, 104, 2); box(176, 122, 30, 10, 3, true);
    } else if (t === 'stairmaster') {
      box(102, 212, 74, 24, 3); box(118, 192, 58, 20, 3); box(176, 112, 8, 124, 2);
    } else if (t === 'bike') {
      box(98, 150, 30, 8, 3, true); box(109, 158, 8, 76, 2);
      box(164, 104, 8, 130, 2); box(156, 100, 28, 7, 3, true);
      if (rig.pedalC) {
        ctx.beginPath(); ctx.arc(rig.pedalC.x, rig.pedalC.y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = theme.eqStroke; ctx.lineWidth = 1.6; ctx.stroke();
      }
    } else if (t === 'rower') {
      box(64, 204, 154, 8, 2);
      ctx.beginPath(); ctx.arc(210, 184, 22, 0, Math.PI * 2);
      ctx.fillStyle = theme.eqPad; ctx.fill(); ctx.strokeStyle = theme.eqStroke; ctx.stroke();
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(rig.hand.x, rig.hand.y); ctx.lineTo(208, 166); ctx.stroke();
    } else if (t === 'heavy_bag') {
      box(204, 34, 28, 96, 8, true);
      ctx.strokeStyle = theme.eqStroke; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(218, 10); ctx.lineTo(218, 34); ctx.stroke();
    } else if (t === 'water') {
      ctx.strokeStyle = 'rgba(59,130,246,0.35)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 24; x <= 256; x += 18) {
        ctx.quadraticCurveTo(x + 9, 130, x + 18, 138);
      }
      ctx.stroke();
    } else if (t === 'jump_rope' && rig.ropeY !== undefined) {
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rig.handL.x, rig.handL.y);
      ctx.quadraticCurveTo(140, rig.ropeY, rig.handR.x, rig.handR.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlueprintEquipmentFront(ctx, rig, theme) {
    ctx.save();
    const t = rig.eqType;
    if (['flat_bench', 'incline_bench', 'decline_bench', 'floor_press', 'squat_rack', 'barbell_free', 'goblet', 'hip_thrust', 'kettlebell', 'ab_wheel'].includes(t)) {
      const pt = rig.bar || rig.hand;
      if (pt) {
        if (t === 'ab_wheel') {
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(59,130,246,0.16)'; ctx.fill();
          ctx.strokeStyle = theme.accent; ctx.lineWidth = 2.2; ctx.stroke();
        } else if (t === 'kettlebell') {
          ctx.beginPath(); ctx.arc(pt.x, pt.y + 10, 11, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(59,130,246,0.16)'; ctx.fill();
          ctx.strokeStyle = theme.accent; ctx.lineWidth = 2; ctx.stroke();
        } else if (rig.isDB || t === 'goblet') {
          drawRoundedRect(ctx, pt.x - 10, pt.y - 7, 20, 14, 3);
          ctx.fillStyle = 'rgba(59,130,246,0.16)'; ctx.fill();
          ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8; ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(59,130,246,0.10)'; ctx.fill();
          ctx.strokeStyle = theme.accent; ctx.lineWidth = 2; ctx.stroke();
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = theme.bone; ctx.fill();
        }
      }
    } else if (t === 'leg_ext' || t === 'seated_curl' || t === 'lying_curl_mach') {
      const padX = rig.knee.x + Math.cos(rig.shinRad) * 44;
      const padY = rig.knee.y + Math.sin(rig.shinRad) * 44;
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(rig.pivot.x, rig.pivot.y); ctx.lineTo(padX, padY); ctx.stroke();
      const side = t === 'leg_ext' ? 1 : -1;
      const rx = padX + Math.sin(rig.shinRad) * 8 * side;
      const ry = padY - Math.cos(rig.shinRad) * 8 * side;
      ctx.beginPath(); ctx.arc(rx, ry, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(59,130,246,0.22)'; ctx.fill();
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8; ctx.stroke();
    } else if (t === 'dumbbells_front' && rig.handL && rig.handR) {
      [rig.handL, rig.handR].forEach((pt) => {
        drawRoundedRect(ctx, pt.x - 9, pt.y - 5, 18, 10, 3);
        ctx.fillStyle = 'rgba(59,130,246,0.16)'; ctx.fill();
        ctx.strokeStyle = theme.accent; ctx.lineWidth = 1.8; ctx.stroke();
      });
    } else if (t === 'pulldown' && rig.hand) {
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(rig.hand.x - 10, rig.hand.y); ctx.lineTo(rig.hand.x + 12, rig.hand.y); ctx.stroke();
    }
    ctx.restore();
  }

  function renderBlueprintFrame(ctx, size, rig, exMeta, trailHistory, opts = {}) {
    const light = isLightTheme();
    const theme = getPalette(light);
    const s = size / 280;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, 280, 280);

    // 1. Micro-dot telemetry grid
    ctx.fillStyle = theme.grid;
    for (let x = 20; x <= 260; x += 20) {
      for (let y = 20; y <= 240; y += 20) {
        ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      }
    }

    // 2. Background Equipment
    drawBlueprintEquipmentBack(ctx, rig, theme);

    // 3. Translucent Anatomical Silhouette Shell
    const drawShell = (fn) => {
      fn();
      ctx.fillStyle = theme.shellFill;
      ctx.fill();
      ctx.strokeStyle = theme.shellStroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    };

    if (rig.view === 'front') {
      const shC = { x: (rig.shL.x + rig.shR.x) * 0.5, y: (rig.shL.y + rig.shR.y) * 0.5 };
      const hipC = { x: (rig.hipL.x + rig.hipR.x) * 0.5, y: (rig.hipL.y + rig.hipR.y) * 0.5 };
      drawShell(() => drawTorsoShape(ctx, shC, hipC, 22, 16));
      drawShell(() => { ctx.beginPath(); ctx.arc(rig.head.x, rig.head.y, 12, 0, Math.PI * 2); });
      drawShell(() => drawTaperedLimb(ctx, rig.hipL.x, rig.hipL.y, rig.kneeL.x, rig.kneeL.y, 10, 7.5));
      drawShell(() => drawTaperedLimb(ctx, rig.hipR.x, rig.hipR.y, rig.kneeR.x, rig.kneeR.y, 10, 7.5));
      drawShell(() => drawTaperedLimb(ctx, rig.kneeL.x, rig.kneeL.y, rig.ankL.x, rig.ankL.y, 7.2, 5));
      drawShell(() => drawTaperedLimb(ctx, rig.kneeR.x, rig.kneeR.y, rig.ankR.x, rig.ankR.y, 7.2, 5));
      drawShell(() => drawTaperedLimb(ctx, rig.shL.x, rig.shL.y, rig.elbL.x, rig.elbL.y, 7.5, 5.8));
      drawShell(() => drawTaperedLimb(ctx, rig.shR.x, rig.shR.y, rig.elbR.x, rig.elbR.y, 7.5, 5.8));
      drawShell(() => drawTaperedLimb(ctx, rig.elbL.x, rig.elbL.y, rig.handL.x, rig.handL.y, 5.5, 4.2));
      drawShell(() => drawTaperedLimb(ctx, rig.elbR.x, rig.elbR.y, rig.handR.x, rig.handR.y, 5.5, 4.2));
    } else {
      // Far leg depth shell if present
      if (rig.farKnee && rig.farAnkle) {
        ctx.strokeStyle = theme.boneFar; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rig.hip.x, rig.hip.y); ctx.lineTo(rig.farKnee.x, rig.farKnee.y); ctx.lineTo(rig.farAnkle.x, rig.farAnkle.y);
        ctx.stroke();
      }
      drawShell(() => drawTorsoShape(ctx, rig.shoulder, rig.hip, 13.5, 10.5));
      drawShell(() => { ctx.beginPath(); ctx.arc(rig.head.x, rig.head.y, 12, 0, Math.PI * 2); });
      drawShell(() => drawTaperedLimb(ctx, rig.hip.x, rig.hip.y, rig.knee.x, rig.knee.y, 12, 8.6));
      drawShell(() => drawTaperedLimb(ctx, rig.knee.x, rig.knee.y, rig.ankle.x, rig.ankle.y, 8.4, 5.5));
      drawShell(() => drawTaperedLimb(ctx, rig.shoulder.x, rig.shoulder.y, rig.elbow.x, rig.elbow.y, 8, 6.2));
      drawShell(() => drawTaperedLimb(ctx, rig.elbow.x, rig.elbow.y, rig.hand.x, rig.hand.y, 6, 4.5));
    }

    // 4. Anatomical Target Muscle Highlight (Cobalt Telemetry Pulse)
    const tension = clamp(rig.tension || 0.5, 0.15, 1);
    ctx.save();
    for (const m of (rig.muscles || [])) {
      if (m.type === 'chest') {
        ctx.beginPath();
        ctx.ellipse((m.a.x + m.b.x) * 0.5, (m.a.y + m.b.y) * 0.5 - 2, 15, 7, 0.08, 0, Math.PI * 2);
      } else if (m.type === 'chest_front') {
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
      } else if (m.type === 'quad') {
        const dx = m.b.x - m.a.x, dy = m.b.y - m.a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const off = rig.eqType === 'leg_ext' ? -4 : 4;
        drawTaperedLimb(ctx, lerp(m.a.x, m.b.x, 0.14) + nx * off, lerp(m.a.y, m.b.y, 0.14) + ny * off,
          lerp(m.a.x, m.b.x, 0.84) + nx * off, lerp(m.a.y, m.b.y, 0.84) + ny * off, 7.5, 5.2);
      } else if (m.type === 'lat') {
        drawTaperedLimb(ctx, m.a.x, m.a.y, m.b.x, m.b.y, 9, 5);
      } else if (m.type === 'circle') {
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      } else if (m.type === 'seg') {
        drawTaperedLimb(ctx, lerp(m.a.x, m.b.x, 0.15), lerp(m.a.y, m.b.y, 0.15), lerp(m.a.x, m.b.x, 0.85), lerp(m.a.y, m.b.y, 0.85), m.w * 0.8, m.w * 0.55);
      }
      ctx.fillStyle = `rgba(59, 130, 246, ${(0.22 + 0.45 * tension).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    // 5. Internal Precision Kinematic Skeleton + Joint Nodes
    ctx.strokeStyle = theme.bone;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const joints = [];
    ctx.beginPath();
    if (rig.view === 'front') {
      const shC = { x: (rig.shL.x + rig.shR.x) * 0.5, y: (rig.shL.y + rig.shR.y) * 0.5 };
      const hipC = { x: (rig.hipL.x + rig.hipR.x) * 0.5, y: (rig.hipL.y + rig.hipR.y) * 0.5 };
      ctx.moveTo(rig.head.x, rig.head.y + 8); ctx.lineTo(shC.x, shC.y); ctx.lineTo(hipC.x, hipC.y);
      ctx.moveTo(rig.shL.x, rig.shL.y); ctx.lineTo(rig.shR.x, rig.shR.y);
      ctx.moveTo(rig.hipL.x, rig.hipL.y); ctx.lineTo(rig.hipR.x, rig.hipR.y);
      ctx.moveTo(rig.shL.x, rig.shL.y); ctx.lineTo(rig.elbL.x, rig.elbL.y); ctx.lineTo(rig.handL.x, rig.handL.y);
      ctx.moveTo(rig.shR.x, rig.shR.y); ctx.lineTo(rig.elbR.x, rig.elbR.y); ctx.lineTo(rig.handR.x, rig.handR.y);
      ctx.moveTo(rig.hipL.x, rig.hipL.y); ctx.lineTo(rig.kneeL.x, rig.kneeL.y); ctx.lineTo(rig.ankL.x, rig.ankL.y);
      ctx.moveTo(rig.hipR.x, rig.hipR.y); ctx.lineTo(rig.kneeR.x, rig.kneeR.y); ctx.lineTo(rig.ankR.x, rig.ankR.y);
      joints.push(rig.shL, rig.shR, rig.elbL, rig.elbR, rig.handL, rig.handR, rig.hipL, rig.hipR, rig.kneeL, rig.kneeR);
    } else {
      ctx.moveTo(rig.head.x, rig.head.y + 8);
      ctx.lineTo(rig.shoulder.x, rig.shoulder.y);
      ctx.lineTo(rig.hip.x, rig.hip.y);
      ctx.lineTo(rig.knee.x, rig.knee.y);
      ctx.lineTo(rig.ankle.x, rig.ankle.y);
      if (rig.foot) ctx.lineTo(rig.foot.x, rig.foot.y);
      ctx.moveTo(rig.shoulder.x, rig.shoulder.y);
      ctx.lineTo(rig.elbow.x, rig.elbow.y);
      ctx.lineTo(rig.hand.x, rig.hand.y);
      joints.push(rig.shoulder, rig.elbow, rig.hand, rig.hip, rig.knee, rig.ankle);
    }
    ctx.stroke();

    for (const jt of joints) {
      ctx.beginPath();
      ctx.arc(jt.x, jt.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = theme.bg;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    // 6. Live Motion Trajectory Ribbon
    if (trailHistory && trailHistory.length > 2) {
      for (let i = 1; i < trailHistory.length; i++) {
        const tAlpha = (i / trailHistory.length) * 0.78;
        ctx.strokeStyle = light ? `rgba(37, 99, 235, ${tAlpha.toFixed(2)})` : `rgba(96, 165, 250, ${tAlpha.toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(trailHistory[i - 1].x, trailHistory[i - 1].y);
        ctx.lineTo(trailHistory[i].x, trailHistory[i].y);
        ctx.stroke();
      }
    }

    // 7. Foreground Equipment (barbell plates, extension lever arm, dumbbells)
    drawBlueprintEquipmentFront(ctx, rig, theme);

    // 8. Real-Time Joint Angle Readout (°)
    if (rig.angleCheck) {
      const { a, j, b } = rig.angleCheck;
      const degVal = jointAngleDeg(a.x, a.y, j.x, j.y, b.x, b.y);
      const a1 = Math.atan2(a.y - j.y, a.x - j.x);
      const a2 = Math.atan2(b.y - j.y, b.x - j.x);
      ctx.beginPath();
      ctx.arc(j.x, j.y, 15, a1, a2, false);
      ctx.strokeStyle = light ? 'rgba(37, 99, 235, 0.55)' : 'rgba(96, 165, 250, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const lbl = `${degVal}°`;
      const tx = clamp(j.x + 15, 16, 232);
      const ty = clamp(j.y - 12, 34, 222);
      drawRoundedRect(ctx, tx - 4, ty - 11, 31, 15, 4);
      ctx.fillStyle = theme.hudBg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.fillText(lbl, tx, ty);
    }

    // 9. Bottom-Right Live Target Muscle Tension Bar (matching user's screenshot!)
    const muscleTitle = String((exMeta && exMeta.muscle) || 'MUSCLE').toUpperCase();
    const bw = 76, bh = 5.5, bx = 264 - bw, by = 259;
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'left';
    ctx.fillText(muscleTitle, bx, by - 6);

    drawRoundedRect(ctx, bx, by, bw, bh, 3);
    ctx.fillStyle = theme.barBg;
    ctx.fill();
    drawRoundedRect(ctx, bx, by, Math.max(8, bw * tension), bh, 3);
    ctx.fillStyle = theme.primary;
    ctx.fill();

    // 10. Bottom-Left Live Phase Indicator Pill
    if (opts.phaseText) {
      ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      const tw = ctx.measureText(opts.phaseText).width;
      const px = 16, py = 248, pw = tw + 22, ph = 18;
      drawRoundedRect(ctx, px, py, pw, ph, 5);
      ctx.fillStyle = theme.hudBg;
      ctx.fill();
      ctx.strokeStyle = theme.eqStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + 9, py + ph / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = theme.primary;
      ctx.fill();
      ctx.fillStyle = theme.text;
      ctx.fillText(opts.phaseText, px + 16, py + 12.5);
    }

    ctx.restore();
  }

  // =========================================================================
  // INTERACTIVE 60FPS CANVAS CONTROLLER (mount / stop / controls)
  // =========================================================================
  let activeInstance = null;

  function stop() {
    if (activeInstance) {
      activeInstance.stop();
      activeInstance = null;
    }
  }

  function mount(containerEl, exMeta, opts = {}) {
    stop();
    if (!containerEl) return null;
    const pattern = getPattern(exMeta);

    const canvas = document.createElement('canvas');
    const logicalSize = 560;
    canvas.width = logicalSize;
    canvas.height = logicalSize;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    containerEl.innerHTML = '';
    containerEl.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let rafId = null;
    let playing = true;
    let speed = opts.speed || 1;
    let phaseRaw = 0;
    let lastTs = performance.now();
    const trail = [];

    const tick = (now) => {
      if (!canvas.isConnected) {
        stop();
        return;
      }
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      if (playing) {
        phaseRaw = (phaseRaw + dt * 0.42 * speed) % 1;
        if (typeof opts.onPhase === 'function') opts.onPhase(phaseRaw);
      }
      const { p, dir } = evalRepCycle(phaseRaw);
      const rig = computeRig(pattern, p, exMeta);
      if (playing && rig.trackPoint) {
        trail.push({ x: rig.trackPoint.x, y: rig.trackPoint.y });
        if (trail.length > 26) trail.shift();
      }
      const phases = rig.phases || ['Concentric', 'Eccentric'];
      const phaseText = dir === 'peak' ? 'Peak Hold' : dir === 'stretch' ? 'Stretch' : dir === 'concentric' ? phases[0] : phases[1];
      renderBlueprintFrame(ctx, logicalSize, rig, exMeta, trail, { phaseText });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const ctrl = {
      pattern,
      stop: () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      togglePause: () => {
        playing = !playing;
        lastTs = performance.now();
        return !playing;
      },
      setSpeed: (sp) => {
        speed = Number(sp) || 1;
      },
      setPhase: (u) => {
        playing = false;
        phaseRaw = clamp(Number(u) || 0, 0, 1);
        trail.length = 0;
      },
      isPaused: () => !playing
    };
    activeInstance = ctrl;
    return ctrl;
  }

  // =========================================================================
  // LIGHTWEIGHT KINESIOLOGY BLUEPRINT SVG THUMBNAIL (Directly from 2-Bone IK!)
  // =========================================================================
  function n1(v) { return Math.round(v * 10) / 10; }

  function renderThumbSvg(exMeta) {
    const pattern = getPattern(exMeta);
    const rig = computeRig(pattern, 0.62, exMeta);
    const parts = [];

    // Subtle floor line
    parts.push(`<line x1="24" y1="236" x2="256" y2="236" class="bp-floor"/>`);

    // Minimal crisp equipment hints in thumbnail
    const t = rig.eqType;
    if (t === 'flat_bench' || t === 'incline_bench' || t === 'decline_bench') {
      parts.push(`<rect x="58" y="166" width="134" height="12" rx="4" class="bp-eq"/>`);
    } else if (t === 'pulldown' && rig.pulley) {
      parts.push(`<line x1="${n1(rig.hand.x)}" y1="${n1(rig.hand.y)}" x2="${n1(rig.pulley.x)}" y2="${n1(rig.pulley.y)}" class="bp-cable"/>`);
      parts.push(`<rect x="92" y="169" width="64" height="10" rx="3" class="bp-eq"/>`);
    } else if (t === 'leg_ext' || t === 'seated_curl') {
      parts.push(`<rect x="84" y="166" width="78" height="11" rx="3" class="bp-eq"/>`);
      const padX = rig.knee.x + Math.cos(rig.shinRad) * 44;
      const padY = rig.knee.y + Math.sin(rig.shinRad) * 44;
      parts.push(`<line x1="${n1(rig.pivot.x)}" y1="${n1(rig.pivot.y)}" x2="${n1(padX)}" y2="${n1(padY)}" class="bp-cable"/>`);
    } else if (t === 'pullup_bar') {
      parts.push(`<line x1="82" y1="32" x2="198" y2="32" class="bp-eq-line"/>`);
    } else if (t === 'dip_bars') {
      parts.push(`<line x1="104" y1="128" x2="176" y2="128" class="bp-eq-line"/>`);
    } else if (t === 'treadmill' || t === 'rower') {
      parts.push(`<rect x="64" y="218" width="152" height="10" rx="3" class="bp-eq"/>`);
    } else if (t === 'bike' && rig.pedalC) {
      parts.push(`<circle cx="${n1(rig.pedalC.x)}" cy="${n1(rig.pedalC.y)}" r="18" class="bp-eq"/>`);
    } else if (rig.pulley && rig.hand) {
      parts.push(`<line x1="${n1(rig.hand.x)}" y1="${n1(rig.hand.y)}" x2="${n1(rig.pulley.x)}" y2="${n1(rig.pulley.y)}" class="bp-cable"/>`);
    }

    // Target muscle highlight glow
    for (const m of (rig.muscles || [])) {
      if (m.type === 'chest') {
        parts.push(`<ellipse cx="${n1((m.a.x + m.b.x) * 0.5)}" cy="${n1((m.a.y + m.b.y) * 0.5 - 2)}" rx="18" ry="9" class="bp-muscle"/>`);
      } else if (m.type === 'chest_front') {
        parts.push(`<ellipse cx="${n1(m.x)}" cy="${n1(m.y)}" rx="${n1(m.rx)}" ry="${n1(m.ry)}" class="bp-muscle"/>`);
      } else if (m.type === 'circle') {
        parts.push(`<circle cx="${n1(m.x)}" cy="${n1(m.y)}" r="${n1(m.r + 2)}" class="bp-muscle"/>`);
      } else if (m.a && m.b) {
        parts.push(`<line x1="${n1(m.a.x)}" y1="${n1(m.a.y)}" x2="${n1(m.b.x)}" y2="${n1(m.b.y)}" class="bp-muscle-line"/>`);
      }
    }

    // Anatomical shell + kinematic skeleton
    if (rig.view === 'front') {
      const shC = { x: (rig.shL.x + rig.shR.x) * 0.5, y: (rig.shL.y + rig.shR.y) * 0.5 };
      const hipC = { x: (rig.hipL.x + rig.hipR.x) * 0.5, y: (rig.hipL.y + rig.hipR.y) * 0.5 };
      parts.push(`<circle cx="${n1(rig.head.x)}" cy="${n1(rig.head.y)}" r="13" class="bp-shell"/>`);
      parts.push(`<path d="M${n1(shC.x)} ${n1(shC.y)} L${n1(hipC.x)} ${n1(hipC.y)} M${n1(rig.shL.x)} ${n1(rig.shL.y)} L${n1(rig.shR.x)} ${n1(rig.shR.y)} M${n1(rig.shL.x)} ${n1(rig.shL.y)} L${n1(rig.elbL.x)} ${n1(rig.elbL.y)} L${n1(rig.handL.x)} ${n1(rig.handL.y)} M${n1(rig.shR.x)} ${n1(rig.shR.y)} L${n1(rig.elbR.x)} ${n1(rig.elbR.y)} L${n1(rig.handR.x)} ${n1(rig.handR.y)} M${n1(rig.hipL.x)} ${n1(rig.hipL.y)} L${n1(rig.kneeL.x)} ${n1(rig.kneeL.y)} L${n1(rig.ankL.x)} ${n1(rig.ankL.y)} M${n1(rig.hipR.x)} ${n1(rig.hipR.y)} L${n1(rig.kneeR.x)} ${n1(rig.kneeR.y)} L${n1(rig.ankR.x)} ${n1(rig.ankR.y)}" class="bp-bone"/>`);
      [rig.shL, rig.shR, rig.elbL, rig.elbR, rig.kneeL, rig.kneeR].forEach((jt) => {
        parts.push(`<circle cx="${n1(jt.x)}" cy="${n1(jt.y)}" r="5" class="bp-joint"/>`);
      });
    } else {
      parts.push(`<circle cx="${n1(rig.head.x)}" cy="${n1(rig.head.y)}" r="13" class="bp-shell"/>`);
      parts.push(`<path d="M${n1(rig.shoulder.x)} ${n1(rig.shoulder.y)} L${n1(rig.hip.x)} ${n1(rig.hip.y)}" class="bp-torso-shell"/>`);
      parts.push(`<path d="M${n1(rig.shoulder.x)} ${n1(rig.shoulder.y)} L${n1(rig.hip.x)} ${n1(rig.hip.y)} L${n1(rig.knee.x)} ${n1(rig.knee.y)} L${n1(rig.ankle.x)} ${n1(rig.ankle.y)} M${n1(rig.shoulder.x)} ${n1(rig.shoulder.y)} L${n1(rig.elbow.x)} ${n1(rig.elbow.y)} L${n1(rig.hand.x)} ${n1(rig.hand.y)}" class="bp-bone"/>`);
      [rig.shoulder, rig.elbow, rig.hand, rig.hip, rig.knee, rig.ankle].forEach((jt) => {
        parts.push(`<circle cx="${n1(jt.x)}" cy="${n1(jt.y)}" r="5" class="bp-joint"/>`);
      });
    }

    // Weight plate / dumbbell ring accent
    if (['flat_bench', 'incline_bench', 'decline_bench', 'floor_press', 'squat_rack', 'barbell_free', 'hip_thrust'].includes(t)) {
      const pt = rig.bar || rig.hand;
      if (pt) {
        parts.push(rig.isDB
          ? `<rect x="${n1(pt.x - 10)}" y="${n1(pt.y - 7)}" width="20" height="14" rx="3" class="bp-plate"/>`
          : `<circle cx="${n1(pt.x)}" cy="${n1(pt.y)}" r="20" class="bp-plate"/>`);
      }
    }

    return `<svg viewBox="0 0 280 280" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${(exMeta && exMeta.name) || ''}">${parts.join('')}</svg>`;
  }

  return {
    getPattern,
    computeRig,
    mount,
    stop,
    renderThumbSvg,
    renderSvg: renderThumbSvg
  };
})();
