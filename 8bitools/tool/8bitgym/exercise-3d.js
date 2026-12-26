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
  const maxD = l1 + l2 - 0.006;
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
  if (s.includes('upper back') || s.includes('trap')) return 'upper_back';
  if (s.includes('lower back')) return 'lower_back';
  if (s.includes('shoulder')) return 'shoulders';
  if (s.includes('bicep')) return 'biceps';
  if (s.includes('tricep')) return 'triceps';
  if (s.includes('forearm')) return 'forearms';
  if (s.includes('quad')) return 'quads';
  if (s.includes('hamstring')) return 'hamstrings';
  if (s.includes('glute')) return 'glutes';
  if (s.includes('calv')) return 'calves';
  if (s.includes('adductor') || s.includes('abductor')) return 'quads';
  if (s.includes('abdom')) return 'abs';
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
function computePose(pattern, p, equip, exName) {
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
      for(const key of ['hipCenter','shoulderCenter','gripL','gripR','kneePoleL','kneePoleR','ankleL','ankleR']){
        pose[key].y+=y;
        pose[key].z+=z;
      }
      pose.bench='jump_box';
      return pose;
    }
    case 'bench_bb':
    case 'close_bench':
    case 'bench_db': {
      out.bench = 'flat';
      out.hipCenter.set(0, 0.56, 0.22);
      out.shoulderCenter.set(0, 0.56, -0.26);
      out.torsoForward.set(0, 1, 0);
      out.ankleL.set(0.23, 0.04, 0.58);
      out.ankleR.set(-0.23, 0.04, 0.58);
      out.kneePoleL.set(0.24, 0.58, 0.58);
      out.kneePoleR.set(-0.24, 0.58, 0.58);
      const isClose = pattern === 'close_bench' || /hex|squeeze/i.test(exName || '');
      const gx = isClose ? (pattern==='bench_db'?0.085:0.16) : /wide-grip/i.test(exName) ? 0.38 : 0.28;
      const gy = 0.74 + 0.34 * p;
      out.gripL.set(gx, gy, -0.24);
      out.gripR.set(-gx, gy, -0.24);
      out.elbowPoleL.set(isClose ? 0.28 : 0.50, 0.46, isClose ? 0.05 : -0.12);
      out.elbowPoleR.set(isClose ? -0.28 : -0.50, 0.46, isClose ? 0.05 : -0.12);
      out.weightType = pattern === 'bench_db' ? 'dumbbells' : 'barbell';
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
      // Full-body Squat Clean / Thruster into Overhead Press
      const sq = Math.max(0, 1 - p * 2); // 1->0 during first half
      const pr = Math.max(0, (p - 0.4) / 0.6); // 0->1 during second half
      out.ankleL.set(0.17, 0.04, 0.02);
      out.ankleR.set(-0.17, 0.04, 0.02);
      out.hipCenter.set(0, 0.88 - 0.30 * sq, -0.16 * sq);
      out.shoulderCenter.set(0, out.hipCenter.y + 0.47, 0.02);
      out.kneePoleL.set(0.24, 0.48, 0.46);
      out.kneePoleR.set(-0.24, 0.48, 0.46);
      const sy = out.shoulderCenter.y;
      const gy = sy + 0.03 + 0.44 * pr;
      const gz = out.shoulderCenter.z + 0.17 + 0.04 * Math.sin(pr * Math.PI) - 0.10 * pr;
      out.gripL.set(0.28, gy, gz);
      out.gripR.set(-0.28, gy, gz);
      out.elbowPoleL.set(0.42, sy - 0.14, gz + 0.22);
      out.elbowPoleR.set(-0.42, sy - 0.14, gz + 0.22);
      out.weightType = equip === 'Dumbbell' ? 'dumbbells' : equip === 'Kettlebell' ? 'kettlebell' : 'barbell';
      out.barPos = V(0, gy, gz);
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
      const gx = fp ? 0.14 + 0.16 * p : /wide/i.test(exName) ? 0.34 : 0.12;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(0.38, gy - 0.04, gz - 0.22);
      out.elbowPoleR.set(-0.38, gy - 0.04, gz - 0.22);
      out.cableAnchor = fp ? V(0, 1.98, 0.52) : V(0, 0.42, 0.66);
      out.cableTargetL = V(0, gy, gz);
      out.weightType = 'handles';
      break;
    }
    case 'inverted_row': {
      out.frame = 'dip';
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
      const lift = pattern === 'dead_hang' ? 0 : 0.42 * p;
      const width=/wide/i.test(exName) ? 0.405 : /chin/i.test(exName) ? 0.19 : 0.28;
      out.shoulderCenter.set(0, 1.66 + lift, -0.04);
      out.hipCenter.set(0, 1.18 + lift, -0.02);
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
      const gy = 1.54 - 0.42 * p;
      // Pulled down cleanly in front of the face (z = 0.18) to upper chest
      const gz = 0.18;
      const isClose = /close|v-bar|underhand|reverse/i.test(exName || '');
      const gx = isClose ? 0.18 : 0.35;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(gx + 0.08, gy - 0.16, 0.04);
      out.elbowPoleR.set(-gx - 0.08, gy - 0.16, 0.04);
      out.weightType = 'lat_bar';
      out.barPos = V(0, gy, gz);
      out.cableAnchor = V(0, 1.98, 0.18);
      out.cableTargetL = V(0, gy, gz);
      out.camTarget.set(0, 1.05, 0);
      break;
    }
    case 'straight_arm_pd': {
      out.frame = 'cable_high';
      const ang = 0.25 + 1.00 * p;
      const gy = 1.36 - Math.sin(ang) * 0.50;
      const gz = 0.04 + Math.cos(ang) * 0.50;
      out.gripL.set(0.22, gy, gz);
      out.gripR.set(-0.22, gy, gz);
      out.elbowPoleL.set(0.24, gy + 0.12, gz - 0.10);
      out.elbowPoleR.set(-0.24, gy + 0.12, gz - 0.10);
      out.cableAnchor = V(0, 1.98, 0.52);
      out.cableTargetL = V(0, gy, gz);
      out.weightType = 'cable_bar';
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
    case 'shrug': {
      const lift = 0.06 * p;
      out.hipCenter.set(0, 0.88 + lift * 0.2, 0);
      out.shoulderCenter.set(0, 1.36 + lift, 0);
      const isBB = equip === 'Barbell' || equip === 'Smith Machine' || equip === 'Cable';
      const gx = isBB ? 0.25 : 0.28;
      const gz = isBB ? 0.16 : 0.04;
      out.gripL.set(gx, 0.82 + lift, gz);
      out.gripR.set(-gx, 0.82 + lift, gz);
      out.weightType = isBB ? 'barbell' : 'dumbbells';
      out.barPos = V(0, 0.82 + lift, gz);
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
      out.gripL.set(out.shoulderCenter.x + 0.16, out.shoulderCenter.y + 0.14, 0.06);
      out.gripR.set(out.shoulderCenter.x - 0.25, shR_y - 0.55, 0.04);
      out.weightType = 'dumbbell_single';
      break;
    }
    case 'curl_bb':
    case 'curl_db':
    case 'curl_cable': {
      if (pattern === 'curl_cable') out.frame = 'cable_low';
      const ang = 0.35 + 1.72 * p;
      const ey = 1.07;
      const ez = 0.09;
      const gy = ey - Math.cos(ang) * 0.26;
      const gz = ez + Math.sin(ang) * 0.26;
      const gx = pattern === 'curl_db' ? 0.26 : /wide/i.test(exName) ? 0.32 : /close/i.test(exName) ? 0.12 : 0.23;
      out.gripL.set(gx, gy, gz);
      out.gripR.set(-gx, gy, gz);
      out.elbowPoleL.set(gx + 0.01, ey, ez - 0.12);
      out.elbowPoleR.set(-gx - 0.01, ey, ez - 0.12);
      out.weightType = pattern === 'curl_bb' ? 'barbell' : pattern === 'curl_cable' ? 'cable_bar' : 'dumbbells';
      out.barPos = V(0, gy, gz);
      if (pattern === 'curl_cable') out.cableTargetL = V(0, gy, gz);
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
      if (/rope|v-bar/i.test(exName)) {
        const gap=/rope/i.test(exName) ? .065+.14*p : .105;
        out.gripL.x=gap; out.gripR.x=-gap;
        out.weightType='handles';
        out.cableAnchor=V(0,1.98,.34);
        out.cableTargetL=V(0,gy+.14,gz);
        out.fork=true;
        break;
      }
      out.cableAnchor = V(0, 1.98, 0.34);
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
      // Zero-head-clipping overhead extension arc: elbows high & behind head
      const ang = 0.25 + 1.35 * p;
      const ey = 1.62;
      const ez = -0.10;
      const gy = ey - Math.cos(ang) * 0.24;
      const gz = -0.22 + 0.12 * p;
      out.gripL.set(0.10, gy, gz);
      out.gripR.set(-0.10, gy, gz);
      out.elbowPoleL.set(0.24, 1.64, 0.08);
      out.elbowPoleR.set(-0.24, 1.64, 0.08);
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
      const spread = isAdd ? (0.42 - 0.30 * p) : (0.12 + 0.30 * p);
      out.ankleL.set(spread, 0.08, 0.40);
      out.ankleR.set(-spread, 0.08, 0.40);
      out.kneePoleL.set(spread * 1.05, 0.54, 0.40);
      out.kneePoleR.set(-spread * 1.05, 0.54, 0.40);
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
      out.shoulderCenter.set(0, 1.66, 0);
      out.hipCenter.set(0, 1.18, 0);
      const ang = 1.4 * p;
      out.ankleL.set(0.13, 1.18 - Math.cos(ang) * 0.78, Math.sin(ang) * 0.78);
      out.ankleR.set(-0.13, 1.18 - Math.cos(ang) * 0.78, Math.sin(ang) * 0.78);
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

// =========================================================================
// SCULPTED ANATOMICAL GEOMETRIES (LatheGeometry — Style 1 Studio Matte 3D)
// =========================================================================
function createSculptedLathe(profile2D, segs = 18) {
  const pts = profile2D.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  return geo;
}

const GEO_TORSO_SCULPT = (() => {
  const g = createSculptedLathe([
    [0.001, -0.50], [0.112, -0.43], [0.124, -0.18], [0.148, 0.14], [0.172, 0.36], [0.126, 0.47], [0.001, 0.50]
  ], 22);
  g.scale(1.06, 1.0, 0.68);
  return g;
})();

const GEO_UARM_SCULPT = createSculptedLathe([
  [0.001, -0.50], [0.042, -0.45], [0.056, -0.16], [0.062, 0.10], [0.066, 0.34], [0.050, 0.47], [0.001, 0.50]
], 16);

const GEO_FARM_SCULPT = createSculptedLathe([
  [0.001, -0.50], [0.032, -0.46], [0.038, -0.10], [0.049, 0.24], [0.045, 0.45], [0.001, 0.50]
], 16);

const GEO_THIGH_SCULPT = createSculptedLathe([
  [0.001, -0.50], [0.055, -0.45], [0.072, -0.15], [0.089, 0.16], [0.094, 0.38], [0.068, 0.48], [0.001, 0.50]
], 18);

const GEO_SHIN_SCULPT = createSculptedLathe([
  [0.001, -0.50], [0.035, -0.46], [0.043, -0.18], [0.063, 0.18], [0.055, 0.45], [0.001, 0.50]
], 16);

const GEO_HEAD_SCULPT = (() => {
  const g = new THREE.SphereGeometry(0.104, 22, 18);
  g.scale(0.88, 1.06, 0.96);
  return g;
})();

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
  if (/hammer|neutral|v-bar|rope|cross-body|zottman|hex press|squeeze press|meadow/.test(n) || eq === 'trap bar') {
    return { mode: 'neutral', id: 'Neutral (Hammer Grip)', en: 'Neutral (Hammer)' };
  }
  if (/reverse curl|reverse wrist|overhand/.test(n)) {
    return { mode: 'overhand', id: 'Overhand (Pronated)', en: 'Overhand (Pronated)' };
  }
  if (['alternate_curl', 'curl_bb', 'curl_db', 'curl_cable', 'incline_curl', 'preacher_curl', 'conc_curl', 'wrist_curl'].includes(pattern)) {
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

// Orient a unit-length sculpted LatheGeometry from p1 -> p2 with anatomical front alignment
const _sDir = new THREE.Vector3();
const _sX = new THREE.Vector3();
const _sZ = new THREE.Vector3();
const _sMat = new THREE.Matrix4();
function placeSculptedLimb(mesh, p1, p2, frontHint) {
  _sDir.subVectors(p2, p1);
  const len = Math.max(0.05, _sDir.length());
  mesh.position.copy(p1).addScaledVector(_sDir, 0.5);
  mesh.scale.set(1, len, 1);
  _sDir.divideScalar(len);
  if (frontHint) {
    _sX.crossVectors(_sDir, frontHint);
    if (_sX.lengthSq() < 1e-5) _sX.set(1, 0, 0);
    _sX.normalize();
    _sZ.crossVectors(_sX, _sDir).normalize();
    _sMat.makeBasis(_sX, _sDir, _sZ);
    mesh.quaternion.setFromRotationMatrix(_sMat);
  } else {
    mesh.quaternion.setFromUnitVectors(_vUp, _sDir);
  }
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
    this.scene.background = new THREE.Color(isLight ? 0xe8eef5 : 0x0c0c10);
    if (this.podiumMat) this.podiumMat.color.setHex(isLight ? 0xdbe3ee : 0x141418);
    if (this.ringMat) this.ringMat.color.setHex(isLight ? 0x94a3b8 : 0x27272a);
    if (this.matBody) this.matBody.color.setHex(isLight ? 0x94a3b8 : 0xd4d4d8);
    if (this.matLimb) this.matLimb.color.setHex(isLight ? 0x64748b : 0xe4e4e7);
    if (this.matHand) this.matHand.color.setHex(isLight ? 0x475569 : 0xf4f4f5);
    if (this.matPrimary) {
      this.matPrimary.color.setHex(isLight ? 0x2563eb : 0x3b82f6);
      this.matPrimary.emissive.setHex(isLight ? 0x1d4ed8 : 0x2563eb);
    }
    if (this.matSecondary) {
      this.matSecondary.color.setHex(isLight ? 0x3b82f6 : 0x60a5fa);
      this.matSecondary.emissive.setHex(0x1d4ed8);
    }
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
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
    this.onFrameCb = null;
  }

  viewRadius() {
    if (['jump_rope','jumping_jack','burpee','clean_press','ohp_bb','pullup','hanging_leg_raise','dead_hang','box_jump'].includes(this.pattern)) return 3.95;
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
    this.pattern = window.IRONLOG_ANIMATOR?.getPattern(this.exMeta);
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
    this.scene.background = new THREE.Color(isLight ? 0xe8eef5 : 0x0c0c10);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40);
    this.camera.position.copy(getCameraCoords('iso'));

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
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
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

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rim.position.set(-3.2, 2.8, -2.8);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xe2e8f0, 0.38);
    fill.position.set(-2.4, 1.4, 2.4);
    this.scene.add(fill);

    // Sleek Circular Studio Podium (replacing raw GridHelper)
    this.floorGroup = new THREE.Group();
    this.podiumMat = new THREE.MeshStandardMaterial({ color: isLight ? 0xdbe3ee : 0x141418, roughness: 0.92, metalness: 0.04 });
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, 0.04, 48), this.podiumMat);
    podium.position.y = -0.02;
    podium.receiveShadow = true;
    this.floorGroup.add(podium);

    this.ringMat = new THREE.MeshBasicMaterial({ color: isLight ? 0x94a3b8 : 0x27272a, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    [0.72, 1.30, 1.60].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.008, r, 64), this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.002;
      this.floorGroup.add(ring);
    });
    this.scene.add(this.floorGroup);

    this._buildMannequin();
    this._buildEquipment();
    this._applyMuscleHighlights();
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
      this._updateFrame(this.phaseRaw);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _buildMannequin() {
    this.matBody = new THREE.MeshPhysicalMaterial({ color: 0xd4d4d8, roughness: 0.48, metalness: 0.04, clearcoat: 0.12, clearcoatRoughness: 0.5 });
    this.matLimb = new THREE.MeshPhysicalMaterial({ color: 0xe4e4e7, roughness: 0.44, metalness: 0.04, clearcoat: 0.14, clearcoatRoughness: 0.45 });
    this.matHand = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f5, roughness: 0.42, metalness: 0.03, clearcoat: 0.15 });
    this.matKnuckle = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.55 });
    this.matPrimary = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.45, roughness: 0.34, clearcoat: 0.25 });
    this.matSecondary = new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.22, roughness: 0.42 });

    const cast = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
    const sph = (r, mat) => cast(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat));

    this.torsoPivot = new THREE.Group();
    this.scene.add(this.torsoPivot);

    // Sculpted athletic torso (local +Y = hip -> shoulder, +Z = front)
    this.torsoMesh = cast(new THREE.Mesh(GEO_TORSO_SCULPT, this.matBody));
    this.torsoMesh.scale.set(1, L_TORSO + 0.04, 1);
    this.torsoMesh.position.set(0, 0.24, 0);

    // Sculpted anatomical muscle pads (contoured, NOT sharp boxes!)
    const pecGeo = new THREE.SphereGeometry(0.080, 16, 14);
    pecGeo.scale(1.12, 0.80, 0.50);
    this.pecL = cast(new THREE.Mesh(pecGeo, this.matBody)); this.pecL.position.set(0.072, 0.36, 0.086);
    this.pecR = cast(new THREE.Mesh(pecGeo, this.matBody)); this.pecR.position.set(-0.072, 0.36, 0.086);

    const latGeo = new THREE.SphereGeometry(0.075, 16, 14);
    latGeo.scale(0.82, 1.48, 0.52);
    this.latL = cast(new THREE.Mesh(latGeo, this.matBody)); this.latL.position.set(0.095, 0.31, -0.068);
    this.latR = cast(new THREE.Mesh(latGeo, this.matBody)); this.latR.position.set(-0.095, 0.31, -0.068);

    const absGeo = new THREE.SphereGeometry(0.078, 16, 14);
    absGeo.scale(1.02, 1.38, 0.48);
    this.absOverlay = cast(new THREE.Mesh(absGeo, this.matBody)); this.absOverlay.position.set(0, 0.17, 0.076);

    const lumGeo = new THREE.SphereGeometry(0.076, 16, 14);
    lumGeo.scale(1.02, 1.12, 0.52);
    this.lumbarOverlay = cast(new THREE.Mesh(lumGeo, this.matBody)); this.lumbarOverlay.position.set(0, 0.14, -0.072);

    const gluteGeo = new THREE.SphereGeometry(0.082, 16, 14);
    gluteGeo.scale(0.95, 1.05, 0.88);
    this.gluteL = cast(new THREE.Mesh(gluteGeo, this.matBody)); this.gluteL.position.set(0.078, 0.01, -0.062);
    this.gluteR = cast(new THREE.Mesh(gluteGeo, this.matBody)); this.gluteR.position.set(-0.078, 0.01, -0.062);

    this.pelvisMesh = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.10, 8, 14), this.matBody));
    this.pelvisMesh.rotation.z = Math.PI / 2;
    this.pelvisMesh.position.set(0, 0.01, 0);

    this.neckMesh = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.095, 14), this.matLimb));
    this.neckMesh.position.set(0, 0.525, 0);
    this.headMesh = cast(new THREE.Mesh(GEO_HEAD_SCULPT, this.matLimb));
    this.headMesh.position.set(0, 0.645, 0.005);

    this.torsoPivot.add(
      this.torsoMesh, this.pecL, this.pecR, this.latL, this.latR,
      this.absOverlay, this.lumbarOverlay, this.gluteL, this.gluteR,
      this.pelvisMesh, this.neckMesh, this.headMesh
    );

    // =====================================================================
    // ARTICULATED 3D HANDS WITH 5 DISTINCT DIGITS (2-Phalanx Fingers + Opposable Thumb)
    // Local hand coords: +Y = wrist->knuckles, +Z = PALM FACING (curl direction),
    // thumb sits at -side * X (side = +1 Left, side = -1 Right)
    // =====================================================================
    const makeArticulatedHand = (side) => {
      const root = new THREE.Group();
      const inner = new THREE.Group();
      root.add(inner);

      const palm = cast(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.064, 0.024), this.matHand));
      palm.position.set(0, 0.028, 0);
      inner.add(palm);

      // Subtle knuckle bridge for crisp anatomical read
      const knuckleBar = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.052, 6, 10), this.matKnuckle));
      knuckleBar.rotation.z = Math.PI / 2;
      knuckleBar.position.set(0, 0.058, 0.002);
      inner.add(knuckleBar);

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
        const seg1 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(spec.r, spec.len1, 5, 8), this.matHand));
        seg1.position.set(0, spec.len1 * 0.5 + spec.r * 0.4, 0);
        p1Pivot.add(seg1);

        const p2Pivot = new THREE.Group();
        p2Pivot.position.set(0, spec.len1 + spec.r * 0.7, 0);
        const seg2 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(spec.r * 0.9, spec.len2, 5, 8), this.matHand));
        seg2.position.set(0, spec.len2 * 0.5 + spec.r * 0.3, 0);
        p2Pivot.add(seg2);
        p1Pivot.add(p2Pivot);

        inner.add(p1Pivot);
        fingerJoints.push({ p1Pivot, p2Pivot });
      }

      // Opposable 2-segment Thumb on medial side (-side * X)
      const thumbBase = new THREE.Group();
      thumbBase.position.set(-side * 0.036, 0.024, 0.008);
      const tSeg1 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.024, 5, 8), this.matHand));
      tSeg1.position.set(0, 0.016, 0);
      thumbBase.add(tSeg1);

      const thumbTip = new THREE.Group();
      thumbTip.position.set(0, 0.030, 0);
      const tSeg2 = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.020, 5, 8), this.matHand));
      tSeg2.position.set(0, 0.013, 0);
      thumbTip.add(tSeg2);
      thumbBase.add(thumbTip);
      inner.add(thumbBase);

      root.userData = {
        side,
        fingerJoints,
        thumbBase,
        thumbTip,
        setCurl: (curl) => {
          // Shift grip pocket directly onto bar/handle center (0,0,0) when closed grip!
          inner.position.set(0, -0.044 * curl, -0.020 * curl);
          const a1 = curl * 1.42;
          const a2 = curl * 1.28;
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

    const makeShoe = () => {
      const g = new THREE.Group();
      const matUpper = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.65 });
      const matSole = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45 });
      const upper = cast(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.185), matUpper));
      upper.position.set(0, 0.002, 0.044);
      const sole = cast(new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.016, 0.194), matSole));
      sole.position.set(0, -0.029, 0.044);
      g.add(upper, sole);
      return g;
    };
    this.shoeL = makeShoe();
    this.shoeR = makeShoe();
    this.scene.add(this.handL, this.handR, this.shoeL, this.shoeR);

    // Sculpted Shoulder Delts, Joints & Tapered Limbs
    const deltGeo = new THREE.SphereGeometry(0.068, 16, 14);
    deltGeo.scale(1.02, 1.08, 0.92);
    this.shoulderL = cast(new THREE.Mesh(deltGeo, this.matBody));
    this.shoulderR = cast(new THREE.Mesh(deltGeo, this.matBody));
    this.elbowL = sph(0.042, this.matLimb);
    this.elbowR = sph(0.042, this.matLimb);
    this.wristL = sph(0.032, this.matLimb);
    this.wristR = sph(0.032, this.matLimb);
    this.kneeL = sph(0.056, this.matBody);
    this.kneeR = sph(0.056, this.matBody);
    this.ankleL = sph(0.036, this.matLimb);
    this.ankleR = sph(0.036, this.matLimb);

    this.uArmL = cast(new THREE.Mesh(GEO_UARM_SCULPT, this.matLimb));
    this.uArmR = cast(new THREE.Mesh(GEO_UARM_SCULPT, this.matLimb));
    this.fArmL = cast(new THREE.Mesh(GEO_FARM_SCULPT, this.matLimb));
    this.fArmR = cast(new THREE.Mesh(GEO_FARM_SCULPT, this.matLimb));
    this.thighL = cast(new THREE.Mesh(GEO_THIGH_SCULPT, this.matBody));
    this.thighR = cast(new THREE.Mesh(GEO_THIGH_SCULPT, this.matBody));
    this.shinL = cast(new THREE.Mesh(GEO_SHIN_SCULPT, this.matLimb));
    this.shinR = cast(new THREE.Mesh(GEO_SHIN_SCULPT, this.matLimb));

    this.scene.add(
      this.shoulderL, this.shoulderR, this.elbowL, this.elbowR, this.wristL, this.wristR,
      this.kneeL, this.kneeR, this.ankleL, this.ankleR,
      this.uArmL, this.uArmR, this.fArmL, this.fArmR,
      this.thighL, this.thighR, this.shinL, this.shinR
    );
  }

  _buildEquipment() {
    const matEquip = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.32, metalness: 0.72 });
    const matPad = new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.82, metalness: 0.05 });
    const matBar = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.78, roughness: 0.22 });
    const matPlate = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.45, metalness: 0.35 });
    const matRim = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.28, roughness: 0.3 });

    const cast = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
    const box = (w, h, d, m = matEquip) => cast(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
    const cyl = (rt, rb, h, m = matEquip, seg = 18) => cast(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m));

    // Bench variants positioned flush against body surfaces with 0 intersection
    this.benchGroups = {};
    // 1. Flat bench (pad top y = 0.44)
    const flat = new THREE.Group();
    const fp = box(0.32, 0.08, 1.18, matPad); fp.position.set(0, 0.40, 0);
    const fRail = box(0.08, 0.06, 1.06, matEquip); fRail.position.set(0, 0.33, 0);
    const fl1 = box(0.38, 0.34, 0.07, matEquip); fl1.position.set(0, 0.17, 0.42);
    const fl2 = box(0.38, 0.34, 0.07, matEquip); fl2.position.set(0, 0.17, -0.42);
    flat.add(fp, fRail, fl1, fl2);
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
    this.cHighStack = box(0.34, 0.34, 0.15, matRim); this.cHighStack.position.set(0, 0.80, 0.62);
    const cFixed = box(0.34, 0.52, 0.15, matPlate); cFixed.position.set(0, 0.28, 0.62);
    cHigh.add(cPostL, cPostR, cTop, cPulley, cBase, this.cHighStack, cFixed);
    this.frameGroups.cable_high = cHigh;

    // Low Cable Tower + Moving Weight Stack
    const cLow = new THREE.Group();
    const clPostL = box(0.06, 1.82, 0.06, matEquip); clPostL.position.set(0.20, 0.91, 0.72);
    const clPostR = box(0.06, 1.82, 0.06, matEquip); clPostR.position.set(-0.20, 0.91, 0.72);
    const clPulley = cyl(0.06, 0.06, 0.04, matRim, 16); clPulley.rotation.z = Math.PI / 2; clPulley.position.set(0, 0.26, 0.66);
    this.cLowStack = box(0.32, 0.30, 0.14, matRim); this.cLowStack.position.set(0, 0.72, 0.72);
    const clFixed = box(0.32, 0.46, 0.14, matPlate); clFixed.position.set(0, 0.25, 0.72);
    cLow.add(clPostL, clPostR, clPulley, this.cLowStack, clFixed);
    this.frameGroups.cable_low = cLow;

    // Dual Cable Crossover Columns
    const cDual = new THREE.Group();
    [-0.86, 0.86].forEach((x) => {
      const p = box(0.08, 2.02, 0.08, matEquip); p.position.set(x, 1.01, 0.0);
      const b = box(0.28, 0.05, 0.44, matEquip); b.position.set(x, 0.025, 0.0);
      const st = box(0.22, 0.42, 0.14, matPlate); st.position.set(x, 0.35, -0.06);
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
    this.extStackMove = box(0.32, 0.30, 0.14, matRim); this.extStackMove.position.set(0, 0.72, -0.58);
    const eStackFixed = box(0.32, 0.44, 0.14, matPlate); eStackFixed.position.set(0, 0.24, -0.58);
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
    this.frameGroups.bike = bike;

    // Rowing Machine
    const rower = new THREE.Group();
    const rRail = box(0.12, 0.08, 1.38, matEquip); rRail.position.set(0, 0.18, -0.05);
    const rWheel = cyl(0.20, 0.20, 0.12, matRim, 22); rWheel.rotation.z = Math.PI / 2; rWheel.position.set(0, 0.38, 0.54);
    rower.add(rRail, rWheel);
    this.frameGroups.rower = rower;

    // Treadmill
    const tread = new THREE.Group();
    const tDeck = box(0.64, 0.08, 1.34, matPad); tDeck.position.set(0, 0.04, 0);
    const tPostL = box(0.06, 1.04, 0.06, matEquip); tPostL.position.set(0.29, 0.56, 0.52);
    const tPostR = box(0.06, 1.04, 0.06, matEquip); tPostR.position.set(-0.29, 0.56, 0.52);
    const tCons = box(0.64, 0.14, 0.18, matEquip); tCons.position.set(0, 1.08, 0.52);
    tread.add(tDeck, tPostL, tPostR, tCons);
    this.frameGroups.treadmill = tread;
    const ropeGeometry = new THREE.BufferGeometry();
    ropeGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*49),3));
    this.skipRope = new THREE.Line(ropeGeometry,new THREE.LineBasicMaterial({color:0x38bdf8}));
    this.fork = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x7fb4dc}));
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

    // Olympic Barbell (Cobalt Blue bumper trim rings!)
    this.barbellProp = new THREE.Group();
    const bBar = cyl(0.017, 0.017, 1.68, matBar, 14); bBar.rotation.z = Math.PI / 2;
    this.barbellProp.add(bBar);
    [-0.58, 0.58].forEach((x) => {
      const collar = cyl(0.032, 0.032, 0.03, matBar, 14); collar.rotation.z = Math.PI / 2; collar.position.x = x * 0.91;
      const pMain = cyl(0.215, 0.215, 0.048, matPlate, 28); pMain.rotation.z = Math.PI / 2; pMain.position.x = x;
      const pOuter = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.013, 10, 28), matRim);
      pOuter.rotation.y = Math.PI / 2; pOuter.position.x = x + (x > 0 ? 0.025 : -0.025);
      this.barbellProp.add(collar, pMain, pOuter);
    });
    this.scene.add(this.barbellProp);

    // Wide Angled Lat Pulldown Bar
    this.latBarProp = new THREE.Group();
    const lMid = cyl(0.015, 0.015, 0.62, matBar, 12); lMid.rotation.z = Math.PI / 2;
    const lTipL = cyl(0.016, 0.016, 0.22, matPad, 12); lTipL.rotation.z = Math.PI / 2 + 0.35; lTipL.position.set(0.39, -0.035, 0);
    const lTipR = cyl(0.016, 0.016, 0.22, matPad, 12); lTipR.rotation.z = Math.PI / 2 - 0.35; lTipR.position.set(-0.39, -0.035, 0);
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

    // Hex Dumbbells (Cobalt accents)
    const makeDB = () => {
      const g = new THREE.Group();
      const h = cyl(0.016, 0.016, 0.24, matBar, 10); h.rotation.z = Math.PI / 2;
      const p1 = cyl(0.068, 0.068, 0.046, matPlate, 6); p1.rotation.z = Math.PI / 2; p1.position.x = -0.092;
      const r1 = cyl(0.052, 0.052, 0.050, matRim, 6); r1.rotation.z = Math.PI / 2; r1.position.x = -0.092;
      const p2 = p1.clone(); p2.position.x = 0.092;
      const r2 = r1.clone(); r2.position.x = 0.092;
      g.add(h, p1, r1, p2, r2);
      return g;
    };
    this.dbL = makeDB();
    this.dbR = makeDB();
    this.dbGoblet = makeDB();
    this.dbGoblet.rotation.z = Math.PI / 2;
    this.scene.add(this.dbL, this.dbR, this.dbGoblet);

    // Kettlebell (Body + Handle Loop!)
    this.kbProp = new THREE.Group();
    const kbBall = cast(new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), matPlate));
    kbBall.position.y = -0.095;
    const kbRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 10, 20), matRim);
    kbRing.position.y = 0.005;
    this.kbProp.add(kbBall, kbRing);
    this.scene.add(this.kbProp);

    // Ab Wheel (Dual Grip Axle + Wheel!)
    this.abWheelProp = new THREE.Group();
    const awWheel = cyl(0.10, 0.10, 0.055, matRim, 22); awWheel.rotation.z = Math.PI / 2;
    const awBar = cyl(0.016, 0.016, 0.34, matBar, 12); awBar.rotation.z = Math.PI / 2;
    this.abWheelProp.add(awWheel, awBar);
    this.scene.add(this.abWheelProp);

    // Dynamic tension cables (3D solid thin cylinders — far more visible than 1px WebGL lines!)
    this.cableMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 1, 8), matBar);
    this.cableMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 1, 8), matBar);
    this.scene.add(this.cableMeshL, this.cableMeshR);
  }

  _applyMuscleHighlights() {
    const prim = normalizeMuscleKey(this.exMeta.muscle);
    const secs = new Set((this.exMeta.secondary || []).map(normalizeMuscleKey));

    const pickMat = (keys, fallback) => {
      if (keys.some((k) => k === prim)) return this.matPrimary;
      if (keys.some((k) => secs.has(k))) return this.matSecondary;
      return fallback;
    };

    const chestMat = pickMat(['chest'], this.matBody);
    this.pecL.material = chestMat;
    this.pecR.material = chestMat;

    const backMat = pickMat(['lats', 'upper_back'], this.matBody);
    this.latL.material = backMat;
    this.latR.material = backMat;

    this.absOverlay.material = pickMat(['abs'], this.matBody);
    this.lumbarOverlay.material = pickMat(['lower_back'], this.matBody);

    const gluteMat = pickMat(['glutes'], this.matBody);
    this.gluteL.material = gluteMat;
    this.gluteR.material = gluteMat;

    const shMat = pickMat(['shoulders'], this.matBody);
    this.shoulderL.material = shMat;
    this.shoulderR.material = shMat;

    const uArmMat = pickMat(['biceps', 'triceps'], this.matLimb);
    this.uArmL.material = uArmMat;
    this.uArmR.material = uArmMat;

    const fArmMat = pickMat(['forearms'], this.matLimb);
    this.fArmL.material = fArmMat;
    this.fArmR.material = fArmMat;

    const thighMat = pickMat(['quads', 'hamstrings'], this.matBody);
    this.thighL.material = thighMat;
    this.thighR.material = thighMat;

    const shinMat = pickMat(['calves'], this.matLimb);
    this.shinL.material = shinMat;
    this.shinR.material = shinMat;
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
    const pose = computePose(this.pattern, p, this.exMeta.equipment, this.exMeta.name);

    // Live muscle contraction emissive pulse
    const tension = isCyclic
      ? 0.42 + 0.50 * Math.abs(Math.sin(p * Math.PI * 2))
      : 0.25 + 0.75 * p;
    if (this.matPrimary) {
      this.matPrimary.emissiveIntensity = 0.22 + tension * 0.62;
    }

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

    this.fork.visible=!!pose.fork;
    if(pose.fork) {
      const positions=this.fork.geometry.attributes.position;
      [wrL,pose.cableTargetL,wrR].forEach((v,i)=>positions.setXYZ(i,v.x,v.y,v.z));
      positions.needsUpdate=true;
    }
    this.skipRope.visible = pose.ropeAngle != null;
    if (this.skipRope.visible) {
      const pos=this.skipRope.geometry.attributes.position;
      for (let i=0;i<pos.count;i++) {
        const theta=Math.PI*i/(pos.count-1);
        const r=Math.sin(theta)*.965;
        pos.setXYZ(i,wrL.x*Math.cos(theta),wrL.y+r*Math.cos(pose.ropeAngle),wrL.z+r*Math.sin(pose.ropeAngle));
      }
      pos.needsUpdate=true;
    }
    this.shoulderL.position.copy(shL);
    this.shoulderR.position.copy(shR);
    this.elbowL.position.copy(elL);
    this.elbowR.position.copy(elR);
    this.wristL.position.copy(wrL);
    this.wristR.position.copy(wrR);
    this.kneeL.position.copy(knL);
    this.kneeR.position.copy(knR);
    this.ankleL.position.copy(akL);
    this.ankleR.position.copy(akR);

    // Sculpted LatheGeometry limbs locked cleanly between joints
    placeSculptedLimb(this.uArmL, shL, elL, torsoFwd);
    placeSculptedLimb(this.uArmR, shR, elR, torsoFwd);
    placeSculptedLimb(this.fArmL, elL, wrL, torsoFwd);
    placeSculptedLimb(this.fArmR, elR, wrR, torsoFwd);
    placeSculptedLimb(this.thighL, hpL, knL, torsoFwd);
    placeSculptedLimb(this.thighR, hpR, knR, torsoFwd);
    placeSculptedLimb(this.shinL, knL, akL, torsoFwd);
    placeSculptedLimb(this.shinR, knR, akR, torsoFwd);

    // =====================================================================
    // ARTICULATED HAND & FINGER GRIP ORIENTATION (Overhand / Underhand / Neutral / Flat)
    // =====================================================================
    const fDirL = new THREE.Vector3().subVectors(wrL, elL).normalize();
    const fDirR = new THREE.Vector3().subVectors(wrR, elR).normalize();
    this.handL.position.copy(wrL);
    this.handR.position.copy(wrR);

    const isFloorFlat = (this.pattern === 'mountain_climber' || this.pattern === 'pushup' || this.pattern === 'plank' || (this.pattern === 'burpee' && wrL.y < 0.12));
    const gripMode = isFloorFlat ? 'flat_palm' : this.gripSpec.mode;
    const fingerCurl = gripMode === 'flat_palm' ? 0.08 : 1.0;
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

      // Determine desired palm normal (local +Z, direction fingers curl toward) per anatomical grip!
      let palmHint = new THREE.Vector3();
      if (gripMode === 'neutral') {
        // Palms face INWARD toward body centerline (-side * torsoRight)
        palmHint.copy(torsoRight).multiplyScalar(-side);
      } else if (gripMode === 'underhand') {
        // Supinated: palms face UP/TOWARD torsoFront (thumbs point outward!)
        if (this.pattern === 'pullup' || this.pattern === 'pulldown' || this.pattern === 'dead_hang') {
          palmHint.copy(torsoFwd).negate(); // overhead chin-up: palms face face/back (-Z)
        } else if (this.pattern === 'bench_bb' || this.pattern === 'incline_bb' || this.pattern === 'decline_bb') {
          palmHint.copy(torsoUp); // reverse-grip bench: palms face toward head
        } else {
          // Curls / Yates Row / Underhand: palms face UP (+Y) + slightly toward torsoFront
          palmHint.copy(torsoUp).multiplyScalar(0.75).addScaledVector(torsoFwd, 0.65).normalize();
        }
      } else {
        // Overhand (Pronated): palms face DOWN/AWAY (thumbs point inward!)
        if (this.pattern === 'bench_bb' || this.pattern === 'close_bench' || this.pattern === 'bench_db' || this.pattern === 'incline_bb' || this.pattern === 'incline_db' || this.pattern === 'decline_bb' || this.pattern === 'floor_press' || this.pattern === 'skullcrusher') {
          palmHint.copy(torsoUp).negate(); // supine pressing: fingers curl toward feet (-torsoUp), thumbs inward!
        } else if (this.pattern === 'pullup' || this.pattern === 'pulldown' || this.pattern === 'dead_hang' || this.pattern === 'ohp_bb' || this.pattern === 'ohp_seated' || this.pattern === 'clean_press' || this.pattern === 'hanging_leg_raise') {
          palmHint.copy(torsoFwd); // overhead overhand: palms face forward (+Z), thumbs inward!
        } else {
          // Deadlift / Row / Pushdown / Shrug / Squat: palms face toward body/down (-torsoFwd)
          palmHint.copy(torsoFwd).negate().addScaledVector(torsoUp, -0.35).normalize();
        }
      }

      // Project palmHint perpendicular to forearm direction fDir (local +Y)
      const hZ = palmHint.clone().addScaledVector(fDir, -palmHint.dot(fDir));
      if (hZ.lengthSq() < 1e-4) {
        hZ.copy(torsoFwd).addScaledVector(fDir, -torsoFwd.dot(fDir));
        if (hZ.lengthSq() < 1e-4) hZ.set(0, 0, 1);
      }
      hZ.normalize();
      const hX = new THREE.Vector3().crossVectors(fDir, hZ).normalize();
      handObj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hX, fDir, hZ));
    };

    orientArticulatedHand(this.handL, fDirL, 1);
    orientArticulatedHand(this.handR, fDirR, -1);

    // Orient athletic shoes
    const orientShoe = (shoeObj, hp, kn, ak, kneePole) => {
      shoeObj.position.copy(ak);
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

    // Toggle Benches, Bench Rack & Machine Frames
    Object.entries(this.benchGroups).forEach(([k, g]) => { g.visible = pose.bench === k; });
    Object.entries(this.frameGroups).forEach(([k, g]) => { g.visible = pose.frame === k; });
    this.benchRack.visible = (pose.bench === 'flat' || pose.bench === 'incline' || pose.bench === 'decline') && pose.weightType === 'barbell';

    // Live Machine Kinematics (Weight Stacks, Leg Press Sled, Leg Extension Lever Arm)
    if (pose.frame === 'leg_press' && this.sledPlate && pose.barPos) {
      this.sledPlate.position.copy(pose.barPos);
    }
    if (pose.frame === 'leg_ext' && this.extLeverGroup) {
      const extAng = pose.extAngle !== undefined ? pose.extAngle : 0.6;
      this.extLeverGroup.rotation.x = -extAng;
      if (this.extRoller) this.extRoller.position.z = pose.extIsExt ? 0.065 : -0.065;
      if (this.extStackMove) this.extStackMove.position.y = 0.64 + p * 0.36;
    }
    if (pose.frame === 'cable_high' && this.cHighStack) {
      this.cHighStack.position.y = 0.72 + p * 0.42;
    }
    if (pose.frame === 'cable_low' && this.cLowStack) {
      this.cLowStack.position.y = 0.62 + p * 0.36;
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
      placeSculptedLimb(this.cableMeshL, anchorL, pose.cableTargetL);
    }
    this.cableMeshR.visible = Boolean(pose.cableTargetR);
    if (this.cableMeshR.visible) {
      const anchorR = pose.cableAnchor
        ? new THREE.Vector3(-pose.cableAnchor.x, pose.cableAnchor.y, pose.cableAnchor.z)
        : new THREE.Vector3(-0.86, 1.35, 0);
      placeSculptedLimb(this.cableMeshR, anchorR, pose.cableTargetR);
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
    const bar='#e3a549';
    if(pose.bench==='flat') add(new V(0,.42,-.58),new V(0,.42,.58),.07,'#536482');
    if(pose.bench==='jump_box') add(new V(0,.18,.30),new V(0,.18,.48),.36,'#536482');
    if(pose.bench==='wall') add(new V(0,0,-.16),new V(0,1.5,-.16),.03,'#536482');
    if(pose.cableAnchor && pose.cableTargetL) add(pose.cableAnchor,pose.cableTargetL,.013,bar);
    for (const side of ['L','R']){
      const sign=side==='L'?1:-1;
      if(sign<0) {
        add(h,s,.19,'#7496c0');
        const head=s.clone().addScaledVector(axis,.18);
        add(s,head,.065,'#7496c0');
        add(head,head,.19,'#aec8e6');
      }
      const color=sign>0?'#507db1':'#65deee';
      for(const arm of [true,false]){
        const origin=(arm?s:h).clone().addScaledVector(across,sign*(arm?.19:.105));
        const joint=new V(), end=new V();
        solveIK(origin,pose[(arm?'grip':'ankle')+side],arm?L_UARM:L_THIGH,arm?L_FARM:L_SHIN,
          pose[(arm?'elbowPole':'kneePole')+side],joint,end);
        add(arm?s:h,origin,.08,color);
        add(origin,joint,arm?.066:.09,color);
        add(joint,end,arm?.053:.07,color);
        add(joint,joint,.048,'#e3f4ff');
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
  setCameraPreset: (preset) => stageInstance.setCameraPreset(preset),
  setTheme: (theme) => stageInstance.setTheme(theme),
  togglePause: () => stageInstance.togglePause(),
  setSpeed: (sp) => stageInstance.setSpeed(sp),
  setPhase: (u) => stageInstance.setPhase(u),
  getGripInfo: () => stageInstance.getGripInfo(),
  stop: () => stageInstance.stop(),
  computePose, cyclic, diagram
};

window.dispatchEvent(new Event('ironlog3d:ready'));
})();
