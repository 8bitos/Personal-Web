const test = require('node:test');
const assert = require('node:assert/strict');
const awards = require('../awards.js');
const art = require('../award-icons.js');
const tr = require('../training.js');
const ex = {id:'db',name:'Dumbbell Curl',type:'weight_reps',equipment:'Dumbbell',muscle:'Biceps'};
const routine = {id:'a',name:'Senin',exercises:[{exerciseId:'db',targetSets:1,targetReps:'8-12'}]};
function workout(day,weight=10){
  return {date:new Date(2026,5,day,11).toISOString(),routineId:'a',totalVolume:weight*10,totalReps:10,
    durationSec:3600,prs:[],exercises:[{exerciseId:'db',sets:[{completed:true,weight,reps:10}]}]};
}
function calc(workouts,settings={}) {
  return awards.evaluate({workouts,exercises:[ex],routines:[routine],settings},tr,(_,s)=>s.weight*s.reps);
}
const has=(a,key,n=1)=>a.won.some(b=>b.key===key&&b.goal===n);
test('each award owns a different pixel sprite, secrets have one hidden face',()=>{
  const {catalog}=awards;
  assert.equal(catalog.length,136);
  assert.equal(new Set(catalog.map(a=>a.id)).size,catalog.length);
  assert.equal(new Set(catalog.map(a=>art.icon(a))).size,catalog.length);
  assert.equal(new Set(catalog.filter(a=>a.rank===6).map(a=>art.icon(a,true))).size,1);
  assert.equal(catalog.filter(a=>a.group===4).length,65);
  for(const a of catalog)assert.doesNotMatch(art.icon(a),/NaN|undefined/);
});
test('history replay uses oldest qualifying date and awards XP once',()=>{
  const list=Array.from({length:25},(_,i)=>workout(1+i));
  const state=structuredClone(list);
  const a=calc(list),b=calc([...list].reverse());
  assert.deepEqual(a,b);
  assert.deepEqual(list,state);
  assert.equal(a.won.find(x=>x.key==='sessions'&&x.goal===5).date,list[4].date);
  assert.ok(has(a,'muscle4',25)&&has(a,'sessions',25)&&has(a,'reliable',25));
  assert.equal(a.xp,a.won.reduce((s,x)=>s+x.points,0));
  assert.equal(calc([]).xp,0);
  assert.equal(has(calc(list.slice(1)),'sessions',25),false);
});
test('warmups and unfinished sets excluded from muscle milestones and perfect sets',()=>{
  const w=workout(1);
  w.exercises[0].sets.push(...Array.from({length:30},()=>({completed:true,weight:1,reps:4,type:'warmup'})),{completed:false});
  assert.equal(has(calc([w]),'muscle4',25),false);
  assert.equal(has(calc([w]),'pixel'),true);
  w.exercises[0].sets[0].reps=7;
  assert.equal(has(calc([w]),'pixel'),false);
});
test('perfect week respects scheduled dates and weekly consistency counts distinct days',()=>{
  const weeks=[1,8,15,22].map(d=>workout(d));
  assert.ok(has(calc(weeks),'perfect',2));
  assert.ok(has(calc(weeks),'streak',4));
  assert.equal(has(calc([...weeks,workout(1)],{planner:{goal:2}}),'streak',4),false);
  assert.equal(has(calc([workout(1),workout(15)]),'perfect',2),false);
  assert.equal(has(calc([workout(2)]),'perfect'),false);
});
test('events and birthday are opt-in, breaking a plateau needs four prior equal results',()=>{
  const log=[1,2,3,4].map(d=>workout(d));
  const a=calc(log);
  assert.ok(!has(a,'birthday')&&!has(a,'swap')&&!has(a,'breaker'));
  const b=calc([...log,workout(6,12)],{awards:{birthday:'6-3',events:{swap:log[2].date}}});
  assert.ok(has(b,'birthday')&&has(b,'swap')&&has(b,'breaker'));
  assert.equal(b.won.find(x=>x.key==='swap').date,log[2].date);
});
