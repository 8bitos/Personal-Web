const test = require('node:test');
const assert = require('node:assert/strict');
const tr = require('../training.js');

test('sets must be complete for their exercise type', () => {
  for (const type of ['weight_reps','duration','distance_duration','reps_only','weighted_bodyweight','assisted_bodyweight']) {
    assert.equal(tr.valid(type,{completed:true}),false);
  }
  assert.equal(tr.valid('weight_reps',{weight:0,reps:10}),false);
  assert.equal(tr.valid('weight_reps',{weight:40,reps:8}),true);
  assert.equal(tr.valid('reps_only',{reps:2.5}),false);
  assert.equal(tr.valid('reps_only',{reps:10}),true);
  assert.equal(tr.valid('duration',{durationSec:-1}),false);
  assert.equal(tr.valid('duration',{durationSec:30}),true);
  assert.equal(tr.valid('distance_duration',{distance:2}),false);
  assert.equal(tr.valid('distance_duration',{distance:2,durationMin:10}),true);
  for (const type of ['weighted_bodyweight','assisted_bodyweight']) {
    assert.equal(tr.valid(type,{weight:'',reps:5}),false);
    assert.equal(tr.valid(type,{weight:0,reps:5}),true);
  }
});

test('legacy pounds convert once, including open workouts and body weight', () => {
  const session = () => ({totalVolume:800,exercises:[{sets:[{weight:'100'},{weight:''}]}]});
  const data = { settings:{unit:'lbs'}, workouts:[session()], activeWorkout:session(), measurements:[{weight:150}] };
  tr.normalize(data);
  tr.normalize(data);
  for (const w of [data.workouts[0],data.activeWorkout]) {
    assert.equal(tr.display(w.totalVolume,'kg'),362.87);
    assert.equal(tr.display(w.exercises[0].sets[0].weight,'lbs'),100);
    assert.equal(w.exercises[0].sets[1].weight,'');
  }
  assert.equal(tr.display(data.measurements[0].weight,'kg'),68.04);
  assert.equal(tr.display(52.5,'lbs'),115.74);
  assert.equal(tr.display(tr.kg('115.74','lbs'),'kg'),52.5);
});

test('Firestore marker in settings prevents double conversion', () => {
  const data = {settings:{unit:'lbs',massUnit:'kg'},workouts:[{totalVolume:420}]};
  assert.equal(tr.normalize(data).workouts[0].totalVolume,420);
});

test('rotation stays in the last folder and ignores empty or deleted routines', () => {
  const plans = ['push','upper','pull','legs'].map(id=>({id,folderId:id==='upper'?'ul':'ppl',exercises:[{}]}));
  plans.unshift({id:'blank',exercises:[]});
  const next = id => tr.nextRoutine(plans,[{}, {routineId:id}]).id;
  assert.equal(next('deleted'),'push');
  assert.equal(next('push'),'pull');
  assert.equal(next('legs'),'push');
  assert.equal(next('upper'),'upper');
  assert.equal(tr.nextRoutine([],[]),undefined);
});

test('targets use working sets only and reduce assistance for assisted exercises', () => {
  const row = {weight:50,reps:8,completed:true};
  const previous = {sets:[{...row,type:'warmup',weight:20},row,{...row,completed:false}]};
  const plan = {targetSets:2,targetReps:'6-8'};
  assert.deepEqual(tr.target('weight_reps',previous,plan),{weight:50,reps:8});
  previous.sets.push(row);
  assert.deepEqual(tr.target('weight_reps',previous,plan),{weight:52.5,reps:6});
  assert.deepEqual(tr.target('assisted_bodyweight',previous,plan),{weight:47.5,reps:6});
  assert.equal(tr.target('duration',previous),null);
  assert.deepEqual(tr.target('reps_only',previous),{reps:9});
});

test('weekly bonuses are derived once per week and follow edits or deletions', () => {
  const session = {date:1,totalSets:2,prs:[]};
  const rows = [session,session,{...session,prs:['PR']},session,{...session,date:2}];
  const calc = () => tr.reward(rows,x=>x,2);
  assert.deepEqual(calc(),{xp:420,prs:1,wins:1,sessions:1,level:2});
  rows.splice(0,2);
  assert.deepEqual(calc(),{xp:200,prs:1,wins:0,sessions:1,level:1});
});

