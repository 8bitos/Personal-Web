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
