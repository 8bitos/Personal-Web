(() => {
  'use strict';
  const THREE = window.THREE;
  if (!THREE) {
    console.warn('Three.js belum dimuat.');
    return;
  }

  class SimpleOrbit {
    constructor(camera, domElement) {
      this.camera = camera;
      this.dom = domElement;
      this.target = new THREE.Vector3(0, 0.9, 0);
      this.theta = 0.72;
      this.phi = 1.18;
      this.radius = 3.1;
      this.dragging = false;
      this.lastX = 0;
      this.lastY = 0;

      this._onDown = (e) => {
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        if (this.dom.setPointerCapture) {
          try { this.dom.setPointerCapture(e.pointerId); } catch (_) {}
        }
      };
      this._onMove = (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.theta -= dx * 0.01;
        this.phi = THREE.MathUtils.clamp(this.phi - dy * 0.01, 0.25, Math.PI * 0.49);
      };
      this._onUp = () => { this.dragging = false; };
      this._onWheel = (e) => {
        e.preventDefault();
        this.radius = THREE.MathUtils.clamp(this.radius + e.deltaY * 0.0022, 0.72, 5.2);
      };

      this.dom.addEventListener('pointerdown', this._onDown);
      this.dom.addEventListener('pointermove', this._onMove);
      window.addEventListener('pointerup', this._onUp);
      this.dom.addEventListener('wheel', this._onWheel, { passive: false });
    }

    setFromPosition(pos) {
      const off = pos.clone().sub(this.target);
      this.radius = THREE.MathUtils.clamp(off.length(), 0.72, 5.2);
      this.phi = THREE.MathUtils.clamp(Math.acos(THREE.MathUtils.clamp(off.y / this.radius, -1, 1)), 0.25, Math.PI * 0.49);
      this.theta = Math.atan2(off.x, off.z);
    }

    update() {
      const sinP = Math.sin(this.phi);
      this.camera.position.set(
        this.target.x + this.radius * sinP * Math.sin(this.theta),
        this.target.y + this.radius * Math.cos(this.phi),
        this.target.z + this.radius * sinP * Math.cos(this.theta)
      );
      this.camera.lookAt(this.target);
    }

    dispose() {
      this.dom.removeEventListener('pointerdown', this._onDown);
      this.dom.removeEventListener('pointermove', this._onMove);
      window.removeEventListener('pointerup', this._onUp);
      this.dom.removeEventListener('wheel', this._onWheel);
    }
  }

// Analytic 2-bone IK + grounded pose engine for all Hevy biomechanical rig patterns.
// Units in meters, floor grid at y = 0. Limb segment lengths:
const L_UARM = 0.29;
const L_FARM = 0.28;
const L_THIGH = 0.43;
const L_SHIN = 0.43;
const L_TORSO = 0.48;

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();

function solveIK(pA, pC, l1, l2, poleHint, outJoint, outEnd) {
  _vA.copy(pA);
  _vC.copy(pC);
  _vD.subVectors(_vC, _vA);
  let d = _vD.length();
  const minD = Math.abs(l1 - l2) + 0.02;
  const maxD = l1 + l2 - 0.0005;
  if (d < 1e-5) {
    _vD.set(0, -1, 0);
    d = minD;
  } else {
    _vD.divideScalar(d);
  }
  const clampedD = Math.min(Math.max(d, minD), maxD);
  if (outEnd) {
    outEnd.copy(_vA).addScaledVector(_vD, clampedD);
  }

  const cosAlpha = THREE.MathUtils.clamp(
    (l1 * l1 + clampedD * clampedD - l2 * l2) / (2 * l1 * clampedD),
    -1,
    1
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Build bend plane normal from poleHint
  _vB.subVectors(poleHint, _vA);
  const proj = _vB.dot(_vD);
  _vB.addScaledVector(_vD, -proj);
  if (_vB.lengthSq() < 1e-6) {
    _vB.set(0, 0, 1);
    _vB.addScaledVector(_vD, -_vB.dot(_vD));
    if (_vB.lengthSq() < 1e-6) _vB.set(1, 0, 0);
  }
  _vB.normalize();

  outJoint
    .copy(_vA)
    .addScaledVector(_vD, l1 * cosAlpha)
    .addScaledVector(_vB, l1 * sinAlpha);
}

function placeSegment(mesh, p1, p2, targetLen) {
  _vDir.subVectors(p2, p1);
  const len = _vDir.length();
  if (len < 1e-5) return;
  _vDir.divideScalar(len);
  _vMid.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  mesh.quaternion.setFromUnitVectors(_vUp, _vDir);
  if (targetLen) {
    mesh.scale.set(1, len / targetLen, 1);
  }
}

function normalizeMuscleKey(m) {
  const s = String(m || '').toLowerCase();
  if (s.includes('chest')) return 'chest';
  if (s.includes('lat')) return 'lats';
  if (s==='back' || s.includes('upper back') || s.includes('trap')) return 'upper_back';
  if (s.includes('lower back')) return 'lower_back';
  if (s.includes('shoulder')) return 'shoulders';
  if (s.includes('bicep')) return 'biceps';
  if (s.includes('tricep')) return 'triceps';
  if (s.includes('forearm')) return 'forearms';
  if (s.includes('quad')) return 'quads';
  if (s.includes('hamstring')) return 'hamstrings';
  if (s.includes('glute')) return 'glutes';
  if (s.includes('calv')) return 'calves';
  if (s.includes('adductor')) return 'adductors';
  if (s.includes('abductor')) return 'abductors';
  if (s.includes('abdom') || s==='abs' || s==='core') return 'abs';
  if (s.includes('cardio') || s.includes('full')) return 'full';
  return '';
}

function getCameraCoords(preset) {
  if (preset === 'side') return new THREE.Vector3(2.65, 1.15, 0.05);
  if (preset === 'front') return new THREE.Vector3(0.05, 1.2, 2.65);
  return new THREE.Vector3(1.95, 1.45, 2.15); // 'iso' 3/4 view
}

// Compute world-space targets for every pattern with zero clipping
const cyclic = new Set(['treadmill','bike','jump_rope','stairmaster','farmer_walk','boxing','swimming','walking_lunge','dead_bug','bicycle_crunch','alternate_curl','mountain_climber','jumping_jack','high_knees','box_jump']);
const overheadCablePulls = new Set(['pulldown','machine_pulldown','single_arm_pulldown','kneeling_pulldown','iliac_pulldown','band_pulldown','single_machine_pulldown']);

function coasterTrackHeight(z) {
  return .245 + .57 * (z + .40) ** 2;
}

function computePose(pattern, p, equip, exName = '') {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const out = {
    hipCenter: V(0, 0.88, 0),
    shoulderCenter: V(0, 1.36, 0),
    torsoForward: V(0, 0, 1),
    ankleL: V(0.15, 0.04, 0),
    ankleR: V(-0.15, 0.04, 0),
    kneePoleL: V(0.18, 0.48, 0.45),
    kneePoleR: V(-0.18, 0.48, 0.45),
    gripL: V(0.26, 0.82, 0.14),
    gripR: V(-0.26, 0.82, 0.14),
    elbowPoleL: V(0.32, 1.06, -0.20),
    elbowPoleR: V(-0.32, 1.06, -0.20),
    bench: null, // 'flat' | 'incline' | 'decline' | 'seated' | 'preacher' | 'box' | 'rear_box' | 'step' | 'row_incline' | 'roman'
    frame: null, // 'pullup' | 'dip' | 'cable_high' | 'cable_low' | 'cable_dual' | 'leg_press' | 'bike' | 'rower' | 'treadmill'
    weightType: 'none', // 'barbell' | 'dumbbells' | 'dumbbell_single' | 'dumbbell_goblet' | 'kettlebell' | 'abwheel' | 'handles' | 'none'
    barPos: null,
    barRotZ: 0,
    barRotY: 0,
    cableAnchor: null,
    cableTargetL: null,
    cableTargetR: null,
    camTarget: V(0, 0.9, 0)
  };

  switch (pattern) {
    case 'smith_bench':
    case 'smith_incline':
    case 'smith_squat':
    case 'smith_calf': {
      const base = {smith_bench:'bench_bb', smith_incline:'incline_bb', smith_squat:'squat_back', smith_calf:'calf_standing'};
      const pose = computePose(base[pattern],p,'Barbell','');
      pose.frame = 'smith';
      if (pattern==='smith_calf') {
        for (const v of [pose.hipCenter,pose.shoulderCenter,pose.gripL,pose.gripR,pose.barPos]) v.y+=.037;
      }
      if (pattern==='smith_squat') {
        // Keep the bar on the guides without sliding the feet or moving it off the traps.
        const dz = -.10 - pose.barPos.z;
        for (const v of [pose.hipCenter,pose.shoulderCenter,pose.elbowPoleL,pose.elbowPoleR]) v.z += dz;
        pose.barPos.z = -.10;
        pose.gripL.set(.34,pose.barPos.y,-.10);
        pose.gripR.set(-.34,pose.barPos.y,-.10);
      }
      return pose;
    }
    case 'machine_ohp': {
      const pose = computePose('ohp_seated',p,'Machine','');
      pose.frame = null;
      pose.cableAnchor = pose.cableTargetL = pose.barPos = null;
      pose.weightType = 'machine_handles';
      // Both levers swing on fixed axles behind the seat.
      const a = -.33 + .68*p;
      const y = 1.26 + .61*Math.sin(a), z = -.46 + .61*Math.cos(a);
      for (const side of ['L','R']) {
        const sign = side==='L'?1:-1;
        pose['grip'+side].set(sign*.31,y,z);
        pose['elbowPole'+side].set(sign*.41,y-.31,.20);
      }
      pose.camTarget.set(0,.79,0);
      return pose;
    }
    case 'cable_lateral': {
      const a = -.12 + 1.67*p;
      out.frame = 'cable_low';
      out.weightType = 'handle_left';
      out.gripL.set(.19+.50*Math.sin(a),1.36-.50*Math.cos(a),.20);
      out.elbowPoleL.set(.19+.29*Math.sin(a),1.36-.29*Math.cos(a),.01);
      out.gripR.set(-.26,.82,.07);
      out.cableTargetL = out.gripL;
      out.cableAnchor = V(-.76,.26,.20);
      break;
    }
    case 'rope_overhead':
    case 'bar_overhead': {
      const rope = pattern==='rope_overhead';
      const a = -.82+2.05*p;
      const x = rope ? .085+.04*p : .16;
      const ey = 1.36+Math.sqrt(L_UARM**2-.095**2);
      const radius = Math.sqrt(L_FARM**2-(.19-x)**2);
      const y = ey+radius*Math.sin(a), z = -.095-radius*Math.cos(a);
      out.elbowPoleL.set(.19,ey,-.095);
      out.elbowPoleR.set(-.19,ey,-.095);
      out.gripL.set(x,y,z);
      out.gripR.set(-x,y,z);
      out.frame = 'cable_low';
      out.weightType = rope ? 'rope' : 'cable_bar';
      out.barPos = V(0,y,z);
      out.cableAnchor = V(0,.26,-.66);
      out.cableTargetL = out.barPos.clone();
      if (rope) {
        out.fork = true;
        out.cableTargetL.lerp(out.cableAnchor,.10);
      }
      out.camTarget.set(0,.98,0);
      break;
    }
    case 'machine_calf': {
      const pose = computePose('calf_standing',p,'Bodyweight','');
      pose.hipCenter.y+=.037;
      pose.shoulderCenter.y+=.037;
      pose.gripL.set(.235,pose.shoulderCenter.y,.19);
      pose.gripR.set(-.235,pose.shoulderCenter.y,.19);
      pose.weightType = 'machine_handles';
      return pose;
    }
    case 'machine_thrust': {
      const pose = computePose('hip_thrust',p,'Bodyweight','');
      pose.bench = null;
      pose.weightType = 'machine_handles';
      // Fixed length lever and torso, with the shoulders resting on the back pad.
      pose.hipCenter.z = .56 - Math.sqrt(.50**2 - (pose.hipCenter.y-.40)**2);
      pose.shoulderCenter.z = pose.hipCenter.z - Math.sqrt(.48**2 - (.56-pose.hipCenter.y)**2);
      pose.gripL.set(.29,.39,-.08);
      pose.gripR.set(-.29,.39,-.08);
      pose.barPos = null;
      return pose;
    }
    case 'machine_crunch': {
      const pose = computePose('ohp_seated',p,'Machine','');
      const a = .06+.74*p;
      const y = .52+.48*Math.cos(a), z = .48*Math.sin(a);
      pose.shoulderCenter.set(0,y,z);
      pose.torsoForward.set(0,-Math.sin(a),Math.cos(a));
      pose.weightType = 'machine_handles';
      pose.barPos = null;
      for(const side of ['L','R']){
        const sign = side==='L'?1:-1;
        pose['grip'+side].set(sign*.21,y+.09*Math.cos(a)-.16*Math.sin(a),z+.16*Math.cos(a)+.09*Math.sin(a));
        pose['elbowPole'+side].set(sign*.28,y-.24,z+.18);
        pose['ankle'+side].set(sign*.15,.09+.17*p,.40+.22*p);
        pose['kneePole'+side].set(sign*.15,.59+.15*p,.42);
      }
      pose.camTarget.set(0,.65,.13);
      return pose;
    }
    case 'decline_crunch':
    case 'press_situp': {
      const press = pattern==='press_situp';
      const pose = computePose(press?'bench_bb':'decline_bb',p,'Barbell','');
      const a = press ? 1.38*p : -.31+.76*p;
      const y = pose.hipCenter.y+.48*Math.sin(a), z = pose.hipCenter.z-.48*Math.cos(a);
      pose.shoulderCenter.set(0,y,z);
      pose.torsoForward.set(0,Math.cos(a),Math.sin(a));
      pose.weightType = press?'barbell':'none';
      pose.barPos = press?V(0,y+.19+.34*p,z+.06):null;
      for(const side of ['L','R']){
        const sign = side==='L'?1:-1;
        if(press) pose['grip'+side].copy(pose.barPos).setX(sign*.28);
        else pose['grip'+side].set(sign*.15,y+.12*Math.sin(a),z-.12*Math.cos(a));
        pose['elbowPole'+side].set(sign*.48,y-.07,z+.08);
      }
      pose.camTarget.set(0,press ? .84 : .61,.06);
      return pose;
    }
    case 'spoto':
    case 'single_bench':
    case 'around_world': {
      const pose = computePose(pattern === 'spoto' ? 'bench_bb' : 'bench_db', pattern === 'spoto' ? 0.12 + 0.88*p : p, equip, exName);
      if (pattern === 'single_bench') {
        pose.gripL.set(0.23,0.57,0.25);
        pose.weightType='dumbbell_single';
      }
      if (pattern === 'around_world') {
        const a = Math.PI*p;
        for (const side of ['L','R']) {
          const sign = side === 'L' ? 1 : -1;
          pose['grip'+side].set(sign*(0.21+0.51*Math.sin(a)),0.55,-0.26+0.51*Math.cos(a));
          pose['elbowPole'+side].set(sign*0.42,0.38,-0.26);
        }
      }
      return pose;
    }
    case 'walking_lunge': {
      const a = p*2*Math.PI;
      const lead = Math.sin(a);
      const stride = Math.min(1,Math.abs(lead)*1.65);
      const pose = computePose('lunge', Math.max(0,(Math.abs(lead)-0.62)/0.38),equip,exName);
      pose.ankleL.z=Math.sign(lead)*0.32*stride;
      pose.ankleR.z=-pose.ankleL.z;
      const lift = 0.12*(1-stride);
      pose.ankleL.y+=Math.cos(a)>0?lift:0;
      pose.ankleR.y+=Math.cos(a)<0?lift:0;
      pose.kneePoleL.z=0.4+0.22*lead;
      pose.kneePoleR.z=0.4-0.22*lead;
      return pose;
    }
    case 'wall_sit': {
      out.bench='wall';
      out.hipCenter.set(0,0.47,0);
      out.shoulderCenter.set(0,0.95,0);
      for (const s of ['L','R']) {
        const x=s==='L'?0.16:-0.16;
        out['ankle'+s].set(x,0.04,0.43);
        out['kneePole'+s].set(x,0.5,0.55);
        out['grip'+s].set(x,0.55,0.28);
      }
      out.camTarget.set(0,0.6,0.14);
      break;
    }
    case 'pull_through': {
      const angle=(1-p)*1.05;
      out.hipCenter.set(0,0.78+0.1*p,-0.23*(1-p));
      out.shoulderCenter.copy(out.hipCenter).add(V(0,0.48*Math.cos(angle),0.48*Math.sin(angle)));
      out.torsoForward.set(0,-Math.sin(angle),Math.cos(angle));
      out.ankleL.x=0.24; out.ankleR.x=-0.24;
      out.gripL.set(0.045,0.62+0.2*p,-0.10+0.27*p);
      out.gripR.set(-0.045,out.gripL.y,out.gripL.z);
      out.cableAnchor=V(0,0.09,-1);
      out.cableTargetL=V(0,out.gripL.y,out.gripL.z);
      out.weightType='handles';
      break;
    }
    case 'external_rotation':
    case 'pallof': {
      if(pattern==='external_rotation'){
        const a=-0.85+1.85*p;
        out.gripL.set(0.24+0.27*Math.sin(a),1.08,0.06+0.27*Math.cos(a));
        out.elbowPoleL.set(0.24,1.07,0.06);
      } else {
        out.gripL.set(0.035,1.24,0.22+0.32*p);
        out.gripR.set(-0.035,1.24,out.gripL.z);
      }
      out.cableAnchor=V(-1.15,out.gripL.y,0.24);
      out.cableTargetL=out.gripL.clone();
      out.weightType='handle_left';
      break;
    }
    case 'alternate_curl': {
      const a = Math.sin(p*2*Math.PI);
      const pose=computePose('curl_db',Math.max(0,a),equip,exName);
      pose.gripR.copy(computePose('curl_db',Math.max(0,-a),equip,exName).gripR);
      return pose;
    }
    case 'dead_bug':
    case 'bicycle_crunch':
    case 'reverse_crunch': {
      const reverse=pattern==='reverse_crunch', bike=pattern==='bicycle_crunch';
      const a=Math.sin(p*2*Math.PI);
      const lift=reverse ? p*0.14 : 0;
      out.hipCenter.set(0,0.13+lift,0.04);
      out.shoulderCenter.set(0,bike?0.28:0.13,-0.41);
      out.torsoForward.set(bike?0.46*a:0,1,0);
      for (const s of ['L','R']) {
        const sign=s==='L'?1:-1;
        const reach=bike ? (1+a*sign)/2 : Math.max(0,a*sign);
        out['ankle'+s].set(sign*0.125,reverse?0.55+lift*1.8:0.55-0.36*reach,reverse?0.46-0.30*p:0.45+0.38*reach);
        out['kneePole'+s].set(sign*0.125,0.66,reverse?-0.26:0.02);
        if(reverse) {
          out['grip'+s].set(sign*0.27,0.065,0.14);
          out['elbowPole'+s].set(sign*0.32,0.04,-0.16);
        }
        else if(bike) {
          out['grip'+s].set(sign*0.12,0.35,-0.54);
          out['elbowPole'+s].set(sign*0.4,0.32+sign*a*0.22,-0.22);
        } else {
          const t=Math.max(0,-a*sign)*1.52;
          out['grip'+s].set(sign*0.2,0.13+0.55*Math.cos(t),-0.41-0.55*Math.sin(t));
        }
      }
      out.camTarget.set(0,0.34,-0.03);
      break;
    }
    case 'mountain_climber': {
      const pose=computePose('pushup',1,equip,exName);
      const a=Math.sin(p*2*Math.PI);
      for(const s of ['L','R']){
        const reach=Math.max(0,s==='L'?a:-a);
        pose['ankle'+s].z+=0.49*reach;
        pose['ankle'+s].y+=0.08*reach;
        pose['kneePole'+s].set(s==='L'?0.21:-0.21,0.12,0.40);
      }
      return pose;
    }
    case 'jumping_jack':
    case 'high_knees': {
      const jack=pattern==='jumping_jack';
      const a=p*2*Math.PI, open=(1-Math.cos(a))/2;
      const lift=0.065*Math.sin(a)**2;
      out.hipCenter.y+=lift; out.shoulderCenter.y+=lift;
      for(const s of ['L','R']){
        const sign=s==='L'?1:-1;
        const knee=Math.max(0,sign*Math.sin(a));
        const x=jack?0.11+open*0.33:0.13;
        out['ankle'+s].set(sign*x,0.04+lift+(jack?0.07*open:0.41*knee),jack?0:0.17*knee);
        out['kneePole'+s].set(sign*x,0.48+0.45*knee,0.55);
        if(jack){
          const t=0.12+open*2.9;
          out['grip'+s].set(sign*(0.19+0.55*Math.sin(t)),1.36+lift-0.55*Math.cos(t),0.05);
        } else out['grip'+s].set(sign*0.24,1.13+lift-0.22*sign*Math.sin(a),0.24-0.19*sign*Math.sin(a));
      }
      break;
    }
    case 'box_jump': {
      const load=Math.max(0,1-Math.abs(p-0.2)/0.2);
      const flight=Math.max(0,Math.min(1,(p-0.36)/0.38));
      const land=Math.max(0,1-Math.abs(p-0.76)/0.19);
      const y=0.36*flight+0.23*4*flight*(1-flight);
      const z=-0.34+flight*0.72;
      const pose=computePose('goblet_squat',0.72*load+0.5*land,'Bodyweight',exName);
      for(const key of ['hipCenter','shoulderCenter','gripL','gripR','elbowPoleL','elbowPoleR','kneePoleL','kneePoleR','ankleL','ankleR']){
        pose[key].y+=y;
        pose[key].z+=z;
      }
      pose.bench='jump_box';
      return pose;
    }
    case 'bench_bb':
    case 'close_bench':
    case 'close_db_bench':
    case 'bench_db': {
      out.bench = 'flat';
      out.hipCenter.set(0, 0.56, 0.22);
      out.shoulderCenter.set(0, 0.56, -0.26);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.23, 0.04, 0.58);
      out.ankleR.set(-0.23, 0.04, 0.58);
      out.kneePoleL.set(0.24, 0.58, 0.58);
      out.kneePoleR.set(-0.24, 0.58, 0.58);
      const dumbbells = pattern === 'bench_db' || pattern === 'close_db_bench';
      const isClose = pattern === 'close_bench' || pattern === 'close_db_bench' || /hex|squeeze/i.test(exName);
      const gx = isClose ? (dumbbells ? .092 : .16) : /wide-grip/i.test(exName) ? .38 : .28;
      const gy = 0.74 + 0.34 * p;
      out.gripL.set(gx, gy, -0.24);
      out.gripR.set(-gx, gy, -0.24);
      out.elbowPoleL.set(isClose ? 0.28 : 0.50, 0.46, isClose ? 0.05 : -0.12);
      out.elbowPoleR.set(isClose ? -0.28 : -0.50, 0.46, isClose ? 0.05 : -0.12);
      out.weightType = dumbbells ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, -0.24);
      out.camTarget.set(0, 0.62, 0);
      break;
    }
    case 'floor_press': {
      out.hipCenter.set(0, 0.13, 0.16);
      out.shoulderCenter.set(0, 0.13, -0.32);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.18, 0.04, 0.74);
      out.ankleR.set(-0.18, 0.04, 0.74);
      out.kneePoleL.set(0.18, 0.48, 0.46);
      out.kneePoleR.set(-0.18, 0.48, 0.46);
      const gy = 0.32 + 0.30 * p;
      out.gripL.set(0.26, gy, -0.30);
      out.gripR.set(-0.26, gy, -0.30);
      out.elbowPoleL.set(0.46, 0.08, -0.18);
      out.elbowPoleR.set(-0.46, 0.08, -0.18);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, -0.30);
      out.camTarget.set(0, 0.35, 0);
      break;
    }
    case 'incline_bb':
    case 'incline_db': {
      out.bench = 'incline';
      out.hipCenter.set(0, 0.53, 0.16);
      out.shoulderCenter.set(0, 0.81, -0.23);
      out.torsoForward.set(0, 0.78, 0.62);
      out.ankleL.set(0.22, 0.04, 0.54);
      out.ankleR.set(-0.22, 0.04, 0.54);
      out.kneePoleL.set(0.22, 0.48, 0.54);
      out.kneePoleR.set(-0.22, 0.48, 0.54);
      const gy = 0.96 + 0.32 * p;
      out.gripL.set(0.28, gy, -0.15);
      out.gripR.set(-0.28, gy, -0.15);
      out.elbowPoleL.set(0.48, 0.70, -0.24);
      out.elbowPoleR.set(-0.48, 0.70, -0.24);
      out.weightType = pattern === 'incline_db' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, -0.15);
      out.camTarget.set(0, 0.75, 0);
      break;
    }
    case 'decline_bb': {
      out.bench = 'decline';
      out.hipCenter.set(0, 0.63, 0.20);
      out.shoulderCenter.set(0, 0.48, -0.26);
      out.torsoForward.set(0, 0.95, -0.31);
      out.ankleL.set(0.18, 0.30, 0.64);
      out.ankleR.set(-0.18, 0.30, 0.64);
      out.kneePoleL.set(0.18, 0.66, 0.56);
      out.kneePoleR.set(-0.18, 0.66, 0.56);
      const gy = 0.68 + 0.32 * p;
      out.gripL.set(0.28, gy, -0.22);
      out.gripR.set(-0.28, gy, -0.22);
      out.elbowPoleL.set(0.48, 0.42, -0.14);
      out.elbowPoleR.set(-0.48, 0.42, -0.14);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, -0.22);
      out.camTarget.set(0, 0.62, 0);
      break;
    }
    case 'fly_db':
    case 'incline_fly_db': {
      const isInc = pattern === 'incline_fly_db';
      out.bench = isInc ? 'incline' : 'flat';
      if (isInc) {
        out.hipCenter.set(0, 0.53, 0.16);
        out.shoulderCenter.set(0, 0.81, -0.23);
        out.torsoForward.set(0, 0.78, 0.62);
      } else {
        out.hipCenter.set(0, 0.56, 0.22);
        out.shoulderCenter.set(0, 0.56, -0.26);
        out.torsoForward.set(0, 1, 0);
      }
      out.ankleL.set(0.23, 0.04, 0.56);
      out.ankleR.set(-0.23, 0.04, 0.56);
      out.kneePoleL.set(0.24, 0.54, 0.56);
      out.kneePoleR.set(-0.24, 0.54, 0.56);
      const ang = 0.28 + 1.12 * p;
      const gx = 0.18 + Math.cos(ang) * 0.45;
      const gy = out.shoulderCenter.y + Math.sin(ang) * 0.45;
      const gz = isInc ? -0.18 + Math.sin(ang) * 0.12 : -0.26;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(0.48, out.shoulderCenter.y - 0.04, gz - 0.06);
      out.elbowPoleR.set(-0.48, out.shoulderCenter.y - 0.04, gz - 0.06);
      out.weightType = 'dumbbells';
      out.camTarget.set(0, 0.68, 0);
      break;
    }
    case 'cable_fly':
    case 'low_cable_fly': {
      const isLow = pattern === 'low_cable_fly';
      out.frame = 'cable_dual';
      out.hipCenter.set(0, 0.88, -0.02);
      out.shoulderCenter.set(0, 1.36, 0.04);
      out.ankleL.set(0.16, 0.04, 0.14);
      out.ankleR.set(-0.16, 0.04, -0.14);
      const gx = 0.60 - 0.46 * p;
      const gz = 0.08 + 0.36 * p;
      const gy = isLow ? (0.86 + 0.46 * p) : (1.22 - 0.18 * p);
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(0.45, isLow ? 0.96 : 1.24, -0.12);
      out.elbowPoleR.set(-0.45, isLow ? 0.96 : 1.24, -0.12);
      out.cableAnchor = isLow ? V(0.86, 0.25, 0) : V(0.86, 1.75, 0);
      out.cableTargetL = out.gripL.clone();
      out.cableTargetR = out.gripR.clone();
      break;
    }
    case 'pec_deck':
    case 'chest_press_mach': {
      out.bench = 'seated';
      out.hipCenter.set(0, 0.52, 0.0);
      out.shoulderCenter.set(0, 1.00, -0.02);
      out.ankleL.set(0.18, 0.04, 0.42);
      out.ankleR.set(-0.18, 0.04, 0.42);
      out.kneePoleL.set(0.18, 0.52, 0.42);
      out.kneePoleR.set(-0.18, 0.52, 0.42);
      if (pattern === 'pec_deck') {
        const gx = 0.54 - 0.40 * p;
        const gz = 0.10 + 0.34 * p;
        out.gripL.set(gx, 1.00, gz);
        out.gripR.set(-gx, 1.00, gz);
        out.elbowPoleL.set(0.46, 0.96, -0.08);
        out.elbowPoleR.set(-0.46, 0.96, -0.08);
      } else {
        const gz = 0.18 + 0.32 * p;
        out.gripL.set(0.28, 0.98, gz);
        out.gripR.set(-0.28, 0.98, gz);
        out.elbowPoleL.set(0.46, 0.94, -0.06);
        out.elbowPoleR.set(-0.46, 0.94, -0.06);
      }
      out.weightType = 'handles';
      break;
    }
    case 'pushup':
    case 'plank': {
      const h = pattern === 'plank' ? 0.24 : 0.20 + 0.26 * p;
      const sy = h + 0.08;
      const hy = h * 0.65 + 0.08;
      const dy = sy - hy;
      const dz = Math.sqrt(Math.max(0.04, L_TORSO * L_TORSO - dy * dy));
      out.hipCenter.set(0, hy, -0.10);
      out.shoulderCenter.set(0, sy, -0.10 + dz);
      out.torsoForward.set(0, -dz, dy);
      const legZ = Math.sqrt(0.853**2 - (hy-0.10)**2);
      out.ankleL.set(0.12, 0.10, -0.10-legZ);
      out.ankleR.set(-0.12, 0.10, -0.10-legZ);
      out.kneePoleL.set(0.12, 0.02, -0.10 - 0.42);
      out.kneePoleR.set(-0.12, 0.02, -0.10 - 0.42);
      const width = /diamond/i.test(exName) ? 0.055 : /wide/i.test(exName) ? 0.39 : 0.25;
      out.gripL.set(width, 0.03, -0.10 + dz);
      out.gripR.set(-width, 0.03, -0.10 + dz);
      out.elbowPoleL.set(0.42, sy + 0.06, -0.10 + dz - 0.18);
      out.elbowPoleR.set(-0.42, sy + 0.06, -0.10 + dz - 0.18);
      if (pattern==='plank') {
        for(const side of ['L','R']){
          const x=side==='L' ? .19 : -.19;
          out['grip'+side].set(x,.04,out.shoulderCenter.z+.28);
          out['elbowPole'+side].set(x,.025,out.shoulderCenter.z);
        }
      }
      out.camTarget.set(0, 0.30, -0.10);
      break;
    }
    case 'burpee': {
      // Smooth transition between plank/pushup bottom (p=0) and standing overhead reach/jump (p=1)
      out.hipCenter.set(0, 0.24 + 0.68 * p, -0.10 * (1 - p));
      const sy = (0.30 * (1 - p)) + (1.40 * p);
      const sz = (0.36 * (1 - p)) + (0.02 * p);
      out.shoulderCenter.set(0, sy, sz);
      out.torsoForward.set(0, -0.8 * (1 - p), 0.3 + 0.7 * p);
      const az = -0.78 * (1 - p);
      out.ankleL.set(0.14, 0.08 - 0.04 * p, az);
      out.ankleR.set(-0.14, 0.08 - 0.04 * p, az);
      out.kneePoleL.set(0.16, 0.25 + 0.25 * p, az + 0.35);
      out.kneePoleR.set(-0.16, 0.25 + 0.25 * p, az + 0.35);
      out.gripL.set(0.24, 0.03 * (1 - p) + 1.82 * p, 0.34 * (1 - p) + 0.08 * p);
      out.gripR.set(-0.24, 0.03 * (1 - p) + 1.82 * p, 0.34 * (1 - p) + 0.08 * p);
      out.elbowPoleL.set(0.38, sy, sz - 0.12);
      out.elbowPoleR.set(-0.38, sy, sz - 0.12);
      out.camTarget.set(0, 0.75, 0);
      break;
    }
    case 'dip': {
      out.frame = 'dip';
      const drop = 0.26 * p;
      out.hipCenter.set(0, 0.92 - drop, 0);
      out.shoulderCenter.set(0, 1.38 - drop, 0.06);
      out.ankleL.set(0.14, 0.26 - drop * 0.4, -0.26);
      out.ankleR.set(-0.14, 0.26 - drop * 0.4, -0.26);
      out.kneePoleL.set(0.14, 0.56 - drop, 0.12);
      out.kneePoleR.set(-0.14, 0.56 - drop, 0.12);
      out.gripL.set(0.27, 1.02, 0.02);
      out.gripR.set(-0.27, 1.02, 0.02);
      out.elbowPoleL.set(0.36, 1.32 - drop * 0.5, -0.24);
      out.elbowPoleR.set(-0.36, 1.32 - drop * 0.5, -0.24);
      out.camTarget.set(0, 1.0, 0);
      break;
    }
    case 'bench_dip': {
      out.bench = 'box';
      const drop = 0.20 * (1 - p);
      out.hipCenter.set(0, 0.42 - drop, -0.08);
      out.shoulderCenter.set(0, 0.88 - drop, -0.14);
      out.ankleL.set(0.14, 0.04, 0.62);
      out.ankleR.set(-0.14, 0.04, 0.62);
      out.kneePoleL.set(0.14, 0.36, 0.28);
      out.kneePoleR.set(-0.14, 0.36, 0.28);
      out.gripL.set(0.22, 0.46, -0.26);
      out.gripR.set(-0.22, 0.46, -0.26);
      out.elbowPoleL.set(0.26, 0.68 - drop * 0.5, -0.44);
      out.elbowPoleR.set(-0.26, 0.68 - drop * 0.5, -0.44);
      out.camTarget.set(0, 0.55, 0);
      break;
    }
    case 'ohp_bb':
    case 'ohp_seated': {
      const seated = pattern === 'ohp_seated';
      if (seated) {
        out.bench = 'seated';
        out.hipCenter.set(0, 0.52, 0.0);
        out.shoulderCenter.set(0, 1.00, -0.02);
        out.ankleL.set(0.20, 0.04, 0.42);
        out.ankleR.set(-0.20, 0.04, 0.42);
        out.kneePoleL.set(0.20, 0.52, 0.42);
        out.kneePoleR.set(-0.20, 0.52, 0.42);
      }
      const sy = out.shoulderCenter.y;
      const gy = sy + 0.04 + 0.44 * p;
      const isDB = equip === 'Dumbbell';
      const gx = isDB ? 0.30 : 0.27;
      // Forward arc clears the chin & visor at mid-press, then stacks overhead at lockout
      const gz = isDB
        ? out.shoulderCenter.z + 0.06
        : out.shoulderCenter.z + 0.17 + 0.04 * Math.sin(p * Math.PI) - 0.10 * p;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(0.44, sy - 0.18, gz + 0.16);
      out.elbowPoleR.set(-0.44, sy - 0.18, gz + 0.16);
      out.weightType = isDB ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, gz);
      out.camTarget.set(0, sy + 0.1, 0);
      break;
    }
    case 'clean_press': {
      // Floor pull, front rack catch, stand, then press.
      const stages = [
        [0, .51,-.21, .778,.18, .22,.18],
        [.27,.78,-.12,1.22,.07,.66,.15],
        [.40,.92,0,1.39,0,1.09,.16],
        [.53,.71,-.13,1.16,.02,1.19,.15],
        [.68,.89,0,1.36,0,1.39,.14],
        [.83,.89,0,1.36,0,1.64,.19],
        [1,.89,0,1.36,0,1.91,.035]
      ];
      const i = stages.findIndex(row => row[0] >= p);
      const a = stages[Math.max(0,i-1)], b = stages[Math.max(1,i)];
      const t = THREE.MathUtils.smoothstep(p,a[0],b[0]);
      const [,hy,hz,sy,sz,gy,gz] = a.map((v,k)=>v+(b[k]-v)*t);
      out.hipCenter.set(0,hy,hz);
      out.shoulderCenter.set(0,sy,sz);
      out.torsoForward.set(0,hz-sz,sy-hy).normalize();
      out.gripL.set(.263,gy,gz);
      out.gripR.set(-.263,gy,gz);
      const reach = .40*THREE.MathUtils.smoothstep(p,.32,.54);
      const elbowY = sy - .28 + .22*THREE.MathUtils.smoothstep(p,.64,.91);
      out.elbowPoleL.set(.54,elbowY,reach-.14);
      out.elbowPoleR.set(-.54,elbowY,reach-.14);
      out.weightType = 'barbell';
      out.barPos = V(0,gy,gz);
      break;
    }
    case 'lateral_raise': {
      const ang = 0.18 + 1.32 * p;
      const sy = 1.36;
      const r = 0.50;
      const gx = 0.19 + Math.sin(ang) * r;
      const gy = sy - Math.cos(ang) * r;
      out.gripL.set(gx, gy, 0.08);
      out.gripR.set(-gx, gy, 0.08);
      out.elbowPoleL.set(gx, gy + 0.06, -0.14);
      out.elbowPoleR.set(-gx, gy + 0.06, -0.14);
      out.weightType = 'dumbbells';
      break;
    }
    case 'front_raise': {
      const ang = 0.24 + 1.30 * p;
      const r = 0.50;
      const gy = 1.36 - Math.cos(ang) * r;
      const gz = 0.06 + Math.sin(ang) * r;
      out.gripL.set(0.23, gy, gz);
      out.gripR.set(-0.23, gy, gz);
      out.elbowPoleL.set(0.28, gy - 0.06, gz - 0.12);
      out.elbowPoleR.set(-0.28, gy - 0.06, gz - 0.12);
      out.weightType = equip === 'Barbell' ? 'barbell' : 'dumbbells';
      out.barPos = V(0, gy, gz);
      break;
    }
    case 'upright_row': {
      const gy = 0.84 + 0.44 * p;
      out.gripL.set(0.16, gy, 0.18);
      out.gripR.set(-0.16, gy, 0.18);
      out.elbowPoleL.set(0.46, gy + 0.14, 0.10);
      out.elbowPoleR.set(-0.46, gy + 0.14, 0.10);
      out.weightType = equip === 'Cable' ? 'cable_bar' : equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, 0.18);
      if(equip==='Cable'){ out.frame='cable_low'; out.cableTargetL=out.barPos; }
      break;
    }
    case 'squat_back':
    case 'squat_front':
    case 'goblet_squat': {
      const front = pattern === 'squat_front';
      const goblet = pattern === 'goblet_squat';
      out.ankleL.set(0.17, 0.04, 0.02);
      out.ankleR.set(-0.17, 0.04, 0.02);
      out.hipCenter.set(0, 0.88 - 0.35 * p, -0.20 * p);
      out.shoulderCenter.set(0, out.hipCenter.y + 0.46 - 0.04 * p, 0.03);
      out.kneePoleL.set(0.25, 0.48, 0.46);
      out.kneePoleR.set(-0.25, 0.48, 0.46);

      // Compute exact torso basis so bar stays locked to upper traps or front delts
      const tUp = V(0, 1, 0).subVectors(out.shoulderCenter, out.hipCenter).normalize();
      const tRight = V(1, 0, 0);
      const tFwd = V(0, 0, 1).crossVectors(tRight, tUp).normalize();

      if (goblet) {
        const gPos = out.shoulderCenter.clone().addScaledVector(tUp, -0.06).addScaledVector(tFwd, 0.18);
        out.gripL.set(0.08, gPos.y, gPos.z);
        out.gripR.set(-0.08, gPos.y, gPos.z);
        out.elbowPoleL.set(0.24, gPos.y - 0.20, gPos.z + 0.08);
        out.elbowPoleR.set(-0.24, gPos.y - 0.20, gPos.z + 0.08);
        out.weightType = equip === 'Kettlebell' ? 'kettlebell' : equip === 'Bodyweight' ? 'none' : 'dumbbell_goblet';
        out.barPos = gPos;
      } else {
        const bPos = out.shoulderCenter
          .clone()
          .addScaledVector(tUp, front ? 0.01 : 0.02)
          .addScaledVector(tFwd, front ? 0.14 : -0.13);
        out.gripL.set(front ? 0.24 : 0.34, bPos.y - 0.01, bPos.z);
        out.gripR.set(front ? -0.24 : -0.34, bPos.y - 0.01, bPos.z);
        out.elbowPoleL.set(0.38, bPos.y - 0.22, front ? bPos.z + 0.26 : bPos.z - 0.18);
        out.elbowPoleR.set(-0.38, bPos.y - 0.22, front ? bPos.z + 0.26 : bPos.z - 0.18);
        out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
        out.barPos = bPos;
        if (out.weightType === 'barbell') out.frame = 'squat_rack';
      }
      break;
    }
    case 'good_morning': {
      out.ankleL.set(0.16, 0.04, 0.0);
      out.ankleR.set(-0.16, 0.04, 0.0);
      const ang = 1.05 * p; // upright (p=0) -> hinged forward (p=1)
      const hy = 0.86 - 0.06 * p;
      const hz = -0.18 * p;
      out.hipCenter.set(0, hy, hz);
      out.shoulderCenter.set(0, hy + Math.cos(ang) * L_TORSO, hz + Math.sin(ang) * L_TORSO);
      out.torsoForward.set(0, -Math.sin(ang), Math.cos(ang));
      out.kneePoleL.set(0.18, 0.46, 0.26);
      out.kneePoleR.set(-0.18, 0.46, 0.26);
      const tUp = V(0, Math.cos(ang), Math.sin(ang));
      const tFwd = V(0, -Math.sin(ang), Math.cos(ang));
      const bPos = out.shoulderCenter.clone().addScaledVector(tUp, 0.02).addScaledVector(tFwd, -0.13);
      out.gripL.set(0.34, bPos.y, bPos.z);
      out.gripR.set(-0.34, bPos.y, bPos.z);
      out.elbowPoleL.set(0.38, bPos.y - 0.20, bPos.z - 0.16);
      out.elbowPoleR.set(-0.38, bPos.y - 0.20, bPos.z - 0.16);
      out.weightType = 'barbell';
      out.barPos = bPos;
      break;
    }
    case 'leg_press':
    case 'legpress_calf': {
      out.frame = 'leg_press';
      out.hipCenter.set(0, 0.44, -0.24);
      out.shoulderCenter.set(0, 0.74, -0.60);
      out.torsoForward.set(0, 0.78, 0.62);
      const isCalf = pattern === 'legpress_calf';
      const ext = isCalf ? (0.16 + 0.06 * p) : (0.21 * p);
      out.ankleL.set(0.16, 0.70 + ext, 0.16 + ext);
      out.ankleR.set(-0.16, 0.70 + ext, 0.16 + ext);
      out.kneePoleL.set(0.16, 1.05, -0.15);
      out.kneePoleR.set(-0.16, 1.05, -0.15);
      out.gripL.set(0.28, 0.44, -0.24);
      out.gripR.set(-0.28, 0.44, -0.24);
      out.elbowPoleL.set(0.36, 0.56, -0.44);
      out.elbowPoleR.set(-0.36, 0.56, -0.44);
      out.barPos = V(0, 0.74 + ext, 0.20 + ext);
      out.camTarget.set(0, 0.75, 0);
      break;
    }
    case 'lunge':
    case 'bulgarian_split': {
      const isBulg = pattern === 'bulgarian_split';
      if (isBulg) out.bench = 'rear_box';
      const drop = 0.22 * p;
      out.ankleL.set(0.13, 0.04, 0.32);
      out.ankleR.set(-0.13, isBulg ? 0.38 : 0.04, isBulg ? -0.42 : -0.32);
      out.hipCenter.set(0, 0.80 - drop, -0.02);
      out.shoulderCenter.set(0, 1.28 - drop, 0.02);
      out.kneePoleL.set(0.14, 0.46, 0.48);
      out.kneePoleR.set(-0.14, 0.24, -0.20);
      out.gripL.set(0.27, 0.74 - drop, 0.04);
      out.gripR.set(-0.27, 0.74 - drop, 0.04);
      out.weightType = equip === 'Barbell' ? 'barbell' : equip === 'Bodyweight' ? 'none' : 'dumbbells';
      if (equip === 'Barbell') {
        const by = out.shoulderCenter.y + 0.02;
        const bz = out.shoulderCenter.z - 0.13;
        out.gripL.set(0.34, by, bz);
        out.gripR.set(-0.34, by, bz);
        out.barPos = V(0, by, bz);
      }
      break;
    }
    case 'deadlift':
    case 'rack_pull':
    case 'rdl':
    case 'sumo_deadlift': {
      const isRdl = pattern === 'rdl';
      const isRack = pattern === 'rack_pull';
      const isSumo = pattern === 'sumo_deadlift';
      const stanceX = isSumo ? 0.30 : 0.15;
      out.ankleL.set(stanceX, 0.04, 0.0);
      out.ankleR.set(-stanceX, 0.04, 0.0);

      const minHy = isRdl ? 0.78 : isRack ? 0.74 : 0.64;
      const hy = minHy + (0.88 - minHy) * p;
      const hz = (isRdl ? -0.24 : -0.20) * (1 - p);
      out.hipCenter.set(0, hy, hz);

      const maxAng = isRdl ? 1.15 : isRack ? 0.75 : 1.02;
      const ang = maxAng * (1 - p);
      out.shoulderCenter.set(0, hy + Math.cos(ang) * L_TORSO, hz + Math.sin(ang) * L_TORSO);
      out.torsoForward.set(0, -Math.sin(ang), Math.cos(ang));

      out.kneePoleL.set(isSumo ? 0.42 : 0.18, 0.44, 0.34);
      out.kneePoleR.set(isSumo ? -0.42 : -0.18, 0.44, 0.34);

      const minGy = isRack ? 0.52 : isRdl ? 0.44 : 0.36;
      const gy = minGy + (0.82 - minGy) * p;
      // Bar path stays cleanly in front of shins & thighs all the way to lockout
      const gz = Math.max(0.16, out.shoulderCenter.z + 0.02);
      const gripX = isSumo ? 0.16 : 0.25;
      out.gripL.set(gripX, gy, gz);
      out.gripR.set(-gripX, gy, gz);
      out.elbowPoleL.set(gripX + 0.04, gy + 0.24, gz - 0.06);
      out.elbowPoleR.set(-gripX - 0.04, gy + 0.24, gz - 0.06);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, gz);
      break;
    }
    case 'back_ext': {
      out.bench = 'roman';
      out.ankleL.set(0.14, 0.18, -0.44);
      out.ankleR.set(-0.14, 0.18, -0.44);
      out.hipCenter.set(0, 0.82, -0.02);
      const ang = 0.15 + 0.95 * (1 - p);
      out.shoulderCenter.set(0, 0.82 + Math.cos(ang) * 0.46, Math.sin(ang) * 0.46);
      out.torsoForward.set(0, -Math.sin(ang), Math.cos(ang));
      out.gripL.set(0.16, out.shoulderCenter.y - 0.06, out.shoulderCenter.z + 0.12);
      out.gripR.set(-0.16, out.shoulderCenter.y - 0.06, out.shoulderCenter.z + 0.12);
      break;
    }
    case 'row_bb':
    case 'tbar_row':
    case 'row_db':
    case 'row_incline':
    case 'rear_delt': {
      if (pattern === 'rear_delt' && equip === 'Machine') {
        out.bench = 'seated';
        out.hipCenter.set(0, 0.52, 0.0);
        out.shoulderCenter.set(0, 1.00, -0.02);
        out.ankleL.set(0.18, 0.04, 0.42);
        out.ankleR.set(-0.18, 0.04, 0.42);
        out.kneePoleL.set(0.18, 0.52, 0.42);
        out.kneePoleR.set(-0.18, 0.52, 0.42);
        const gx = 0.16 + 0.40 * p;
        const gz = 0.44 - 0.40 * p;
        out.gripL.set(gx, 0.98, gz);
        out.gripR.set(-gx, 0.98, gz);
        out.elbowPoleL.set(gx + 0.08, 0.96, gz - 0.14);
        out.elbowPoleR.set(-gx - 0.08, 0.96, gz - 0.14);
        out.weightType = 'handles';
        break;
      }
      if (pattern === 'row_incline') out.bench = 'row_incline';
      out.ankleL.set(0.15, 0.04, -0.08);
      out.ankleR.set(-0.15, 0.04, -0.08);
      out.hipCenter.set(0, 0.80, -0.20);
      out.shoulderCenter.set(0, 1.08, 0.19);
      out.torsoForward.set(0, -0.81, 0.58);
      out.kneePoleL.set(0.16, 0.44, 0.16);
      out.kneePoleR.set(-0.16, 0.44, 0.16);
      if (pattern === 'rear_delt') {
        const gx = 0.22 + 0.36 * p;
        const gy = 0.62 + 0.42 * p;
        out.gripL.set(gx, gy, 0.22);
        out.gripR.set(-gx, gy, 0.22);
        out.elbowPoleL.set(gx, gy + 0.10, 0.10);
        out.elbowPoleR.set(-gx, gy + 0.10, 0.10);
        out.weightType = 'dumbbells';
      } else if (pattern === 'row_db' && /single|one-arm|meadow/i.test(exName || '')) {
        const gy = 0.58 + 0.28 * p;
        const gz = 0.20 - 0.10 * p;
        out.gripL.set(0.20, 0.72, 0.26);
        out.elbowPoleL.set(0.26, 0.92, 0.18);
        out.gripR.set(-0.26, gy, gz);
        out.elbowPoleR.set(-0.32, gy + 0.24, gz - 0.14);
        out.weightType = 'dumbbell_single';
      } else {
        const isTbar = pattern === 'tbar_row';
        const gx = isTbar ? 0.14 : 0.25;
        const gy = 0.58 + 0.28 * p;
        const gz = 0.20 - 0.10 * p;
        out.gripL.set(gx, gy, gz);
        out.gripR.set(-gx, gy, gz);
        out.elbowPoleL.set(0.32, gy + 0.24, gz - 0.14);
        out.elbowPoleR.set(-0.32, gy + 0.24, gz - 0.14);
        out.weightType = (pattern === 'row_bb' || isTbar) ? 'barbell' : 'dumbbells';
      }
      out.barPos = V(0, 0.58 + 0.28 * p, 0.20 - 0.10 * p);
      break;
    }
    case 'seated_row':
    case 'face_pull': {
      const fp = pattern === 'face_pull';
      const vBar = !fp && /v[- ]bar/i.test(exName);
      out.frame = fp ? 'cable_high' : 'cable_low';
      if (!fp) {
        out.bench = 'flat';
        out.hipCenter.set(0, 0.55, -0.10);
        out.shoulderCenter.set(0, 1.03, -0.14);
        out.ankleL.set(0.14, 0.22, 0.54);
        out.ankleR.set(-0.14, 0.22, 0.54);
        out.kneePoleL.set(0.14, 0.52, 0.26);
        out.kneePoleR.set(-0.14, 0.52, 0.26);
      }
      const gy = fp ? 1.26 + 0.14 * p : 0.78 + 0.04 * p;
      const gz = (fp ? 0.42 : 0.36) - 0.22 * p;
      const gx = fp ? 0.14 + 0.16 * p : vBar ? .092 : /wide/i.test(exName) ? 0.34 : 0.12;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(0.38, gy - 0.04, gz - 0.22);
      out.elbowPoleR.set(-0.38, gy - 0.04, gz - 0.22);
      out.cableAnchor = fp ? V(0, 1.98, 0.18) : V(0, 0.26, 0.66);
      out.cableTargetL = V(0, gy, gz + (vBar ? .125 : 0));
      out.weightType = vBar ? 'v_bar' : fp || gx<.2 ? 'handles' : 'lat_bar';
      if (out.weightType==='handles') {
        out.fork=true;
        out.cableTargetL.z+=.12;
      }
      break;
    }
    case 'inverted_row': {
      out.ankleL.set(0.14, 0.04, 0.64);
      out.ankleR.set(-0.14, 0.04, 0.64);
      const lift = 0.28 * p;
      out.hipCenter.set(0, 0.30 + lift * 0.5, 0.12);
      out.shoulderCenter.set(0, 0.54 + lift, -0.26);
      out.torsoForward.set(0, 0.9, 0.4);
      out.gripL.set(0.28, 1.02, -0.24);
      out.gripR.set(-0.28, 1.02, -0.24);
      out.elbowPoleL.set(0.38, 0.60 + lift * 0.4, -0.34);
      out.elbowPoleR.set(-0.38, 0.60 + lift * 0.4, -0.34);
      out.barPos = V(0, 1.02, -0.24);
      break;
    }
    case 'pullup':
    case 'dead_hang': {
      out.frame = 'pullup';
      const lift = pattern === 'dead_hang' ? 0 : 0.47 * p;
      const width=/wide/i.test(exName) ? 0.405 : /chin/i.test(exName) ? 0.19 : 0.28;
      const shoulderY = 2.14 - Math.sqrt(.564**2-(width-.19)**2-.04**2) + lift;
      out.shoulderCenter.set(0,shoulderY,-.04-.075*p*(pattern==='pullup'));
      out.hipCenter.set(0,shoulderY-.48,-.02);
      out.kneePoleL.set(0.16, 0.80 + lift, 0.10);
      out.kneePoleR.set(-0.16, 0.80 + lift, 0.10);
      out.ankleL.set(0.14, 0.46 + lift, -0.26);
      out.ankleR.set(-0.14, 0.46 + lift, -0.26);
      out.gripL.set(width, 2.14, 0);
      out.gripR.set(-width, 2.14, 0);
      out.elbowPoleL.set(0.42, 1.80 + lift * 0.4, 0.12);
      out.elbowPoleR.set(-0.42, 1.80 + lift * 0.4, 0.12);
      out.camTarget.set(0, 1.25, 0);
      break;
    }
    case 'machine_pulldown':
    case 'single_machine_pulldown':
    case 'band_pulldown':
    case 'kneeling_pulldown':
    case 'single_arm_pulldown':
    case 'iliac_pulldown':
    case 'pulldown': {
      out.frame = 'cable_high';
      out.bench = 'seated';
      out.hipCenter.set(0, 0.52, 0.02);
      out.shoulderCenter.set(0, 1.00, -0.06);
      out.torsoForward.set(0, 0.20, 0.98);
      out.ankleL.set(0.18, 0.04, 0.42);
      out.ankleR.set(-0.18, 0.04, 0.42);
      out.kneePoleL.set(0.18, 0.52, 0.42);
      out.kneePoleR.set(-0.18, 0.52, 0.42);
      const band = pattern === 'band_pulldown';
      const kneeling = band || pattern === 'kneeling_pulldown' || pattern === 'iliac_pulldown';
      const oneArm = ['single_arm_pulldown','single_machine_pulldown','iliac_pulldown'].includes(pattern);
      if (kneeling) {
        out.bench = null;
        out.hipCenter.y = .49;
        out.shoulderCenter.y = .97;
        out.ankleL.set(.155,.055,-.365);
        out.ankleR.set(-.155,.055,-.365);
        out.kneePoleL.set(.155,.045,.11);
        out.kneePoleR.set(-.155,.045,.11);
      } else {
        out.bench = 'pulldown_seat';
      }
      const vBar = !oneArm && /v-bar/i.test(exName);
      const narrow = /close|v-bar|underhand|reverse/i.test(exName);
      const gx = vBar ? .092 : narrow ? .18 : .35;
      const gz = .18-.045*p*p;
      const reach = Math.sqrt(.565**2-(gx-.19)**2-.24**2);
      const gy = out.shoulderCenter.y + reach*(1-p)+.022*p;
      out.gripL.set(gx,gy,gz);
      out.gripR.set(-gx,gy,gz);
      // Use a shoulder-relative bend plane. A wrist-relative pole can pass
      // through the upper arm axis and flip the elbow during the return.
      out.elbowPoleL.set(vBar ? .59 : narrow ? .39 : .57,0,narrow ? -.10 : -.28);
      out.elbowPoleR.copy(out.elbowPoleL);
      out.elbowPoleR.x *= -1;

      out.weightType = vBar ? 'v_bar' : 'lat_bar';
      out.barPos = V(0,gy,gz);
      out.cableAnchor = V(0,1.98,.18);
      out.cableTargetL = V(0,gy+(vBar ? .10 : 0),gz);
      if (oneArm) {
        out.gripL.set(.27-.11*p, out.shoulderCenter.y+.51-.55*p, .165-.055*p);
        out.gripR.set(-.19,.56,.23);
        out.elbowPoleL.set(.45,0,-.18);
        out.elbowPoleR.set(-.36,.68,-.12);
        out.weightType = 'handle_left';
        out.cableTargetL.copy(out.gripL).add(V(0,.065,0));
      }
      const start = oneArm ? V(.27,out.shoulderCenter.y+.575,.165) : V(0,out.shoulderCenter.y+reach+(vBar?.10:0),.18);
      out.stackLift = out.cableAnchor.distanceTo(out.cableTargetL) - out.cableAnchor.distanceTo(start);
      if (band) {
        out.frame = null;
        out.weightType = 'band';
        out.cableTargetL = null;
      }
      out.camTarget.set(0,1.02,-.10);
      break;
    }
    case 'ab_coaster': {
      const kneeZ = -.40 + .61 * p;
      const kneeY = coasterTrackHeight(kneeZ) + .055;
      const hipZ = kneeZ - (.09 + .29 * p);
      const hipY = kneeY + Math.sqrt(L_THIGH ** 2 - (hipZ-kneeZ) ** 2);
      out.hipCenter.set(0,hipY,hipZ);
      out.shoulderCenter.set(0,1.13,.085);
      out.torsoForward.set(0,.1,1);
      out.kneePoleL.set(.105,kneeY,kneeZ);
      out.kneePoleR.set(-.105,kneeY,kneeZ);
      out.ankleL.set(.105,kneeY,kneeZ-L_SHIN);
      out.ankleR.set(-.105,kneeY,kneeZ-L_SHIN);
      out.gripL.set(.205,1.11,.50);
      out.gripR.set(-.205,1.11,.50);
      out.elbowPoleL.set(.21,.91,.32);
      out.elbowPoleR.set(-.21,.91,.32);
      out.sled = V(0,kneeY-.045,kneeZ);
      out.camTarget.set(0,.69,.015);
      break;
    }
    case 'rope_straight_arm_pd':
    case 'straight_arm_pd': {
      const rope = pattern === 'rope_straight_arm_pd';
      out.frame = 'cable_high';
      const ang = 0.25 + 1.00 * p;
      const gy = 1.36 - Math.sin(ang) * 0.50;
      const gz = 0.04 + Math.cos(ang) * 0.50;
      const width = rope ? .12+.05*p : .22;
      out.gripL.set(width, gy, gz);
      out.gripR.set(-width, gy, gz);
      out.elbowPoleL.set(0.24, gy + 0.12, gz - 0.10);
      out.elbowPoleR.set(-0.24, gy + 0.12, gz - 0.10);
      out.cableAnchor = V(0, 1.98, .18);
      out.cableTargetL = V(0, gy, gz);
      out.weightType = rope ? 'rope' : 'cable_bar';
      if (rope) {
        out.fork = true;
        out.cableTargetL.lerp(out.cableAnchor,.12);
      }
      break;
    }
    case 'pullover_db': {
      out.bench = 'flat';
      out.hipCenter.set(0, 0.56, 0.22);
      out.shoulderCenter.set(0, 0.56, -0.26);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.23, 0.04, 0.58);
      out.ankleR.set(-0.23, 0.04, 0.58);
      out.kneePoleL.set(0.24, 0.58, 0.58);
      out.kneePoleR.set(-0.24, 0.58, 0.58);
      const ang = -0.35 + 1.35 * p;
      const gy = 0.58 + Math.cos(ang) * 0.52;
      const gz = -0.26 + Math.sin(ang) * 0.52;
      out.gripL.set(0.08, gy, gz);
      out.gripR.set(-0.08, gy, gz);
      out.elbowPoleL.set(0.22, gy - 0.08, gz);
      out.elbowPoleR.set(-0.22, gy - 0.08, gz);
      out.weightType = equip === 'Barbell' ? 'barbell' : 'dumbbell_goblet';
      out.barPos = V(0, gy, gz);
      break;
    }
    case 'incline_shrug':
    case 'shrug': {
      const lift = 0.06 * p;
      if (pattern==='incline_shrug') {
        const pose = computePose('row_incline',0,equip,exName);
        pose.shoulderCenter.y+=lift;
        pose.gripL.y+=lift;
        pose.gripR.y+=lift;
        return pose;
      }
      out.hipCenter.set(0, 0.88 + lift * 0.2, 0);
      out.shoulderCenter.set(0, 1.36 + lift, 0);
      const isBB = equip === 'Barbell' || equip === 'Smith Machine' || equip === 'Cable';
      const gx = isBB ? 0.25 : 0.28;
      const gz = isBB ? 0.16 : 0.04;
      out.gripL.set(gx, 0.82 + lift, gz);
      out.gripR.set(-gx, 0.82 + lift, gz);
      out.weightType = isBB ? 'barbell' : 'dumbbells';
      out.barPos = V(0, 0.82 + lift, gz);
      if (equip==='Cable') {
        out.frame='cable_low';
        out.weightType='cable_bar';
        out.cableAnchor=V(0,.26,.66);
        out.cableTargetL=out.barPos;
      }
      break;
    }
    case 'farmer_walk': {
      const sw = Math.sin(p * Math.PI * 2);
      out.hipCenter.set(0, 0.88, 0);
      out.shoulderCenter.set(0, 1.36, 0.02);
      out.ankleL.set(0.14, 0.05 + Math.max(0, sw) * 0.10, sw * 0.20);
      out.ankleR.set(-0.14, 0.05 + Math.max(0, -sw) * 0.10, -sw * 0.20);
      out.gripL.set(0.28, 0.82, 0.04);
      out.gripR.set(-0.28, 0.82, 0.04);
      out.weightType = 'dumbbells';
      break;
    }
    case 'side_bend': {
      const tilt = -0.38*(1-p);
      out.hipCenter.set(0, 0.88, 0);
      out.shoulderCenter.set(Math.sin(tilt) * L_TORSO, 0.88 + Math.cos(tilt) * L_TORSO, 0);
      const shR_y = out.shoulderCenter.y + Math.sin(tilt) * 0.19;
      out.elbowPoleL.set(out.shoulderCenter.x+.46,1.36,0);
      out.elbowPoleR.set(out.shoulderCenter.x-.28,1.05,-.18);
      out.gripL.set(out.shoulderCenter.x + 0.16, out.shoulderCenter.y + 0.14, 0.06);
      out.gripR.set(out.shoulderCenter.x - 0.25, shR_y - 0.55, 0.04);
      out.weightType = 'dumbbell_single';
      break;
    }
    case 'curl_bb':
    case 'curl_db':
    case 'seated_curl':
    case 'curl_cable': {
      const seated = pattern === 'seated_curl';
      if (seated) {
        out.bench = 'seated';
        out.hipCenter.set(0,.52,0);
        out.shoulderCenter.set(0,1,-.02);
        out.ankleL.set(.18,.04,.42);
        out.ankleR.set(-.18,.04,.42);
        out.kneePoleL.set(.18,.52,.42);
        out.kneePoleR.set(-.18,.52,.42);
        out.camTarget.set(0,.77,0);
      }
      if (pattern === 'curl_cable') out.frame = 'cable_low';
      // Fixed upper arms, with the grip tracing a forearm-length arc around each elbow.
      const gx = pattern === 'curl_db' || seated ? .275 : /wide/i.test(exName) ? .32 : /close/i.test(exName) ? .12 : .23;
      const angle = pattern==='curl_cable' ? .49 + 1.80*p : .28 + 2.01*p;
      const ey = out.shoulderCenter.y - Math.sqrt(L_UARM**2 - (gx-.19)**2);
      const gy = ey - L_FARM*Math.cos(angle);
      const gz = out.shoulderCenter.z + L_FARM*Math.sin(angle);
      out.gripL.set(gx,gy,gz);
      out.gripR.set(-gx,gy,gz);
      out.elbowPoleL.set(gx,ey,out.shoulderCenter.z);
      out.elbowPoleR.set(-gx,ey,out.shoulderCenter.z);
      out.weightType = pattern === 'curl_bb' ? 'barbell' : pattern === 'curl_cable' ? 'cable_bar' : 'dumbbells';
      out.barPos = V(0, gy, gz);
      if (pattern === 'curl_cable') { out.cableTargetL = V(0, gy, gz); out.cableAnchor = V(0,.26,.66); }
      break;
    }
    case 'incline_curl': {
      out.bench = 'incline';
      out.hipCenter.set(0, 0.53, 0.16);
      out.shoulderCenter.set(0, 0.81, -0.23);
      out.torsoForward.set(0, 0.78, 0.62);
      out.ankleL.set(0.22, 0.04, 0.54);
      out.ankleR.set(-0.22, 0.04, 0.54);
      out.kneePoleL.set(0.22, 0.48, 0.54);
      out.kneePoleR.set(-0.22, 0.48, 0.54);
      const ang = 0.25 + 1.85 * p;
      const ey = 0.54;
      const ez = -0.22;
      const gy = ey - Math.cos(ang) * 0.26;
      const gz = ez + Math.sin(ang) * 0.26;
      out.gripL.set(0.28, gy, gz);
      out.gripR.set(-0.28, gy, gz);
      out.elbowPoleL.set(0.28, ey, ez - 0.12);
      out.elbowPoleR.set(-0.28, ey, ez - 0.12);
      out.weightType = 'dumbbells';
      out.camTarget.set(0, 0.68, 0);
      break;
    }
    case 'conc_curl': {
      out.bench = 'seated';
      out.hipCenter.set(0, 0.52, 0.0);
      out.shoulderCenter.set(0, 0.90, 0.26);
      out.torsoForward.set(0, -0.55, 0.83);
      out.ankleL.set(0.26, 0.04, 0.46);
      out.ankleR.set(-0.26, 0.04, 0.46);
      out.kneePoleL.set(0.28, 0.52, 0.46);
      out.kneePoleR.set(-0.28, 0.52, 0.46);
      out.gripL.set(0.24, 0.54, 0.36); // Left hand resting on left knee
      out.elbowPoleL.set(0.32, 0.72, 0.24);
      const ang = 0.30 + 1.80 * p;
      const ey = 0.54;
      const ez = 0.30;
      const gy = ey - Math.cos(ang) * 0.25;
      const gz = ez + Math.sin(ang) * 0.25;
      out.gripR.set(-0.14, gy, gz);
      out.elbowPoleR.set(-0.20, ey, ez - 0.05);
      out.weightType = 'dumbbell_single';
      out.camTarget.set(0, 0.65, 0.15);
      break;
    }
    case 'wrist_curl': {
      out.bench = 'seated';
      out.hipCenter.set(0, 0.52, 0.0);
      out.shoulderCenter.set(0, 0.94, 0.18);
      out.torsoForward.set(0, -0.38, 0.92);
      out.ankleL.set(0.18, 0.04, 0.44);
      out.ankleR.set(-0.18, 0.04, 0.44);
      out.kneePoleL.set(0.18, 0.52, 0.44);
      out.kneePoleR.set(-0.18, 0.52, 0.44);
      const lift = 0.07 * p;
      out.gripL.set(0.18, 0.54 + lift, 0.44);
      out.gripR.set(-0.18, 0.54 + lift, 0.44);
      out.elbowPoleL.set(0.20, 0.58, 0.18);
      out.elbowPoleR.set(-0.20, 0.58, 0.18);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, 0.54 + lift, 0.44);
      out.camTarget.set(0, 0.62, 0.15);
      break;
    }
    case 'preacher_curl': {
      out.bench = 'preacher';
      out.hipCenter.set(0, 0.52, -0.08);
      out.shoulderCenter.set(0, 1.00, 0.02);
      out.ankleL.set(0.20, 0.04, 0.34);
      out.ankleR.set(-0.20, 0.04, 0.34);
      out.kneePoleL.set(0.20, 0.50, 0.34);
      out.kneePoleR.set(-0.20, 0.50, 0.34);
      const ang = 0.55 + 1.55 * p;
      const gy = 0.90 + Math.sin(ang - 0.5) * 0.26;
      const gz = 0.24 + Math.cos(ang - 0.5) * 0.26;
      out.gripL.set(0.20, gy, gz);
      out.gripR.set(-0.20, gy, gz);
      out.elbowPoleL.set(0.20, 0.86, 0.22);
      out.elbowPoleR.set(-0.20, 0.86, 0.22);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, gz);
      break;
    }
    case 'single_tricep_pushdown':
    case 'tricep_pushdown': {
      out.frame = 'cable_high';
      const ang = 1.95 - 1.55 * p;
      const ey = 1.07;
      const ez = 0.10;
      const gy = ey - Math.cos(ang) * 0.26;
      const gz = ez + Math.sin(ang) * 0.26;
      out.gripL.set(0.20, gy, gz);
      out.gripR.set(-0.20, gy, gz);
      out.elbowPoleL.set(0.23, ey, -0.06);
      out.elbowPoleR.set(-0.23, ey, -0.06);
      if (pattern === 'single_tricep_pushdown') {
        out.gripR.set(-.22,.86,.08);
        out.weightType = 'handle_left';
        out.cableAnchor = V(0,1.98,.18);
        out.cableTargetL = out.gripL.clone().add(V(0,.06,0));
        break;
      }
      if (/rope|v-bar/i.test(exName)) {
        const gap=/rope/i.test(exName) ? .065+.14*p : .105;
        out.gripL.x=gap; out.gripR.x=-gap;
        out.weightType=/rope/i.test(exName) ? 'rope' : 'handles';
        out.cableAnchor=V(0,1.98,.18);
        out.cableTargetL=V(0,gy+.14,gz);
        out.fork=true;
        break;
      }
      out.cableAnchor = V(0, 1.98, .18);
      out.cableTargetL = V(0, gy, gz);
      out.weightType = 'cable_bar';
      break;
    }
    case 'tricep_kickback': {
      out.ankleL.set(0.15, 0.04, -0.06);
      out.ankleR.set(-0.15, 0.04, -0.06);
      out.hipCenter.set(0, 0.80, -0.18);
      out.shoulderCenter.set(0, 1.08, 0.20);
      out.torsoForward.set(0, -0.81, 0.58);
      out.kneePoleL.set(0.16, 0.44, 0.16);
      out.kneePoleR.set(-0.16, 0.44, 0.16);
      const ey = 0.92;
      const ez = -0.02;
      const ang = 0.25 + 1.35 * p; // hanging from elbow -> extended back parallel to torso
      const gy = ey - Math.cos(ang) * 0.26;
      const gz = ez - Math.sin(ang) * 0.26;
      out.gripL.set(0.25, gy, gz);
      out.gripR.set(-0.25, gy, gz);
      out.elbowPoleL.set(0.26, ey + 0.06, ez - 0.10);
      out.elbowPoleR.set(-0.26, ey + 0.06, ez - 0.10);
      out.weightType = 'dumbbells';
      break;
    }
    case 'tricep_overhead': {
      const ang = -.84 + 2.34*p;
      const gy = 1.623 + Math.sin(ang)*.263;
      const gz = -.082 - Math.cos(ang)*.263;
      out.gripL.set(.075,gy,gz);
      out.gripR.set(-.075,gy,gz);
      out.elbowPoleL.set(.235,1.64,.05);
      out.elbowPoleR.set(-.235,1.64,.05);
      out.weightType = equip === 'EZ Bar' || equip === 'Barbell' ? 'barbell' : 'dumbbell_goblet';
      out.barPos = V(0, gy, gz);
      out.camTarget.set(0, 1.15, 0);
      break;
    }
    case 'skullcrusher': {
      out.bench = 'flat';
      out.hipCenter.set(0, 0.56, 0.22);
      out.shoulderCenter.set(0, 0.56, -0.26);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.23, 0.04, 0.58);
      out.ankleR.set(-0.23, 0.04, 0.58);
      out.kneePoleL.set(0.24, 0.58, 0.58);
      out.kneePoleR.set(-0.24, 0.58, 0.58);
      const ang = -1.65 + 1.60 * p;
      const gy = 0.85 + Math.cos(ang) * 0.26;
      const gz = -0.26 + Math.sin(ang) * 0.26;
      out.gripL.set(0.20, gy, gz);
      out.gripR.set(-0.20, gy, gz);
      out.elbowPoleL.set(0.22, 0.86, -0.24);
      out.elbowPoleR.set(-0.22, 0.86, -0.24);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : 'barbell';
      out.barPos = V(0, gy, gz);
      out.camTarget.set(0, 0.65, -0.1);
      break;
    }
    case 'leg_ext':
    case 'seated_leg_curl': {
      out.frame = 'leg_ext';
      out.hipCenter.set(0, 0.54, -0.06);
      out.shoulderCenter.set(0, 1.01, -0.14);
      const isExt = pattern === 'leg_ext';
      const ang = isExt ? 0.12 + 1.38 * p : 1.48 - 1.36 * p;
      const ay = 0.52 - Math.cos(ang) * 0.42;
      const az = 0.32 + Math.sin(ang) * 0.42;
      out.ankleL.set(0.14, Math.max(0.08, ay), az);
      out.ankleR.set(-0.14, Math.max(0.08, ay), az);
      out.kneePoleL.set(0.14, 0.56, 0.34);
      out.kneePoleR.set(-0.14, 0.56, 0.34);
      out.gripL.set(0.25, 0.52, -0.02);
      out.gripR.set(-0.25, 0.52, -0.02);
      out.elbowPoleL.set(0.29, 0.74, -0.24);
      out.elbowPoleR.set(-0.29, 0.74, -0.24);
      out.extAngle = ang;
      out.extIsExt = isExt;
      out.camTarget.set(0, 0.68, 0.08);
      break;
    }
    case 'hip_adduction':
    case 'hip_abduction': {
      out.bench = 'seated';
      out.hipCenter.set(0, 0.52, 0.0);
      out.shoulderCenter.set(0, 1.00, -0.02);
      const isAdd = pattern === 'hip_adduction';
      const spread = isAdd ? (.42 - .27*p) : (.15 + .27*p);
      const depth = Math.sqrt(.425**2-(spread-.105)**2);
      out.ankleL.set(spread,.04,depth);
      out.ankleR.set(-spread,.04,depth);
      out.kneePoleL.set(spread,.52,depth);
      out.kneePoleR.set(-spread,.52,depth);
      out.gripL.set(0.26, 0.48, 0.06);
      out.gripR.set(-0.26, 0.48, 0.06);
      out.elbowPoleL.set(0.28, 0.72, -0.12);
      out.elbowPoleR.set(-0.28, 0.72, -0.12);
      break;
    }
    case 'lying_leg_curl': {
      out.bench = 'flat';
      out.hipCenter.set(0, 0.56, -0.06);
      out.shoulderCenter.set(0, 0.56, 0.42);
      out.torsoForward.set(0, -1, 0);
      const ang = 0.12 + 1.42 * p;
      const ay = 0.54 + Math.sin(ang) * 0.40;
      const az = -0.44 - Math.cos(ang) * 0.40;
      out.ankleL.set(0.14, ay, az);
      out.ankleR.set(-0.14, ay, az);
      out.kneePoleL.set(0.14, 0.48, -0.44);
      out.kneePoleR.set(-0.14, 0.48, -0.44);
      out.gripL.set(0.22, 0.42, 0.42);
      out.gripR.set(-0.22, 0.42, 0.42);
      out.elbowPoleL.set(0.32, 0.58, 0.42);
      out.elbowPoleR.set(-0.32, 0.58, 0.42);
      out.camTarget.set(0, 0.6, 0);
      break;
    }
    case 'hip_thrust':
    case 'glute_bridge': {
      const onBench = pattern === 'hip_thrust';
      if (onBench) out.bench = 'box';
      const baseH = onBench ? 0.56 : 0.14;
      const hipY = (onBench ? 0.24 : 0.14) + (onBench ? 0.32 : 0.28) * p;
      out.shoulderCenter.set(0, baseH, -0.34);
      out.hipCenter.set(0, hipY, 0.08);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.16, 0.04, 0.46);
      out.ankleR.set(-0.16, 0.04, 0.46);
      out.kneePoleL.set(0.16, hipY + 0.16, 0.44);
      out.kneePoleR.set(-0.16, hipY + 0.16, 0.44);
      if (onBench || equip === 'Barbell') {
        out.gripL.set(0.28, hipY + 0.13, 0.16);
        out.gripR.set(-0.28, hipY + 0.13, 0.16);
      } else {
        out.gripL.set(0.26, 0.05, 0.02);
        out.gripR.set(-0.26, 0.05, 0.02);
      }
      out.elbowPoleL.set(0.34, baseH + 0.04, -0.18);
      out.elbowPoleR.set(-0.34, baseH + 0.04, -0.18);
      out.weightType = (onBench || equip === 'Barbell') ? 'barbell' : 'none';
      out.barPos = V(0, hipY + 0.13, 0.16);
      out.camTarget.set(0, 0.5, 0);
      break;
    }
    case 'kickback': {
      out.frame = 'cable_low';
      out.hipCenter.set(0, 0.88, -0.06);
      out.shoulderCenter.set(0, 1.32, 0.10);
      out.ankleL.set(0.14, 0.04, 0.02);
      out.ankleR.set(-0.14, 0.08 + 0.36 * p, -0.48 * p);
      out.kneePoleR.set(-0.14, 0.44, 0.20 - 0.30 * p);
      out.gripL.set(0.20, 1.06, 0.48);
      out.gripR.set(-0.20, 1.06, 0.48);
      out.cableTargetL = out.ankleR.clone();
      break;
    }
    case 'calf_standing': {
      const lift = 0.08 * p;
      out.ankleL.set(0.14, 0.12 + lift, 0);
      out.ankleR.set(-0.14, 0.12 + lift, 0);
      out.hipCenter.set(0, 0.94 + lift, 0);
      out.shoulderCenter.set(0, 1.42 + lift, 0);
      out.gripL.set(0.26, 0.88 + lift, 0.04);
      out.gripR.set(-0.26, 0.88 + lift, 0.04);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : equip === 'Barbell' ? 'barbell' : 'none';
      if (equip === 'Barbell') {
        const by = out.shoulderCenter.y + 0.02;
        const bz = -0.13;
        out.gripL.set(0.34, by, bz);
        out.gripR.set(-0.34, by, bz);
        out.barPos = V(0, by, bz);
      }
      out.bench = 'step';
      break;
    }
    case 'calf_seated': {
      out.bench = 'seated';
      const lift = 0.07 * p;
      out.hipCenter.set(0, 0.52, 0.0);
      out.shoulderCenter.set(0, 1.00, -0.02);
      out.ankleL.set(0.16, 0.04 + lift, 0.40);
      out.ankleR.set(-0.16, 0.04 + lift, 0.40);
      out.kneePoleL.set(0.16, 0.52 + lift, 0.40);
      out.kneePoleR.set(-0.16, 0.52 + lift, 0.40);
      out.gripL.set(0.20, 0.58 + lift, 0.34);
      out.gripR.set(-0.20, 0.58 + lift, 0.34);
      break;
    }
    case 'cable_crunch': {
      out.frame = 'cable_high';
      out.ankleL.set(0.14, 0.08, -0.44);
      out.ankleR.set(-0.14, 0.08, -0.44);
      out.kneePoleL.set(0.14, 0.06, -0.06);
      out.kneePoleR.set(-0.14, 0.06, -0.06);
      out.hipCenter.set(0, 0.46, -0.08);
      const flex = 0.25 + 0.85 * p;
      out.shoulderCenter.set(0, 0.46 + Math.cos(flex) * 0.48, -0.08 + Math.sin(flex) * 0.48);
      out.torsoForward.set(0, -Math.sin(flex), Math.cos(flex));
      out.gripL.set(0.14, out.shoulderCenter.y + 0.06, out.shoulderCenter.z + 0.12);
      out.gripR.set(-0.14, out.shoulderCenter.y + 0.06, out.shoulderCenter.z + 0.12);
      out.cableAnchor = V(0, 1.98, 0.48);
      out.cableTargetL = V(0, out.shoulderCenter.y + 0.08, out.shoulderCenter.z + 0.12);
      out.camTarget.set(0, 0.65, 0);
      break;
    }
    case 'hanging_leg_raise': {
      out.frame = 'pullup';
      out.shoulderCenter.set(0,1.584,0);
      out.hipCenter.set(0,1.104,0);
      const ang = 1.55*p;
      out.ankleL.set(.13,1.104-Math.cos(ang)*.852,Math.sin(ang)*.852);
      out.ankleR.set(-.13,out.ankleL.y,out.ankleL.z);
      out.kneePoleL.set(0.13, 1.18, 0.45);
      out.kneePoleR.set(-0.13, 1.18, 0.45);
      out.gripL.set(0.28, 2.14, 0);
      out.gripR.set(-0.28, 2.14, 0);
      out.elbowPoleL.set(0.32, 1.88, 0.10);
      out.elbowPoleR.set(-0.32, 1.88, 0.10);
      out.camTarget.set(0, 1.25, 0);
      break;
    }
    case 'lying_leg_raise': {
      out.hipCenter.set(0, 0.14, -0.06);
      out.shoulderCenter.set(0, 0.14, -0.54);
      out.torsoForward.set(0, 1, 0);
      const ang = 0.12 + 1.35 * p;
      out.ankleL.set(0.13, 0.10 + Math.sin(ang) * 0.76, -0.06 + Math.cos(ang) * 0.76);
      out.ankleR.set(-0.13, 0.10 + Math.sin(ang) * 0.76, -0.06 + Math.cos(ang) * 0.76);
      out.kneePoleL.set(0.13, 0.55, 0.25);
      out.kneePoleR.set(-0.13, 0.55, 0.25);
      out.gripL.set(0.26, 0.05, -0.10);
      out.gripR.set(-0.26, 0.05, -0.10);
      out.camTarget.set(0, 0.35, 0);
      break;
    }
    case 'ab_wheel': {
      out.ankleL.set(0.14, 0.12, -0.56);
      out.ankleR.set(-0.14, 0.12, -0.56);
      out.kneePoleL.set(0.14, 0.06, -0.12);
      out.kneePoleR.set(-0.14, 0.06, -0.12);
      out.hipCenter.set(0, 0.52 - 0.06 * p, -0.18 + 0.10 * p);
      out.shoulderCenter.set(0, 0.64 - 0.22 * p, 0.24 + 0.20 * p);
      out.torsoForward.set(0, -1, 0);
      out.gripL.set(0.14, 0.10, 0.24 + 0.42 * p);
      out.gripR.set(-0.14, 0.10, 0.24 + 0.42 * p);
      out.weightType = 'abwheel';
      out.barPos = V(0, 0.10, 0.24 + 0.42 * p);
      out.camTarget.set(0, 0.4, 0);
      break;
    }
    case 'crunch': {
      out.hipCenter.set(0, 0.14, 0.06);
      const curl = 0.15 + 0.65 * p;
      out.shoulderCenter.set(0, 0.14 + Math.sin(curl) * 0.46, 0.06 - Math.cos(curl) * 0.46);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.14, 0.04, 0.56);
      out.ankleR.set(-0.14, 0.04, 0.56);
      out.kneePoleL.set(0.14, 0.42, 0.36);
      out.kneePoleR.set(-0.14, 0.42, 0.36);
      out.gripL.set(0.16, out.shoulderCenter.y + 0.12, out.shoulderCenter.z);
      out.gripR.set(-0.16, out.shoulderCenter.y + 0.12, out.shoulderCenter.z);
      out.camTarget.set(0, 0.35, 0);
      break;
    }
    case 'russian_twist': {
      out.hipCenter.set(0, 0.14, 0.0);
      out.shoulderCenter.set(0, 0.52, -0.28);
      const twist = (p - 0.5) * 1.4; // rotate torso & hands side to side
      out.torsoForward.set(Math.sin(twist) * 0.7, 0.65, Math.cos(twist) * 0.7);
      out.ankleL.set(0.13, 0.16, 0.56);
      out.ankleR.set(-0.13, 0.16, 0.56);
      out.kneePoleL.set(0.14, 0.44, 0.28);
      out.kneePoleR.set(-0.14, 0.44, 0.28);
      const gx = Math.sin(twist) * 0.30;
      const gz = 0.05 + Math.cos(twist) * 0.10;
      out.gripL.set(gx + 0.06, 0.44, gz);
      out.gripR.set(gx - 0.06, 0.44, gz);
      out.elbowPoleL.set(gx + 0.24, 0.38, -0.10);
      out.elbowPoleR.set(gx - 0.24, 0.38, -0.10);
      out.weightType = equip === 'Bodyweight' ? 'none' : 'dumbbell_goblet';
      out.barPos = V(gx, 0.44, gz);
      out.camTarget.set(0, 0.35, 0);
      break;
    }
    case 'bike': {
      out.frame = 'bike';
      out.hipCenter.set(0, 0.78, -0.14);
      out.shoulderCenter.set(0, 1.18, 0.12);
      const th = p * Math.PI * 2;
      out.ankleL.set(0.15, 0.44 + Math.sin(th) * 0.14, 0.06 + Math.cos(th) * 0.14);
      out.ankleR.set(-0.15, 0.44 - Math.sin(th) * 0.14, 0.06 - Math.cos(th) * 0.14);
      out.gripL.set(0.22, 1.04, 0.36);
      out.gripR.set(-0.22, 1.04, 0.36);
      break;
    }
    case 'rowing_mach': {
      out.frame = 'rower';
      out.weightType = 'cable_bar';
      const slide = 0.28 * p;
      out.hipCenter.set(0, 0.36, -0.02 - slide);
      out.shoulderCenter.set(0, 0.80, -0.04 - slide * 1.15);
      out.ankleL.set(0.14, 0.28, 0.46);
      out.ankleR.set(-0.14, 0.28, 0.46);
      out.kneePoleL.set(0.14, 0.62 - slide * 0.4, 0.22);
      out.kneePoleR.set(-0.14, 0.62 - slide * 0.4, 0.22);
      out.gripL.set(0.14, 0.72, 0.32 - 0.36 * p);
      out.gripR.set(-0.14, 0.72, 0.32 - 0.36 * p);
      out.cableAnchor = V(0, 0.38, 0.52);
      out.cableTargetL = V(0, 0.72, 0.32 - 0.36 * p);
      out.camTarget.set(0, 0.6, 0);
      break;
    }
    case 'kb_swing': {
      out.hipCenter.set(0, 0.74 + 0.16 * p, -0.18 * (1 - p));
      out.shoulderCenter.set(0, 1.06 + 0.30 * p, 0.20 * (1 - p));
      out.ankleL.set(0.20, 0.04, 0);
      out.ankleR.set(-0.20, 0.04, 0);
      const ang = -0.35 + 1.55 * p;
      const gy = out.shoulderCenter.y - Math.cos(ang) * 0.50;
      const gz = out.shoulderCenter.z + Math.sin(ang) * 0.50;
      out.gripL.set(0.08, gy, gz);
      out.gripR.set(-0.08, gy, gz);
      out.weightType = 'kettlebell';
      out.barPos = V(0, gy, gz);
      break;
    }
    case 'stairmaster': {
      out.bench = 'step';
      const sw = Math.sin(p * Math.PI * 2);
      out.hipCenter.set(0, 0.94 + Math.abs(sw) * 0.04, 0);
      out.shoulderCenter.set(0, 1.42 + Math.abs(sw) * 0.04, 0.05);
      out.ankleL.set(0.14, 0.12 + Math.max(0, sw) * 0.24, Math.max(0, sw) * 0.14);
      out.ankleR.set(-0.14, 0.12 + Math.max(0, -sw) * 0.24, Math.max(0, -sw) * 0.14);
      out.kneePoleL.set(0.16, 0.60, 0.45);
      out.kneePoleR.set(-0.16, 0.60, 0.45);
      out.gripL.set(0.24, 1.08, 0.18 - sw * 0.10);
      out.gripR.set(-0.24, 1.08, 0.18 + sw * 0.10);
      break;
    }
    case 'boxing': {
      out.frame = /shadow/i.test(exName) ? null : 'heavy_bag';
      out.hipCenter.set(0, 0.88, -0.12);
      out.shoulderCenter.set(0, 1.36, -0.08);
      out.ankleL.set(0.16, 0.04, 0.08);
      out.ankleR.set(-0.18, 0.04, -0.26);
      out.kneePoleL.set(0.18, 0.48, 0.28);
      out.kneePoleR.set(-0.20, 0.48, -0.06);
      const jab = Math.max(0, Math.sin(p * Math.PI * 2));
      const cross = Math.max(0, -Math.sin(p * Math.PI * 2));
      out.gripL.set(0.16 - jab * 0.10, 1.34 + jab * 0.04, 0.14 + jab * 0.36);
      out.gripR.set(-0.18 + cross * 0.12, 1.32 + cross * 0.06, 0.08 + cross * 0.42);
      out.elbowPoleL.set(0.32, 1.12, -0.04);
      out.elbowPoleR.set(-0.34, 1.12, -0.10);
      out.camTarget.set(0, 1.0, 0.15);
      break;
    }
    case 'swimming': {
      out.hipCenter.set(0, 0.76, -0.20);
      out.shoulderCenter.set(0, 0.78, 0.28);
      out.torsoForward.set(0, -1, 0);
      const cyc = p * Math.PI * 2;
      out.ankleL.set(0.14, 0.72 + Math.sin(cyc) * 0.14, -0.96);
      out.ankleR.set(-0.14, 0.72 - Math.sin(cyc) * 0.14, -0.96);
      out.kneePoleL.set(0.14, 0.68, -0.58);
      out.kneePoleR.set(-0.14, 0.68, -0.58);
      out.gripL.set(0.24, 0.78 + Math.sin(cyc) * 0.34, 0.28 + Math.cos(cyc) * 0.44);
      out.gripR.set(-0.24, 0.78 - Math.sin(cyc) * 0.34, 0.28 - Math.cos(cyc) * 0.44);
      out.elbowPoleL.set(0.38, 0.86, 0.28);
      out.elbowPoleR.set(-0.38, 0.86, 0.28);
      out.camTarget.set(0, 0.76, 0);
      break;
    }
    case 'jump_rope': {
      const a=2*Math.PI*p;
      const hop=.095*Math.max(0,-Math.cos(a));
      out.hipCenter.y+=hop;
      out.shoulderCenter.y+=hop;
      for (const side of ['L','R']) {
        const sign=side==='L'?1:-1;
        out['ankle'+side].set(.105*sign,.045+hop,0);
        out['grip'+side].set(.34*sign,.94+hop+.035*Math.cos(a),.14+.035*Math.sin(a));
      }
      out.ropeAngle=a;
      out.camTarget.y=1.0;
      break;
    }
    case 'treadmill': {
      if (pattern === 'treadmill') out.frame = 'treadmill';
      const sw = Math.sin(p * Math.PI * 2);
      const lift = 0.08;
      out.hipCenter.set(0, 0.88 + lift, 0);
      out.shoulderCenter.set(0, 1.36 + lift, 0.04);
      out.ankleL.set(0.14, 0.06 + Math.max(0, sw) * 0.18 + lift, sw * 0.24);
      out.ankleR.set(-0.14, 0.06 + Math.max(0, -sw) * 0.18 + lift, -sw * 0.24);
      out.gripL.set(0.24, 1.04 + lift, 0.16 - sw * 0.12);
      out.gripR.set(-0.24, 1.04 + lift, 0.16 + sw * 0.12);
      break;
    }
    default: return null;
  }

  return out;
}