test('service worker cleanup keeps caches belonging to other apps',async () => {
  const listeners = {};
  const removed = [];
  const fs = require('node:fs');
  require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),{
    self:{addEventListener:(name,fn)=>{listeners[name]=fn;},clients:{claim(){}}},
    caches:{keys:async()=>['8bitgym-v40','other-app-v1'],delete:key=>removed.push(key)}
  });
  let done;
  listeners.activate({waitUntil:p=>{done=p;}});
  await done;
  assert.deepEqual(removed,['8bitgym-v40']);
});

const minute = 60000;
const start = Date.parse('2026-12-21T19:00:00+08:00');
const last = start + 90 * minute;
function session() {
  return {startedAt:start, exercises:[{sets:[
    {completed:true, completedAt:last},
    {completed:true, completedAt:start+minute},
    {completed:false, completedAt:last+minute}
  ]}]};
}

test('idle reminder respects threshold, snooze and preferences', () => {
  const wk = session();
  assert.equal(tr.workoutClock(wk, {}, last+15*minute-1).remind,false);
  assert.equal(tr.workoutClock(wk, {}, last+15*minute).remind,true);
  assert.equal(tr.workoutClock(wk, {reminderMinutes:0}, last+15*minute).remind,false);
  assert.equal(tr.workoutClock(wk, {reminderMinutes:10}, last+10*minute).remind,true);
  wk.reminded = true;
  assert.equal(tr.workoutClock(wk, {}, last+20*minute).remind,false);
  assert.equal(tr.workoutClock(wk, {}, last+30*minute).prompt,true);
  wk.lastActivityAt = last+29*minute;
  assert.equal(tr.workoutClock(wk, {}, last+30*minute).prompt,false);
});

test('next-day finish preserves start and latest checked set across reload', () => {
  const wk = JSON.parse(JSON.stringify(session()));
  const tomorrow = start+24*60*minute;
  const clock = tr.workoutClock(wk, {}, tomorrow);
  assert.equal(clock.last,last);
  assert.ok(clock.prompt && clock.long);
  assert.deepEqual(tr.workoutTime(start,clock.last,tomorrow),{date:new Date(start).toISOString(), durationSec:5400});
  assert.equal(tr.workoutClock(wk,{smartFinish:false},tomorrow).prompt,false);
  wk.exercises[0].sets[0].completed=false;
  assert.equal(tr.workoutClock(wk,{},tomorrow).last,start+minute);
});

test('legacy workouts, empty sessions and invalid finish times', () => {
  const wk = session();
  wk.exercises[0].sets=[{completed:true}];
  assert.equal(tr.workoutClock(wk,{},last).last,0);
  assert.equal(tr.workoutClock(wk,{},start+180*minute).long,false);
  assert.equal(tr.workoutClock(wk,{},start+180*minute+1).long,true);
  wk.exercises=[];
  assert.equal(tr.workoutClock(wk,{},last).prompt,false);
  for (const end of [NaN,start-1,last+1]) assert.equal(tr.workoutTime(start,end,last),null);
});

const days = ['Senin • Push A','Selasa • Pull A','Rabu • Legs','Kamis • Push B','Jumat • Pull B']
  .map((name,i)=>({id:String(i),name,exercises:[{targetSets:3}]}));
