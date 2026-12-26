const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const window = {THREE:require('../three.min.js'),dispatchEvent(){}};
const ctx = {window,console,Event,performance};
const read = name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');
for(const file of ['exercises-data','exercise-map','exercise-library','exercise-cues','exercise-animator','exercise-3d']) {
  vm.runInNewContext(read(file),ctx,{filename:file});
}
const {EXERCISES:all,EQUIPMENT_LIST,MUSCLE_GROUPS} = window.IRONLOG_CATALOG;
const {getPattern,guide,status,aliases} = window.IRONLOG_ANIMATOR;
const {computePose,diagram} = window.IRONLOG_3D;
const find = id=>all.find(e=>e.id==='ex-'+id);

test('offline catalog, mapping completeness, references and available guides',()=>{
  assert.equal(all.length,1135);
  assert.equal(new Set(all.map(x=>x.id)).size,all.length);
  assert.equal(new Set(all.map(x=>x.name.toLowerCase())).size,all.length);
  assert.equal(Object.keys(window.GYM_MAP).length,510);
  for(const ex of all){
    assert.ok(ex.subMuscle && ex.muscleGroup && EQUIPMENT_LIST.includes(ex.equipment) && MUSCLE_GROUPS.includes(ex.muscle),ex.id);
    if(!ex.id.startsWith('fdb-')) assert.ok(Object.hasOwn(window.GYM_MAP,ex.id),ex.id);
    if(ex.freeDbId) assert.equal(guide(ex)?.id,ex.freeDbId);
    if(ex.id!=='fdb-Iron_Cross') assert.ok(guide(ex)?.instructions.length || window.GYM_CUES[ex.id]?.length===2,ex.id);
    if(status(ex)==='verified') assert.ok(getPattern(ex));
    assert.ok(!('images' in ex));
  }
});

test('motion is fixed by id, never inferred from text',()=>{
  const map={'spoto-press':'spoto','reverse-crunch':'reverse_crunch','bicycle-crunch':'bicycle_crunch',
    'bb-walking-lunge':'walking_lunge','bb-upright-row':'upright_row','cable-pull-through':'pull_through',
    'pallof-press':'pallof','jumping-jacks':'jumping_jack','wall-sit':'wall_sit',
    'box-jump':'box_jump','dead-bug':'dead_bug','mountain-climber':'mountain_climber',
    'turkish-getup':null,'cable-ext-rot':'external_rotation'};
  for(const [id,k] of Object.entries(map)){
    assert.ok(find(id),id);
    assert.equal(getPattern({...find(id),name:'run walk squat'}),k,id);
  }
  assert.equal(getPattern({id:'local',name:'Crunch',muscle:'Cardio'}),null);
  assert.equal(computePose('unknown',0),null);
  assert.equal(guide(find('pallof-press')).id,'Pallof_Press');
  assert.equal(guide(find('burpee')).id,'Burpees');
  assert.match(aliases(find('squat')),/jongkok/);
  assert.match(aliases(find('jumping-jacks')),/lompat/);
});

test('all configured poses and projected diagrams have finite coordinates',()=>{
  const animated=all.filter(getPattern);
  assert.equal(animated.length,145);
  for(const ex of animated){
    for(let i=0;i<=40;i++){
      const p=i/40;
      const pose=computePose(getPattern(ex),p,ex.equipment,ex.name);
      assert.ok(pose,ex.name);
      for(const v of Object.values(pose)) if(v?.isVector3) assert.ok(v.toArray().every(Number.isFinite),ex.name);
      if(i%10===0) assert.doesNotMatch(diagram(ex,p),/undefined|NaN|Infinity/,ex.name);
    }
  }
});
test('motion-specific constraints for misclassified movements',()=>{
  const pose=(k,p)=>computePose(k,p,'Bodyweight','');
  assert.ok(pose('reverse_crunch',1).hipCenter.y>pose('reverse_crunch',0).hipCenter.y);
  assert.ok(pose('dead_bug',.25).ankleL.z>pose('dead_bug',.25).ankleR.z);
  assert.ok(pose('dead_bug',.25).gripR.z<pose('dead_bug',.25).gripL.z);
  assert.ok(pose('walking_lunge',.25).ankleL.z>pose('walking_lunge',.75).ankleL.z);
  assert.ok(pose('jumping_jack',.5).gripL.y>pose('jumping_jack',0).gripL.y);
  assert.equal(pose('wall_sit',0).hipCenter.y,pose('wall_sit',1).hipCenter.y);
  assert.equal(pose('jump_rope',.5).ankleL.y,pose('jump_rope',.5).ankleR.y);
  assert.ok(pose('pallof',1).gripL.z>pose('pallof',0).gripL.z);
  assert.equal(pose('pallof',1).torsoForward.x,0);
});
test('offline worker includes each script loaded by the HTML',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  for(const [,file] of html.matchAll(/<script[^>]* src="\.\/([^"]+)"/g)){
    assert.ok(fs.existsSync(path.join(__dirname,'..',file)),file);
    assert.ok(read('sw').includes("'./"+file+"'"),file);
  }
});
