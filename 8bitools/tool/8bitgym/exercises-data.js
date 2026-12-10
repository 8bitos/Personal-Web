window.IRONLOG_CATALOG = (() => {
  'use strict';

  const MUSCLE_GROUPS = [
    'Chest',
    'Lats',
    'Upper Back',
    'Lower Back',
    'Traps',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Forearms',
    'Quadriceps',
    'Hamstrings',
    'Glutes',
    'Calves',
    'Adductors',
    'Abductors',
    'Abdominals',
    'Cardio',
    'Full Body'
  ];

  const EQUIPMENT_LIST = [
    'Barbell',
    'Dumbbell',
    'Cable',
    'Machine',
    'Extension Machine',
    'Smith Machine',
    'EZ Bar',
    'Kettlebell',
    'Trap Bar',
    'Landmine',
    'Roman Chair / GHD',
    'Pull-Up / Dip Station',
    'Weight Plate',
    'Bodyweight',
    'Resistance Band',
    'TRX / Suspension',
    'Medicine Ball',
    'Swiss Ball / Ab Wheel',
    'Cardio Machine',
    'Plyo / Conditioning',
    'Other'
  ];

  const EXERCISE_TYPES = [
    { id: 'weight_reps', label: 'Beban & Reps (kg × reps)' },
    { id: 'weighted_bodyweight', label: 'Weighted Bodyweight (+kg × reps)' },
    { id: 'assisted_bodyweight', label: 'Assisted Bodyweight (-kg × reps)' },
    { id: 'reps_only', label: 'Bodyweight (Reps saja)' },
    { id: 'duration', label: 'Durasi (Detik)' },
    { id: 'distance_duration', label: 'Jarak & Durasi (km & menit)' }
  ];

  // Complete Hevy exercise library across all muscle groups and equipment categories
  const EXERCISES = [
    // =========================================================================
    // 1. CHEST
    // =========================================================================
    { id: 'ex-bench', name: 'Barbell Bench Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Bench_Press_-_Medium_Grip' },
    { id: 'ex-incline-bb-bench', name: 'Incline Barbell Bench Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Incline_Bench_Press_-_Medium_Grip' },
    { id: 'ex-decline-bb-bench', name: 'Decline Barbell Bench Press', muscle: 'Chest', secondary: ['Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Decline_Barbell_Bench_Press' },
    { id: 'ex-wide-bb-bench', name: 'Wide-Grip Barbell Bench Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Wide-Grip_Barbell_Bench_Press' },
    { id: 'ex-spoto-press', name: 'Spoto Press (Barbell)', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Bench_Press_-_Medium_Grip' },
    { id: 'ex-bb-floor-press', name: 'Barbell Floor Press', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Guillotine_Bench_Press' },
    { id: 'ex-db-bench', name: 'Dumbbell Bench Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Bench_Press' },
    { id: 'ex-incline-db', name: 'Incline Dumbbell Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Incline_Dumbbell_Press' },
    { id: 'ex-decline-db-bench', name: 'Decline Dumbbell Bench Press', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Decline_Dumbbell_Bench_Press' },
    { id: 'ex-neutral-db-bench', name: 'Neutral-Grip Dumbbell Bench Press', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Hammer_Grip_Incline_DB_Bench_Press' },
    { id: 'ex-hex-press', name: 'Dumbbell Squeeze Press (Hex Press)', muscle: 'Chest', secondary: ['Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Close-Grip_Dumbbell_Press' },
    { id: 'ex-db-floor-press', name: 'Dumbbell Floor Press', muscle: 'Chest', secondary: ['Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Floor_Press' },
    { id: 'ex-one-arm-db-bench', name: 'Single-Arm Dumbbell Bench Press', muscle: 'Chest', secondary: ['Triceps', 'Abdominals'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'One-Arm_Flat_Bench_Dumbbell_Flye' },
    { id: 'ex-db-fly', name: 'Dumbbell Chest Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Flyes' },
    { id: 'ex-incline-db-fly', name: 'Incline Dumbbell Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Incline_Dumbbell_Flyes' },
    { id: 'ex-decline-db-fly', name: 'Decline Dumbbell Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Decline_Dumbbell_Flyes' },
    { id: 'ex-around-the-world', name: 'Around the World (Dumbbell)', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Around_The_Worlds' },
    { id: 'ex-cable-fly', name: 'Cable Chest Fly (Crossover)', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Crossover' },
    { id: 'ex-high-cable-fly', name: 'High-to-Low Cable Chest Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Crossover' },
    { id: 'ex-low-cable-fly', name: 'Low-to-High Cable Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Low_Cable_Crossover' },
    { id: 'ex-seated-cable-fly', name: 'Seated Cable Chest Fly', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Flat_Bench_Cable_Flyes' },
    { id: 'ex-single-arm-cable-fly', name: 'Single-Arm Cable Chest Crossover', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Single-Arm_Cable_Crossover' },
    { id: 'ex-cable-chest-press', name: 'Standing Cable Chest Press', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Chest_Press' },
    { id: 'ex-pec-deck', name: 'Pec Deck Machine Fly', muscle: 'Chest', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Butterfly' },
    { id: 'ex-chest-press-mach', name: 'Seated Chest Press Machine', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Machine_Bench_Press' },
    { id: 'ex-iso-chest-press', name: 'Iso-Lateral Chest Press (Machine)', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Chest_Press' },
    { id: 'ex-iso-incline-press', name: 'Iso-Lateral Incline Chest Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Incline_Chest_Press' },
    { id: 'ex-iso-decline-press', name: 'Iso-Lateral Decline Chest Press', muscle: 'Chest', secondary: ['Triceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Decline_Chest_Press' },
    { id: 'ex-smith-bench', name: 'Smith Machine Bench Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Bench_Press' },
    { id: 'ex-smith-incline', name: 'Smith Machine Incline Press', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Incline_Bench_Press' },
    { id: 'ex-smith-decline', name: 'Smith Machine Decline Press', muscle: 'Chest', secondary: ['Triceps'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Decline_Press' },
    { id: 'ex-pushup', name: 'Push Up', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pushups' },
    { id: 'ex-weighted-pushup', name: 'Weighted Push Up', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Pushups' },
    { id: 'ex-incline-pushup', name: 'Incline Push Up (Hands Elevated)', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Incline_Push-Up' },
    { id: 'ex-decline-pushup', name: 'Decline Push Up (Feet Elevated)', muscle: 'Chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Decline_Push-Up' },
    { id: 'ex-wide-pushup', name: 'Wide-Grip Push Up', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Push-Up_Wide' },
    { id: 'ex-kneeling-pushup', name: 'Kneeling Push Up', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pushups' },
    { id: 'ex-archer-pushup', name: 'Archer Push Up', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pushups' },
    { id: 'ex-clap-pushup', name: 'Plyometric Clap Push Up', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Plyo_Push-up' },
    { id: 'ex-chest-dip', name: 'Chest Dip (Weighted)', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Dips_-_Chest_Version' },
    { id: 'ex-assisted-chest-dip', name: 'Assisted Chest Dip', muscle: 'Chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Machine', type: 'assisted_bodyweight', freeDbId: 'Dip_Machine' },
    { id: 'ex-svend-press', name: 'Svend Press (Plate Pinch Press)', muscle: 'Chest', secondary: ['Shoulders'], equipment: 'Other', type: 'weight_reps', freeDbId: 'Svend_Press' },

    // =========================================================================
    // 2. LATS
    // =========================================================================
    { id: 'ex-pullup', name: 'Pull Up', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pullups' },
    { id: 'ex-weighted-pullup', name: 'Weighted Pull Up', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Pullups' },
    { id: 'ex-assisted-pullup', name: 'Assisted Pull Up', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Machine', type: 'assisted_bodyweight', freeDbId: 'Band_Assisted_Pull-Up' },
    { id: 'ex-wide-pullup', name: 'Wide-Grip Pull Up', muscle: 'Lats', secondary: ['Upper Back', 'Biceps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Wide-Grip_Rear_Pull-Up' },
    { id: 'ex-neutral-pullup', name: 'Neutral-Grip Pull Up', muscle: 'Lats', secondary: ['Biceps', 'Forearms'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pullups' },
    { id: 'ex-chinup', name: 'Chin Up', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Chin-Up' },
    { id: 'ex-weighted-chinup', name: 'Weighted Chin Up', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Chin-Up' },
    { id: 'ex-assisted-chinup', name: 'Assisted Chin Up', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Machine', type: 'assisted_bodyweight', freeDbId: 'Chin-Up' },
    { id: 'ex-scapular-pullup', name: 'Scapular Pull Up', muscle: 'Lats', secondary: ['Upper Back', 'Traps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Scapular_Pull-Up' },
    { id: 'ex-lat-pulldown', name: 'Lat Pulldown (Wide Grip)', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Wide-Grip_Lat_Pulldown' },
    { id: 'ex-close-lat-pulldown', name: 'Close-Grip Lat Pulldown', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Close-Grip_Front_Lat_Pulldown' },
    { id: 'ex-rev-lat-pulldown', name: 'Reverse-Grip (Underhand) Lat Pulldown', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Underhand_Cable_Pulldowns' },
    { id: 'ex-vbar-lat-pulldown', name: 'Neutral-Grip (V-Bar) Lat Pulldown', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'V-Bar_Pulldown' },
    { id: 'ex-single-arm-pulldown', name: 'Single-Arm Cable Lat Pulldown', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'One_Arm_Lat_Pulldown' },
    { id: 'ex-kneeling-pulldown', name: 'Kneeling Cable Lat Pulldown', muscle: 'Lats', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Wide-Grip_Lat_Pulldown' },
    { id: 'ex-mach-lat-pulldown', name: 'Lat Pulldown Machine', muscle: 'Lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Machine_Lat_Pulldown' },
    { id: 'ex-iso-lat-pulldown', name: 'Iso-Lateral High Row / Pulldown', muscle: 'Lats', secondary: ['Upper Back', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_High_Row' },
    { id: 'ex-straight-arm-pulldown', name: 'Straight-Arm Cable Pulldown', muscle: 'Lats', secondary: ['Triceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Straight-Arm_Pulldown' },
    { id: 'ex-rope-straight-pulldown', name: 'Rope Straight-Arm Pulldown', muscle: 'Lats', secondary: ['Triceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Straight-Arm_Pulldown' },
    { id: 'ex-pullover-db', name: 'Dumbbell Pullover', muscle: 'Lats', secondary: ['Chest', 'Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Straight-Arm_Dumbbell_Pullover' },
    { id: 'ex-pullover-bb', name: 'Barbell Pullover', muscle: 'Lats', secondary: ['Chest', 'Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Bent-Arm_Barbell_Pullover' },
    { id: 'ex-pullover-mach', name: 'Lat Pullover Machine', muscle: 'Lats', secondary: ['Chest'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Cable_Seated_Lat_Pullover' },

    // =========================================================================
    // 3. UPPER BACK
    // =========================================================================
    { id: 'ex-bb-row', name: 'Barbell Bent-Over Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Bent_Over_Barbell_Row' },
    { id: 'ex-underhand-bb-row', name: 'Underhand (Yates) Barbell Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Reverse_Grip_Bent-Over_Rows' },
    { id: 'ex-pendlay-row', name: 'Pendlay Row', muscle: 'Upper Back', secondary: ['Lats', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Bent_Over_Barbell_Row' },
    { id: 'ex-seal-row-bb', name: 'Barbell Seal Row (Bench Supported)', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Incline_Bench_Pull' },
    { id: 'ex-landmine-row', name: 'Landmine Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'T-Bar_Row_with_Handle' },
    { id: 'ex-meadows-row', name: 'Meadows Row (Single-Arm Landmine)', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'One-Arm_Long_Bar_Row' },
    { id: 'ex-tbar-row', name: 'T-Bar Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Lying_T-Bar_Row' },
    { id: 'ex-chest-supp-tbar', name: 'Chest-Supported T-Bar Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Lying_T-Bar_Row' },
    { id: 'ex-one-arm-db-row', name: 'Single-Arm Dumbbell Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'One-Arm_Dumbbell_Row' },
    { id: 'ex-two-arm-db-row', name: 'Bent-Over Two-Arm Dumbbell Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps', 'Lower Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Bent_Over_Two-Dumbbell_Row' },
    { id: 'ex-chest-supported-row', name: 'Chest-Supported Dumbbell Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Incline_Row' },
    { id: 'ex-renegade-row', name: 'Dumbbell Renegade Row', muscle: 'Upper Back', secondary: ['Abdominals', 'Lats', 'Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Alternating_Renegade_Row' },
    { id: 'ex-gorilla-row', name: 'Kettlebell Gorilla Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps', 'Lower Back'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'Two-Arm_Kettlebell_Row' },
    { id: 'ex-seated-cable-row', name: 'Seated Cable Row (V-Bar)', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Seated_Cable_Rows' },
    { id: 'ex-wide-cable-row', name: 'Wide-Grip Seated Cable Row', muscle: 'Upper Back', secondary: ['Rear Delts', 'Traps', 'Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Seated_Cable_Rows' },
    { id: 'ex-single-arm-cable-row', name: 'Single-Arm Seated Cable Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Seated_One-arm_Cable_Pulley_Rows' },
    { id: 'ex-machine-row', name: 'Iso-Lateral Machine Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Iso_Row' },
    { id: 'ex-chest-supp-mach-row', name: 'Chest-Supported Machine Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Iso_Row' },
    { id: 'ex-low-row-mach', name: 'Iso-Lateral Low Row Machine', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Iso_Row' },
    { id: 'ex-smith-row', name: 'Smith Machine Bent-Over Row', muscle: 'Upper Back', secondary: ['Lats', 'Biceps'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Bent_Over_Row' },
    { id: 'ex-face-pull', name: 'Cable Face Pull', muscle: 'Upper Back', secondary: ['Shoulders', 'Traps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Face_Pull' },
    { id: 'ex-band-pull-apart', name: 'Resistance Band Pull-Apart', muscle: 'Upper Back', secondary: ['Shoulders', 'Traps'], equipment: 'Resistance Band', type: 'reps_only', freeDbId: 'Band_Pull_Apart' },
    { id: 'ex-inverted-row', name: 'Inverted Row', muscle: 'Upper Back', secondary: ['Biceps', 'Lats'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Inverted_Row' },

    // =========================================================================
    // 4. LOWER BACK
    // =========================================================================
    { id: 'ex-deadlift', name: 'Conventional Deadlift', muscle: 'Lower Back', secondary: ['Hamstrings', 'Glutes', 'Traps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Deadlift' },
    { id: 'ex-deficit-deadlift', name: 'Deficit Barbell Deadlift', muscle: 'Lower Back', secondary: ['Hamstrings', 'Glutes', 'Quadriceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Deficit_Deadlift' },
    { id: 'ex-paused-deadlift', name: 'Paused Barbell Deadlift', muscle: 'Lower Back', secondary: ['Hamstrings', 'Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Deadlift' },
    { id: 'ex-back-extension', name: 'Back Extension (Hyperextension)', muscle: 'Lower Back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Hyperextensions_Back_Extensions' },
    { id: 'ex-mach-back-ext', name: 'Machine Back Extension', muscle: 'Lower Back', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Hyperextensions_Back_Extensions' },
    { id: 'ex-reverse-hyper', name: 'Reverse Hyperextension', muscle: 'Lower Back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Reverse_Hyperextension' },
    { id: 'ex-superman', name: 'Superman Hold / Raise', muscle: 'Lower Back', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Superman' },
    { id: 'ex-good-morning', name: 'Barbell Good Morning', muscle: 'Lower Back', secondary: ['Hamstrings', 'Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Good_Morning' },
    { id: 'ex-seated-good-morning', name: 'Seated Barbell Good Morning', muscle: 'Lower Back', secondary: ['Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Seated_Good_Mornings' },

    // =========================================================================
    // 5. TRAPS
    // =========================================================================
    { id: 'ex-bb-shrug', name: 'Barbell Shrug', muscle: 'Traps', secondary: ['Forearms', 'Upper Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Shrug' },
    { id: 'ex-behind-back-shrug', name: 'Behind-the-Back Barbell Shrug', muscle: 'Traps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Shrug_Behind_The_Back' },
    { id: 'ex-db-shrug', name: 'Dumbbell Shrug', muscle: 'Traps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Shrug' },
    { id: 'ex-incline-db-shrug', name: 'Incline Dumbbell Shrug', muscle: 'Traps', secondary: ['Upper Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Incline_Shrug' },
    { id: 'ex-trap-bar-shrug', name: 'Trap Bar (Hex Bar) Shrug', muscle: 'Traps', secondary: ['Forearms'], equipment: 'Trap Bar', type: 'weight_reps', freeDbId: 'Barbell_Shrug' },
    { id: 'ex-cable-shrug', name: 'Cable Shrug', muscle: 'Traps', secondary: ['Forearms'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Shrugs' },
    { id: 'ex-smith-shrug', name: 'Smith Machine Shrug', muscle: 'Traps', secondary: ['Forearms'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Behind_the_Back_Shrug' },
    { id: 'ex-rack-pull', name: 'Rack Pull', muscle: 'Traps', secondary: ['Lower Back', 'Upper Back', 'Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Rack_Pulls' },

    // =========================================================================
    // 6. SHOULDERS
    // =========================================================================
    { id: 'ex-ohp', name: 'Barbell Overhead Press', muscle: 'Shoulders', secondary: ['Triceps', 'Upper Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Standing_Military_Press' },
    { id: 'ex-seated-bb-ohp', name: 'Seated Barbell Overhead Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Seated_Barbell_Military_Press' },
    { id: 'ex-push-press', name: 'Barbell Push Press', muscle: 'Shoulders', secondary: ['Triceps', 'Quadriceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Push_Press' },
    { id: 'ex-behind-neck-press', name: 'Behind-the-Neck Barbell Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Standing_Bradford_Press' },
    { id: 'ex-landmine-press', name: 'Single-Arm Landmine Shoulder Press', muscle: 'Shoulders', secondary: ['Triceps', 'Chest'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'One-Arm_Kettlebell_Push_Press' },
    { id: 'ex-z-press', name: 'Barbell Z Press (Floor Seated)', muscle: 'Shoulders', secondary: ['Triceps', 'Abdominals'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Seated_Barbell_Military_Press' },
    { id: 'ex-db-shoulder-press', name: 'Seated Dumbbell Shoulder Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Shoulder_Press' },
    { id: 'ex-standing-db-ohp', name: 'Standing Dumbbell Overhead Press', muscle: 'Shoulders', secondary: ['Triceps', 'Abdominals'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Standing_Dumbbell_Press' },
    { id: 'ex-one-arm-db-ohp', name: 'Single-Arm Dumbbell Shoulder Press', muscle: 'Shoulders', secondary: ['Triceps', 'Abdominals'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'One-Arm_Side_Laterals' },
    { id: 'ex-arnold-press', name: 'Arnold Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Arnold_Dumbbell_Press' },
    { id: 'ex-mach-shoulder-press', name: 'Machine Shoulder Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Machine_Shoulder_Military_Press' },
    { id: 'ex-iso-shoulder-press', name: 'Iso-Lateral Shoulder Press (Machine)', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leverage_Shoulder_Press' },
    { id: 'ex-smith-ohp', name: 'Smith Machine Overhead Press', muscle: 'Shoulders', secondary: ['Triceps'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Overhead_Shoulder_Press' },
    { id: 'ex-handstand-pushup', name: 'Handstand Push Up', muscle: 'Shoulders', secondary: ['Triceps', 'Traps'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Handstand_Push-Ups' },
    { id: 'ex-pike-pushup', name: 'Pike Push Up', muscle: 'Shoulders', secondary: ['Triceps', 'Chest'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Pike_Push_Press' },
    { id: 'ex-lat-raise', name: 'Dumbbell Lateral Raise', muscle: 'Shoulders', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Side_Lateral_Raise' },
    { id: 'ex-seated-lat-raise', name: 'Seated Dumbbell Lateral Raise', muscle: 'Shoulders', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Seated_Side_Lateral_Raise' },
    { id: 'ex-cable-lat-raise', name: 'Cable Lateral Raise', muscle: 'Shoulders', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Seated_Lateral_Raise' },
    { id: 'ex-behind-cable-lat-raise', name: 'Behind-the-Back Cable Lateral Raise', muscle: 'Shoulders', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Seated_Lateral_Raise' },
    { id: 'ex-mach-lat-raise', name: 'Lateral Raise Machine', muscle: 'Shoulders', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Side_Lateral_Raise' },
    { id: 'ex-lu-raise', name: 'Lu Raise (Full-ROM Plate/DB Lateral Raise)', muscle: 'Shoulders', secondary: ['Traps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Side_Lateral_Raise' },
    { id: 'ex-front-raise', name: 'Dumbbell Front Raise', muscle: 'Shoulders', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Front_Dumbbell_Raise' },
    { id: 'ex-bb-front-raise', name: 'Barbell Front Raise', muscle: 'Shoulders', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Front_Raise' },
    { id: 'ex-cable-front-raise', name: 'Cable Front Raise', muscle: 'Shoulders', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Front_Cable_Raise' },
    { id: 'ex-plate-front-raise', name: 'Weight Plate Front Raise', muscle: 'Shoulders', secondary: [], equipment: 'Other', type: 'weight_reps', freeDbId: 'Front_Plate_Raise' },
    { id: 'ex-rev-pec-deck', name: 'Reverse Pec Deck (Rear Delt)', muscle: 'Shoulders', secondary: ['Upper Back'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Reverse_Machine_Flyes' },
    { id: 'ex-rear-delt-fly', name: 'Bent-Over Dumbbell Rear Delt Fly', muscle: 'Shoulders', secondary: ['Upper Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Seated_Bent-Over_Rear_Delt_Raise' },
    { id: 'ex-incline-rear-delt', name: 'Chest-Supported Incline Rear Delt Fly', muscle: 'Shoulders', secondary: ['Upper Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Lying_Rear_Lateral_Raise' },
    { id: 'ex-cable-rear-delt-fly', name: 'High Cable Rear Delt Fly (Crossover)', muscle: 'Shoulders', secondary: ['Upper Back'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Rear_Delt_Fly' },
    { id: 'ex-upright-row', name: 'Cable Upright Row', muscle: 'Shoulders', secondary: ['Traps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Upright_Cable_Row' },
    { id: 'ex-bb-upright-row', name: 'Barbell Upright Row', muscle: 'Shoulders', secondary: ['Traps', 'Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Upright_Barbell_Row' },
    { id: 'ex-ez-upright-row', name: 'EZ-Bar Upright Row', muscle: 'Shoulders', secondary: ['Traps', 'Biceps'], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Upright_Row_-_With_Bands' },
    { id: 'ex-db-upright-row', name: 'Dumbbell Upright Row', muscle: 'Shoulders', secondary: ['Traps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Standing_Dumbbell_Upright_Row' },
    { id: 'ex-cable-ext-rot', name: 'Cable External Shoulder Rotation', muscle: 'Shoulders', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'External_Rotation_with_Cable' },

    // =========================================================================
    // 7. BICEPS
    // =========================================================================
    { id: 'ex-bb-curl', name: 'Barbell Bicep Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Curl' },
    { id: 'ex-wide-bb-curl', name: 'Wide-Grip Barbell Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Wide-Grip_Standing_Barbell_Curl' },
    { id: 'ex-close-bb-curl', name: 'Close-Grip Barbell Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Close-Grip_Standing_Barbell_Curl' },
    { id: 'ex-drag-curl', name: 'Barbell Drag Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Drag_Curl' },
    { id: 'ex-ez-curl', name: 'EZ-Bar Bicep Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'EZ-Bar_Curl' },
    { id: 'ex-close-ez-curl', name: 'Close-Grip EZ-Bar Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Close-Grip_EZ_Bar_Curl' },
    { id: 'ex-preacher-curl', name: 'EZ-Bar Preacher Curl', muscle: 'Biceps', secondary: [], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Preacher_Curl' },
    { id: 'ex-db-preacher-curl', name: 'Single-Arm Dumbbell Preacher Curl', muscle: 'Biceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'One_Arm_Dumbbell_Preacher_Curl' },
    { id: 'ex-mach-preacher-curl', name: 'Machine Preacher / Bicep Curl', muscle: 'Biceps', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Machine_Preacher_Curls' },
    { id: 'ex-cable-preacher-curl', name: 'Cable Preacher Curl', muscle: 'Biceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Preacher_Curl' },
    { id: 'ex-spider-curl-ez', name: 'EZ-Bar Spider Curl', muscle: 'Biceps', secondary: [], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Spider_Curl' },
    { id: 'ex-spider-curl-db', name: 'Incline Prone Dumbbell Spider Curl', muscle: 'Biceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Prone_Incline_Curl' },
    { id: 'ex-db-curl', name: 'Dumbbell Bicep Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Bicep_Curl' },
    { id: 'ex-alt-db-curl', name: 'Alternating Dumbbell Bicep Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Alternate_Bicep_Curl' },
    { id: 'ex-seated-db-curl', name: 'Seated Dumbbell Bicep Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Seated_Dumbbell_Curl' },
    { id: 'ex-incline-db-curl', name: 'Incline Dumbbell Curl', muscle: 'Biceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Incline_Dumbbell_Curl' },
    { id: 'ex-zottman-curl', name: 'Dumbbell Zottman Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Zottman_Curl' },
    { id: 'ex-waiter-curl', name: 'Dumbbell Waiter Curl', muscle: 'Biceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Bicep_Curl' },
    { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Hammer_Curls' },
    { id: 'ex-cross-hammer-curl', name: 'Cross-Body Dumbbell Hammer Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Cross_Body_Hammer_Curl' },
    { id: 'ex-rope-hammer-curl', name: 'Cable Rope Hammer Curl', muscle: 'Biceps', secondary: ['Forearms'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Hammer_Curls_-_Rope_Attachment' },
    { id: 'ex-conc-curl', name: 'Concentration Curl', muscle: 'Biceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Concentration_Curls' },
    { id: 'ex-cable-curl', name: 'Cable Bicep Curl (Bar)', muscle: 'Biceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Standing_Biceps_Cable_Curl' },
    { id: 'ex-single-cable-curl', name: 'Single-Arm Cable Bicep Curl', muscle: 'Biceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Standing_One-Arm_Cable_Curl' },
    { id: 'ex-bayesian-curl', name: 'Bayesian Cable Curl (Behind-the-Back)', muscle: 'Biceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Standing_One-Arm_Cable_Curl' },
    { id: 'ex-crucifix-curl', name: 'High Cable Double Bicep Curl', muscle: 'Biceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Overhead_Cable_Curl' },

    // =========================================================================
    // 8. TRICEPS
    // =========================================================================
    { id: 'ex-tricep-push', name: 'Tricep Rope Pushdown', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Triceps_Pushdown_-_Rope_Attachment' },
    { id: 'ex-tricep-bar-push', name: 'Tricep Straight-Bar Pushdown', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Triceps_Pushdown' },
    { id: 'ex-tricep-vbar-push', name: 'Tricep V-Bar Pushdown', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Triceps_Pushdown_-_V-Bar_Attachment' },
    { id: 'ex-rev-tricep-push', name: 'Reverse-Grip Tricep Pushdown', muscle: 'Triceps', secondary: ['Forearms'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Reverse_Grip_Triceps_Pushdown' },
    { id: 'ex-single-tricep-push', name: 'Single-Arm Cable Tricep Pushdown', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_One_Arm_Tricep_Extension' },
    { id: 'ex-overhead-cable-ext', name: 'Overhead Cable Tricep Extension (Rope)', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Rope_Overhead_Triceps_Extension' },
    { id: 'ex-single-oh-cable-ext', name: 'Single-Arm Overhead Cable Tricep Extension', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_One_Arm_Tricep_Extension' },
    { id: 'ex-skullcrusher', name: 'EZ-Bar Skullcrusher', muscle: 'Triceps', secondary: [], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'EZ-Bar_Skullcrusher' },
    { id: 'ex-bb-skullcrusher', name: 'Barbell Skullcrusher (Lying Tricep Extension)', muscle: 'Triceps', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Lying_Triceps_Press' },
    { id: 'ex-db-skullcrusher', name: 'Lying Dumbbell Tricep Extension (Skullcrusher)', muscle: 'Triceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Lying_Dumbbell_Tricep_Extension' },
    { id: 'ex-jm-press', name: 'Barbell JM Press', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'JM_Press' },
    { id: 'ex-tate-press', name: 'Dumbbell Tate Press', muscle: 'Triceps', secondary: ['Chest'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Tate_Press' },
    { id: 'ex-db-overhead-ext', name: 'Dumbbell Overhead Tricep Extension', muscle: 'Triceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Standing_Dumbbell_Triceps_Extension' },
    { id: 'ex-single-db-oh-ext', name: 'Single-Arm Dumbbell Overhead Tricep Extension', muscle: 'Triceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_One-Arm_Triceps_Extension' },
    { id: 'ex-ez-overhead-ext', name: 'Seated EZ-Bar Overhead Tricep Extension', muscle: 'Triceps', secondary: [], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension' },
    { id: 'ex-db-kickback', name: 'Dumbbell Tricep Kickback', muscle: 'Triceps', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Tricep_Dumbbell_Kickback' },
    { id: 'ex-cable-tricep-kickback', name: 'Cable Tricep Kickback', muscle: 'Triceps', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Tricep_Dumbbell_Kickback' },
    { id: 'ex-close-bench', name: 'Close-Grip Barbell Bench Press', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Close-Grip_Barbell_Bench_Press' },
    { id: 'ex-diamond-pushup', name: 'Diamond (Close-Grip) Push Up', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Close-Grip_Push-Up' },
    { id: 'ex-tricep-dip', name: 'Tricep Dip', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Dips_-_Triceps_Version' },
    { id: 'ex-bench-dip', name: 'Bench Dip', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Bench_Dips' },
    { id: 'ex-assisted-dip', name: 'Assisted Dip (Machine)', muscle: 'Triceps', secondary: ['Chest'], equipment: 'Machine', type: 'assisted_bodyweight', freeDbId: 'Dip_Machine' },
    { id: 'ex-mach-tricep-dip', name: 'Seated Tricep Dip Machine', muscle: 'Triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Dip_Machine' },
    { id: 'ex-mach-tricep-ext', name: 'Machine Tricep Extension', muscle: 'Triceps', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Machine_Triceps_Extension' },

    // =========================================================================
    // 9. FOREARMS
    // =========================================================================
    { id: 'ex-wrist-curl', name: 'Barbell Wrist Curl', muscle: 'Forearms', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench' },
    { id: 'ex-db-wrist-curl', name: 'Dumbbell Wrist Curl', muscle: 'Forearms', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench' },
    { id: 'ex-behind-back-wrist-curl', name: 'Behind-the-Back Barbell Wrist Curl', muscle: 'Forearms', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl' },
    { id: 'ex-rev-wrist-curl', name: 'Barbell Reverse Wrist Curl', muscle: 'Forearms', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Palms-Down_Wrist_Curl_Over_A_Bench' },
    { id: 'ex-db-rev-wrist-curl', name: 'Dumbbell Reverse Wrist Curl', muscle: 'Forearms', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench' },
    { id: 'ex-rev-curl', name: 'EZ-Bar Reverse Curl', muscle: 'Forearms', secondary: ['Biceps'], equipment: 'EZ Bar', type: 'weight_reps', freeDbId: 'Standing_Barbell_Reverse_Curl' },
    { id: 'ex-bb-rev-curl', name: 'Barbell Reverse Curl', muscle: 'Forearms', secondary: ['Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Standing_Barbell_Reverse_Curl' },
    { id: 'ex-db-rev-curl', name: 'Dumbbell Reverse Curl', muscle: 'Forearms', secondary: ['Biceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Standing_Dumbbell_Reverse_Curl' },
    { id: 'ex-cable-rev-curl', name: 'Cable Reverse Curl', muscle: 'Forearms', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Standing_Barbell_Reverse_Curl' },
    { id: 'ex-wrist-roller', name: 'Wrist Roller', muscle: 'Forearms', secondary: ['Shoulders'], equipment: 'Other', type: 'reps_only', freeDbId: 'Wrist_Roller' },
    { id: 'ex-plate-pinch', name: 'Weight Plate Pinch Hold', muscle: 'Forearms', secondary: [], equipment: 'Other', type: 'duration', freeDbId: 'Plate_Pinch' },
    { id: 'ex-dead-hang', name: 'Dead Hang', muscle: 'Forearms', secondary: ['Lats', 'Shoulders'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Pullups' },

    // =========================================================================
    // 10. QUADRICEPS
    // =========================================================================
    { id: 'ex-squat', name: 'Barbell Back Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Squat' },
    { id: 'ex-low-bar-squat', name: 'Low-Bar Barbell Back Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Full_Squat' },
    { id: 'ex-paused-squat', name: 'Paused Barbell Back Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Squat' },
    { id: 'ex-box-squat', name: 'Barbell Box Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Box_Squat' },
    { id: 'ex-safety-bar-squat', name: 'Safety Squat Bar (SSB) Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Upper Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Squat' },
    { id: 'ex-front-squat', name: 'Barbell Front Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Abdominals'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Front_Barbell_Squat' },
    { id: 'ex-zercher-squat', name: 'Barbell Zercher Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Upper Back', 'Biceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Zercher_Squats' },
    { id: 'ex-overhead-squat', name: 'Barbell Overhead Squat', muscle: 'Quadriceps', secondary: ['Shoulders', 'Glutes', 'Abdominals'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Overhead_Squat' },
    { id: 'ex-hack-squat', name: 'Hack Squat Machine', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Hack_Squat' },
    { id: 'ex-pendulum-squat', name: 'Pendulum Squat Machine', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Hack_Squat' },
    { id: 'ex-belt-squat', name: 'Belt Squat Machine', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Barbell_Squat' },
    { id: 'ex-sissy-squat', name: 'Sissy Squat', muscle: 'Quadriceps', secondary: ['Abdominals'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Weighted_Sissy_Squat' },
    { id: 'ex-leg-press', name: 'Leg Press (45-Degree)', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leg_Press' },
    { id: 'ex-horiz-leg-press', name: 'Horizontal Seated Leg Press Machine', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leg_Press' },
    { id: 'ex-single-leg-press', name: 'Single-Leg Press', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leg_Press' },
    { id: 'ex-leg-ext', name: 'Leg Extension', muscle: 'Quadriceps', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Leg_Extensions' },
    { id: 'ex-single-leg-ext', name: 'Single-Leg Extension', muscle: 'Quadriceps', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Single-Leg_Leg_Extension' },
    { id: 'ex-goblet-squat', name: 'Goblet Squat (Dumbbell)', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Goblet_Squat' },
    { id: 'ex-kb-goblet-squat', name: 'Kettlebell Goblet Squat', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'Kettlebell_Pistol_Squat' },
    { id: 'ex-db-squat', name: 'Dumbbell Squat', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Squat' },
    { id: 'ex-bulgarian-split', name: 'Bulgarian Split Squat (Dumbbell)', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Split_Squats' },
    { id: 'ex-bb-bulgarian-split', name: 'Barbell Bulgarian Split Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Side_Split_Squat' },
    { id: 'ex-bw-split-squat', name: 'Bodyweight Split Squat', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Split_Squats' },
    { id: 'ex-walking-lunge', name: 'Dumbbell Walking Lunge', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Lunges' },
    { id: 'ex-bb-walking-lunge', name: 'Barbell Walking Lunge', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Walking_Lunge' },
    { id: 'ex-reverse-lunge-db', name: 'Dumbbell Reverse Lunge', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Rear_Lunge' },
    { id: 'ex-reverse-lunge-bb', name: 'Barbell Reverse Lunge', muscle: 'Quadriceps', secondary: ['Glutes', 'Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Lunge' },
    { id: 'ex-bw-lunge', name: 'Bodyweight Lunge', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Bodyweight_Walking_Lunge' },
    { id: 'ex-db-step-up', name: 'Dumbbell Box Step Up', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Step_Ups' },
    { id: 'ex-bb-step-up', name: 'Barbell Step Up', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Step_Ups' },
    { id: 'ex-pistol-squat', name: 'Single-Leg Pistol Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Abdominals'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Kettlebell_Pistol_Squat' },
    { id: 'ex-bw-squat', name: 'Bodyweight Air Squat', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Bodyweight_Squat' },
    { id: 'ex-jump-squat', name: 'Jump Squat', muscle: 'Quadriceps', secondary: ['Glutes', 'Calves'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Freehand_Jump_Squat' },
    { id: 'ex-wall-sit', name: 'Wall Sit Hold', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Bodyweight_Squat' },
    { id: 'ex-smith-squat', name: 'Smith Machine Squat', muscle: 'Quadriceps', secondary: ['Glutes'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Squat' },

    // =========================================================================
    // 11. HAMSTRINGS
    // =========================================================================
    { id: 'ex-rdl', name: 'Romanian Deadlift (Barbell)', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Romanian_Deadlift' },
    { id: 'ex-db-rdl', name: 'Dumbbell Romanian Deadlift', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Romanian_Deadlift_With_Dumbbells' },
    { id: 'ex-single-leg-rdl-db', name: 'Single-Leg Dumbbell Romanian Deadlift', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Kettlebell_One-Legged_Deadlift' },
    { id: 'ex-smith-rdl', name: 'Smith Machine Romanian Deadlift', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Stiff-Legged_Deadlift' },
    { id: 'ex-stiff-dl', name: 'Stiff-Leg Deadlift (Barbell)', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Stiff-Legged_Barbell_Deadlift' },
    { id: 'ex-db-stiff-dl', name: 'Dumbbell Stiff-Leg Deadlift', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Stiff-Legged_Dumbbell_Deadlift' },
    { id: 'ex-leg-curl', name: 'Seated Leg Curl', muscle: 'Hamstrings', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Seated_Leg_Curl' },
    { id: 'ex-single-seated-leg-curl', name: 'Single-Leg Seated Leg Curl', muscle: 'Hamstrings', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Seated_Leg_Curl' },
    { id: 'ex-lying-leg-curl', name: 'Lying Leg Curl', muscle: 'Hamstrings', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Lying_Leg_Curls' },
    { id: 'ex-single-lying-leg-curl', name: 'Single-Leg Lying Leg Curl', muscle: 'Hamstrings', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Lying_Leg_Curls' },
    { id: 'ex-standing-leg-curl', name: 'Standing Single-Leg Curl Machine', muscle: 'Hamstrings', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Standing_Leg_Curl' },
    { id: 'ex-nordic-curl', name: 'Nordic Hamstring Curl', muscle: 'Hamstrings', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Natural_Glute_Ham_Raise' },
    { id: 'ex-ghr', name: 'Glute-Ham Raise (GHR)', muscle: 'Hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Natural_Glute_Ham_Raise' },
    { id: 'ex-ball-leg-curl', name: 'Swiss Ball Lying Hamstring Curl', muscle: 'Hamstrings', secondary: ['Glutes'], equipment: 'Other', type: 'reps_only', freeDbId: 'Ball_Leg_Curl' },

    // =========================================================================
    // 12. GLUTES
    // =========================================================================
    { id: 'ex-hip-thrust', name: 'Barbell Hip Thrust', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Hip_Thrust' },
    { id: 'ex-mach-hip-thrust', name: 'Hip Thrust Machine', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Barbell_Hip_Thrust' },
    { id: 'ex-smith-hip-thrust', name: 'Smith Machine Hip Thrust', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Barbell_Hip_Thrust' },
    { id: 'ex-db-hip-thrust', name: 'Dumbbell Hip Thrust', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Barbell_Hip_Thrust' },
    { id: 'ex-single-leg-hip-thrust', name: 'Single-Leg Hip Thrust', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Barbell_Hip_Thrust' },
    { id: 'ex-glute-bridge', name: 'Glute Bridge Machine', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Barbell_Glute_Bridge' },
    { id: 'ex-bb-glute-bridge', name: 'Barbell Glute Bridge', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Glute_Bridge' },
    { id: 'ex-bw-glute-bridge', name: 'Bodyweight Glute Bridge', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Butt_Lift_Bridge' },
    { id: 'ex-frog-pump', name: 'Dumbbell Frog Pump', muscle: 'Glutes', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Butt_Lift_Bridge' },
    { id: 'ex-cable-kickback', name: 'Cable Glute Kickback', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Glute_Kickback' },
    { id: 'ex-mach-kickback', name: 'Glute Kickback Machine', muscle: 'Glutes', secondary: ['Hamstrings'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Glute_Kickback' },
    { id: 'ex-donkey-kick', name: 'Bodyweight Donkey Kick', muscle: 'Glutes', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Glute_Kickback' },
    { id: 'ex-cable-pull-through', name: 'Cable Pull-Through', muscle: 'Glutes', secondary: ['Hamstrings', 'Lower Back'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Pull_Through' },
    { id: 'ex-sumo-deadlift', name: 'Sumo Deadlift', muscle: 'Glutes', secondary: ['Quadriceps', 'Adductors', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Sumo_Deadlift' },
    { id: 'ex-db-sumo-squat', name: 'Dumbbell Sumo Squat', muscle: 'Glutes', secondary: ['Quadriceps', 'Adductors'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Plie_Dumbbell_Squat' },
    { id: 'ex-curtsy-lunge', name: 'Dumbbell Curtsy Lunge', muscle: 'Glutes', secondary: ['Quadriceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Lunges' },

    // =========================================================================
    // 13. CALVES
    // =========================================================================
    { id: 'ex-standing-calf', name: 'Standing Calf Raise (Machine)', muscle: 'Calves', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Standing_Calf_Raises' },
    { id: 'ex-bb-standing-calf', name: 'Barbell Standing Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Rocking_Standing_Calf_Raise' },
    { id: 'ex-db-standing-calf', name: 'Dumbbell Standing Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Standing_Dumbbell_Calf_Raise' },
    { id: 'ex-smith-standing-calf', name: 'Smith Machine Standing Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Smith Machine', type: 'weight_reps', freeDbId: 'Smith_Machine_Calf_Raise' },
    { id: 'ex-bw-standing-calf', name: 'Single-Leg / Bodyweight Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Standing_Calf_Raises' },
    { id: 'ex-seated-calf', name: 'Seated Calf Raise (Machine)', muscle: 'Calves', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Seated_Calf_Raise' },
    { id: 'ex-bb-seated-calf', name: 'Barbell Seated Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Barbell_Seated_Calf_Raise' },
    { id: 'ex-legpress-calf', name: 'Leg Press Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Calf_Press_On_The_Leg_Press_Machine' },
    { id: 'ex-donkey-calf', name: 'Donkey Calf Raise', muscle: 'Calves', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Donkey_Calf_Raises' },
    { id: 'ex-tibialis-raise', name: 'Tibialis Raise', muscle: 'Calves', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Anterior_Tibialis-SMR' },

    // =========================================================================
    // 14. ADDUCTORS & ABDUCTORS
    // =========================================================================
    { id: 'ex-hip-adduction', name: 'Hip Adduction Machine', muscle: 'Adductors', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Thigh_Adductor' },
    { id: 'ex-cable-hip-adduction', name: 'Cable Standing Hip Adduction', muscle: 'Adductors', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Hip_Adduction' },
    { id: 'ex-copenhagen-plank', name: 'Copenhagen Adductor Plank', muscle: 'Adductors', secondary: ['Abdominals'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Side_Bridge' },
    { id: 'ex-lateral-lunge', name: 'Dumbbell Lateral (Side) Lunge', muscle: 'Adductors', secondary: ['Quadriceps', 'Glutes'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Lunges' },
    { id: 'ex-hip-abduction', name: 'Hip Abduction Machine', muscle: 'Abductors', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Thigh_Abductor' },
    { id: 'ex-cable-hip-abduction', name: 'Cable Standing Hip Abduction', muscle: 'Abductors', secondary: ['Glutes'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Thigh_Abductor' },
    { id: 'ex-banded-clamshell', name: 'Banded Clamshell / Lateral Band Walk', muscle: 'Abductors', secondary: ['Glutes'], equipment: 'Resistance Band', type: 'reps_only', freeDbId: 'Clam' },

    // =========================================================================
    // 15. ABDOMINALS
    // =========================================================================
    { id: 'ex-cable-crunch', name: 'Kneeling Cable Crunch', muscle: 'Abdominals', secondary: [], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Cable_Crunch' },
    { id: 'ex-mach-crunch', name: 'Abdominal Crunch Machine', muscle: 'Abdominals', secondary: [], equipment: 'Machine', type: 'weight_reps', freeDbId: 'Ab_Crunch_Machine' },
    { id: 'ex-hanging-leg-raise', name: 'Hanging Leg Raise', muscle: 'Abdominals', secondary: ['Forearms'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Hanging_Leg_Raise' },
    { id: 'ex-hanging-knee-raise', name: 'Hanging Knee Raise', muscle: 'Abdominals', secondary: ['Forearms'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Hanging_Leg_Raise' },
    { id: 'ex-toes-to-bar', name: 'Toes to Bar', muscle: 'Abdominals', secondary: ['Lats', 'Forearms'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Hanging_Pike' },
    { id: 'ex-captains-chair-raise', name: "Captain's Chair Leg / Knee Raise", muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Knee_Hip_Raise_On_Parallel_Bars' },
    { id: 'ex-lying-leg-raise', name: 'Lying Floor / Bench Leg Raise', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Flat_Bench_Lying_Leg_Raise' },
    { id: 'ex-reverse-crunch', name: 'Reverse Crunch', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Reverse_Crunch' },
    { id: 'ex-dragon-flag', name: 'Dragon Flag', muscle: 'Abdominals', secondary: ['Lats'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Flat_Bench_Lying_Leg_Raise' },
    { id: 'ex-v-up', name: 'V-Up (Jackknife Sit-Up)', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Jackknife_Sit-Up' },
    { id: 'ex-dead-bug', name: 'Dead Bug', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Dead_Bug' },
    { id: 'ex-ab-wheel', name: 'Ab Wheel Rollout', muscle: 'Abdominals', secondary: ['Lats', 'Shoulders'], equipment: 'Other', type: 'reps_only', freeDbId: 'Ab_Roller' },
    { id: 'ex-bb-rollout', name: 'Barbell Ab Rollout', muscle: 'Abdominals', secondary: ['Lats'], equipment: 'Barbell', type: 'reps_only', freeDbId: 'Barbell_Ab_Rollout' },
    { id: 'ex-crunch', name: 'Bodyweight Crunch', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Crunches' },
    { id: 'ex-situp', name: 'Sit-Up', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Sit-Up' },
    { id: 'ex-decline-crunch', name: 'Decline Bench Crunch / Sit-Up', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'weighted_bodyweight', freeDbId: 'Decline_Crunch' },
    { id: 'ex-bicycle-crunch', name: 'Bicycle Crunch', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Air_Bike' },
    { id: 'ex-heel-touch', name: 'Alternate Heel Touchers', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Alternate_Heel_Touchers' },
    { id: 'ex-plank', name: 'Plank', muscle: 'Abdominals', secondary: ['Shoulders'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Plank' },
    { id: 'ex-weighted-plank', name: 'Weighted Plank', muscle: 'Abdominals', secondary: ['Shoulders'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Plank' },
    { id: 'ex-side-plank', name: 'Side Plank', muscle: 'Abdominals', secondary: ['Shoulders'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Side_Bridge' },
    { id: 'ex-mountain-climber', name: 'Mountain Climber', muscle: 'Abdominals', secondary: ['Cardio', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Mountain_Climbers' },
    { id: 'ex-l-sit', name: 'L-Sit Hold', muscle: 'Abdominals', secondary: ['Triceps', 'Quadriceps'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Knee_Hip_Raise_On_Parallel_Bars' },
    { id: 'ex-russian-twist', name: 'Weighted Russian Twist', muscle: 'Abdominals', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Russian_Twist' },
    { id: 'ex-bw-russian-twist', name: 'Bodyweight Russian Twist', muscle: 'Abdominals', secondary: [], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Russian_Twist' },
    { id: 'ex-cable-woodchop', name: 'Cable Woodchopper', muscle: 'Abdominals', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Standing_Cable_Wood_Chop' },
    { id: 'ex-pallof-press', name: 'Cable Pallof Press', muscle: 'Abdominals', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps', freeDbId: 'Pallof_Press_With_Rotation' },
    { id: 'ex-db-side-bend', name: 'Dumbbell Side Bend', muscle: 'Abdominals', secondary: [], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Side_Bend' },

    // =========================================================================
    // 16. CARDIO
    // =========================================================================
    { id: 'ex-treadmill', name: 'Treadmill Run', muscle: 'Cardio', secondary: ['Quadriceps', 'Calves'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Running_Treadmill' },
    { id: 'ex-incline-walk', name: 'Incline Treadmill Walk', muscle: 'Cardio', secondary: ['Calves', 'Glutes'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Walking_Treadmill' },
    { id: 'ex-outdoor-run', name: 'Outdoor Run / Jogging', muscle: 'Cardio', secondary: ['Quadriceps', 'Calves'], equipment: 'Bodyweight', type: 'distance_duration', freeDbId: 'Jogging_Treadmill' },
    { id: 'ex-sprint', name: 'Sprint Interval', muscle: 'Cardio', secondary: ['Quadriceps', 'Hamstrings', 'Glutes'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Running_Treadmill' },
    { id: 'ex-stationary-bike', name: 'Stationary Bike', muscle: 'Cardio', secondary: ['Quadriceps'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Bicycling_Stationary' },
    { id: 'ex-air-bike', name: 'Air Bike (Assault Bike)', muscle: 'Cardio', secondary: ['Quadriceps', 'Shoulders', 'Upper Back'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Air_Bike' },
    { id: 'ex-recumbent-bike', name: 'Recumbent Bike', muscle: 'Cardio', secondary: ['Quadriceps'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Recumbent_Bike' },
    { id: 'ex-rowing-mach', name: 'Rowing Machine (RowErg)', muscle: 'Cardio', secondary: ['Upper Back', 'Quadriceps'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Rowing_Stationary' },
    { id: 'ex-skierg', name: 'SkiErg Machine', muscle: 'Cardio', secondary: ['Lats', 'Triceps', 'Abdominals'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Rowing_Stationary' },
    { id: 'ex-elliptical', name: 'Elliptical Cross Trainer', muscle: 'Cardio', secondary: ['Quadriceps', 'Glutes'], equipment: 'Cardio Machine', type: 'distance_duration', freeDbId: 'Elliptical_Trainer' },
    { id: 'ex-stairmaster', name: 'Stair Climber (StairMaster)', muscle: 'Cardio', secondary: ['Quadriceps', 'Glutes', 'Calves'], equipment: 'Cardio Machine', type: 'duration', freeDbId: 'Stairmaster' },
    { id: 'ex-jump-rope', name: 'Jump Rope', muscle: 'Cardio', secondary: ['Calves'], equipment: 'Other', type: 'duration', freeDbId: 'Rope_Jumping' },
    { id: 'ex-double-unders', name: 'Double Unders (Jump Rope)', muscle: 'Cardio', secondary: ['Calves', 'Shoulders'], equipment: 'Other', type: 'reps_only', freeDbId: 'Rope_Jumping' },
    { id: 'ex-jumping-jacks', name: 'Jumping Jacks', muscle: 'Cardio', secondary: ['Calves', 'Shoulders'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Star_Jump' },
    { id: 'ex-high-knees', name: 'High Knees', muscle: 'Cardio', secondary: ['Quadriceps', 'Abdominals'], equipment: 'Bodyweight', type: 'duration', freeDbId: 'Running_Treadmill' },
    { id: 'ex-box-jump', name: 'Plyometric Box Jump', muscle: 'Cardio', secondary: ['Quadriceps', 'Glutes', 'Calves'], equipment: 'Other', type: 'reps_only', freeDbId: 'Box_Jump_Multiple_Response' },
    { id: 'ex-battle-ropes', name: 'Battle Ropes', muscle: 'Cardio', secondary: ['Shoulders', 'Upper Back', 'Forearms'], equipment: 'Other', type: 'duration', freeDbId: 'Battling_Ropes' },

    // =========================================================================
    // 17. FULL BODY
    // =========================================================================
    { id: 'ex-kb-swing', name: 'Kettlebell Swing', muscle: 'Full Body', secondary: ['Hamstrings', 'Glutes', 'Lower Back'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'One-Arm_Kettlebell_Swings' },
    { id: 'ex-single-kb-swing', name: 'Single-Arm Kettlebell Swing', muscle: 'Full Body', secondary: ['Hamstrings', 'Glutes', 'Shoulders'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'One-Arm_Kettlebell_Swings' },
    { id: 'ex-kb-snatch', name: 'Kettlebell Snatch', muscle: 'Full Body', secondary: ['Shoulders', 'Glutes', 'Hamstrings'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'One-Arm_Kettlebell_Snatch' },
    { id: 'ex-kb-clean-press', name: 'Kettlebell Clean & Press', muscle: 'Full Body', secondary: ['Shoulders', 'Glutes', 'Quadriceps'], equipment: 'Kettlebell', type: 'weight_reps', freeDbId: 'One-Arm_Kettlebell_Clean_and_Jerk' },
    { id: 'ex-trap-dl', name: 'Trap Bar (Hex Bar) Deadlift', muscle: 'Full Body', secondary: ['Quadriceps', 'Glutes', 'Lower Back', 'Traps'], equipment: 'Trap Bar', type: 'weight_reps', freeDbId: 'Trap_Bar_Deadlift' },
    { id: 'ex-burpee', name: 'Burpee', muscle: 'Full Body', secondary: ['Chest', 'Quadriceps', 'Cardio'], equipment: 'Bodyweight', type: 'reps_only', freeDbId: 'Bodyweight_Squat' },
    { id: 'ex-devils-press', name: "Dumbbell Devil's Press", muscle: 'Full Body', secondary: ['Chest', 'Shoulders', 'Glutes'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Clean_and_Press' },
    { id: 'ex-clean-press', name: 'Barbell Clean & Press', muscle: 'Full Body', secondary: ['Shoulders', 'Quadriceps', 'Upper Back', 'Glutes'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Clean_and_Press' },
    { id: 'ex-power-clean', name: 'Barbell Power Clean', muscle: 'Full Body', secondary: ['Hamstrings', 'Glutes', 'Traps', 'Quadriceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Power_Clean' },
    { id: 'ex-hang-clean', name: 'Barbell Hang Clean', muscle: 'Full Body', secondary: ['Traps', 'Glutes', 'Quadriceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Hang_Clean' },
    { id: 'ex-bb-snatch', name: 'Barbell Snatch', muscle: 'Full Body', secondary: ['Shoulders', 'Quadriceps', 'Glutes', 'Upper Back'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Power_Snatch' },
    { id: 'ex-db-snatch', name: 'Single-Arm Dumbbell Snatch', muscle: 'Full Body', secondary: ['Shoulders', 'Glutes', 'Hamstrings'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Clean' },
    { id: 'ex-bb-thruster', name: 'Barbell Thruster', muscle: 'Full Body', secondary: ['Quadriceps', 'Shoulders', 'Glutes', 'Triceps'], equipment: 'Barbell', type: 'weight_reps', freeDbId: 'Thrusters' },
    { id: 'ex-db-thruster', name: 'Dumbbell Thruster', muscle: 'Full Body', secondary: ['Quadriceps', 'Shoulders', 'Glutes', 'Triceps'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Dumbbell_Squat_To_Shoulder_Press' },
    { id: 'ex-wall-ball', name: 'Medicine Ball Wall Ball Shot', muscle: 'Full Body', secondary: ['Quadriceps', 'Shoulders', 'Glutes'], equipment: 'Other', type: 'weight_reps', freeDbId: 'Thrusters' },
    { id: 'ex-med-ball-slam', name: 'Medicine Ball Overhead Slam', muscle: 'Full Body', secondary: ['Lats', 'Abdominals', 'Shoulders'], equipment: 'Other', type: 'reps_only', freeDbId: 'Overhead_Slam' },
    { id: 'ex-farmer-walk', name: 'Dumbbell Farmers Walk', muscle: 'Full Body', secondary: ['Forearms', 'Traps', 'Abdominals'], equipment: 'Dumbbell', type: 'weight_reps', freeDbId: 'Farmers_Walk' },
    { id: 'ex-trap-farmer-walk', name: 'Trap Bar Farmers Walk', muscle: 'Full Body', secondary: ['Forearms', 'Traps', 'Quadriceps'], equipment: 'Trap Bar', type: 'weight_reps', freeDbId: 'Farmers_Walk' },
    { id: 'ex-sled-push', name: 'Prowler Sled Push', muscle: 'Full Body', secondary: ['Quadriceps', 'Glutes', 'Calves', 'Cardio'], equipment: 'Plyo / Conditioning', type: 'weight_reps', freeDbId: 'Prowler_Sprint' },

    // =========================================================================
    // 18. EXTENDED LIBRARY — CHEST, BACK, SHOULDERS, ARMS, LEGS, CORE, CARDIO
    // =========================================================================
    // Chest — Upper, Mid, Lower, Isolation
    { id: 'ex-incline-cable-fly', name: 'Incline Bench Cable Fly', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-mach-incline-press', name: 'Incline Chest Press Machine', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-landmine-chest-press', name: 'Kneeling / Standing Landmine Chest Press', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Shoulders', 'Triceps'], equipment: 'Landmine', type: 'weight_reps' },
    { id: 'ex-incline-hex-press', name: 'Incline Dumbbell Squeeze Press (Hex Press)', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-rev-grip-bench', name: 'Reverse-Grip Barbell Bench Press', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-incline-plate-press', name: 'Incline Plate Pinch Press (Svend)', muscle: 'Chest', subMuscle: 'upper_chest', secondary: ['Shoulders'], equipment: 'Weight Plate', type: 'weight_reps' },
    { id: 'ex-larsen-press', name: 'Larsen Press (Feet-Up Barbell Bench)', muscle: 'Chest', subMuscle: 'mid_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-flat-cable-bench', name: 'Flat Bench Cable Chest Press', muscle: 'Chest', subMuscle: 'mid_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-trx-chest-press', name: 'TRX Suspension Chest Press', muscle: 'Chest', subMuscle: 'mid_chest', secondary: ['Triceps', 'Shoulders', 'Abdominals'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-trx-chest-fly', name: 'TRX Suspension Chest Fly', muscle: 'Chest', subMuscle: 'chest_isolation', secondary: ['Shoulders', 'Abdominals'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-band-chest-press', name: 'Resistance Band Chest Press', muscle: 'Chest', subMuscle: 'mid_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-band-chest-fly', name: 'Resistance Band Chest Fly', muscle: 'Chest', subMuscle: 'chest_isolation', secondary: ['Shoulders'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-medball-chest-pass', name: 'Medicine Ball Explosive Chest Pass', muscle: 'Chest', subMuscle: 'mid_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Medicine Ball', type: 'weight_reps' },
    { id: 'ex-mach-decline-press', name: 'Decline Chest Press Machine', muscle: 'Chest', subMuscle: 'lower_chest', secondary: ['Triceps'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-decline-cable-press', name: 'Decline Bench Cable Press', muscle: 'Chest', subMuscle: 'lower_chest', secondary: ['Triceps'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-straight-bar-dip', name: 'Straight Bar Dip', muscle: 'Chest', subMuscle: 'lower_chest', secondary: ['Triceps', 'Shoulders'], equipment: 'Pull-Up / Dip Station', type: 'weighted_bodyweight' },
    { id: 'ex-single-pec-deck', name: 'Single-Arm Pec Deck Fly', muscle: 'Chest', subMuscle: 'chest_isolation', secondary: ['Shoulders'], equipment: 'Machine', type: 'weight_reps' },

    // Back — Lats, Upper Back, Lower Back (Extension & Roman Chair), Traps
    { id: 'ex-commando-pullup', name: 'Commando Pull Up', muscle: 'Lats', subMuscle: 'lats', secondary: ['Biceps', 'Upper Back', 'Forearms'], equipment: 'Pull-Up / Dip Station', type: 'reps_only' },
    { id: 'ex-chest-to-bar-pullup', name: 'Chest-to-Bar Pull Up', muscle: 'Lats', subMuscle: 'lats', secondary: ['Upper Back', 'Biceps'], equipment: 'Pull-Up / Dip Station', type: 'reps_only' },
    { id: 'ex-assisted-neutral-pullup', name: 'Assisted Neutral-Grip Pull Up', muscle: 'Lats', subMuscle: 'lats', secondary: ['Biceps', 'Upper Back'], equipment: 'Machine', type: 'assisted_bodyweight' },
    { id: 'ex-single-mach-pulldown', name: 'Single-Arm Machine Lat Pulldown', muscle: 'Lats', subMuscle: 'lats', secondary: ['Biceps'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-iliac-lat-pulldown', name: 'Iliac Single-Arm Cable Lat Pulldown', muscle: 'Lats', subMuscle: 'lats', secondary: ['Biceps'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-kayak-cable-row', name: 'Cable Kayak Lat Row', muscle: 'Lats', subMuscle: 'lats', secondary: ['Abdominals', 'Upper Back'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-band-lat-pulldown', name: 'Resistance Band Lat Pulldown', muscle: 'Lats', subMuscle: 'lats', secondary: ['Biceps'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-cable-pullover', name: 'Lying / Standing Cable Lat Pullover', muscle: 'Lats', subMuscle: 'lats', secondary: ['Triceps', 'Chest'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-trx-row', name: 'TRX Suspension Inverted Row', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Lats', 'Biceps', 'Forearms'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-cable-high-row', name: 'High-to-Low Cable Rope Row', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Lats', 'Shoulders', 'Biceps'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-mach-high-row', name: 'Seated High Row Machine', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Lats', 'Biceps'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-kelso-shrug', name: 'Chest-Supported Kelso Shrug', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Traps'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-batwing-row', name: 'Dumbbell Batwing Row (Isometric Hold)', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Traps', 'Shoulders'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-kroc-row', name: 'Kroc Row (Heavy Single-Arm Dumbbell)', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Lats', 'Forearms', 'Traps'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-band-seated-row', name: 'Resistance Band Seated Row', muscle: 'Upper Back', subMuscle: 'upper_back', secondary: ['Lats', 'Biceps'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-weighted-back-ext', name: 'Weighted 45° Back Extension (Roman Chair)', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Roman Chair / GHD', type: 'weight_reps' },
    { id: 'ex-single-leg-back-ext', name: 'Single-Leg Back Extension (Roman Chair)', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Roman Chair / GHD', type: 'reps_only' },
    { id: 'ex-iso-back-ext-hold', name: 'Roman Chair Back Extension Isometric Hold', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Roman Chair / GHD', type: 'duration' },
    { id: 'ex-plate-back-ext', name: 'Weight Plate 45° Hyperextension', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Weight Plate', type: 'weight_reps' },
    { id: 'ex-ghd-back-ext', name: 'GHD Back Extension', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Glutes', 'Hamstrings'], equipment: 'Roman Chair / GHD', type: 'reps_only' },
    { id: 'ex-bird-dog', name: 'Bird Dog (Core & Lower Back Extension)', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Abdominals', 'Glutes'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-kb-good-morning', name: 'Kettlebell Good Morning', muscle: 'Lower Back', subMuscle: 'lower_back', secondary: ['Hamstrings', 'Glutes'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-prone-y-raise', name: 'Prone Incline Y-Raise (Lower Traps)', muscle: 'Traps', subMuscle: 'traps', secondary: ['Shoulders', 'Upper Back'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-cable-y-raise', name: 'Cable Y-Raise (Lower Traps)', muscle: 'Traps', subMuscle: 'traps', secondary: ['Shoulders', 'Upper Back'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-hex-power-shrug', name: 'Trap Bar Power Shrug', muscle: 'Traps', subMuscle: 'traps', secondary: ['Forearms', 'Upper Back'], equipment: 'Trap Bar', type: 'weight_reps' },
    { id: 'ex-plate-shrug', name: 'Weight Plate Shrug', muscle: 'Traps', subMuscle: 'traps', secondary: ['Forearms'], equipment: 'Weight Plate', type: 'weight_reps' },

    // Shoulders — Overhead, Front, Side, Rear
    { id: 'ex-kb-ohp', name: 'Single-Arm Kettlebell Overhead Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps', 'Abdominals'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-double-kb-push-press', name: 'Double Kettlebell Push Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps', 'Quadriceps'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-viking-press', name: 'Landmine Viking Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps', 'Chest'], equipment: 'Landmine', type: 'weight_reps' },
    { id: 'ex-bradford-press', name: 'Barbell Bradford Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-cable-ohp', name: 'Cable Overhead Shoulder Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-band-ohp', name: 'Resistance Band Overhead Press', muscle: 'Shoulders', subMuscle: 'overhead_press', secondary: ['Triceps'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-alt-front-raise', name: 'Alternating Dumbbell Front Raise', muscle: 'Shoulders', subMuscle: 'front_delt', secondary: ['Chest'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-incline-front-raise', name: 'Incline Bench Dumbbell Front Raise', muscle: 'Shoulders', subMuscle: 'front_delt', secondary: [], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-single-cable-front-raise', name: 'Single-Arm Cable Front Raise', muscle: 'Shoulders', subMuscle: 'front_delt', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-leaning-lat-raise', name: 'Leaning Single-Arm Dumbbell Lateral Raise', muscle: 'Shoulders', subMuscle: 'side_delt', secondary: [], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-incline-side-lat-raise', name: 'Side-Lying Incline Dumbbell Lateral Raise', muscle: 'Shoulders', subMuscle: 'side_delt', secondary: [], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-egyptian-cable-lat', name: 'Egyptian Leaning Cable Lateral Raise', muscle: 'Shoulders', subMuscle: 'side_delt', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-band-lat-raise', name: 'Resistance Band Lateral Raise', muscle: 'Shoulders', subMuscle: 'side_delt', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-rear-delt-cable-row', name: 'High-Elbow Rear Delt Cable Row', muscle: 'Shoulders', subMuscle: 'rear_delt', secondary: ['Upper Back'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-trx-rear-delt', name: 'TRX Rear Delt T-Fly', muscle: 'Shoulders', subMuscle: 'rear_delt', secondary: ['Upper Back'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-band-face-pull', name: 'Resistance Band Face Pull', muscle: 'Shoulders', subMuscle: 'rear_delt', secondary: ['Upper Back'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-db-rear-delt-row', name: 'Dumbbell Rear Delt Row', muscle: 'Shoulders', subMuscle: 'rear_delt', secondary: ['Upper Back'], equipment: 'Dumbbell', type: 'weight_reps' },

    // Arms — Biceps, Triceps (including all Extension variations), Forearms
    { id: 'ex-incline-hammer-curl', name: 'Incline Dumbbell Hammer Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-preacher-hammer-curl', name: 'Preacher Dumbbell Hammer Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-strict-wall-curl', name: 'Strict Wall Barbell Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-21s-curl', name: '21s Barbell / EZ-Bar Bicep Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'EZ Bar', type: 'weight_reps' },
    { id: 'ex-trx-bicep-curl', name: 'TRX Suspension Bicep Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-band-bicep-curl', name: 'Resistance Band Bicep Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-single-mach-curl', name: 'Single-Arm Machine Bicep Curl', muscle: 'Biceps', subMuscle: 'biceps', secondary: ['Forearms'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-weighted-tricep-dip', name: 'Weighted Tricep Dip', muscle: 'Triceps', subMuscle: 'triceps', secondary: ['Chest', 'Shoulders'], equipment: 'Pull-Up / Dip Station', type: 'weighted_bodyweight' },
    { id: 'ex-incline-skullcrusher', name: 'Incline EZ-Bar Tricep Extension (Skullcrusher)', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'EZ Bar', type: 'weight_reps' },
    { id: 'ex-cable-oh-bar-ext', name: 'Overhead Cable Tricep Extension (Straight Bar)', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-katana-tricep-ext', name: 'Katana Dual-Cable Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-cross-cable-tricep-ext', name: 'Cross-Body Single-Arm Cable Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-lying-cable-tricep-ext', name: 'Lying Cable Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-mach-oh-tricep-ext', name: 'Overhead Machine Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Extension Machine', type: 'weight_reps' },
    { id: 'ex-band-tricep-pushdown', name: 'Resistance Band Tricep Pushdown', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-band-oh-tricep-ext', name: 'Resistance Band Overhead Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-trx-tricep-ext', name: 'TRX Suspension Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: ['Abdominals'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-bw-tricep-ext', name: 'Bodyweight Bar Tricep Extension', muscle: 'Triceps', subMuscle: 'triceps', secondary: ['Abdominals'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-cable-wrist-curl', name: 'Cable Wrist Curl', muscle: 'Forearms', subMuscle: 'forearms', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-cable-rev-wrist-curl', name: 'Cable Reverse Wrist Curl (Wrist Extension)', muscle: 'Forearms', subMuscle: 'forearms', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-db-pronation', name: 'Dumbbell Forearm Pronation & Supination', muscle: 'Forearms', subMuscle: 'forearms', secondary: [], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-db-finger-curl', name: 'Dumbbell Finger Curl', muscle: 'Forearms', subMuscle: 'forearms', secondary: [], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-towel-hang', name: 'Towel Dead Hang / Grip Hold', muscle: 'Forearms', subMuscle: 'forearms', secondary: ['Lats'], equipment: 'Pull-Up / Dip Station', type: 'duration' },

    // Legs — Quads (including Leg Extension variations), Hamstrings, Glutes (including Hip Extension), Calves, Adductors/Abductors
    { id: 'ex-v-squat', name: 'V-Squat Machine', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-heel-elev-goblet', name: 'Heel-Elevated Goblet Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-smith-bulgarian', name: 'Smith Machine Bulgarian Split Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes', 'Hamstrings'], equipment: 'Smith Machine', type: 'weight_reps' },
    { id: 'ex-smith-front-squat', name: 'Smith Machine Front Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes'], equipment: 'Smith Machine', type: 'weight_reps' },
    { id: 'ex-cable-leg-ext', name: 'Seated Cable Leg Extension', muscle: 'Quadriceps', subMuscle: 'quads', secondary: [], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-band-leg-ext', name: 'Resistance Band Seated Leg Extension', muscle: 'Quadriceps', subMuscle: 'quads', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-iso-leg-ext-hold', name: 'Isometric Leg Extension Hold', muscle: 'Quadriceps', subMuscle: 'quads', secondary: [], equipment: 'Extension Machine', type: 'duration' },
    { id: 'ex-kb-front-squat', name: 'Double Kettlebell Front Rack Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes', 'Abdominals'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-landmine-hack-squat', name: 'Landmine Hack Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes'], equipment: 'Landmine', type: 'weight_reps' },
    { id: 'ex-trx-pistol-squat', name: 'TRX Assisted Pistol Squat', muscle: 'Quadriceps', subMuscle: 'quads', secondary: ['Glutes'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-bb-single-rdl', name: 'Barbell Single-Leg Romanian Deadlift', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-kb-rdl', name: 'Kettlebell Romanian Deadlift', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes', 'Lower Back'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-cable-rdl', name: 'Cable Romanian Deadlift', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-bstance-rdl', name: 'B-Stance Dumbbell Romanian Deadlift', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-trx-ham-curl', name: 'TRX Suspension Hamstring Curl', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes', 'Abdominals'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-band-leg-curl', name: 'Resistance Band Seated Leg Curl', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-slider-ham-curl', name: 'Bodyweight Floor Slider Hamstring Curl', muscle: 'Hamstrings', subMuscle: 'hamstrings', secondary: ['Glutes'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-bstance-hip-thrust', name: 'B-Stance Barbell Hip Thrust', muscle: 'Glutes', subMuscle: 'glutes', secondary: ['Hamstrings'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-kas-glute-bridge', name: 'Kas Glute Bridge (Barbell)', muscle: 'Glutes', subMuscle: 'glutes', secondary: ['Hamstrings'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-glute-45-ext', name: '45° Glute-Focused Back Extension', muscle: 'Glutes', subMuscle: 'glutes', secondary: ['Hamstrings', 'Lower Back'], equipment: 'Roman Chair / GHD', type: 'weight_reps' },
    { id: 'ex-mach-hip-ext', name: 'Standing Hip Extension Machine (Glute)', muscle: 'Glutes', subMuscle: 'glutes', secondary: ['Hamstrings'], equipment: 'Extension Machine', type: 'weight_reps' },
    { id: 'ex-band-glute-bridge', name: 'Resistance Band Glute Bridge', muscle: 'Glutes', subMuscle: 'glutes', secondary: ['Abductors'], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-single-seated-calf', name: 'Single-Leg Seated Calf Raise', muscle: 'Calves', subMuscle: 'calves', secondary: [], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-smith-seated-calf', name: 'Smith Machine Seated Calf Raise', muscle: 'Calves', subMuscle: 'calves', secondary: [], equipment: 'Smith Machine', type: 'weight_reps' },
    { id: 'ex-band-tibialis', name: 'Resistance Band Tibialis Dorsiflexion', muscle: 'Calves', subMuscle: 'calves', secondary: [], equipment: 'Resistance Band', type: 'reps_only' },
    { id: 'ex-standing-hip-abd', name: 'Standing Hip Abduction Machine', muscle: 'Abductors', subMuscle: 'adductors_abductors', secondary: ['Glutes'], equipment: 'Machine', type: 'weight_reps' },
    { id: 'ex-seated-band-abd', name: 'Seated Banded Hip Abduction', muscle: 'Abductors', subMuscle: 'adductors_abductors', secondary: ['Glutes'], equipment: 'Resistance Band', type: 'reps_only' },

    // Core — Upper Abs, Lower Abs, Obliques, Stability
    { id: 'ex-swiss-ball-crunch', name: 'Swiss Ball Abdominal Crunch', muscle: 'Abdominals', subMuscle: 'upper_abs', secondary: [], equipment: 'Swiss Ball / Ab Wheel', type: 'reps_only' },
    { id: 'ex-ghd-situp', name: 'GHD Sit-Up', muscle: 'Abdominals', subMuscle: 'upper_abs', secondary: ['Quadriceps'], equipment: 'Roman Chair / GHD', type: 'reps_only' },
    { id: 'ex-weighted-decline-situp', name: 'Weighted Decline Bench Sit-Up', muscle: 'Abdominals', subMuscle: 'upper_abs', secondary: [], equipment: 'Weight Plate', type: 'weight_reps' },
    { id: 'ex-lying-toe-touches', name: 'Lying Vertical Toe Touches', muscle: 'Abdominals', subMuscle: 'upper_abs', secondary: [], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-hanging-wiper', name: 'Hanging Windshield Wiper', muscle: 'Abdominals', subMuscle: 'lower_abs', secondary: ['Forearms'], equipment: 'Pull-Up / Dip Station', type: 'reps_only' },
    { id: 'ex-lying-wiper', name: 'Lying Floor Windshield Wiper', muscle: 'Abdominals', subMuscle: 'lower_abs', secondary: [], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-flutter-kicks', name: 'Flutter Kicks', muscle: 'Abdominals', subMuscle: 'lower_abs', secondary: [], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-scissor-kicks', name: 'Scissor Kicks', muscle: 'Abdominals', subMuscle: 'lower_abs', secondary: ['Adductors'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-high-low-woodchop', name: 'High-to-Low Cable Woodchopper', muscle: 'Abdominals', subMuscle: 'obliques', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-low-high-woodchop', name: 'Low-to-High Cable Woodchopper', muscle: 'Abdominals', subMuscle: 'obliques', secondary: ['Shoulders'], equipment: 'Cable', type: 'weight_reps' },
    { id: 'ex-landmine-rotation', name: 'Landmine Standing Core Rotation', muscle: 'Abdominals', subMuscle: 'obliques', secondary: ['Shoulders'], equipment: 'Landmine', type: 'weight_reps' },
    { id: 'ex-roman-side-bend', name: 'Roman Chair Side Bend (Oblique Extension)', muscle: 'Abdominals', subMuscle: 'obliques', secondary: ['Lower Back'], equipment: 'Roman Chair / GHD', type: 'reps_only' },
    { id: 'ex-hanging-oblique-raise', name: 'Hanging Oblique Knee Raise', muscle: 'Abdominals', subMuscle: 'obliques', secondary: ['Forearms'], equipment: 'Pull-Up / Dip Station', type: 'reps_only' },
    { id: 'ex-hollow-body-hold', name: 'Hollow Body Hold', muscle: 'Abdominals', subMuscle: 'core_stability', secondary: [], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-trx-body-saw', name: 'TRX Body Saw / Fallout', muscle: 'Abdominals', subMuscle: 'core_stability', secondary: ['Shoulders'], equipment: 'TRX / Suspension', type: 'reps_only' },
    { id: 'ex-stir-the-pot', name: 'Swiss Ball Stir the Pot Plank', muscle: 'Abdominals', subMuscle: 'core_stability', secondary: ['Shoulders'], equipment: 'Swiss Ball / Ab Wheel', type: 'duration' },
    { id: 'ex-bear-plank', name: 'Bear Crawl Plank Hold', muscle: 'Abdominals', subMuscle: 'core_stability', secondary: ['Quadriceps', 'Shoulders'], equipment: 'Bodyweight', type: 'duration' },

    // Cardio — Cardio Machines
    { id: 'ex-curved-treadmill', name: 'Curved Treadmill (Assault Runner)', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Hamstrings', 'Calves'], equipment: 'Cardio Machine', type: 'distance_duration' },
    { id: 'ex-treadmill-sprint', name: 'Treadmill HIIT Sprint', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Hamstrings', 'Glutes'], equipment: 'Cardio Machine', type: 'duration' },
    { id: 'ex-spin-bike', name: 'Spin Bike / Indoor Cycling', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Calves'], equipment: 'Cardio Machine', type: 'distance_duration' },
    { id: 'ex-jacobs-ladder', name: "Jacob's Ladder Climber", muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Shoulders', 'Lats'], equipment: 'Cardio Machine', type: 'duration' },
    { id: 'ex-versaclimber', name: 'VersaClimber Machine', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Glutes', 'Shoulders'], equipment: 'Cardio Machine', type: 'duration' },
    { id: 'ex-arc-trainer', name: 'Arc Trainer Cross Machine', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Quadriceps', 'Glutes'], equipment: 'Cardio Machine', type: 'distance_duration' },
    { id: 'ex-rowing-sprint', name: 'Rowing Machine 500m HIIT Sprint', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Upper Back', 'Quadriceps', 'Lats'], equipment: 'Cardio Machine', type: 'distance_duration' },
    { id: 'ex-stairmaster-hiit', name: 'StairMaster HIIT Interval', muscle: 'Cardio', subMuscle: 'cardio_machine', secondary: ['Glutes', 'Quadriceps', 'Calves'], equipment: 'Cardio Machine', type: 'duration' },

    // Cardio — HIIT, Running, Swimming, Combat & Outdoor
    { id: 'ex-tempo-run', name: 'Tempo Run (Threshold Pace)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Calves', 'Hamstrings'], equipment: 'Bodyweight', type: 'distance_duration' },
    { id: 'ex-zone2-run', name: 'Zone 2 Easy Run / Long Distance', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Calves'], equipment: 'Bodyweight', type: 'distance_duration' },
    { id: 'ex-trail-run', name: 'Trail Running', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Glutes', 'Calves'], equipment: 'Bodyweight', type: 'distance_duration' },
    { id: 'ex-hill-sprint', name: 'Hill Sprints', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Glutes', 'Hamstrings', 'Calves'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-shuttle-run', name: 'Shuttle Run (Suicides / Agility)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Calves'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-outdoor-cycling', name: 'Outdoor Road / MTB Cycling', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Glutes', 'Calves'], equipment: 'Other', type: 'distance_duration' },
    { id: 'ex-swim-freestyle', name: 'Swimming (Freestyle)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Lats', 'Shoulders', 'Abdominals'], equipment: 'Bodyweight', type: 'distance_duration' },
    { id: 'ex-swim-breaststroke', name: 'Swimming (Breaststroke)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Chest', 'Shoulders', 'Quadriceps'], equipment: 'Bodyweight', type: 'distance_duration' },
    { id: 'ex-butt-kicks', name: 'Butt Kicks (Cardio Drill)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Hamstrings', 'Calves'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-skater-jumps', name: 'Lateral Skater Jumps', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Glutes', 'Quadriceps', 'Abductors'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-tuck-jumps', name: 'Plyometric Tuck Jumps', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Calves', 'Abdominals'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-broad-jump', name: 'Standing Broad Jump', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Glutes', 'Hamstrings'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-shadow-boxing', name: 'Shadow Boxing Rounds', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Shoulders', 'Abdominals'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-heavy-bag', name: 'Heavy Bag Boxing Rounds', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Shoulders', 'Chest', 'Abdominals'], equipment: 'Plyo / Conditioning', type: 'duration' },
    { id: 'ex-kickboxing-bag', name: 'Kickboxing / Muay Thai Bag Rounds', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Shoulders', 'Quadriceps', 'Abdominals'], equipment: 'Plyo / Conditioning', type: 'duration' },
    { id: 'ex-bear-crawl', name: 'Bear Crawl Conditioning', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Shoulders', 'Quadriceps', 'Abdominals'], equipment: 'Bodyweight', type: 'duration' },
    { id: 'ex-inchworm', name: 'Inchworm Walkout', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Hamstrings', 'Shoulders', 'Abdominals'], equipment: 'Bodyweight', type: 'reps_only' },
    { id: 'ex-sled-sprint', name: 'Sled Sprint (Speed Push)', muscle: 'Cardio', subMuscle: 'cardio_hiit', secondary: ['Quadriceps', 'Glutes', 'Calves'], equipment: 'Plyo / Conditioning', type: 'duration' },

    // Full Body & Conditioning
    { id: 'ex-turkish-getup', name: 'Kettlebell Turkish Get-Up', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Shoulders', 'Abdominals', 'Glutes'], equipment: 'Kettlebell', type: 'weight_reps' },
    { id: 'ex-burpee-box-jump', name: 'Burpee Box Jump Over', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Quadriceps', 'Chest', 'Cardio'], equipment: 'Plyo / Conditioning', type: 'reps_only' },
    { id: 'ex-man-maker', name: 'Dumbbell Man Maker', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Chest', 'Shoulders', 'Upper Back', 'Quadriceps'], equipment: 'Dumbbell', type: 'weight_reps' },
    { id: 'ex-clean-and-jerk', name: 'Barbell Clean & Jerk', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Shoulders', 'Quadriceps', 'Glutes', 'Traps'], equipment: 'Barbell', type: 'weight_reps' },
    { id: 'ex-sandbag-carry', name: 'Sandbag Bear Hug Carry', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Upper Back', 'Abdominals', 'Quadriceps'], equipment: 'Plyo / Conditioning', type: 'duration' },
    { id: 'ex-suitcase-carry', name: 'Single-Arm Kettlebell Suitcase Carry', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Abdominals', 'Forearms', 'Traps'], equipment: 'Kettlebell', type: 'duration' },
    { id: 'ex-overhead-carry', name: 'Kettlebell Overhead Waiter Carry', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Shoulders', 'Abdominals', 'Triceps'], equipment: 'Kettlebell', type: 'duration' },
    { id: 'ex-sled-pull', name: 'Backward Sled Pull / Drag', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Quadriceps', 'Glutes', 'Upper Back'], equipment: 'Plyo / Conditioning', type: 'duration' },
    { id: 'ex-rot-medball-slam', name: 'Rotational Medicine Ball Slam', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Abdominals', 'Lats', 'Shoulders'], equipment: 'Medicine Ball', type: 'reps_only' },
    { id: 'ex-tire-flip', name: 'Heavy Tire Flip', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Hamstrings', 'Glutes', 'Lower Back', 'Shoulders'], equipment: 'Plyo / Conditioning', type: 'reps_only' },
    { id: 'ex-trx-atomic-pushup', name: 'TRX Atomic Push Up (Chest + Core)', muscle: 'Full Body', subMuscle: 'full_body', secondary: ['Chest', 'Abdominals', 'Triceps'], equipment: 'TRX / Suspension', type: 'reps_only' }
  ];

  // =========================================================================
  // BODY GROUP -> SUB-MUSCLE HIERARCHY (2-Tier Taxonomy)
  // =========================================================================
  const BODY_GROUPS = [
    {
      id: 'Chest',
      muscles: ['Chest'],
      subs: ['upper_chest', 'mid_chest', 'lower_chest', 'chest_isolation']
    },
    {
      id: 'Back',
      muscles: ['Lats', 'Upper Back', 'Lower Back', 'Traps'],
      subs: ['lats', 'upper_back', 'lower_back', 'traps']
    },
    {
      id: 'Shoulders',
      muscles: ['Shoulders'],
      subs: ['overhead_press', 'front_delt', 'side_delt', 'rear_delt']
    },
    {
      id: 'Arms',
      muscles: ['Biceps', 'Triceps', 'Forearms'],
      subs: ['biceps', 'triceps', 'forearms']
    },
    {
      id: 'Legs',
      muscles: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Adductors', 'Abductors'],
      subs: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors_abductors']
    },
    {
      id: 'Core',
      muscles: ['Abdominals'],
      subs: ['upper_abs', 'lower_abs', 'obliques', 'core_stability']
    },
    {
      id: 'Cardio',
      muscles: ['Cardio', 'Full Body'],
      subs: ['cardio_machine', 'cardio_hiit', 'full_body']
    }
  ];

  const MUSCLE_TO_BODY_GROUP = {};
  for (const grp of BODY_GROUPS) {
    for (const m of grp.muscles) {
      MUSCLE_TO_BODY_GROUP[m] = grp.id;
    }
  }

  const SUB_TO_BODY_GROUP = { cardio_endurance: 'Cardio' };
  for (const grp of BODY_GROUPS) {
    for (const s of grp.subs) {
      SUB_TO_BODY_GROUP[s] = grp.id;
    }
  }

  // Upgrade specific legacy equipment tags on built-in exercises to dedicated equipment categories
  const EQUIPMENT_UPGRADES = {
    'ex-leg-ext': 'Extension Machine',
    'ex-single-leg-ext': 'Extension Machine',
    'ex-mach-back-ext': 'Extension Machine',
    'ex-reverse-hyper': 'Extension Machine',
    'ex-mach-tricep-ext': 'Extension Machine',
    'ex-back-extension': 'Roman Chair / GHD',
    'ex-ghr': 'Roman Chair / GHD',
    'ex-landmine-row': 'Landmine',
    'ex-meadows-row': 'Landmine',
    'ex-landmine-press': 'Landmine',
    'ex-svend-press': 'Weight Plate',
    'ex-plate-front-raise': 'Weight Plate',
    'ex-plate-pinch': 'Weight Plate',
    'ex-wall-ball': 'Medicine Ball',
    'ex-med-ball-slam': 'Medicine Ball',
    'ex-ab-wheel': 'Swiss Ball / Ab Wheel',
    'ex-ball-leg-curl': 'Swiss Ball / Ab Wheel',
    'ex-jump-rope': 'Plyo / Conditioning',
    'ex-double-unders': 'Plyo / Conditioning',
    'ex-box-jump': 'Plyo / Conditioning',
    'ex-battle-ropes': 'Plyo / Conditioning',
    'ex-pullup': 'Pull-Up / Dip Station',
    'ex-weighted-pullup': 'Pull-Up / Dip Station',
    'ex-wide-pullup': 'Pull-Up / Dip Station',
    'ex-neutral-pullup': 'Pull-Up / Dip Station',
    'ex-chinup': 'Pull-Up / Dip Station',
    'ex-weighted-chinup': 'Pull-Up / Dip Station',
    'ex-scapular-pullup': 'Pull-Up / Dip Station',
    'ex-chest-dip': 'Pull-Up / Dip Station',
    'ex-tricep-dip': 'Pull-Up / Dip Station',
    'ex-hanging-leg-raise': 'Pull-Up / Dip Station',
    'ex-hanging-knee-raise': 'Pull-Up / Dip Station',
    'ex-toes-to-bar': 'Pull-Up / Dip Station',
    'ex-captains-chair-raise': 'Pull-Up / Dip Station',
    'ex-dead-hang': 'Pull-Up / Dip Station'
  };

  const EXPLICIT_SUB_MUSCLE = {
    // Chest — Upper
    'ex-incline-bb-bench': 'upper_chest',
    'ex-incline-db': 'upper_chest',
    'ex-incline-db-fly': 'upper_chest',
    'ex-low-cable-fly': 'upper_chest',
    'ex-iso-incline-press': 'upper_chest',
    'ex-smith-incline': 'upper_chest',
    'ex-decline-pushup': 'upper_chest',
    // Chest — Lower
    'ex-decline-bb-bench': 'lower_chest',
    'ex-decline-db-bench': 'lower_chest',
    'ex-decline-db-fly': 'lower_chest',
    'ex-high-cable-fly': 'lower_chest',
    'ex-iso-decline-press': 'lower_chest',
    'ex-smith-decline': 'lower_chest',
    'ex-incline-pushup': 'lower_chest',
    'ex-chest-dip': 'lower_chest',
    'ex-assisted-chest-dip': 'lower_chest',
    // Chest — Isolation / Fly
    'ex-db-fly': 'chest_isolation',
    'ex-around-the-world': 'chest_isolation',
    'ex-cable-fly': 'chest_isolation',
    'ex-seated-cable-fly': 'chest_isolation',
    'ex-single-arm-cable-fly': 'chest_isolation',
    'ex-pec-deck': 'chest_isolation',
    'ex-svend-press': 'chest_isolation',
    // Shoulders — Overhead / Compound
    'ex-ohp': 'overhead_press',
    'ex-seated-bb-ohp': 'overhead_press',
    'ex-push-press': 'overhead_press',
    'ex-behind-neck-press': 'overhead_press',
    'ex-landmine-press': 'overhead_press',
    'ex-z-press': 'overhead_press',
    'ex-db-shoulder-press': 'overhead_press',
    'ex-standing-db-ohp': 'overhead_press',
    'ex-one-arm-db-ohp': 'overhead_press',
    'ex-arnold-press': 'overhead_press',
    'ex-mach-shoulder-press': 'overhead_press',
    'ex-iso-shoulder-press': 'overhead_press',
    'ex-smith-ohp': 'overhead_press',
    'ex-handstand-pushup': 'overhead_press',
    'ex-pike-pushup': 'overhead_press',
    // Shoulders — Front Delt
    'ex-front-raise': 'front_delt',
    'ex-bb-front-raise': 'front_delt',
    'ex-cable-front-raise': 'front_delt',
    'ex-plate-front-raise': 'front_delt',
    // Shoulders — Side Delt
    'ex-lat-raise': 'side_delt',
    'ex-seated-lat-raise': 'side_delt',
    'ex-cable-lat-raise': 'side_delt',
    'ex-behind-cable-lat-raise': 'side_delt',
    'ex-mach-lat-raise': 'side_delt',
    'ex-lu-raise': 'side_delt',
    'ex-upright-row': 'side_delt',
    'ex-bb-upright-row': 'side_delt',
    'ex-ez-upright-row': 'side_delt',
    'ex-db-upright-row': 'side_delt',
    // Shoulders — Rear Delt
    'ex-rev-pec-deck': 'rear_delt',
    'ex-rear-delt-fly': 'rear_delt',
    'ex-incline-rear-delt': 'rear_delt',
    'ex-cable-rear-delt-fly': 'rear_delt',
    'ex-cable-ext-rot': 'rear_delt',
    // Core — Upper Abs
    'ex-cable-crunch': 'upper_abs',
    'ex-mach-crunch': 'upper_abs',
    'ex-v-up': 'upper_abs',
    'ex-crunch': 'upper_abs',
    'ex-situp': 'upper_abs',
    'ex-decline-crunch': 'upper_abs',
    // Core — Lower Abs
    'ex-hanging-leg-raise': 'lower_abs',
    'ex-hanging-knee-raise': 'lower_abs',
    'ex-toes-to-bar': 'lower_abs',
    'ex-captains-chair-raise': 'lower_abs',
    'ex-lying-leg-raise': 'lower_abs',
    'ex-reverse-crunch': 'lower_abs',
    'ex-dragon-flag': 'lower_abs',
    'ex-l-sit': 'lower_abs',
    // Core — Obliques
    'ex-bicycle-crunch': 'obliques',
    'ex-heel-touch': 'obliques',
    'ex-side-plank': 'obliques',
    'ex-russian-twist': 'obliques',
    'ex-bw-russian-twist': 'obliques',
    'ex-cable-woodchop': 'obliques',
    'ex-pallof-press': 'obliques',
    'ex-db-side-bend': 'obliques',
    // Core — Stability
    'ex-dead-bug': 'core_stability',
    'ex-ab-wheel': 'core_stability',
    'ex-bb-rollout': 'core_stability',
    'ex-plank': 'core_stability',
    'ex-weighted-plank': 'core_stability',
    'ex-mountain-climber': 'core_stability'
  };

  function inferSubMuscle(ex) {
    if (!ex) return 'full_body';
    if (ex.subMuscle && SUB_TO_BODY_GROUP[ex.subMuscle]) return ex.subMuscle;
    if (ex.id && EXPLICIT_SUB_MUSCLE[ex.id]) return EXPLICIT_SUB_MUSCLE[ex.id];

    const m = ex.muscle || '';
    const n = String(ex.name || '').toLowerCase();

    if (m === 'Chest') {
      if (/\bdecline\b/.test(n) && /push.?up/.test(n)) return 'upper_chest';
      if (/\bincline\b/.test(n) && /push.?up/.test(n)) return 'lower_chest';
      if (/incline|low-to-high|low cable/.test(n)) return 'upper_chest';
      if (/decline|high-to-low|dip\b/.test(n)) return 'lower_chest';
      if (/fly|pec deck|crossover|around the world|svend/.test(n)) return 'chest_isolation';
      return 'mid_chest';
    }
    if (m === 'Lats') return 'lats';
    if (m === 'Upper Back') return 'upper_back';
    if (m === 'Lower Back') return 'lower_back';
    if (m === 'Traps') return 'traps';
    if (m === 'Shoulders') {
      if (/rear|reverse pec|external.*rot|face pull/.test(n)) return 'rear_delt';
      if (/front raise/.test(n)) return 'front_delt';
      if (/lateral|lu raise|upright row/.test(n)) return 'side_delt';
      return 'overhead_press';
    }
    if (m === 'Biceps') return 'biceps';
    if (m === 'Triceps') return 'triceps';
    if (m === 'Forearms') return 'forearms';
    if (m === 'Quadriceps') return 'quads';
    if (m === 'Hamstrings') return 'hamstrings';
    if (m === 'Glutes') return 'glutes';
    if (m === 'Calves') return 'calves';
    if (m === 'Adductors' || m === 'Abductors') return 'adductors_abductors';
    if (m === 'Abdominals') {
      if (/oblique|side plank|twist|woodchop|pallof|side bend|bicycle|heel touch/.test(n)) return 'obliques';
      if (/leg raise|knee raise|toes to bar|reverse crunch|dragon flag|l-sit/.test(n)) return 'lower_abs';
      if (/plank|rollout|ab wheel|dead bug|mountain climber/.test(n)) return 'core_stability';
      return 'upper_abs';
    }
    if (m === 'Cardio') {
      const eq = String(ex.equipment || '').toLowerCase();
      if (eq === 'cardio machine' || /treadmill|stationary bike|spin bike|air bike|recumbent|rowing|skierg|elliptical|stair|ladder|versaclimber|arc trainer/.test(n)) {
        return 'cardio_machine';
      }
      return 'cardio_hiit';
    }
    return 'full_body';
  }

  function resolveExerciseTaxonomy(ex) {
    const subMuscle = inferSubMuscle(ex);
    const muscleGroup =
      (ex && ex.muscleGroup && BODY_GROUPS.some((g) => g.id === ex.muscleGroup) && ex.muscleGroup) ||
      SUB_TO_BODY_GROUP[subMuscle] ||
      MUSCLE_TO_BODY_GROUP[ex && ex.muscle] ||
      'Cardio';
    return { muscleGroup, subMuscle };
  }

  function getSubMusclesForMuscle(muscle) {
    const grpId = MUSCLE_TO_BODY_GROUP[muscle];
    const grp = BODY_GROUPS.find((g) => g.id === grpId);
    if (!grp) return [];
    if (muscle === 'Chest' || muscle === 'Shoulders' || muscle === 'Abdominals') {
      return grp.subs;
    }
    if (muscle === 'Cardio') return ['cardio_machine', 'cardio_hiit'];
    const single = inferSubMuscle({ muscle, name: '' });
    return single ? [single] : grp.subs;
  }

  for (const ex of EXERCISES) {
    if (ex.id && EQUIPMENT_UPGRADES[ex.id]) {
      ex.equipment = EQUIPMENT_UPGRADES[ex.id];
    }
    const tax = resolveExerciseTaxonomy(ex);
    ex.muscleGroup = tax.muscleGroup;
    ex.subMuscle = tax.subMuscle;
  }

  return {
    MUSCLE_GROUPS,
    BODY_GROUPS,
    MUSCLE_TO_BODY_GROUP,
    SUB_TO_BODY_GROUP,
    EQUIPMENT_LIST,
    EXERCISE_TYPES,
    EXERCISES,
    resolveExerciseTaxonomy,
    getSubMusclesForMuscle
  };
})();