const monday = new Date(2026,11,28,12);
test('planner detects weekday names, counts unique local days, and handles year rollover',()=>{
  const log=[{date:monday,routineId:'0'},{date:monday,routineId:'0'}];
  const week=tr.weekPlan(days,log,null,monday);
  assert.equal(week.count,1);
  assert.equal(week.goal,5);
  assert.equal(week.next.id,'0');
  assert.ok(week.slots[0].matched);
  assert.equal(tr.weekPlan(days,log,{},new Date(2027,0,1)).next.id,'4');
  assert.equal(tr.weekPlan(days,log,{},new Date(2027,0,2)).next,undefined);
  assert.equal(tr.weekPlan(days,log,{sequence:true},monday).next.id,'1');
});
test('rescheduling expires next Monday and does not modify recurring days',()=>{
  const w=tr.weekPlan(days,[],{},monday);
  const prefs={days:w.base,week:w.monday,override:['1','0'],goal:4};
  assert.equal(tr.weekPlan(days,[],prefs,monday).next.id,'1');
  const next=tr.weekPlan(days,[],prefs,new Date(2027,0,4));
  assert.equal(next.next.id,'0');
  assert.equal(next.goal,4);
  assert.equal(tr.weekPlan(days,[],{days:[]},monday).next,undefined);
});
test('estimate ignores abandoned sessions and prefers exact routine',()=>{
  const logs=[{durationSec:3600,totalSets:6},{durationSec:86400,totalSets:3,routineId:'0'}];
  assert.equal(tr.estimateMinutes(days[0],logs),30);
  logs.push({durationSec:2400,totalSets:3,routineId:'0'});
  assert.equal(tr.estimateMinutes(days[0],logs),40);
});
const series=weights=>({sets:weights.map(weight=>({weight,reps:12,completed:true,type:'normal'}))});
test('pyramid advances only confirmed top weight with gym-specific increment',()=>{
  const prev=series([30,35,40]);
  const plan={targetReps:'8-12',targetSets:3};
  const goals=history=>tr.setGoals('weight_reps',history,plan,{step:5});
  assert.deepEqual(goals([prev,prev]).map(s=>s.weight),[30,35,45]);
  assert.equal(goals([prev,prev])[2].reps,8);
  assert.equal(goals([prev])[2].weight,40);
  assert.equal(tr.loadPattern(prev.sets),'Pyramid');
  prev.sets[2].type='dropset';
  assert.equal(tr.loadPattern(prev.sets),'Drop set');
  assert.equal(goals([prev,prev])[2].weight,40);
});
test('straight sets, assistance, unavailable machines and constrained choices',()=>{
  const p=series([20,20,20]), history=[p,p];
  assert.equal(tr.setGoals('assisted_bodyweight',history,null,{weights:[12,20]})[0].weight,12);
  assert.equal(tr.setGoals('weight_reps',history,null,{weights:[10,15]})[0].weight,15);
  assert.equal(tr.setGoals('weight_reps',history,null,{unavailable:true})[0],null);
  assert.equal(tr.stepLoad(0,1,{base:15,step:5}),15);
  assert.equal(tr.stepLoad(15,-1,{base:15,step:5}),15);
  p.sets[2].reps=10;
  assert.deepEqual(tr.setGoals('weight_reps',history).map(s=>s.weight),[20,20,20]);
});
test('bulk fill preserves warmups, completed and partially typed sets, never copies checkmarks',()=>{
  const rows=[{type:'warmup'},{completed:true,weight:3},{reps:7},{completed:false}];
  assert.equal(tr.fillSets(rows,series([5,10,15]).sets,'weight_reps'),1);
  assert.deepEqual(rows.slice(0,3),[{type:'warmup'},{completed:true,weight:3},{reps:7}]);
  assert.equal(rows[3].weight,15);
  assert.equal(rows[3].completed,false);
  assert.equal(tr.fillSets(rows,series([5,10,15]).sets,'weight_reps'),0);
});

test('weekly volume separates working sets and partial secondary contributions',()=>{
  const workouts=[{date:'2026-01-01',exercises:[{exerciseId:'bench',sets:[...series([20,25]).sets,{completed:true,type:'warmup'},{completed:false}]}]}];
  const totals=tr.muscleTotals(workouts,()=>({name:'Press',muscle:'Chest',secondary:['Triceps','Chest','Triceps']}));
  assert.equal(totals.get('Chest').total,2);
  assert.equal(totals.get('Triceps').total,1);
  assert.deepEqual([0,9,10,12,13,15,16].map(n=>tr.band(n,10)),[0,1,2,2,3,3,4]);
});
const reportMeta=()=>({name:'Bench',muscle:'Chest',type:'weight_reps'});
const historyFor=loads=>loads.map((weight,i)=>({date:new Date(2026,10,25-i).toISOString(),totalVolume:weight*12,totalSets:1,prs:[],exercises:[{...series([weight]),exerciseId:'bench'}]}));
test('plateau needs four matching performances, latest first',()=>{
  assert.equal(tr.plateaus(historyFor([20,20,20]),reportMeta).length,0);
  assert.equal(tr.plateaus(historyFor([20,20,20,20]),reportMeta).length,1);
  assert.equal(tr.plateaus(historyFor([25,20,20,20,20]),reportMeta).length,0);
});
test('monthly wrapped filters local dates and computes first-to-last changes',()=>{
  const stats=tr.monthStats(historyFor([35,30,25]),new Date(2026,10,1),reportMeta);
  assert.equal(stats.days.size,3);
  assert.equal(stats.gain.gain,10);
  assert.equal(stats.favorite.count,3);
  assert.equal(stats.muscle,'Chest');
  assert.equal(tr.monthStats(historyFor([35]),new Date(2026,11,1),reportMeta).count,0);
});
test('maximum effort holds the load and evolution uses level thresholds',()=>{
  const prev=series([30]);prev.sets[0].rpe=10;
  assert.deepEqual(tr.setGoals('weight_reps',[prev,prev]),[{weight:30,reps:12}]);
  assert.deepEqual([1,9,10,25,50,100,105].map(tr.tier),[0,0,1,2,3,4,4]);
});

