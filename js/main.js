import * as THREE from 'three';
import { intro, rewards } from '../data/rewards.js';
const $ = id => document.getElementById(id);
$('intro').textContent = intro;
const KEY = 'saturn-expedition';
let found = [];
try { found = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0b22);
const camera = new THREE.PerspectiveCamera(65, 1, .1, 6000);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xb9a7e8, 0x1a1030, 1));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(1,.6,.5); scene.add(sun);

const pts = new Float32Array(9000).map(() => (Math.random()-.5)*4000);
const sky = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts,3)),
  new THREE.PointsMaterial({ color:0xf6f0e2, size:2 }));
scene.add(sky);

function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const mat = (color, extra={}) => new THREE.MeshStandardMaterial({ color, roughness:.7, ...extra });
function ball(parent, r, material, x=0, y=0, z=0, sx=1, sy=1, sz=1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), material);
  m.position.set(x,y,z); m.scale.set(sx,sy,sz); parent.add(m); return m;
}
const earthMap = paint(512,256,g => {
  g.fillStyle = '#245b9c'; g.fillRect(0,0,512,256);
  for (let i=0;i<260;i++) { g.fillStyle = i<190 ? '#5f9a63' : '#ffffff55';
    g.beginPath(); g.ellipse((i%9)*60+Math.random()*50, 40+Math.random()*180, 4+Math.random()*18, 3+Math.random()*9, Math.random(), 0, 7); g.fill(); }
});
const earth = ball(scene, 45, mat(0xffffff,{map:earthMap}), 0,-60,0);

const saturn = new THREE.Group(); saturn.position.set(0,-40,-900); saturn.rotation.set(.35,0,.2); scene.add(saturn);
const bands = paint(4,256,g => { const c=['#e8d2a6','#c9a877','#f1e3c2','#b8936a','#dcc08e'];
  for (let y=0;y<256;y+=6) { g.fillStyle=c[(y*7)%5]; g.fillRect(0,y,4,7); } });
ball(saturn, 120, mat(0xffffff,{map:bands}), 0,0,0, 1,.9,1);
const ringGeo = new THREE.RingGeometry(150, 270, 128, 1);
const p = ringGeo.attributes.position, uv = ringGeo.attributes.uv, v = new THREE.Vector3();
for (let i=0;i<p.count;i++) { v.fromBufferAttribute(p,i); uv.setXY(i, (v.length()-150)/120, .5); }
const ringMap = paint(256,4,g => { for (let x=0;x<256;x+=3) { g.fillStyle = x>150&&x<170 ? '#0000' : `rgba(225,200,160,${.25+Math.random()*.65})`; g.fillRect(x,0,3,4); } });
const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map:ringMap, transparent:true, side:THREE.DoubleSide }));
ring.rotation.x = -Math.PI/2; saturn.add(ring);

// Little Cappyy (faces -z)
const ship = new THREE.Group(); ship.rotation.order = 'YXZ'; scene.add(ship);
const hull = new THREE.Group(); ship.add(hull);
const cream = mat(0xf0dcb8), caramel = mat(0xb47b4c), dark = mat(0x2b1d18), lav = mat(0xb9a7e8,{emissive:0x55448a});
ball(hull,1.5,caramel, 0,0,0, 1,.85,1.4);
ball(hull,.95,caramel, 0,.45,-1.9, 1,.95,1);
ball(hull,.55,cream, 0,.2,-2.65, 1.1,.8,.8);
ball(hull,.14,dark, 0,.38,-3.07, 1.6,.8,.6);
for (const s of [-1,1]) {
  ball(hull,.27,caramel, s*.65,1.32,-1.75);
  ball(hull,.11,dark, s*.5,.72,-2.68);
  ball(hull,.5,lav, s*1.6,-.25,.5, 1.4,.3,1.6);
  ball(hull,.38,mat(0xffc56b,{emissive:0xff9d3c}), s*.65,-.1,2.05);
}
ball(hull,.85,mat(0xaee3ff,{transparent:true,opacity:.35}), 0,1.05,0);
const pilot = new THREE.Group(); pilot.position.set(.55,.75,-.5); ship.add(pilot);
ball(pilot,.22,caramel); ball(pilot,.16,caramel, 0,.25,-.05); ball(pilot,.08,cream, 0,.22,-.2);
for (const s of [-1,1]) { ball(pilot,.04,caramel, s*.11,.4,0); ball(pilot,.02,dark, s*.07,.3,-.19); }