const NON_FLAT_SHOE_PATTERNS = new Set([
  'lying_leg_curl', 'seated_leg_curl', 'leg_ext', 'leg_press', 'legpress_calf',
  'hanging_leg_raise', 'lying_leg_raise', 'pullup', 'dead_hang', 'dip',
  'kickback', 'back_ext', 'decline_bb', 'pushup', 'plank', 'burpee',
  'ab_wheel', 'cable_crunch', 'rowing_mach', 'russian_twist', 'swimming'
]);


function buildAthlete(scene,body,exercise) {
  const heat = exercise.volumeColors;
  const primary = normalizeMuscleKey(exercise.muscle);
  const secondary = new Set((exercise.secondary || []).map(normalizeMuscleKey));
  const highlightColor = new THREE.Color(0xff194c);
  const assistColor = new THREE.Color(0xffb12b);
  let highlight = true;
  const hips = body;
  const updateTorso = [];
  const group = (parent,x=0,y=0,z=0) => {
    const part = new THREE.Group();
    parent.add(part);
    part.position.set(x,y,z);
    return part;
  };
  const solid = color => new THREE.MeshStandardMaterial({color,roughness:.72});
  const skin = solid(0xb97450);
  const top = solid(0x103f46);
  const shorts = solid(0x22243b);
  const trim = solid(0xe64d23);
  const dark = solid(0x211e2b);
  const white = solid(0xfff8e6);
  const ball = new THREE.SphereGeometry(.5,36,24);
  const tube = new THREE.CylinderGeometry(.5,.5,1,48);
  function shape(parent,material,x,y,z,w,h,d,geo=ball) {
    const mesh = new THREE.Mesh(geo,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }

  // Cross sections in local coordinates: height, half width, depth and forward offset.
  // Each row describes a palm cross-section in the hand's grip coordinates.
  // The first rows blend into the forearm, sharing vertices and surface normals.
  const palmRows = [
    // distance from palm center, half width, half depth, blend
    [-.052,.033,.026,.08],[-.043,.032,.024,.22],[-.033,.032,.022,.42],
    [-.024,.034,.021,.65],[-.015,.037,.020,.85],[-.006,.040,.019,1],
    [.005,.042,.018,1],[.015,.043,.017,1],[.023,.042,.016,1],
    [.029,.039,.014,1],[.034,.031,.010,1],[.037,.018,.006,1],[.038,0,0,1]
  ];
  function sculpt(parent, material, sections, contour, hinge, includeHand=false) {
    const positions = [], faces = [], masks = [], rows = [];
    const count = 32;
    const steps = (sections.length-1)*4;
    for (let row=0;row<=steps;row++) {
      const i = Math.min(Math.floor(row/4),sections.length-2);
      const t = row/4-i;
      const [height,w,d,z] = sections[i].map((v,k)=>{
        const a = sections[Math.max(i-1,0)][k], b = sections[i+1][k];
        const c = sections[Math.min(i+2,sections.length-1)][k];
        return v+.5*t*(b-a+t*(2*a-5*v+4*b-c+t*(3*(v-b)+c-a)));
      });
      const factor = hinge ? (-hinge.position.y / (hinge.position.y > -.35 ? .30 : .417)) : 1;
      const y = height * factor;
      if (hinge) {
        const blend = THREE.MathUtils.smoothstep(hinge.position.y-y,-.065,.065);
        rows.push({blend,rotation:new THREE.Quaternion()});
      }
      for (let j=0;j<count;j++) {
        const angle = 2*Math.PI*j/count;
        const x = Math.sin(angle), front = Math.cos(angle);
        const point = new THREE.Vector3(w*x,y,z+d*front);
        if (contour) masks.push(contour(point,x,front));
        positions.push(point.x,point.y,point.z);
        const index = row*count+j, next = row*count+(j+1)%count;
        if (row) faces.push(index,index-count,next,next,index-count,next-count);
      }
    }
    if (includeHand) {
      // Reserve connected rings before the distal end of the arm.
      const offset = count*palmRows.length;
      for(let i=0;i<faces.length;i++) faces[i]+=offset;
      positions.unshift(...new Array(offset*3).fill(0));
      masks.unshift(...Array.from({length:offset},()=>[skin,null,0]));
      for(let row=1;row<=palmRows.length;row++) {
        for(let j=0;j<count;j++) {
          const here = row*count+j;
          const next = row*count+(j+1)%count;
          faces.push(here,here-count,next,next,here-count,next-count);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    const attribute = new THREE.Float32BufferAttribute(positions,3);
    geometry.setAttribute('position',attribute);
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    let colors;
    if (contour) {
      colors = new THREE.BufferAttribute(new Float32Array(positions.length),3);
      geometry.setAttribute('color',colors);
      material = solid(0xffffff);
      material.vertexColors = true;
    }
    const mesh = new THREE.Mesh(geometry,material);
    mesh.castShadow = true;
    if (heat && contour) mesh.userData.regions=masks.map(m=>m[1]);
    mesh.frustumCulled = !hinge;
    parent.add(mesh);
    const point = new THREE.Vector3(), shade = new THREE.Color();
    const palmRotation = new THREE.Quaternion();
    const ringRotation = new THREE.Quaternion();
    const direction = new THREE.Vector3();
    const center = new THREE.Vector3();
    const grip = new THREE.Vector3();
    const distal = new THREE.Vector3(0,-1,0);
    const wristStart = new THREE.Vector3();
    function updatePalm(hand) {
      palmRotation.copy(parent.quaternion).invert().multiply(hand.quaternion);
      direction.set(0,1,0).applyQuaternion(palmRotation);
      grip.copy(hand.position).sub(parent.position).applyQuaternion(parent.quaternion.clone().invert());
      center.copy(hand.userData.palmCenter).applyQuaternion(palmRotation).add(grip);
      // Transport the circular forearm section through the wrist bend without
      // twisting the surface when the fingers turn from overhand to underhand.
      distal.set(0,-1,0).applyQuaternion(hinge.quaternion);
      ringRotation.setFromUnitVectors(distal,direction).multiply(hinge.quaternion);
      ringRotation.premultiply(palmRotation.clone().invert());
      wristStart.copy(hinge.position).addScaledVector(distal,.204);
      for(let row=0;row<palmRows.length;row++) {
        const [y,width,depth,blend] = palmRows[row];
        for(let j=0;j<count;j++) {
          const index = (palmRows.length-row-1)*count+j;
          const angle = 2*Math.PI*j/count;
          point.set(Math.sin(angle),0,Math.cos(angle)).applyQuaternion(ringRotation);
          point.set(point.x*width,y,point.z*depth).applyQuaternion(palmRotation).add(center);
          shadePoint.set(.035*Math.sin(angle),-.007*(row+1),.035*Math.cos(angle))
            .applyQuaternion(hinge.quaternion).add(wristStart).lerp(point,blend);
          attribute.setXYZ(index,shadePoint.x,shadePoint.y,shadePoint.z);
        }
      }
    }
    const shadePoint = new THREE.Vector3();
    let lastTarget;
    return hand => {
      const target = highlight;
      if (colors && target !== lastTarget) {
        masks.forEach(([base,id,strength],i)=>{
          shade.copy(base.color);
          if (heat && heat[id]) shade.lerp(highlightColor.set(heat[id]),.45+.55*strength);
          else if (highlight && id === primary) shade.lerp(highlightColor,strength);
          else if (highlight && secondary.has(id)) shade.lerp(assistColor,strength);
          colors.setXYZ(i,shade.r,shade.g,shade.b);
        });
        colors.needsUpdate = true;
        lastTarget = target;
      }
      if (!hinge) return;
      rows.forEach(({blend,rotation},row)=>{
        if (!blend) return;
        rotation.identity().slerp(hinge.quaternion,blend);
        for (let j=0;j<count;j++) {
          const i=(row+(includeHand ? palmRows.length : 0))*count+j;
          point.fromArray(positions,3*i).sub(hinge.position).applyQuaternion(rotation).add(hinge.position);
          attribute.setXYZ(i,point.x,point.y,point.z);
        }
      });
      if (includeHand) updatePalm(hand);
      attribute.needsUpdate = true;
      geometry.computeVertexNormals();
    };
  }
  const bump = (x,r) => Math.exp(-((x/r)**2));
  const fade = THREE.MathUtils.smoothstep;
  const pelvis = sculpt(hips,shorts,[
    [-.138,0,0,-.006],[-.133,.059,.063,-.006],[-.108,.135,.099,-.014],[-.084,.168,.121,-.016],[-.033,.186,.141,-.017],
    [.032,.173,.127,-.011],[.067,.157,.117,0],[.084,.151,.112,0],[.087,.129,.092,0],[.087,0,0,0]
  ],(v,x,f)=>{
    v.z-=.012*bump(x,.12)*Math.max(0,-f);
    return [shorts,"glutes",fade(-f,.14,.65)*bump(v.y+.023,.079)];
  });
  updateTorso.push(sculpt(body,top,[
    [.025,.137,.092,0],[.09,.151,.109,0],[.17,.147,.103,.003],
    [.235,.164,.112,0],[.32,.196,.126,0],[.39,.212,.133,.003],
    [.443,.204,.111,-.006],[.466,.166,.09,-.012],[.504,.069,.065,-.012]
  ],(v,x,f)=>{
    const chest = bump(v.y-.377,.056)*Math.max(0,f);
    v.z+=chest*(.019*bump(Math.abs(x)-.45,.36)-.006*bump(x,.08));
    const upper = v.y > .265;
    const muscle = f > 0 ? (upper ? 'chest' : 'abs') : (upper ? (Math.abs(x)>.45 ? 'lats' : 'upper_back') : 'lower_back');
    if(heat && f<0 && v.y>.39 && Math.abs(x)<.65) return [top,'traps',1];
    return [top,muscle,fade(Math.abs(f),.03,.51)];
  }));
  sculpt(body,skin,[[.482,.077,.074,-.011],[.512,.064,.064,-.009],[.57,.056,.059,0],[.61,.071,.065,0]]);
  sculpt(body,dark,[[.49,.097,.075,-.012],[.497,.093,.077,-.012],[.505,.068,.067,-.012]]);
  const head = group(body,0,.65,.018);
  sculpt(head,skin,[
    [-.119,.006,.011,.061],[-.111,.038,.041,.046],[-.086,.064,.069,.022],
    [-.052,.078,.086,.007],[-.014,.084,.098,0],[.023,.085,.102,-.002],
    [.067,.082,.095,-.006],[.101,.061,.066,-.006],[.121,.004,.006,0]
  ],(v,x,f)=>{
    if (f>0) {
      v.z+=.021*bump(x,.143)*bump(v.y+.027,.028);
      v.z-=.005*bump(Math.abs(x)-.395,.22)*bump(v.y,.014);
      v.z+=.007*bump(x,.45)*bump(v.y+.069,.02);
    }
    return [skin,99,0];
  })();
  const hair = solid(0x251d20);
  sculpt(head,hair,[
    [.051,.081,.102,-.004],[.071,.09,.104,-.006],[.11,.08,.091,-.002],
    [.135,.051,.061,.01],[.143,.002,.003,.015]
  ],(v,x,f)=>{
    v.y-=fade(.105-v.y,0,.054)*(.103*fade(-f,-.41,.86)+.009*x);
    v.x+=.013*fade(v.y,.085,.145);
    return [hair,99,0];
  })();
  const lips=solid(0x753e34);
  for (const side of [-1,1]) {
    const eye=group(head,side*.034,-.004,.089);
    eye.rotation.y=side*.36;
    shape(eye,white,0,0,0,.028,.009,.008);
    shape(eye,hair,0,0,.004,.01,.01,.004);
    shape(eye,hair,0,.014,.005,.039,.008,.009).rotation.z=side*.13;
    shape(head,skin,side*.082,-.023,-.003,.029,.056,.034);
    shape(head,lips,side*.094,-.02,.004,.006,.03,.017);
  }
  shape(head,skin,0,-.035,.108,.026,.022,.023);
  shape(head,lips,0,-.067,.096,.042,.005,.005);
  shape(body,white,.09,.394,.139,.035,.008,.006).rotation.z=.35;

  function createLimb(isArm, sign) {
    const root = group(scene);
    const length = isArm ? L_UARM : L_THIGH;
    const hinge = group(root,0,-length);
    if (isArm) hinge.name = sign>0 ? 'left-elbow' : 'right-elbow';
    let update;
    if (isArm) {
      update = sculpt(root,skin,[
        [-.211,.035,.035,0],[-.193,.036,.036,0],[-.154,.042,.045,0],
        [-.097,.053,.057,-.004],[-.053,.056,.058,-.004],[-.015,.049,.052,0],
        [.002,.047,.052,-.004],[.039,.051,.056,-.003],[.094,.062,.073,-.003],
        [.151,.07,.081,0],[.203,.065,.076,0],[.238,.073,.082,0],
        [.282,.086,.091,0],[.321,.077,.081,0],[.351,.05,.056,0],[.365,.001,.001,0]
      ].map(([y,w,d,z])=>[y-.30,w,d,z]),(v,x,f)=>{
        const bicep = bump(v.y+.164,.074)*fade(f,.02,.85);
        v.z+=.012*bicep;
        const delt=fade(v.y,-.125,-.043)*fade(sign*x,-.44,.53);
        if (v.y < -.30) return [skin,'forearms',fade(v.y,-.53,-.45)];
        if (v.y > -.09) return [skin,'shoulders',Math.max(delt,.85)];
        if (f<0) return [skin,'triceps',bump(v.y+.16,.10)*fade(-f,0,.53)];
        return [skin,'biceps',Math.min(1,bicep*1.6)];
      },hinge,true);
      sculpt(hinge,dark,[
        [-.208,.035,.035,0],[-.206,.038,.038,0],[-.202,.039,.039,0],
        [-.178,.041,.041,0],[-.174,.040,.040,0],[-.172,.037,.037,0]
      ]);
      shape(hinge,trim,0,-.197,0,.080,.004,.080,tube);

    } else {
      update = sculpt(root,skin,[
        [-.84,.038,.038,0],[-.804,.042,.047,0],[-.754,.039,.044,-.004],[-.689,.044,.05,-.005],
        [-.62,.056,.07,-.016],[-.56,.068,.082,-.018],[-.505,.066,.073,-.01],
        [-.453,.058,.062,.001],[-.414,.066,.07,.004],[-.379,.066,.071,.004],
        [-.336,.074,.079,.006],[-.261,.086,.098,.002],[-.224,.092,.105,0],
        [-.175,.099,.114,-.004],[-.105,.103,.126,-.009],[-.045,.101,.124,-.011],
        [.001,.089,.107,-.01],[.049,.056,.079,-.005],[.066,.002,.002,0]
      ],(v,x,f)=>{
        const quad = fade(f,-.18,.56)*fade(v.y,-.401,-.30)*fade(-v.y,.026,.124);
        v.z+=.009*quad;
        if (v.y<-.425) return [skin,'calves',fade(-f,-.3,.6)*bump(v.y+.57,.12)];
        const material = v.y>-.23 ? shorts : skin;
        if (sign*x > .52 && v.y>-.25) return [material,'abductors',fade(sign*x,.52,.85)];
        if (sign*x < -.52) return [material,'adductors',fade(-sign*x,.52,.85)];
        if (f<0) return [material,'hamstrings',fade(-f,.05,.6)*bump(v.y+.22,.16)];
        return [material,'quads',quad];
      },hinge);
      sculpt(hinge,white,[[-.406,.048,.047,0],[-.35,.042,.049,-.004],[-.301,.047,.058,-.006],[-.294,.05,.059,-.006]]);

    }
    const up = new THREE.Vector3(), right = new THREE.Vector3(), front = new THREE.Vector3();
    const lower = new THREE.Vector3(), down = new THREE.Vector3(0,-1,0);
    const frame = new THREE.Matrix4();
    const inverse = new THREE.Quaternion();
    return (origin,joint,end,forward,hand) => {
      root.position.copy(origin);
      up.subVectors(origin,joint).normalize();
      lower.subVectors(end,joint).normalize();
      // The elbow bends toward the biceps, the knee away from the quadriceps.
      front.copy(lower).addScaledVector(up,-up.dot(lower));
      if (!isArm) front.negate();
      if (front.lengthSq()<.012) front.copy(forward);
      right.crossVectors(up,front);
      if (right.lengthSq()<1e-6) right.crossVectors(up,Math.abs(up.x)<.9 ? _vA.set(1,0,0) : _vA.set(0,0,1));
      right.normalize();
      front.crossVectors(right,up);
      root.quaternion.setFromRotationMatrix(frame.makeBasis(right,up,front));
      lower.applyQuaternion(inverse.copy(root.quaternion).invert());
      hinge.quaternion.setFromUnitVectors(down,lower);
      update(hand);
    };
  }
  return {
    skin,
    leftArm:createLimb(true,1), rightArm:createLimb(true,-1),
    leftLeg:createLimb(false,1), rightLeg:createLimb(false,-1),
    setHighlight(enabled) {
      highlight=enabled;
      pelvis();
      updateTorso.forEach(update=>update());
    }
  };
}

// Grip classifier for unmistakable finger + thumb orientation on every exercise
function resolveGripSpec(pattern, exName, equip) {
  const n = String(exName || '').toLowerCase();
  const eq = String(equip || '').toLowerCase();

  if (pattern === 'mountain_climber' || pattern === 'pushup' || pattern === 'plank' || pattern === 'bench_dip' || pattern === 'crunch' || pattern === 'swimming') {
    return { mode: 'flat_palm', id: 'Flat Palm (Telapak Terbuka)', en: 'Flat Palm (Open)' };
  }
  if (/underhand|supinated|chin.?up|yates|reverse-grip.*bench|reverse-grip.*lat|reverse-grip.*push/.test(n)) {
    return { mode: 'underhand', id: 'Underhand (Supinated)', en: 'Underhand (Supinated)' };
  }
  if (['close_db_bench','ab_coaster','single_arm_pulldown','single_machine_pulldown','iliac_pulldown','single_tricep_pushdown','rope_overhead','cable_lateral'].includes(pattern) || /hammer|neutral|v-bar|rope|cross-body|zottman|hex press|squeeze press|meadow/.test(n) || eq === 'trap bar') {
    return { mode: 'neutral', id: 'Neutral (Hammer Grip)', en: 'Neutral (Hammer)' };
  }
  if (/reverse curl|reverse wrist|overhand/.test(n)) {
    return { mode: 'overhand', id: 'Overhand (Pronated)', en: 'Overhand (Pronated)' };
  }
  if (['alternate_curl', 'curl_bb', 'curl_db', 'seated_curl', 'curl_cable', 'incline_curl', 'preacher_curl', 'conc_curl', 'wrist_curl'].includes(pattern)) {
    return { mode: 'underhand', id: 'Underhand (Supinated)', en: 'Underhand (Supinated)' };
  }
  if (['fly_db', 'incline_fly_db', 'cable_fly', 'low_cable_fly', 'pec_deck', 'dip', 'lateral_raise', 'rear_delt', 'row_db', 'row_incline', 'seated_row', 'tricep_kickback', 'farmer_walk', 'side_bend', 'lunge', 'bulgarian_split', 'leg_ext', 'seated_leg_curl', 'hip_adduction', 'hip_abduction', 'boxing'].includes(pattern)) {
    return { mode: 'neutral', id: 'Neutral (Hammer Grip)', en: 'Neutral (Hammer)' };
  }
  return { mode: 'overhand', id: 'Overhand (Pronated)', en: 'Overhand (Pronated)' };
}

function evalRepCycle3D(u) {
  const x = ((u % 1) + 1) % 1;
  if (x < 0.44) return { p: 0.5 - 0.5 * Math.cos(Math.PI * (x / 0.44)), dir: 'concentric' };
  if (x < 0.54) return { p: 1, dir: 'peak' };
  if (x < 0.94) return { p: 0.5 + 0.5 * Math.cos(Math.PI * ((x - 0.54) / 0.40)), dir: 'eccentric' };
  return { p: 0, dir: 'stretch' };
}

class IronLog3DStage {
  constructor() {
    this.rafId = null;
    this.resizeObs = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.paused = false;
    this.speed = 1;
    this.phaseRaw = 0;
    this.lastTime = 0;
    this.exMeta = null;
    this.pattern = null;
    this.gripSpec = { mode: 'overhand', id: 'Overhand (Pronated)', en: 'Overhand (Pronated)' };
    this.onFrameCb = null;
    this.floorGroup = null;
  }

  _isLightTheme() {
    return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light';
  }

  setTheme(theme) {
    if (!this.scene) return;
    const isLight = theme ? theme === 'light' : this._isLightTheme();
    // Both app themes use a bright, softly lit studio.
    const size = 64;
    const pixels = new Uint8Array(size*size*4);
    const edge = new THREE.Color(isLight ? 0xe0eae7 : 0xd2dfdf);
    const center = new THREE.Color(0xfff9ed);
    const shade = new THREE.Color();
    for (let y=0;y<size;y++) {
      for (let x=0;x<size;x++) {
        const distance = Math.hypot(x/size-.5,y/size-.46);
        shade.copy(center).lerp(edge,THREE.MathUtils.smoothstep(distance,0,.67));
        pixels.set([shade.r*255,shade.g*255,shade.b*255,255],(y*size+x)*4);
      }
    }
    this.scene.background?.dispose?.();
    const backdrop = new THREE.DataTexture(pixels,size,size);
    backdrop.magFilter = THREE.LinearFilter;
    backdrop.needsUpdate = true;
    this.scene.background = backdrop;
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    if (this.controls) {
      this.controls.dispose();
      this.controls = null;
    }
    this.scene?.background?.dispose?.();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }
    this.machineUpdate = null;
    this.athlete = null;
    this.scene = null;
    this.camera = null;
    this.onFrameCb = null;
  }

  viewRadius() {
    if (overheadCablePulls.has(this.pattern)) return 3.85;
    if (['rope_overhead','bar_overhead','press_situp','jump_rope','jumping_jack','burpee','clean_press','ohp_bb','pullup','hanging_leg_raise','dead_hang','box_jump'].includes(this.pattern)) return 3.95;
    if (['crunch','reverse_crunch','dead_bug','bicycle_crunch','glute_bridge','lying_leg_raise','mountain_climber','plank','pushup'].includes(this.pattern)) return 2.85;
    return 3.35;
  }

  setCameraPreset(preset) {
    if (!this.camera || !this.controls) return;
    this.controls.setFromPosition(getCameraCoords(preset));
    this.controls.radius=this.viewRadius();
    this.controls.update();
  }

  togglePause() {
    this.paused = !this.paused;
    this.lastTime = performance.now();
    return this.paused;
  }

  setSpeed(sp) {
    this.speed = Number(sp) || 1;
  }

  setPhase(u) {
    this.paused = true;
    this.phaseRaw = THREE.MathUtils.clamp(Number(u) || 0, 0, 1);
    this._updateFrame(this.phaseRaw);
    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) this.renderer.render(this.scene, this.camera);
  }

  getGripInfo() {
    return this.gripSpec;
  }

  mount(containerEl, exMeta, opts = {}) {
    this.stop();
    this.exMeta = exMeta || {};
    this.pattern = exMeta?.volumeColors ? 'lateral_raise' : window.IRONLOG_ANIMATOR?.getPattern(this.exMeta);
    if (!this.pattern) return false;
    this.gripSpec = resolveGripSpec(this.pattern, this.exMeta.name, this.exMeta.equipment);
    this.paused = false;
    this.speed = opts.speed || 1;
    this.phaseRaw = 0;
    this.onFrameCb = typeof opts.onFrame === 'function' ? opts.onFrame : null;
    this.lastTime = performance.now();

    const w = containerEl.clientWidth || 320;
    const h = containerEl.clientHeight || 320;

    this.scene = new THREE.Scene();
    const isLight = this._isLightTheme();


    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40);
    // Show the cable behind the hands and keep the bench out of the sightline.
    const profile = ['ab_coaster','machine_pulldown','single_arm_pulldown','iliac_pulldown','kneeling_pulldown','curl_cable','rope_overhead','bar_overhead','decline_crunch','machine_thrust','machine_crunch'];
    this.camera.position.copy(profile.includes(this.pattern)
      ? new THREE.Vector3(2.65,1.43,.43) : getCameraCoords('iso'));

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(this.renderer.domElement);

    this.controls = new SimpleOrbit(this.camera, this.renderer.domElement);
    this.controls.setFromPosition(this.camera.position);
    this.controls.radius=this.viewRadius();
    this.controls.update();

    // Studio 3-Point Lighting + Soft Ground Shadows
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.52));
    const key = new THREE.DirectionalLight(0xfff6ea, 1.14);
    key.position.set(2.8, 5.2, 3.6);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.camera.left = -2.2;
    key.shadow.camera.right = 2.2;
    key.shadow.camera.top = 2.4;
    key.shadow.camera.bottom = -1.6;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffedd5, 0.75);
    rim.position.set(-3.2, 2.8, -2.8);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xe2f4f2, 0.36);
    fill.position.set(-2.4, 1.4, 2.4);
    this.scene.add(fill);

    // Sleek Circular Studio Podium (replacing raw GridHelper)
    this.floorGroup = new THREE.Group();
    this.podiumMat = new THREE.MeshStandardMaterial({ color: 0xaca99f, roughness: 0.92, metalness: 0.04 });
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.64, 0.04, 96), this.podiumMat);
    podium.position.y = -0.02;
    podium.receiveShadow = true;
    this.floorGroup.add(podium);

    this.ringMat = new THREE.MeshBasicMaterial({ color: 0x93aca7, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    [1.49, 1.59].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.008, r, 64), this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.002;
      this.floorGroup.add(ring);
    });
    this.scene.add(this.floorGroup);

    this._buildMannequin();
    if (!exMeta?.volumeColors) this._buildEquipment();
    else {
      this.paused=true;
      this.controls.theta=0;
      this.controls.phi=Math.PI/2;
      this.controls.radius=3.12;
      const canvas=this.renderer.domElement;
      const ray=new THREE.Raycaster(), regions=[];
      this.scene.traverse(obj=>{if(obj.userData.regions) regions.push(obj);});
      let down;
      canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
      canvas.addEventListener('pointerup',e=>{
        if(!down || Math.hypot(e.clientX-down[0],e.clientY-down[1])>6) return;
        const r=canvas.getBoundingClientRect();
        ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},this.camera);
        const hit=ray.intersectObjects(regions,false)[0];
        const id=hit?.object.userData.regions[hit.face.a];
        if(id) opts.onMuscle?.(id);
      });
    }
    this.athlete.setHighlight(opts.highlight !== false);
    this.setTheme(isLight ? 'light' : 'dark');
    this._updateFrame(0);

    this.resizeObs = new ResizeObserver(() => {
      if (!this.renderer || !this.camera) return;
      const nw = containerEl.clientWidth;
      const nh = containerEl.clientHeight;
      if (!nw || !nh) return;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    });
    this.resizeObs.observe(containerEl);

    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (!this.paused) {
        const isFast = cyclic.has(this.pattern);
        const rate = (isFast ? 0.65 : 0.40) * this.speed;
        this.phaseRaw = (this.phaseRaw + dt * rate) % 1;
      }
      if (!exMeta?.volumeColors) this._updateFrame(this.phaseRaw);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _buildMannequin() {
    this.torsoPivot = new THREE.Group();
    this.scene.add(this.torsoPivot);
    this.athlete = buildAthlete(this.scene,this.torsoPivot,this.exMeta);
    this.matHand = this.athlete.skin;
    const cast = mesh => { mesh.castShadow = true; return mesh; };
    // ARTICULATED 3D HANDS WITH 5 DISTINCT DIGITS (2-Phalanx Fingers + Opposable Thumb)
    // Local hand coords: +Y = wrist->knuckles, +Z = PALM FACING (curl direction),
    // thumb sits at -side * X (side = +1 Left, side = -1 Right)
    // =====================================================================
    const makeArticulatedHand = (side) => {
      const root = new THREE.Group();
      const inner = new THREE.Group();
      root.add(inner);

      const palmCenter = new THREE.Vector3();
      // 4 spaced, graduated-length 2-phalanx fingers (Index -> Middle -> Ring -> Pinky)
      const fingerSpecs = [
        { x: -side * 0.025, len1: 0.028, len2: 0.022, r: 0.0076 }, // Index
        { x: -side * 0.008, len1: 0.032, len2: 0.024, r: 0.0078 }, // Middle
        { x:  side * 0.009, len1: 0.029, len2: 0.022, r: 0.0074 }, // Ring
        { x:  side * 0.025, len1: 0.022, len2: 0.018, r: 0.0066 }  // Pinky
      ];
      const fingerJoints = [];
      for (const spec of fingerSpecs) {
        const p1Pivot = new THREE.Group();
        p1Pivot.position.set(spec.x, 0.060, 0.002);
        const seg1 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(spec.r, spec.len1, 9, 16), this.matHand));
        seg1.position.set(0, spec.len1 * 0.5 + spec.r * 0.4, 0);
        p1Pivot.add(seg1);

        const p2Pivot = new THREE.Group();
        p2Pivot.position.set(0, spec.len1 + spec.r * 0.7, 0);
        const seg2 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(spec.r * 0.9, spec.len2, 9, 16), this.matHand));
        seg2.position.set(0, spec.len2 * 0.5 + spec.r * 0.3, 0);
        p2Pivot.add(seg2);
        p1Pivot.add(p2Pivot);

        inner.add(p1Pivot);
        fingerJoints.push({ p1Pivot, p2Pivot });
      }

      // Opposable 2-segment Thumb on medial side (-side * X)
      const thumbBase = new THREE.Group();
      thumbBase.position.set(-side * 0.036, 0.024, 0.008);
      const tSeg1 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.024, 9, 16), this.matHand));
      tSeg1.position.set(0, 0.016, 0);
      thumbBase.add(tSeg1);

      const thumbTip = new THREE.Group();
      thumbTip.position.set(0, 0.030, 0);
      const tSeg2 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.020, 9, 16), this.matHand));
      tSeg2.position.set(0, 0.013, 0);
      thumbTip.add(tSeg2);
      thumbBase.add(thumbTip);
      inner.add(thumbBase);

      root.userData = {
        side,
        palmCenter,
        fingerJoints,
        thumbBase,
        thumbTip,
        setCurl: (curl) => {
          // Shift grip pocket directly onto bar/handle center (0,0,0) when closed grip!
          inner.position.set(0, -.039*curl, -.024*curl);
          palmCenter.copy(inner.position);
          palmCenter.y+=.028;
          const a1 = curl * 1.49;
          const a2 = curl * 1.36;
          for (const fj of fingerJoints) {
            fj.p1Pivot.rotation.x = a1;
            fj.p2Pivot.rotation.x = a2;
          }
          thumbBase.rotation.set(0.35 + curl * 0.65, 0, side * (0.45 - curl * 0.92));
          thumbTip.rotation.set(curl * 0.85, 0, -side * curl * 0.35);
        }
      };
      root.userData.setCurl(1);
      return root;
    };

    this.handL = makeArticulatedHand(1);
    this.handR = makeArticulatedHand(-1);
    this.handL.name = 'left-hand';
    this.handR.name = 'right-hand';

    const makeShoe = () => {
      const g = new THREE.Group();
      const matUpper = new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.65 });
      const matSole = new THREE.MeshStandardMaterial({ color: 0x22243b, roughness: 0.45 });
      const upper = cast(new THREE.Mesh(new THREE.SphereGeometry(1,20,16), matUpper));
      upper.scale.set(.056,.044,.109);
      upper.position.set(0, 0.002, 0.044);
      const sole = cast(new THREE.Mesh(new THREE.CylinderGeometry(1,1,.016,24), matSole));
      sole.scale.set(.056,1,.11);
      sole.position.set(0, -0.029, 0.044);
      g.add(upper, sole);
      return g;
    };
    this.shoeL = makeShoe();
    this.shoeR = makeShoe();
    this.scene.add(this.handL, this.handR, this.shoeL, this.shoeR);

    // Sculpted Shoulder Delts, Joints & Tapered Limbs
  }

  _buildEquipment() {
    const finish = (color,roughness,metalness=0) =>
      new THREE.MeshStandardMaterial({color,roughness,metalness});
    const matEquip = finish(0x41565d,.45,.23);
    const matPad = finish(0x103f46,.77);
    const matBar = finish(0xb7c7cb,.29,.39);
    const matPlate = finish(0x22293a,.68,.05);
    const matRim = finish(0xe64d23,.48,.09);
    const matCable = finish(0x293d43,.57);
    const cast = mesh => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };
    // Round the edges of upholstery and steel sections, keeping the original contact planes.
    const shapes = new Map();
    const box = (w,h,d,material=matEquip) => {
      const radius = Math.min(material===matPad ? .038 : .014,Math.min(w,h,d)*.36);
      const key = [w,h,d,radius].join('/');
      if (!shapes.has(key)) {
        const geometry = new THREE.BoxGeometry(w,h,d,5,5,5);
        const {position,normal} = geometry.attributes;
        const half = new THREE.Vector3(w,h,d).multiplyScalar(.5);
        const core = half.clone().subScalar(radius);
        const point = new THREE.Vector3(), edge = new THREE.Vector3();
        for (let i=0;i<position.count;i++) {
          point.fromBufferAttribute(position,i);
          for (const axis of ['x','y','z']) {
            const t = point[axis]/half[axis];
            edge[axis] = Math.sign(t)*core[axis];
            point[axis] = (t-Math.sign(t)*.2)/.8;
          }
          point.normalize();
          normal.setXYZ(i,point.x,point.y,point.z);
          point.multiplyScalar(radius).add(edge);
          position.setXYZ(i,point.x,point.y,point.z);
        }
        shapes.set(key,geometry);
      }
      return cast(new THREE.Mesh(shapes.get(key),material));
    };
    const cyl = (rt,rb,h,material=matEquip,segments=32) =>
      cast(new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,Math.max(24,segments)),material));
    function axle(parent,material,x,radius,length) {
      const part = cyl(radius,radius,length,material,48);
      part.rotation.z = Math.PI/2;
      part.position.x = x;
      parent.add(part);
      return part;
    }
    function rim(parent,x,radius,thickness,material=matRim) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius,thickness,10,48),material);
      ring.rotation.y = Math.PI/2;
      ring.position.x = x;
      parent.add(ring);
    }
    function stack(w,h,d,moving=false) {
      const group = new THREE.Group();
      const count = Math.round(h/.05);
      const pitch = h/count;
      for(let i=0;i<count;i++) {
        const plate = box(w,pitch-.005,d,matPlate);
        plate.position.y = (i-(count-1)/2)*pitch;
        group.add(plate);
      }
      if (moving) {
        const pin = box(.042,.023,d+.028,matRim);
        pin.position.y = (count-1)*pitch/2;
        group.add(pin);
      }
      return group;
    }

    // Bench variants positioned flush against body surfaces with 0 intersection
    this.benchGroups = {};
    // 1. Flat bench (pad top y = 0.44)
    const flat = new THREE.Group();
    const fp = box(0.32, 0.08, 1.18, matPad); fp.position.set(0, 0.40, 0);
    const fRail = box(0.08, 0.06, 1.06, matEquip); fRail.position.set(0, 0.33, 0);
    flat.add(fp,fRail);
    for (const z of [-.42,.42]) {
      const leg = box(.085,.31,.08);
      leg.position.set(0,.19,z);
      const base = box(.47,.055,.09);
      base.position.set(0,.034,z);
      flat.add(leg,base);
      for(const x of [-.21,.21]) {
        const foot = box(.071,.068,.097,matPlate);
        foot.position.set(x,.034,z);
        flat.add(foot);
      }
    }
    this.benchGroups.flat = flat;
    const wall = box(0.95,1.55,0.045,matEquip);
    wall.position.set(0,0.775,-0.145);
    this.benchGroups.wall = wall;
    const jumpBox = box(0.8,0.36,0.56,matPad);
    jumpBox.position.set(0,0.18,0.40);
    this.benchGroups.jump_box = jumpBox;

    // Barbell Bench Rack Uprights (shown automatically during barbell benching)
    this.benchRack = new THREE.Group();
    [-0.56, 0.56].forEach((x) => {
      const up = box(0.07, 1.24, 0.07, matEquip); up.position.set(x, 0.62, -0.42);
      const base = box(0.10, 0.05, 0.50, matEquip); base.position.set(x, 0.025, -0.34);
      const jhook = box(0.08, 0.05, 0.12, matRim); jhook.position.set(x, 0.94, -0.34);
      this.benchRack.add(up, base, jhook);
    });
    this.benchRack.visible = false;
    this.scene.add(this.benchRack);

    // 2. Incline bench
    const inc = new THREE.Group();
    const is = box(0.32, 0.08, 0.38, matPad); is.position.set(0, 0.36, 0.22);
    const ib = box(0.32, 0.08, 0.68, matPad); ib.position.set(0, 0.57, -0.21); ib.rotation.x = 0.62;
    const il1 = box(0.34, 0.34, 0.07, matEquip); il1.position.set(0, 0.17, 0.28);
    const il2 = box(0.34, 0.54, 0.07, matEquip); il2.position.set(0, 0.27, -0.32);
    inc.add(is, ib, il1, il2);
    this.benchGroups.incline = inc;

    // 3. Decline bench
    const dec = new THREE.Group();
    const db = box(0.32, 0.08, 0.98, matPad); db.position.set(0, 0.42, -0.05); db.rotation.x = -0.32;
    const dl1 = box(0.34, 0.54, 0.07, matEquip); dl1.position.set(0, 0.27, 0.34);
    const dl2 = box(0.34, 0.30, 0.07, matEquip); dl2.position.set(0, 0.15, -0.36);
    const dFootRol = cyl(0.055, 0.055, 0.40, matRim); dFootRol.rotation.z = Math.PI / 2; dFootRol.position.set(0, 0.34, 0.54);
    dec.add(db, dl1, dl2, dFootRol);
    this.benchGroups.decline = dec;

    // 4. Seated bench
    const seat = new THREE.Group();
    const sp = box(0.36, 0.08, 0.46, matPad); sp.position.set(0, 0.40, 0.02);
    const sb = box(0.34, 0.54, 0.08, matPad); sb.position.set(0, 0.72, -0.20);
    const sl = box(0.09, 0.38, 0.09, matEquip); sl.position.set(0, 0.19, 0.0);
    const sBase = box(0.42, 0.05, 0.54, matEquip); sBase.position.set(0, 0.025, 0.0);
    seat.add(sp, sb, sl, sBase);
    this.benchGroups.seated = seat;
    const pulldownSeat = new THREE.Group();
    const pad = box(.38,.07,.43,matPad);
    pad.position.set(0,.44,.015);
    const pedestal = box(.075,.43,.065,matEquip);
    pedestal.position.set(0,.215,0);
    pulldownSeat.add(pad,pedestal);
    this.benchGroups.pulldown_seat = pulldownSeat;

    // 5. Preacher bench
    const preach = new THREE.Group();
    const ps = box(0.34, 0.08, 0.36, matPad); ps.position.set(0, 0.40, -0.08);
    const pl1 = box(0.08, 0.38, 0.08, matEquip); pl1.position.set(0, 0.19, -0.08);
    const pp = box(0.42, 0.28, 0.07, matPad); pp.position.set(0, 0.79, 0.13); pp.rotation.x = -0.58;
    const pl2 = box(0.08, 0.76, 0.08, matEquip); pl2.position.set(0, 0.38, 0.16);
    preach.add(ps, pl1, pp, pl2);
    this.benchGroups.preacher = preach;

    // 6. Box / Hip thrust bench, Bulgarian rear box & Calf step block
    const bx = new THREE.Group();
    const bxb = box(0.48, 0.46, 0.38, matPad); bxb.position.set(0, 0.23, -0.44);
    bx.add(bxb);
    this.benchGroups.box = bx;

    const rBx = new THREE.Group();
    const rBxb = box(0.46, 0.34, 0.34, matPad); rBxb.position.set(0, 0.17, -0.46);
    rBx.add(rBxb);
    this.benchGroups.rear_box = rBx;

    const stp = new THREE.Group();
    const stpb = box(0.46, 0.08, 0.28, matPad); stpb.position.set(0, 0.04, 0.02);
    stp.add(stpb);
    this.benchGroups.step = stp;

    // 7. Row incline & Roman chair (45-deg Hyperextension)
    const rInc = new THREE.Group();
    const rib = box(0.32, 0.08, 0.62, matPad); rib.position.set(0, 0.76, 0.04); rib.rotation.x = -0.90;
    const ril = box(0.08, 0.74, 0.08, matEquip); ril.position.set(0, 0.37, 0.06);
    rInc.add(rib, ril);
    this.benchGroups.row_incline = rInc;

    const rom = new THREE.Group();
    const rpad = box(0.38, 0.12, 0.24, matPad); rpad.position.set(0, 0.72, -0.02);
    const rpost = box(0.08, 0.72, 0.08, matEquip); rpost.position.set(0, 0.36, -0.14);
    const rBase = box(0.48, 0.05, 0.86, matEquip); rBase.position.set(0, 0.025, -0.22);
    const rAnkPad = cyl(0.055, 0.055, 0.42, matRim); rAnkPad.rotation.z = Math.PI / 2; rAnkPad.position.set(0, 0.22, -0.44);
    rom.add(rpad, rpost, rBase, rAnkPad);
    this.benchGroups.roman = rom;

    Object.values(this.benchGroups).forEach((g) => {
      g.visible = false;
      this.scene.add(g);
    });

    // Frame props
    this.frameGroups = {};
    // Equipment specific to the current movement shares the solved joint positions.
    this.machineUpdate = null;
    const pattern = this.pattern;
    const fixed = (part,x,y,z) => {
      part.position.set(x,y,z);
      this.scene.add(part);
      return part;
    };
    const strut = () => fixed(cyl(.021,.021,1,matBar),0,0,0);
    const crossbar = (x,y,z,length,radius,material=matBar) => {
      const part = fixed(cyl(radius,radius,length,material),x,y,z);
      part.rotation.z = Math.PI/2;
      return part;
    };
    if (overheadCablePulls.has(pattern) && !['kneeling_pulldown','iliac_pulldown','band_pulldown'].includes(pattern)) {
      crossbar(0,.645,.285,.48,.06,matPad);
      fixed(box(.04,.64,.04),0,.32,.285);
      fixed(box(.09,.05,.85),0,.025,-.07);
    }
    if (pattern.startsWith('smith_')) {
      const z = computePose(pattern,0).barPos.z;
      const height = pattern==='smith_bench' ? 1.39 : pattern==='smith_incline' ? 1.55 : 1.93;
      fixed(box(1.03,.06,.08),0,height,z);
      const sliders = [-1,1].map(sign=>{
        const x = sign*.47;
        fixed(box(.10,.06,.96),x,.03,z);
        fixed(box(.07,height,.07),x,height/2,z-.19);
        fixed(box(.08,.06,.27),x,height,z-.095);
        fixed(cyl(.018,.018,height,matBar),x,height/2,z);
        for(let y=.46;y<height-.1;y+=.115) crossbar(x,y,z-.13,.078,.013,matBar);
        const sleeve = fixed(box(.081,.16,.083),x,0,z);
        const collar = fixed(cyl(.036,.036,.025,matRim),x,0,z);
        return y=>{sleeve.position.y=y;collar.position.y=y+.085;};
      });
      this.machineUpdate = (l,r)=>sliders.forEach(move=>move((l.y+r.y)/2));
    } else if (pattern==='band_pulldown') {
      fixed(box(.22,.05,.85),0,.025,-.34);
      fixed(box(.065,2.04,.075),0,1.02,-.59);
      fixed(box(.07,.065,.85),0,2.02,-.21);
      crossbar(0,1.98,.18,.14,.024);
      const band = new THREE.MeshStandardMaterial({color:0x2c9d78,roughness:.72});
      const strands=[-1,1].map(()=>fixed(cyl(.01,.01,1,band),0,0,0));
      this.machineUpdate = (l,r,kl,kr,al,ar,hip,pose) => {
        placeSegment(strands[0],pose.cableAnchor,r,1);
        placeSegment(strands[1],pose.cableAnchor,l,1);
      };
    } else if (overheadCablePulls.has(pattern) || pattern==='seated_row') {
      if (/v[- ]bar/i.test(this.exMeta.name)) {
        const lowRow = pattern==='seated_row';
        const vGrip = new THREE.Group();
        this.scene.add(vGrip);
        const attachment = lowRow ? new THREE.Vector3(0,0,.125) : new THREE.Vector3(0,.10,0);
        for (const sign of [-1,1]) {
          const handle = cyl(.017,.017,.14,matPad);
          handle.rotation.x = Math.PI/2;
          handle.position.x = sign*.092;
          vGrip.add(handle);
          for (const end of [-1,1]) {
            const brace = cyl(.011,.011,1,matBar);
            placeSegment(brace,new THREE.Vector3(sign*.092,0,end*.063),attachment,1);
            vGrip.add(brace);
          }
        }
        this.machineUpdate=(l,r)=>vGrip.position.lerpVectors(l,r,.5);
        if (lowRow) {
          for (const sign of [-1,1]) {
            const plate = fixed(box(.17,.038,.22,matEquip),sign*.145,.125,.59);
            plate.rotation.x = .5;
            fixed(box(.05,.18,.065,matEquip),sign*.145,.09,.62);
          }
        }
      }
    } else if (pattern==='ab_coaster') {
      fixed(box(.46,.055,.1),0,.028,.54);
      fixed(box(.45,.055,.10),0,.028,-.61);
      fixed(box(.08,.98,.09),0,.49,.58);
      for (const x of [-.205,.205]) {
        // Two curved tubes support the carriage wheels throughout the rep.
        const points = Array.from({length:20},(_,i)=>{
          const z = -.61 + i * 1.18 / 19;
          return new THREE.Vector3(x,coasterTrackHeight(z)-.05,z);
        });
        const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.017,8,false),matBar);
        rail.castShadow = true;
        this.scene.add(rail);
        fixed(box(.17,.075,.34,matPad),x*.53,.935,.34);
        const peg = fixed(cyl(.018,.018,.18,matPad),x,1.11,.50);
        peg.rotation.x = Math.PI/2;
        fixed(box(.035,.22,.05),x,.99,.58);
      }
      fixed(box(.51,.07,.12),0,.88,.44);
      const sled = new THREE.Group();
      sled.add(box(.43,.082,.24,matPad));
      const carriage = box(.49,.047,.15,matEquip);
      carriage.position.y = -.06;
      sled.add(carriage);
      for (const sign of [-1,1]) {
        const wheel = cyl(.044,.044,.04,matRim);
        wheel.rotation.z = Math.PI/2;
        wheel.position.set(sign*.205,-.085,0);
        sled.add(wheel);
      }
      this.scene.add(sled);
      this.machineUpdate = (l,r,kl,kr,al,ar,hip,pose) => {
        sled.position.copy(pose.sled);
        sled.rotation.x = -Math.atan(1.14*(pose.sled.z+.40));
      };
    } else if (pattern==='machine_ohp') {
      fixed(box(.72,.055,.18),0,.028,-.46);
      fixed(box(.11,1.28,.12),0,.64,-.46);
      crossbar(0,1.26,-.46,1.02,.032);
      const arms = [-1,1].map(sign=>{
        const x = sign*.46;
        const pivot = new THREE.Vector3(x,1.26,-.46);
        crossbar(x,1.26,-.46,.07,.057,matRim);
        const beam = fixed(box(.055,1,.06),0,0,0);
        const handle = crossbar(sign*.37,0,0,.24,.017);
        const plate = crossbar(sign*.535,0,0,.08,.131,matPlate);
        const hub = crossbar(sign*.582,0,0,.025,.045,matRim);
        const end = new THREE.Vector3();
        const axle = crossbar(sign*.52,0,0,.14,.022);
        return grip=>{
          end.copy(grip).setX(x);
          placeSegment(beam,pivot,end,1);
          handle.position.set(sign*.37,end.y,end.z);
          plate.position.lerpVectors(pivot,end,.45).setX(sign*.535);
          axle.position.copy(plate.position).setX(sign*.52);
          hub.position.copy(plate.position).setX(sign*.582);
        };
      });
      this.machineUpdate = (l,r)=>{arms[0](r);arms[1](l);};
    } else if (pattern==='machine_calf') {
      fixed(box(.65,.06,.7),0,.03,-.18);
      fixed(box(.6,.06,.08),0,1.82,-.25);
      const arms = [-1,1].map(sign=>{
        const x = sign*.235;
        fixed(cyl(.025,.025,1.8,matBar),x,.91,-.25);
        const rail = fixed(box(.06,.09,.48),x,0,-.035);
        const pad = fixed(box(.13,.075,.26,matPad),sign*.18,0,0);
        const handle = crossbar(x,0,.19,.155,.016);
        const pin = fixed(cyl(.018,.018,.16,matRim),x,0,.19);
        return grip=>{
          rail.position.y=grip.y+.16;
          pad.position.y=grip.y+.098;
          handle.position.copy(grip);
          pin.position.y=grip.y+.08;
        };
      });
      this.machineUpdate=(l,r)=>{arms[0](r);arms[1](l);};
    } else if (pattern==='machine_thrust') {
      fixed(box(.44,.10,.35,matPad),0,.395,-.36);
      fixed(box(.24,.36,.13),0,.18,-.36);
      fixed(box(.66,.04,1.15),0,.02,.04);
      const pad = crossbar(0,0,0,.56,.074,matPad);
      const arms = [-1,1].map(sign=>{
        const x=sign*.29;
        fixed(box(.05,.39,.05),x,.195,-.08);
        crossbar(x,.39,-.08,.14,.018);
        fixed(box(.05,.56,.05),x,.28,.56);
        const pivot=new THREE.Vector3(x,.56,.56);
        const lever=strut(), plate=crossbar(sign*.36,0,0,.08,.13,matPlate);
        return end=>{
          placeSegment(lever,pivot,end,1);
          plate.position.copy(end).setX(sign*.36);
        };
      });
      this.machineUpdate=(l,r,kl,kr,al,ar,hip)=>{
        pad.position.copy(hip); pad.position.y+=.16;
        arms[0](pad.position.clone().setX(-.29));
        arms[1](pad.position.clone().setX(.29));
      };
    } else if (pattern==='machine_crunch') {
      const anklePad=crossbar(0,0,0,.46,.052,matPad);
      const arms=[-1,1].map(sign=>{
        const x=sign*.30;
        fixed(box(.06,.52,.08),x,.26,0);
        crossbar(x,.52,0,.08,.052,matRim);
        const pivot=new THREE.Vector3(x,.52,0);
        const beam=strut(), shin=strut(), grip=crossbar(0,0,0,.19,.017);
        return hand=>{
          grip.position.copy(hand).setX(sign*.24);
          placeSegment(beam,pivot,hand.clone().setX(x),1);
          placeSegment(shin,pivot,anklePad.position.clone().setX(x),1);
        };
      });
      this.machineUpdate=(l,r,kl,kr,al,ar)=>{
        anklePad.position.lerpVectors(al,ar,.5); anklePad.position.y+=.085;
        arms[0](r);arms[1](l);
      };
    } else if (pattern==='rope_overhead' || pattern==='rope_straight_arm_pd' ||
               (pattern==='tricep_pushdown' && /rope/i.test(this.exMeta.name))) {
      const strands = [-1,1].map(()=>{
        const rope = fixed(cyl(.014,.014,1,matCable),0,0,0);
        const cap = fixed(cyl(.024,.024,.036,matRim),0,0,0);
        return (hand,joint)=>{
          placeSegment(rope,hand,joint,1);
          cap.position.lerpVectors(joint,hand,1.17);
          cap.quaternion.copy(rope.quaternion);
        };
      });
      this.machineUpdate=(l,r,kl,kr,al,ar,hip,pose)=>{
        strands[0](r,pose.cableTargetL); strands[1](l,pose.cableTargetL);
      };
    } else if (pattern==='pec_deck' || pattern==='chest_press_mach') {
      fixed(box(.12,1.54,.15),0,.77,-.34);
      fixed(box(.55,.065,.12),0,1.51,-.34);
      const arms = [-1,1].map(sign=>{
        const top = new THREE.Vector3(sign*.24,1.51,-.34);
        const boom = strut(), upright = strut();
        const pivot = fixed(cyl(.047,.047,.075,matRim),0,0,0);
        return grip => {
          pivot.position.copy(grip).setY(1.51);
          placeSegment(boom,top,pivot.position,1);
          placeSegment(upright,pivot.position,grip,1);
        };
      });
      this.machineUpdate = (l,r) => { arms[0](r); arms[1](l); };
    } else if (pattern==='hip_adduction' || pattern==='hip_abduction') {
      const arms = [-1,1].map(sign=>{
        const offset = sign*(pattern==='hip_adduction' ? -.09 : .09);
        const pad = fixed(box(.057,.17,.17,matRim),0,0,0);
        const link = strut(), support = strut();
        const base = new THREE.Vector3(sign*.075,.27,0);
        return knee => {
          pad.position.copy(knee);
          pad.position.x+=offset;
          const joint = pad.position.clone().setY(.27);
          placeSegment(link,base,joint,1);
          placeSegment(support,joint,pad.position,1);
        };
      });
      this.machineUpdate = (l,r,kl,kr) => { arms[0](kr); arms[1](kl); };
    } else if (pattern==='lying_leg_curl' || pattern==='calf_seated') {
      const lying = pattern==='lying_leg_curl';
      const roller = fixed(cyl(.062,.062,.47,matRim),0,0,0);
      roller.rotation.z=Math.PI/2;
      const pivot = new THREE.Vector3(.24,lying ? .44 : .12,lying ? -.44 : .61);
      const link = strut();
      fixed(box(.055,pivot.y,.055),pivot.x,pivot.y/2,pivot.z);
      this.machineUpdate = (l,r,kl,kr,al,ar) => {
        if (lying) {
          roller.position.addVectors(al,ar).multiplyScalar(.5);
          const normal = new THREE.Vector3().subVectors(al,kl).normalize();
          roller.position.y-=normal.z*.10;
          roller.position.z+=normal.y*.10;
        } else {
          roller.position.addVectors(kl,kr).multiplyScalar(.5);
          roller.position.y+=.116;
          roller.position.z-=.096;
        }
        placeSegment(link,pivot,roller.position.clone().setX(.24),1);
      };
    } else if (pattern==='rack_pull') {
      for (const sign of [-1,1]) {
        fixed(box(.065,.49,.065),sign*.46,.245,-.12);
        fixed(box(.065,.49,.065),sign*.46,.245,.40);
        fixed(box(.078,.045,.62,matRim),sign*.46,.48,.14);
      }
    } else if (pattern==='inverted_row') {
      fixed(cyl(.02,.02,.97,matBar),0,1.02,-.24).rotation.z=Math.PI/2;
      for (const sign of [-1,1]) fixed(box(.06,1.02,.06),sign*.43,.51,-.24);
    }

    // Squat Power Rack
    const sRack = new THREE.Group();
    [-0.62, 0.62].forEach((x) => {
      const up = box(0.07, 2.08, 0.07, matEquip); up.position.set(x, 1.04, -0.34);
      const base = box(0.09, 0.06, 0.96, matEquip); base.position.set(x, 0.03, -0.02);
      const spot = box(0.06, 0.05, 0.64, matRim); spot.position.set(x, 0.68, -0.04);
      sRack.add(up, base, spot);
    });
    const topCross = box(1.31, 0.06, 0.06, matEquip); topCross.position.set(0, 2.05, -0.34);
    sRack.add(topCross);
    this.frameGroups.squat_rack = sRack;

    // Pull-Up Station
    const pull = new THREE.Group();
    const pL = box(0.07, 2.18, 0.07, matEquip); pL.position.set(0.62, 1.09, 0);
    const pR = box(0.07, 2.18, 0.07, matEquip); pR.position.set(-0.62, 1.09, 0);
    const pBaseL = box(0.09, 0.05, 0.72, matEquip); pBaseL.position.set(0.62, 0.025, 0);
    const pBaseR = box(0.09, 0.05, 0.72, matEquip); pBaseR.position.set(-0.62, 0.025, 0);
    const pBar = cyl(0.022, 0.022, 1.32, matBar, 14); pBar.rotation.z = Math.PI / 2; pBar.position.set(0, 2.14, 0);
    pull.add(pL, pR, pBaseL, pBaseR, pBar);
    this.frameGroups.pullup = pull;

    // Dip Bars
    const dip = new THREE.Group();
    [-0.27, 0.27].forEach((x) => {
      const post = box(0.055, 1.02, 0.055, matEquip); post.position.set(x, 0.51, -0.22);
      const base = box(0.09, 0.05, 0.76, matEquip); base.position.set(x, 0.025, -0.04);
      const rail = cyl(0.024, 0.024, 0.64, matBar, 12); rail.rotation.x = Math.PI / 2; rail.position.set(x, 1.02, 0);
      dip.add(post, base, rail);
    });
    this.frameGroups.dip = dip;

    // High Cable Tower + Moving Weight Stack
    const cHigh = new THREE.Group();
    const cPostL = box(0.06, 2.04, 0.06, matEquip); cPostL.position.set(0.22, 1.02, 0.62);
    const cPostR = box(0.06, 2.04, 0.06, matEquip); cPostR.position.set(-0.22, 1.02, 0.62);
    const cTop = box(0.10, 0.08, 0.58, matEquip); cTop.position.set(0, 2.02, 0.42);
    const cPulley = cyl(0.07, 0.07, 0.04, matRim, 20); cPulley.rotation.z = Math.PI / 2; cPulley.position.set(0, 1.98, 0.18);
    const cBase = box(0.56, 0.05, 0.88, matEquip); cBase.position.set(0, 0.025, 0.36);
    this.cHighStack = stack(0.34, 0.34, 0.15, true); this.cHighStack.position.set(0, 0.80, 0.62);
    const cFixed = stack(0.34, 0.52, 0.15); cFixed.position.set(0, 0.28, 0.62);
    if (overheadCablePulls.has(pattern)) {
      // Route the cable over the seat so the weight stack clears the front view.
      for (const part of [cPostL,cPostR,this.cHighStack,cFixed]) part.position.z=-.65;
      cTop.position.z=-.235;
      cTop.scale.z=.96/.58;
      cBase.position.z=-.32;
      cHigh.add(crossbar(0,2.01,-.65,.51,.035));
      const rearPulley=cPulley.clone();
      rearPulley.position.z=-.65;
      cHigh.add(rearPulley);
      this.stackCable=cyl(.006,.006,1,matCable);
      cHigh.add(this.stackCable);
    } else this.stackCable=null;
    cHigh.add(cPostL, cPostR, cTop, cPulley, cBase, this.cHighStack, cFixed);
    this.frameGroups.cable_high = cHigh;

    // Low Cable Tower + Moving Weight Stack
    const cLow = new THREE.Group();
    const clPostL = box(0.06, 1.82, 0.06, matEquip); clPostL.position.set(0.20, 0.91, 0.72);
    const clPostR = box(0.06, 1.82, 0.06, matEquip); clPostR.position.set(-0.20, 0.91, 0.72);
    const clPulley = cyl(0.06, 0.06, 0.04, matRim, 16); clPulley.rotation.z = Math.PI / 2; clPulley.position.set(0, 0.26, 0.66);
    this.cLowStack = stack(0.32, 0.30, 0.14, true); this.cLowStack.position.set(0, 0.72, 0.72);
    const clFixed = stack(0.32, 0.46, 0.14); clFixed.position.set(0, 0.25, 0.72);
    cLow.add(clPostL, clPostR, clPulley, this.cLowStack, clFixed);
    if (pattern==='rope_overhead' || pattern==='bar_overhead') cLow.rotation.y = Math.PI;
    if (pattern==='cable_lateral') {
      cLow.rotation.y = -Math.PI/2;
      cLow.position.set(-.10,0,.20);
    }
    this.frameGroups.cable_low = cLow;

    // Dual Cable Crossover Columns
    const cDual = new THREE.Group();
    [-0.86, 0.86].forEach((x) => {
      const p = box(0.08, 2.02, 0.08, matEquip); p.position.set(x, 1.01, 0.0);
      const b = box(0.28, 0.05, 0.44, matEquip); b.position.set(x, 0.025, 0.0);
      const st = stack(0.22, 0.42, 0.14); st.position.set(x, 0.35, -0.06);
      cDual.add(p, b, st);
    });
    this.frameGroups.cable_dual = cDual;

    // Dedicated Leg Extension / Seated Leg Curl Machine with Rotating Lever Arm & Roller Pad!
    const gExt = new THREE.Group();
    const eSeat = box(0.42, 0.09, 0.54, matPad); eSeat.position.set(0, 0.46, 0.06);
    const eBack = box(0.38, 0.56, 0.09, matPad); eBack.position.set(0, 0.78, -0.22); eBack.rotation.x = -0.18;
    const eLeg1 = box(0.08, 0.44, 0.08, matEquip); eLeg1.position.set(0, 0.22, 0.22);
    const eLeg2 = box(0.08, 0.44, 0.08, matEquip); eLeg2.position.set(0, 0.22, -0.16);
    const eBase = box(0.54, 0.05, 1.04, matEquip); eBase.position.set(0, 0.025, -0.12);
    const eTowerL = box(0.06, 1.54, 0.06, matEquip); eTowerL.position.set(0.22, 0.77, -0.58);
    const eTowerR = box(0.06, 1.54, 0.06, matEquip); eTowerR.position.set(-0.22, 0.77, -0.58);
    this.extStackMove = stack(0.32, 0.30, 0.14, true); this.extStackMove.position.set(0, 0.72, -0.58);
    const eStackFixed = stack(0.32, 0.44, 0.14); eStackFixed.position.set(0, 0.24, -0.58);
    const ePivotHub = cyl(0.065, 0.065, 0.46, matEquip, 20); ePivotHub.rotation.z = Math.PI / 2; ePivotHub.position.set(0, 0.52, 0.32);
    [-0.25, 0.25].forEach((x) => {
      const h = cyl(0.018, 0.018, 0.28, matBar, 12); h.rotation.x = Math.PI / 2; h.position.set(x, 0.52, -0.02);
      gExt.add(h);
    });
    this.extLeverGroup = new THREE.Group();
    this.extLeverGroup.position.set(0, 0.52, 0.32);
    const eArmL = box(0.036, 0.38, 0.036, matEquip); eArmL.position.set(0.22, -0.18, 0);
    const eArmR = box(0.036, 0.38, 0.036, matEquip); eArmR.position.set(-0.22, -0.18, 0);
    this.extRoller = cyl(0.052, 0.052, 0.48, matRim, 18); this.extRoller.rotation.z = Math.PI / 2; this.extRoller.position.set(0, -0.37, 0.06);
    this.extLeverGroup.add(eArmL, eArmR, this.extRoller);
    gExt.add(eSeat, eBack, eLeg1, eLeg2, eBase, eTowerL, eTowerR, this.extStackMove, eStackFixed, ePivotHub, this.extLeverGroup);
    this.frameGroups.leg_ext = gExt;

    // Leg Press 45-Deg Sled
    const lp = new THREE.Group();
    const lSeat = box(0.42, 0.08, 0.52, matPad); lSeat.position.set(0, 0.34, -0.34); lSeat.rotation.x = -0.65;
    const lTrack = box(0.10, 0.08, 1.05, matEquip); lTrack.position.set(0, 0.62, 0.14); lTrack.rotation.x = -0.78;
    const lPost = box(0.10, 0.72, 0.10, matEquip); lPost.position.set(0, 0.36, 0.44);
    this.sledPlate = box(0.46, 0.36, 0.06, matRim); this.sledPlate.rotation.x = -0.78;
    lp.add(lSeat, lTrack, lPost, this.sledPlate);
    this.frameGroups.leg_press = lp;

    // Stationary Bike
    const bike = new THREE.Group();
    const bBase = box(0.32, 0.06, 0.96, matEquip); bBase.position.set(0, 0.03, 0.04);
    const bSeat = box(0.18, 0.06, 0.24, matPad); bSeat.position.set(0, 0.72, -0.18);
    const bStem = box(0.06, 0.72, 0.06, matEquip); bStem.position.set(0, 0.36, -0.18);
    const bFront = box(0.07, 0.98, 0.07, matEquip); bFront.position.set(0, 0.52, 0.32); bFront.rotation.x = -0.18;
    const bHandle = cyl(0.02, 0.02, 0.48, matBar, 12); bHandle.rotation.z = Math.PI / 2; bHandle.position.set(0, 1.04, 0.36);
    const bWheel = cyl(0.22, 0.22, 0.07, matPlate, 24); bWheel.rotation.z = Math.PI / 2; bWheel.position.set(0, 0.34, 0.30);
    bike.add(bBase, bSeat, bStem, bFront, bHandle, bWheel);
    for(const side of [-1,1]){
      const hub = new THREE.Group();
      hub.position.copy(bWheel.position);
      rim(hub,side*.037,.17,.009);
      axle(hub,matBar,side*.043,.062,.018);
      bike.add(hub);
    }
    if (pattern==='bike') {
      const crankCenter = new THREE.Vector3(0,.398,.106);
      const spindle = axle(bike,matEquip,0,.042,.24);
      spindle.position.copy(crankCenter);
      const cranks = [-1,1].map(sign=>{
        const hub = crankCenter.clone().setX(sign*.116);
        const crank = cyl(.015,.015,1,matBar);
        const pedal = box(.134,.026,.106,matPlate);
        bike.add(crank,pedal);
        return ankle=>{
          pedal.position.copy(ankle);
          pedal.position.y-=.045;
          pedal.position.z+=.046;
          placeSegment(crank,hub,pedal.position,1);
        };
      });
      this.machineUpdate = (l,r,kl,kr,al,ar)=>{cranks[0](ar);cranks[1](al);};
    }
    this.frameGroups.bike = bike;

    // Rowing Machine
    const rower = new THREE.Group();
    const rRail = box(0.12, 0.08, 1.38, matEquip); rRail.position.set(0, 0.18, -0.05);
    const rWheel = cyl(0.20, 0.20, 0.12, matRim, 22); rWheel.rotation.z = Math.PI / 2; rWheel.position.set(0, 0.38, 0.54);
    rower.add(rRail, rWheel);
    const housing = new THREE.Group();
    housing.position.copy(rWheel.position);
    for (const side of [-1,1]) {
      axle(housing,matEquip,side*.061,.179,.016);
      rim(housing,side*.071,.133,.006,matBar);
      axle(housing,matPlate,side*.074,.073,.022);
      const foot = box(.44,.18,.072);
      foot.position.set(0,.09,side*.55);
      rower.add(foot);
    }
    rower.add(housing);
    if (pattern==='rowing_mach') {
      const seat = box(.29,.061,.235,matPad);
      rower.add(seat);
      for (const x of [-.14,.14]) {
        const plate = box(.13,.052,.255,matEquip);
        plate.position.set(x,.244,.477);
        plate.rotation.x=-.73;
        rower.add(plate);
      }
      this.machineUpdate = (l,r,kl,kr,al,ar,hip)=>{
        seat.position.copy(hip);
        seat.position.y-=.11;
      };
    }
    this.frameGroups.rower = rower;

    // Treadmill
    const tread = new THREE.Group();
    const tDeck = box(0.64, 0.08, 1.34, matPad); tDeck.position.set(0, 0.04, 0);
    const tPostL = box(0.06, 1.04, 0.06, matEquip); tPostL.position.set(0.29, 0.56, 0.52);
    const tPostR = box(0.06, 1.04, 0.06, matEquip); tPostR.position.set(-0.29, 0.56, 0.52);
    const tCons = box(0.64, 0.14, 0.18, matEquip); tCons.position.set(0, 1.08, 0.52);
    tread.add(tDeck, tPostL, tPostR, tCons);
    for (const sign of [-1,1]) {
      const rail = box(.057,.08,1.37);
      rail.position.set(.316*sign,.051,0);
      const grip = box(.046,.053,.39,matPlate);
      grip.position.set(.29*sign,.98,.36);
      tread.add(rail,grip);
    }
    const consolePanel = box(.34,.19,.043,matPlate);
    consolePanel.position.set(0,1.198,.53);
    consolePanel.rotation.x=.38;
    const display = box(.271,.121,.014,matPad);
    display.position.z=-.023;
    const stopButton = box(.072,.025,.028,matRim);
    stopButton.position.set(0,1.09,.427);
    consolePanel.add(display);
    tread.add(consolePanel,stopButton);
    this.frameGroups.treadmill = tread;
    const ropeGeometry = new THREE.BufferGeometry();
    ropeGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*49),3));
    this.skipRope = new THREE.Line(ropeGeometry,new THREE.LineBasicMaterial({color:0xe64d23}));
    this.fork = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x293d43}));
    this.fork.frustumCulled=false;
    this.scene.add(this.fork);
    this.skipRope.frustumCulled=false;
    this.scene.add(this.skipRope);

    // Heavy Boxing Bag
    const hBag = new THREE.Group();
    const bagBody = cyl(0.17, 0.17, 0.96, matPad, 22); bagBody.position.set(0, 1.24, 0.68);
    const bagCap = cyl(0.172, 0.172, 0.06, matRim, 22); bagCap.position.set(0, 1.66, 0.68);
    const bagChain = cyl(0.012, 0.012, 0.45, matBar, 8); bagChain.position.set(0, 1.94, 0.68);
    hBag.add(bagBody, bagCap, bagChain);
    this.frameGroups.heavy_bag = hBag;

    Object.values(this.frameGroups).forEach((g) => {
      g.visible = false;
      this.scene.add(g);
    });

    // Barbell sleeves, bumpers and locking collars
    this.barbellProp = new THREE.Group();
    if (/EZ[- ]Bar/i.test(this.exMeta.name)) {
      for (const sign of [-1,1]) {
        const points = [[0,0],[.078,0],[.17,.031],[.25,-.018],[.35,.015],[.43,0],[.69,0]];
        let last = new THREE.Vector3();
        for(const [x,y] of points.slice(1)){
          const end = new THREE.Vector3(sign*x,y,0);
          const section = cyl(.015,.015,1,matBar);
          placeSegment(section,last,end,1);
          this.barbellProp.add(section);
          last=end;
        }
      }
    } else {
      const shaft = cyl(.017,.017,1.68,matBar);
      shaft.rotation.z = Math.PI/2;
      this.barbellProp.add(shaft);
    }
    for (const sign of [-1,1]) {
      const bar = this.barbellProp;
      axle(bar,matEquip,sign*.53,.043,.037);
      axle(bar,matBar,sign*.675,.027,.27);
      axle(bar,matPlate,sign*.588,.207,.078);
      rim(bar,sign*.588,.206,.01,matPlate);
      for(const face of [.548,.628]) {
        rim(bar,sign*face,.177,.007);
        rim(bar,sign*face,.137,.004,matEquip);
        axle(bar,matEquip,sign*face,.081,.009);
        axle(bar,matBar,sign*face,.055,.016);
      }
      axle(bar,matRim,sign*.654,.046,.032);
      axle(bar,matPlate,sign*.812,.023,.008);
    }
    if (/EZ[- ]Bar/i.test(this.exMeta.name)) this.barbellProp.scale.set(.94,.6,.6);
    this.scene.add(this.barbellProp);

    // Wide Angled Lat Pulldown Bar
    this.latBarProp = new THREE.Group();
    const lMid = cyl(0.015, 0.015, 0.80, matBar, 12); lMid.rotation.z = Math.PI / 2;
    const lTipL = cyl(0.016, 0.016, 0.22, matPad, 12); lTipL.rotation.z = Math.PI / 2 - 0.35; lTipL.position.set(0.50, -0.037, 0);
    const lTipR = cyl(0.016, 0.016, 0.22, matPad, 12); lTipR.rotation.z = Math.PI / 2 + 0.35; lTipR.position.set(-0.50, -0.037, 0);
    this.latBarProp.add(lMid, lTipL, lTipR);
    this.scene.add(this.latBarProp);

    // Straight Chrome Cable Bar (Pushdown, Cable Curl, Straight-Arm PD, Seated Row)
    this.cableBarProp = new THREE.Group();
    const cbMid = cyl(0.016, 0.016, 0.56, matBar, 12); cbMid.rotation.z = Math.PI / 2;
    const cbEndL = cyl(0.022, 0.022, 0.03, matRim, 12); cbEndL.rotation.z = Math.PI / 2; cbEndL.position.x = 0.28;
    const cbEndR = cyl(0.022, 0.022, 0.03, matRim, 12); cbEndR.rotation.z = Math.PI / 2; cbEndR.position.x = -0.28;
    this.cableBarProp.add(cbMid, cbEndL, cbEndR);
    this.scene.add(this.cableBarProp);

    // Left & Right Chrome D-Handles (Cable Fly, Pec Deck, Machine Press, Face Pull)
    const makeDHandle = () => {
      const g = new THREE.Group();
      const grip = cyl(0.015, 0.015, 0.13, matPad, 10); grip.rotation.z = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 18, Math.PI), matBar);
      ring.position.y = 0.01;
      g.add(grip, ring);
      return g;
    };
    this.dHandleL = makeDHandle();
    this.dHandleR = makeDHandle();
    this.scene.add(this.dHandleL, this.dHandleR);

    // Round rubber heads with a recessed metal hub and textured grip.
    const makeDB = () => {
      const g = new THREE.Group();
      axle(g,matBar,0,.015,.23);
      axle(g,matEquip,0,.016,.104);
      for(const side of [-1,1]) {
        axle(g,matBar,side*.065,.023,.018);
        axle(g,matPlate,side*.107,.081,.069);
        rim(g,side*.137,.073,.009,matPlate);
        rim(g,side*.078,.073,.009,matPlate);
        rim(g,side*.143,.057,.004);
        axle(g,matEquip,side*.143,.043,.007);
        axle(g,matBar,side*.149,.022,.008);
        axle(g,matPlate,side*.154,.012,.004);
      }
      return g;
    };
    this.dbL = makeDB();
    this.dbR = makeDB();
    this.dbGoblet = makeDB();
    this.dbGoblet.rotation.z = Math.PI / 2;
    this.scene.add(this.dbL, this.dbR, this.dbGoblet);

    this.kbProp = new THREE.Group();
    const bell = cast(new THREE.Mesh(new THREE.SphereGeometry(.111,36,24),matPad));
    bell.position.y = -.136;
    bell.scale.y = .93;
    const loop = new THREE.CatmullRomCurve3([
      [-.072,-.086],[-.102,-.03],[-.084,.004],[0,.008],[.084,.004],[.102,-.03],[.072,-.086]
    ].map(([x,y])=>new THREE.Vector3(x,y,0)));
    const handle = cast(new THREE.Mesh(new THREE.TubeGeometry(loop,40,.017,14,false),matEquip));
    const sole = cyl(.076,.074,.019,matPlate);
    sole.position.y = -.222;
    const badge = cyl(.044,.044,.011,matRim);
    badge.rotation.x = Math.PI/2;
    badge.position.set(0,-.136,.105);
    this.kbProp.add(bell,handle,sole,badge);
    this.scene.add(this.kbProp);

    // Ab Wheel (Dual Grip Axle + Wheel!)
    this.abWheelProp = new THREE.Group();
    const awWheel = cyl(0.10, 0.10, 0.055, matRim, 22); awWheel.rotation.z = Math.PI / 2;
    const awBar = cyl(0.016, 0.016, 0.34, matBar, 12); awBar.rotation.z = Math.PI / 2;
    this.abWheelProp.add(awWheel, awBar);
    for (const sign of [-1,1]) {
      rim(this.abWheelProp,sign*.021,.094,.014,matPlate);
      axle(this.abWheelProp,matEquip,sign*.033,.059,.011);
      axle(this.abWheelProp,matPad,sign*.111,.021,.112);
    }
    this.scene.add(this.abWheelProp);

    // Dynamic tension cables (3D solid thin cylinders — far more visible than 1px WebGL lines!)
    this.cableMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 12), matCable);
    this.cableMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 12), matCable);
    this.scene.add(this.cableMeshL, this.cableMeshR);
  }

  _updateFrame(phaseU) {
    const isCyclic = cyclic.has(this.pattern);
    let p, dir;
    if (isCyclic) {
      p = ((phaseU % 1) + 1) % 1;
      dir = p < 0.5 ? 'first' : 'second';
    } else {
      const cyc = evalRepCycle3D(phaseU);
      p = cyc.p;
      dir = cyc.dir;
    }

    if (['squat_back','squat_front','goblet_squat','lunge','bulgarian_split','good_morning'].includes(this.pattern)) p = 1-p;
    if (['wall_sit','plank','dead_hang'].includes(this.pattern)) dir='hold';
    const pose = computePose(this.pattern, this.exMeta.volumeColors ? .21 : p, this.exMeta.equipment, this.exMeta.name);

    // Live muscle contraction emissive pulse
    const tension = isCyclic
      ? 0.42 + 0.50 * Math.abs(Math.sin(p * Math.PI * 2))
      : 0.25 + 0.75 * p;
    // Orient Torso from hipCenter -> shoulderCenter
    const torsoUp = new THREE.Vector3().subVectors(pose.shoulderCenter, pose.hipCenter).normalize();
    const torsoRight = new THREE.Vector3().crossVectors(torsoUp, pose.torsoForward);
    if (torsoRight.lengthSq() < 1e-5) torsoRight.set(1, 0, 0);
    else torsoRight.normalize();
    const torsoFwd = new THREE.Vector3().crossVectors(torsoRight, torsoUp).normalize();
    const rotMat = new THREE.Matrix4().makeBasis(torsoRight, torsoUp, torsoFwd);

    this.torsoPivot.position.copy(pose.hipCenter);
    this.torsoPivot.quaternion.setFromRotationMatrix(rotMat);

    const shL = pose.shoulderCenter.clone().addScaledVector(torsoRight, 0.19);
    const shR = pose.shoulderCenter.clone().addScaledVector(torsoRight, -0.19);
    const hpL = pose.hipCenter.clone().addScaledVector(torsoRight, 0.105);
    const hpR = pose.hipCenter.clone().addScaledVector(torsoRight, -0.105);

    // Analytic 2-bone IK for Arms & Legs
    const elL = new THREE.Vector3(), elR = new THREE.Vector3();
    const wrL = new THREE.Vector3(), wrR = new THREE.Vector3();
    solveIK(shL, pose.gripL, L_UARM, L_FARM, pose.elbowPoleL, elL, wrL);
    solveIK(shR, pose.gripR, L_UARM, L_FARM, pose.elbowPoleR, elR, wrR);

    const knL = new THREE.Vector3(), knR = new THREE.Vector3();
    const akL = new THREE.Vector3(), akR = new THREE.Vector3();
    solveIK(hpL, pose.ankleL, L_THIGH, L_SHIN, pose.kneePoleL, knL, akL);
    solveIK(hpR, pose.ankleR, L_THIGH, L_SHIN, pose.kneePoleR, knR, akR);

    this.machineUpdate?.(wrL,wrR,knL,knR,akL,akR,pose.hipCenter,pose);
    if(!this.exMeta.volumeColors) this.fork.visible=!!pose.fork && pose.weightType!=='rope';
    if(pose.fork) {
      const positions=this.fork.geometry.attributes.position;
      [wrL,pose.cableTargetL,wrR].forEach((v,i)=>positions.setXYZ(i,v.x,v.y,v.z));
      positions.needsUpdate=true;
    }
    if(!this.exMeta.volumeColors) this.skipRope.visible = pose.ropeAngle != null;
    if (!this.exMeta.volumeColors && this.skipRope.visible) {
      const pos=this.skipRope.geometry.attributes.position;
      for (let i=0;i<pos.count;i++) {
        const theta=Math.PI*i/(pos.count-1);
        const r=Math.sin(theta)*.965;
        pos.setXYZ(i,wrL.x*Math.cos(theta),wrL.y+r*Math.cos(pose.ropeAngle),wrL.z+r*Math.sin(pose.ropeAngle));
      }
      pos.needsUpdate=true;
    }
    this.torsoPivot.scale.y = pose.shoulderCenter.distanceTo(pose.hipCenter)/.443;
    this.athlete.leftLeg(hpL,knL,akL,torsoFwd);
    this.athlete.rightLeg(hpR,knR,akR,torsoFwd);

    // =====================================================================
    // ARTICULATED HAND & FINGER GRIP ORIENTATION (Overhand / Underhand / Neutral / Flat)
    // =====================================================================
    const fDirL = new THREE.Vector3().subVectors(wrL, elL).normalize();
    const fDirR = new THREE.Vector3().subVectors(wrR, elR).normalize();
    this.handL.position.copy(wrL);
    this.handR.position.copy(wrR);

    const isFloorFlat = ['mountain_climber','pushup','plank'].includes(this.pattern);
    const floorBlend = this.pattern === 'burpee' ? 1-THREE.MathUtils.smoothstep(p,0,.38) : 0;
    const gripMode = isFloorFlat ? 'flat_palm' : this.gripSpec.mode;
    const fingerCurl = gripMode === 'flat_palm' || this.pattern==='burpee' ? .08 : 1;
    this.handL.userData.setCurl(fingerCurl);
    this.handR.userData.setCurl(fingerCurl);

    const orientArticulatedHand = (handObj, fDir, side) => {
      if (isFloorFlat) {
        // Palm flat on floor (-Y), fingers pointing forward (+Z), thumbs inward (-side * X)
        const hY = new THREE.Vector3(0, 0, 1);
        const hZ = new THREE.Vector3(0, -1, 0);
        const hX = new THREE.Vector3().crossVectors(hY, hZ).normalize();
        handObj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hX, hY, hZ));
        return;
      }

      // Align the hand's local X with the handle. A world-space palm hint
      // changes sign when the arm passes through it, flipping the wrist.
      if (this.pattern === 'bicycle_crunch') {
        // Hands stay beside the temples as the shoulders rotate.
        handObj.quaternion.copy(this.torsoPivot.quaternion);
        handObj.rotateY(-side*Math.PI/2);
        return;
      }
      if (this.pattern === 'clean_press') {
        // Rotate with the bar turnover from the pull into the front rack.
        const turnover = THREE.MathUtils.smoothstep(p,.24,.60);
        const press = THREE.MathUtils.smoothstep(p,.68,1);
        handObj.quaternion.setFromAxisAngle(torsoRight,2.96*(1-turnover)-.37*turnover*(1-press));
        return;
      }
      const handle = torsoRight.clone();
      const normal = new THREE.Vector3();
      const along = fDir.clone();
      if (gripMode === 'neutral') {
        if (pose.weightType==='v_bar') {
          // A V-bar's two handles keep a fixed spacing and rotate together.
          along.set(0,1,0);
        }
        normal.copy(torsoRight).multiplyScalar(-side);
        handle.crossVectors(along,normal);
        if (handle.lengthSq()<1e-6) handle.copy(torsoFwd);
        handle.normalize();
        normal.crossVectors(handle,along).normalize();
      } else {
        if (gripMode === 'underhand') handle.negate();
        normal.crossVectors(handle,along);
        if (normal.lengthSq()<1e-6) normal.copy(torsoUp);
        normal.normalize();
        // Transverse bars stay parallel to the shoulder line. Free hands
        // follow the forearm even when the elbows move laterally.
        const rigid = ['barbell','lat_bar','cable_bar','machine_handles'].includes(pose.weightType);
        if (rigid) along.crossVectors(normal,handle).normalize();
        else handle.crossVectors(along,normal).normalize();
      }
      handObj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(handle,along,normal));
      if (floorBlend) {
        const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
        handObj.quaternion.slerp(flat,floorBlend);
      }
    };

    orientArticulatedHand(this.handL, fDirL, 1);
    orientArticulatedHand(this.handR, fDirR, -1);
    this.athlete.leftArm(shL,elL,wrL,torsoFwd,this.handL);
    this.athlete.rightArm(shR,elR,wrR,torsoFwd,this.handR);

    // Orient athletic shoes
    const orientShoe = (shoeObj, hp, kn, ak, kneePole) => {
      shoeObj.position.copy(ak);
      if (this.pattern==='bike') { shoeObj.rotation.set(0,0,0); return; }
      if (NON_FLAT_SHOE_PATTERNS.has(this.pattern) || ak.y > 0.18) {
        const sUp = new THREE.Vector3().subVectors(kn, ak).normalize();
        const ant = new THREE.Vector3().subVectors(kneePole, ak);
        ant.addScaledVector(sUp, -ant.dot(sUp));
        if (ant.lengthSq() < 1e-5) ant.copy(torsoFwd);
        else ant.normalize();
        const sRight = new THREE.Vector3().crossVectors(sUp, ant).normalize();
        const sFwd = new THREE.Vector3().crossVectors(sRight, sUp).normalize();
        shoeObj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sRight, sUp, sFwd));
      } else {
        const sFwd = new THREE.Vector3(kneePole.x - hp.x, 0, kneePole.z - hp.z);
        if (sFwd.lengthSq() < 1e-4) sFwd.set(0, 0, 1);
        else sFwd.normalize();
        shoeObj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sFwd);
      }
    };
    orientShoe(this.shoeL, hpL, knL, akL, pose.kneePoleL);
    orientShoe(this.shoeR, hpR, knR, akR, pose.kneePoleR);

    if (['smith_calf','machine_calf'].includes(this.pattern) || this.pattern==='calf_standing' || this.pattern==='calf_seated') {
      for (const shoe of [this.shoeL,this.shoeR]) shoe.rotation.set(.56*p,0,0);
    }

    if(this.exMeta.volumeColors) return;
    // Toggle Benches, Bench Rack & Machine Frames
    Object.entries(this.benchGroups).forEach(([k, g]) => { g.visible = pose.bench === k; });
    Object.entries(this.frameGroups).forEach(([k, g]) => { g.visible = pose.frame === k; });
    this.benchRack.visible = pose.frame!=='smith' && this.pattern!=='press_situp' && (pose.bench === 'flat' || pose.bench === 'incline' || pose.bench === 'decline') && pose.weightType === 'barbell';

    // Live Machine Kinematics (Weight Stacks, Leg Press Sled, Leg Extension Lever Arm)
    if (pose.frame === 'leg_press' && this.sledPlate && pose.barPos) {
      this.sledPlate.position.copy(pose.barPos);
    }
    if (pose.frame === 'leg_ext' && this.extLeverGroup) {
      const extAng = pose.extAngle !== undefined ? pose.extAngle : 0.6;
      this.extLeverGroup.rotation.x = -extAng;
      if (this.extRoller) this.extRoller.position.z = pose.extIsExt ? 0.065 : -0.065;
      if (this.extStackMove) this.extStackMove.position.y = 0.65 + p * 0.36;
    }
    if (pose.frame === 'cable_high' && this.cHighStack) {
      this.cHighStack.position.y = .73 + p * .42;
      if (this.stackCable) {
        this.cHighStack.position.y = .73 + pose.stackLift;
        placeSegment(this.stackCable,this.cHighStack.position,new THREE.Vector3(0,1.98,-.65),1);
      }
    }
    if (pose.frame === 'cable_low' && this.cLowStack) {
      this.cLowStack.position.y = 0.65 + p * 0.36;
    }

    // Weight & Cable Handle Props locked strictly to grip positions (ZERO empty hands!)
    const barMid = new THREE.Vector3().addVectors(wrL, wrR).multiplyScalar(0.5);
    this.barbellProp.visible = pose.weightType === 'barbell';
    if (this.barbellProp.visible) {
      const hipBar = ['hip_thrust','glute_bridge'].includes(this.pattern);
      this.barbellProp.position.copy(hipBar && pose.barPos ? pose.barPos : barMid);
    }

    this.latBarProp.visible = pose.weightType === 'lat_bar';
    if (this.latBarProp.visible) this.latBarProp.position.copy(barMid);

    this.cableBarProp.visible = pose.weightType === 'cable_bar';
    if (this.cableBarProp.visible) this.cableBarProp.position.copy(barMid);

    const showHandles = pose.weightType === 'handles';
    this.dHandleL.visible = showHandles || pose.weightType === 'handle_left';
    this.dHandleR.visible = showHandles;
    if (this.dHandleL.visible) {
      this.dHandleL.position.copy(wrL); this.dHandleL.quaternion.copy(this.handL.quaternion);
      this.dHandleR.position.copy(wrR); this.dHandleR.quaternion.copy(this.handR.quaternion);
    }

    this.dbL.visible = pose.weightType === 'dumbbells';
    this.dbR.visible = pose.weightType === 'dumbbells' || pose.weightType === 'dumbbell_single';
    if (this.dbL.visible) { this.dbL.position.copy(wrL); this.dbL.quaternion.copy(this.handL.quaternion); }
    if (this.dbR.visible) { this.dbR.position.copy(wrR); this.dbR.quaternion.copy(this.handR.quaternion); }

    this.dbGoblet.visible = pose.weightType === 'dumbbell_goblet';
    if (this.dbGoblet.visible) this.dbGoblet.position.copy(barMid);

    this.kbProp.visible = pose.weightType === 'kettlebell';
    if (this.kbProp.visible) this.kbProp.position.copy(barMid);

    this.abWheelProp.visible = pose.weightType === 'abwheel';
    if (this.abWheelProp.visible && pose.barPos) this.abWheelProp.position.copy(pose.barPos);

    // Dynamic 3D Cylinder Cables (thick, clearly visible!)
    this.cableMeshL.visible = Boolean(pose.cableTargetL);
    if (this.cableMeshL.visible) {
      const anchorL = pose.cableAnchor
        || (pose.frame === 'cable_dual'
          ? new THREE.Vector3(0.86, 1.35, 0)
          : pose.frame === 'cable_high'
            ? new THREE.Vector3(0, 1.98, 0.18)
            : new THREE.Vector3(0, 0.26, 0.66));
      const attachment = ['lat_bar','cable_bar'].includes(pose.weightType) ? barMid
        : pose.weightType==='v_bar' ? pose.cableTargetL.clone().sub(pose.gripL.clone().lerp(pose.gripR,.5)).add(barMid)
        : pose.cableTargetL;
      placeSegment(this.cableMeshL, anchorL, attachment, 1);
    }
    this.cableMeshR.visible = Boolean(pose.cableTargetR);
    if (this.cableMeshR.visible) {
      const anchorR = pose.cableAnchor
        ? new THREE.Vector3(-pose.cableAnchor.x, pose.cableAnchor.y, pose.cableAnchor.z)
        : new THREE.Vector3(-0.86, 1.35, 0);
      placeSegment(this.cableMeshR, anchorR, pose.cableTargetR, 1);
    }

    if (this.controls) {
      this.controls.target.copy(pose.camTarget);
    }

    if (this.onFrameCb) {
      this.onFrameCb({
        phase: phaseU,
        tension,
        dir,
        gripSpec: this.gripSpec,
        muscle: String((this.exMeta && this.exMeta.muscle) || 'MUSCLE').toUpperCase()
      });
    }
  }
}

  // Orthographic keyframes share the exact joint solver with WebGL.
  function diagram(ex,p,angle=0.86) {
    const pattern=window.IRONLOG_ANIMATOR.getPattern(ex);
    if (!pattern) return '';
    const pose=computePose(pattern,p,ex.equipment,ex.name);
    const {hipCenter:h,shoulderCenter:s}=pose;
    const axis=s.clone().sub(h).normalize();
    const across=axis.clone().cross(pose.torsoForward).normalize();
    const V=THREE.Vector3;
    const project=v=>[v.x*Math.cos(angle)+v.z*Math.sin(angle),-v.y];
    const points=[], paths=[];
    const add=(a,b,r,color)=>{
      const [x,y]=project(a), [u,v]=project(b);
      points.push([x,y],[u,v]);
      paths.push(`<path d="M${x} ${y}L${u} ${v}" stroke="${color}" stroke-width="${r}"/>`);
    };
    const bar='#cb441c';
    if (pose.sled) {
      for (let z=-.57;z<.50;z+=.05) add(new V(0,coasterTrackHeight(z)-.05,z),new V(0,coasterTrackHeight(z+.05)-.05,z+.05),.033,'#536482');
      add(new V(0,.05,.58),new V(0,.99,.58),.061,'#536482');
      add(new V(0,.91,.18),new V(0,.91,.50),.09,'#536482');
      add(pose.sled.clone().add(new V(0,0,-.10)),pose.sled.clone().add(new V(0,0,.10)),.075,'#536482');
    }
    if(pose.bench==='flat') add(new V(0,.42,-.58),new V(0,.42,.58),.07,'#536482');
    if(pose.bench==='incline') add(new V(0,.77,-.48),new V(0,.36,.11),.075,'#536482');
    if(pose.bench==='decline') add(new V(0,.27,-.51),new V(0,.57,.41),.075,'#536482');
    if(pose.bench==='seated') add(new V(0,.40,-.20),new V(0,.40,.24),.08,'#536482');
    if(pose.frame==='smith') for(const x of [-.47,.47]) add(new V(x,0,pose.barPos.z),new V(x,1.86,pose.barPos.z),.035,'#536482');
    if (pose.bench==='pulldown_seat') {
      add(new V(0,.44,-.2),new V(0,.44,.23),.07,'#536482');
      add(new V(-.24,.645,.285),new V(.24,.645,.285),.105,'#536482');
    }
    if (overheadCablePulls.has(pattern) && pattern!=='band_pulldown') {
      add(new V(0,.03,-.65),new V(0,2.02,-.65),.072,'#536482');
      add(new V(0,2.02,-.65),new V(0,2.02,.18),.06,'#536482');
      add(new V(0,.20,-.65),new V(0,.70+(pose.stackLift||0),-.65),.13,'#536482');
    }
    if (pose.weightType==='band') {
      add(new V(0,.025,-.59),new V(0,2.02,-.59),.056,'#536482');
      add(new V(0,2.02,-.59),pose.cableAnchor,.058,'#536482');
      add(pose.cableAnchor,pose.gripL,.025,'#2c9d78');
      add(pose.cableAnchor,pose.gripR,.025,'#2c9d78');
    }
    if(['cable_bar','lat_bar'].includes(pose.weightType)) add(pose.gripL,pose.gripR,.035,bar);
    if(pose.bench==='jump_box') add(new V(0,.18,.30),new V(0,.18,.48),.36,'#536482');
    if(pose.bench==='wall') add(new V(0,0,-.16),new V(0,1.5,-.16),.03,'#536482');
    if(pose.cableAnchor && pose.cableTargetL) add(pose.cableAnchor,pose.cableTargetL,.013,bar);
    for (const side of ['L','R']){
      const sign=side==='L'?1:-1;
      if(sign<0) {
        add(h,s,.19,'#164e50');
        const head=s.clone().addScaledVector(axis,.18);
        add(s,head,.065,'#164e50');
        add(head,head,.19,'#b97450');
      }
      const color=sign>0?'#465864':'#247777';
      for(const arm of [true,false]){
        const origin=(arm?s:h).clone().addScaledVector(across,sign*(arm?.19:.105));
        const joint=new V(), end=new V();
        solveIK(origin,pose[(arm?'grip':'ankle')+side],arm?L_UARM:L_THIGH,arm?L_FARM:L_SHIN,
          pose[(arm?'elbowPole':'kneePole')+side],joint,end);
        add(arm?s:h,origin,.08,color);
        add(origin,joint,arm?.066:.09,color);
        add(joint,end,arm?.053:.07,color);
        add(joint,joint,.048,'#b97450');
        if(arm && (pose.fork || pose.weightType==='v_bar')) add(end,pose.cableTargetL,.018,bar);
        if(arm && pattern==='machine_ohp') add(new V(.46*sign,1.26,-.46),end,.045,bar);
        if(arm && (pose.weightType==='dumbbells'||(pose.weightType==='dumbbell_single'&&sign<0)))add(end,end,.13,bar);
      }
    }
    if(pose.weightType==='barbell'&&pose.barPos) {
      const a=pose.barPos.clone(), b=a.clone();
      a.x-=.76;b.x+=.76;add(a,b,.028,bar);add(a,a,.15,bar);add(b,b,.15,bar);
    }
    const xs=points.map(q=>q[0]), ys=points.map(q=>q[1]);
    const left=Math.min(...xs),top=Math.min(...ys);
    const w=Math.max(...xs)-left, height=Math.max(...ys)-top;
    return `<svg viewBox="${left-.2} ${top-.2} ${w+.4} ${height+.4}" stroke-linecap="round" role="img" aria-label="Pose">${paths.join('')}</svg>`;
  }

const stageInstance = new IronLog3DStage();

window.IRONLOG_3D = {
  mount: (el, exMeta, opts) => stageInstance.mount(el, exMeta, opts),
  faceVolume: back => { if(stageInstance.controls) stageInstance.controls.theta=back?Math.PI:0; },
  setCameraPreset: (preset) => stageInstance.setCameraPreset(preset),
  setTheme: (theme) => stageInstance.setTheme(theme),
  setHighlight: enabled => stageInstance.athlete?.setHighlight(enabled),
  togglePause: () => stageInstance.togglePause(),
  setSpeed: (sp) => stageInstance.setSpeed(sp),
  setPhase: (u) => stageInstance.setPhase(u),
  getGripInfo: () => stageInstance.getGripInfo(),
  stop: () => stageInstance.stop(),
  computePose, cyclic, diagram
};

window.dispatchEvent(new Event('ironlog3d:ready'));
})();
