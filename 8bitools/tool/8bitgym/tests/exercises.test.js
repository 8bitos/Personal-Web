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
  assert.equal(animated.length,160);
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

test('every 3D demo builds and updates the athlete, equipment and muscle colors',()=>{
  // Keep real Three.js scene geometry. Only replace the browser and GPU interfaces.
  const events = {addEventListener(){},removeEventListener(){}};
  let scene;
  class Renderer {
    domElement = events;
    shadowMap = {};
    setPixelRatio(){}
    setSize(){}
    render(current){ scene=current; }
    dispose(){}
  }
  const local = {...window,...events,THREE:{...window.THREE,WebGLRenderer:Renderer}};
  vm.runInNewContext(read('exercise-3d'),{
    window:local,performance,Event,console,requestAnimationFrame(){return 1},cancelAnimationFrame(){},
    ResizeObserver:class {observe(){} disconnect(){}}
  });
  const demo=local.IRONLOG_3D;
  const container={appendChild(){},clientWidth:360,clientHeight:320};
  function colors(){
    const values=[];
    scene.traverse(obj=>{
      const attr=obj.geometry?.attributes.color;
      if(attr) values.push(attr.array.slice());
    });
    return values;
  }
  for(const ex of all.filter(getPattern)){
    try {
      demo.mount(container,ex);
      demo.setPhase(.25);
      if (['curl_bb','curl_db','preacher_curl','curl_cable','alternate_curl'].includes(getPattern(ex))) {
        const reverse = /reverse/i.test(ex.name);
        const hammer = /hammer/i.test(ex.name);
        const hands = ['left-hand','right-hand'].map(name=>scene.getObjectByName(name));
        const previous = hands.map(hand=>hand.quaternion.clone());
        const axis = new window.THREE.Vector3();
        // Sample both directions, including the point where the palm hint used
        // to become parallel to the forearm and flip the weight.
        for(let i=0;i<=100;i++){
          demo.setPhase(i/100);
          hands.forEach((hand,side)=>{
            axis.set(1,0,0).applyQuaternion(hand.quaternion);
            const label = ex.id+' at '+i+'% '+hand.name;
            if (hammer) assert.ok(Math.abs(axis.x)<.01,label);
            else assert.ok(axis.x*(reverse ? 1 : -1)>.999,label);
            if(i) assert.ok(previous[side].angleTo(hand.quaternion)<.2,label);
            previous[side].copy(hand.quaternion);
          });
        }
        demo.setPhase(.25);
      }
      if (['pulldown','machine_pulldown'].includes(getPattern(ex))) {
        const elbows=['left-elbow','right-elbow'].map(n=>scene.getObjectByName(n));
        const last=elbows.map(()=>new window.THREE.Vector3());
        let load=-Infinity;
        for(let i=0;i<=100;i++){
          demo.setPhase(i/100);
          const pose=computePose(getPattern(ex),i/100,ex.equipment,ex.name);
          if (i<=50) {
            const height=pose.load?.y ?? pose.stackLift;
            assert.ok(height>load,ex.id);
            load=height;
          }
          elbows.forEach((elbow,j)=>{
            const point=elbow.getWorldPosition(new window.THREE.Vector3());
            const label=ex.id+' elbow at '+i;
            if(i){
              assert.ok(point.distanceTo(last[j])<.045,label);
              assert.ok((point.y-last[j].y)*(i<=50?1:-1)<.0001,label);
            }
            if(ex.id==='ex-vbar-lat-pulldown')assert.ok(Math.abs(point.x)<.245,label);
            if(i===50)assert.ok(point.y<.84,label);
            last[j].copy(point);
          });
        }
        demo.setPhase(.25);
      }
      const on=colors();
      demo.setHighlight(false);
      demo.setPhase(.25);
      const off=colors();
      assert.ok(on.some((a,i)=>a.some((v,j)=>v!==off[i][j])),ex.id);
      demo.setHighlight(true);
      for(const phase of [0,.5,.75]){
        demo.setPhase(phase);
        scene.updateMatrixWorld();
        scene.traverseVisible(obj=>{
          assert.ok(obj.matrixWorld.elements.every(Number.isFinite),ex.id);
          const attrs=obj.geometry?.attributes;
          if(attrs?.color) assert.ok(attrs.position.array.every(Number.isFinite),ex.id);
        });
      }
    } finally {
      demo.stop();
    }
  }
});

test('guided bars, machine pivots and cable attachments stay aligned throughout the rep',()=>{
  const legacy={id:'fdb-Seated_Dumbbell_Press',equipment:'Dumbbell',name:'Seated Dumbbell Press'};
  assert.equal(getPattern(legacy),'ohp_seated');
  assert.equal(computePose(getPattern(legacy),.5,legacy.equipment,legacy.name).weightType,'dumbbells');
  const at=(id,p)=>{
    const ex=find(id);
    return computePose(getPattern(ex),p,ex.equipment,ex.name);
  };
  for(const id of ['smith-incline','smith-bench','smith-squat','smith-standing-calf']){
    const initial=at(id,0);
    assert.notEqual(initial.barPos.y,at(id,1).barPos.y);
    for(let i=0;i<=40;i++){
      const pose=at(id,i/40);
      assert.equal(pose.frame,'smith');
      assert.equal(pose.barPos.z,initial.barPos.z);
      for(const hand of [pose.gripL,pose.gripR]){
        assert.equal(hand.z,pose.barPos.z);
        assert.equal(hand.y,pose.barPos.y);
      }
    }
  }
  for(const id of ['mach-lat-pulldown','mach-shoulder-press']){
    const dy=at(id,1).gripL.y-at(id,0).gripL.y;
    assert.ok(id==='mach-lat-pulldown'?dy<-.35:dy>.35);
    for(let i=0;i<=40;i++){
      const pose=at(id,i/40);
      assert.equal(pose.weightType,'machine_handles');
      assert.ok(Math.abs(Math.hypot(pose.gripL.y-1.26,pose.gripL.z+.46)-(id==='mach-lat-pulldown' ? .645 : .61))<1e-6);
    }
  }
  for(const id of ['overhead-cable-ext','cable-oh-bar-ext','cable-rev-curl']){
    const start=at(id,0);
    for(let i=0;i<=40;i++){
      const pose=at(id,i/40);
      assert.ok(pose.cableAnchor && pose.cableTargetL);
      assert.equal(pose.elbowPoleL.distanceTo(start.elbowPoleL),0);
      assert.ok(Math.abs(pose.gripL.distanceTo(pose.elbowPoleL)-.28)<1e-6);
      assert.equal(pose.cableAnchor.z<0,id!=='cable-rev-curl');
    }
  }
  assert.ok(at('cable-lat-raise',1).gripL.x-at('cable-lat-raise',0).gripL.x>.5);
  assert.equal(at('cable-lat-raise',1).gripR.distanceTo(at('cable-lat-raise',0).gripR),0);
});