const spots = [[14,3,-60],[-38,-8,-140],[45,20,-220],[-20,35,-310],[60,-25,-390],[-70,5,-470],[25,45,-560],[-10,-30,-650]];
const starGeo = new THREE.OctahedronGeometry(1.6), starMat = mat(0xffe6a3,{emissive:0xd9a840});
const stars = rewards.space.map((r,i) => {
  const m = new THREE.Mesh(starGeo, starMat); m.position.set(...spots[i % spots.length]);
  m.visible = !found.includes(r.id); m.userData = r; scene.add(m); return m;
});
let bursts = [];
function burst(pos) {
  const n = 60, dir = Array.from({length:n}, () => new THREE.Vector3().randomDirection().multiplyScalar(4+Math.random()*9));
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n*3),3));
  const pt = new THREE.Points(g, new THREE.PointsMaterial({color:0xffe6a3,size:.6,transparent:true}));
  pt.position.copy(pos); scene.add(pt); bursts.push({pt,dir,t:0});
}

let audio, engine, muted = false;
function tone(freq, len, vol=.12, type='sine') {
  if (!audio) return null;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = vol; o.connect(g).connect(audio.destination); o.start();
  if (len) { g.gain.exponentialRampToValueAtTime(.001, audio.currentTime+len); o.stop(audio.currentTime+len); }
  return g;
}

let mode = 'intro', paused = false, cockpit = false, autopilot = false, speed = 0, lift = 0, yawLook = 0, pitchLook = 0, joy = {x:0,y:0}, keys = {};
const count = () => $('info').textContent = `Stars ${found.length}/${stars.length}. Saturn ${Math.max(0, Math.round(ship.position.distanceTo(saturn.position)-120))} km`;
function show(title, message, list=[]) {
  paused = true; joy = {x:0,y:0}; lift = 0; $('knob').style.transform = '';
  $('mt').textContent = title; $('mm').textContent = message;
  $('list').replaceChildren(...list.map(r => { const b = document.createElement('button'); b.textContent = r.id;
    b.onclick = () => show(r.title, r.message); return b; }));
  $('modal').hidden = false;
}
$('close').onclick = () => { $('modal').hidden = true; paused = false; };
$('arch').onclick = () => show('Discovery Archive', `${found.length} of ${stars.length} space stars collected`, rewards.space.filter(r => found.includes(r.id)));
$('cam').onclick = () => { cockpit = !cockpit; hull.visible = !cockpit; $('frame').hidden = !cockpit; yawLook = pitchLook = 0; };
$('auto').onclick = () => { autopilot = !autopilot; $('auto').textContent = autopilot ? 'Take control' : 'To Saturn'; };
$('mute').onclick = () => { muted = !muted; muted ? audio?.suspend() : audio?.resume(); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; };
$('go').onclick = () => {
  try { audio = new AudioContext(); engine = tone(55, 0, .02, 'sawtooth'); } catch {}
  $('start').hidden = true; let n = 3;
  const tick = () => { $('count').textContent = n || ''; if (n) { tone(440,.3); n--; setTimeout(tick,900); } else { mode = 'flight'; $('hud').hidden = false; } };
  tick();
};

const joyEl = $('joy');
function moveJoy(e) {
  const r = joyEl.getBoundingClientRect();
  let x = (e.clientX-r.left-62)/50, y = (e.clientY-r.top-62)/50, l = Math.max(1, Math.hypot(x,y));
  joy = {x:x/l, y:y/l}; $('knob').style.transform = `translate(${joy.x*40}px,${joy.y*40}px)`;
}
joyEl.onpointerdown = e => { joyEl.setPointerCapture(e.pointerId); moveJoy(e); };
joyEl.onpointermove = e => { if (joyEl.hasPointerCapture(e.pointerId)) moveJoy(e); };
joyEl.onpointerup = joyEl.onpointercancel = () => { joy = {x:0,y:0}; $('knob').style.transform = ''; };
for (const [id,d] of [['up',1],['down',-1]]) {
  const b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); lift = d; };
  b.onpointerup = b.onpointercancel = () => lift = 0;
}
let drag = null;
const cv = renderer.domElement;
cv.onpointerdown = e => { drag = {id:e.pointerId,x:e.clientX,y:e.clientY}; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (drag?.id !== e.pointerId) return;
  yawLook -= (e.clientX-drag.x)*.006; pitchLook = THREE.MathUtils.clamp(pitchLook+(e.clientY-drag.y)*.004, -1, 1);
  drag.x = e.clientX; drag.y = e.clientY; };