test('routine optimizer orders push compounds by priority and keeps locked and superset positions', () => {
  const catalog = [
    { id:'bench', name:'Barbell Bench Press', muscle:'Chest', subMuscle:'mid_chest', type:'weight_reps' },
    { id:'incline', name:'Incline Dumbbell Press', muscle:'Chest', subMuscle:'upper_chest', type:'weight_reps' },
    { id:'ohp', name:'Dumbbell Shoulder Press', muscle:'Shoulders', subMuscle:'overhead_press', type:'weight_reps' },
    { id:'raise', name:'Dumbbell Lateral Raise', muscle:'Shoulders', subMuscle:'side_delt', type:'weight_reps' },
    { id:'push', name:'Triceps Pushdown', muscle:'Triceps', type:'weight_reps' }
  ];
  const list = ['raise','bench','push','incline','ohp'].map(exerciseId => ({ exerciseId, targetSets:3, targetReps:'8-12' }));
  const original = structuredClone(list);
  const order = options => tr.optimizeRoutine(list,catalog,options).map(row => list[row.index].exerciseId);
  assert.deepEqual(order({ priority:'Chest' }), ['bench','incline','ohp','raise','push']);
  assert.deepEqual(order({ priority:'Shoulders' }), ['ohp','bench','incline','raise','push']);
  assert.deepEqual(list, original);

  list[1].supersetGroup = 'A';
  list[2].supersetGroup = 'A';
  assert.deepEqual(order({ priority:'Shoulders', locked:[0] }), ['raise','bench','push','ohp','incline']);
});

test('routine optimizer suggests unused gym-friendly alternatives for similar or unavailable exercises', () => {
  const chest = (id,name,subMuscle) => ({id,name,subMuscle,muscle:'Chest',type:'weight_reps'});
  const catalog = [
    chest('bench','Barbell Bench Press','mid_chest'),
    chest('machine','Machine Chest Press','mid_chest'),
    chest('incline','Incline Dumbbell Press','upper_chest'),
    chest('fly','Pec Deck Fly','chest_isolation')
  ];
  const list = [{exerciseId:'bench'}, {exerciseId:'machine'}];
  const plan = tr.optimizeRoutine(list,catalog,{unavailable:['incline'],equipped:['fly']});
  assert.equal(plan[1].issue,'overlap');
  assert.equal(plan[1].replacementId,'fly');
  const blocked = tr.optimizeRoutine(list,catalog,{unavailable:['bench','incline','fly']});
  assert.equal(blocked[0].issue,'unavailable');
  assert.equal(blocked[0].replacementId,undefined);
  const locked = tr.optimizeRoutine(list,catalog,{locked:[1]});
  assert.equal(locked[1].reason,'fixed');
  assert.equal(locked[1].replacementId,undefined);
  assert.equal(locked[0].replacementId,'incline');
});

test('optimizer identifies similar horizontal rows across equipment without changing the draft', () => {
  const catalog = [
    { id:'barbell-row', name:'Barbell Bent-Over Row', muscle:'Upper Back', type:'weight_reps', equipment:'Barbell' },
    { id:'cable-row', name:'Seated Cable Row (V-Bar)', muscle:'Upper Back', type:'weight_reps', equipment:'Cable' },
    { id:'pulldown', name:'Lat Pulldown', muscle:'Lats', type:'weight_reps', equipment:'Cable' },
    { id:'upright', name:'Cable Upright Row', muscle:'Traps', type:'weight_reps', equipment:'Cable' }
  ];
  const entries = catalog.map(ex => ({ exerciseId:ex.id, targetSets:3 }));
  const result = tr.optimizeRoutine(entries,catalog);
  assert.equal(result[1].issue,'overlap');
  assert.equal(result[1].overlapId,'barbell-row');
  assert.equal(result[2].issue,undefined);
  assert.equal(result[3].issue,undefined);
  assert.deepEqual(entries.map(ex => ex.exerciseId),catalog.map(ex => ex.id));
});