cv.onpointerup = cv.onpointercancel = () => drag = null;
let zoom = 12;
addEventListener('wheel', e => zoom = THREE.MathUtils.clamp(zoom+e.deltaY*.01, 7, 30));
addEventListener('keydown', e => keys[e.code] = true);
addEventListener('keyup', e => keys[e.code] = false);

const clock = new THREE.Clock(), offset = new THREE.Vector3(), aim = new THREE.Object3D(), goal = new THREE.Vector3(0,-10,-590);
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  earth.rotation.y += dt*.04;
  pilot.position.y = .75 + Math.sin(t*3)*.04;
  stars.forEach(s => { s.rotation.y += dt*1.5; });
  if (mode === 'intro') { camera.position.set(Math.sin(t*.1)*20, 18, 120); camera.lookAt(0,-15,0); }
  else if (!paused) {
    const turn = joy.x + (keys.KeyD?1:0) - (keys.KeyA?1:0);
    const gas = -joy.y + (keys.KeyW?1:0) - (keys.KeyS?1:0);
    const rise = lift + (keys.Space?1:0) - (keys.ShiftLeft?1:0);
    if (autopilot) {
      aim.position.copy(ship.position); aim.lookAt(goal);
      // Object3D.lookAt points +z at the goal; the ship's nose is -z
      aim.rotateY(Math.PI); ship.quaternion.slerp(aim.quaternion, dt*2);
      speed = THREE.MathUtils.lerp(speed, Math.min(55, ship.position.distanceTo(goal)), dt);
      if (ship.position.distanceTo(goal) < 8) { $('auto').click(); show('Saturn orbit', 'You have arrived. The atmosphere dive opens in a later mission update.'); }
    } else {
      ship.rotation.y -= turn*dt*1.4;
      ship.rotation.x = THREE.MathUtils.lerp(ship.rotation.x, rise*.3, dt*3);
      ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -turn*.35, dt*3);
      speed = THREE.MathUtils.lerp(speed, gas*40, dt*1.5);
      ship.position.y += rise*dt*15;
    }
    ship.translateZ(-speed*dt);
    offset.copy(ship.position).sub(saturn.position);
    if (offset.length() < 165) ship.position.copy(saturn.position).add(offset.setLength(165));
    if (engine) engine.gain.value = .012 + Math.abs(speed)*.0006;
    for (const s of stars) if (s.visible && s.position.distanceTo(ship.position) < 4) {
      s.visible = false; const r = s.userData;
      if (!found.includes(r.id)) found.push(r.id);
      try { localStorage.setItem(KEY, JSON.stringify(found)); } catch {}
      burst(s.position); tone(880,.8); tone(1320,1.2,.08); show(r.title, r.message);
    }
    count();
  }
  if (mode === 'flight') {
    const a = ship.rotation.y + yawLook;
    if (cockpit) {
      camera.position.set(0,1.25,.6).applyQuaternion(ship.quaternion).add(ship.position);
      camera.rotation.set(ship.rotation.x - pitchLook*.7, a, 0, 'YXZ');
    } else {
      const el = .3 + pitchLook*.8;
      offset.set(Math.sin(a)*Math.cos(el), Math.sin(el), Math.cos(a)*Math.cos(el)).multiplyScalar(zoom).add(ship.position);
      camera.position.lerp(offset, 1-Math.exp(-dt*8)); camera.lookAt(ship.position);
    }
  }
  bursts = bursts.filter(b => {
    b.t += dt; const a = b.pt.geometry.attributes.position;
    b.dir.forEach((d,i) => a.setXYZ(i, d.x*b.t, d.y*b.t, d.z*b.t)); a.needsUpdate = true;
    b.pt.material.opacity = 1 - b.t/1.5;
    if (b.t < 1.5) return true;
    scene.remove(b.pt); b.pt.geometry.dispose(); b.pt.material.dispose(); return false;
  });
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
});
