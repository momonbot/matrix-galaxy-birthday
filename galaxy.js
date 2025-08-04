// galaxy.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ——————————————————————————————————
// Renderer & Scene Setup
// ——————————————————————————————————

function createAmbientStars({
  shape   = 'sphere',
  count   = 5000,
  radius  = 50,
  depth   = 5,
  color   = '#ffffff',
  size    = 0.1,
  opacity = 0.8
} = {}) {
  const pos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;

    if (shape === 'heart') {
      // 2D heart curve in the X/Y plane, z jittered
      const t = Math.random() * Math.PI * 2;
      x = 16 * Math.sin(t)**3;
      y = 13 * Math.cos(t)
          - 5 * Math.cos(2*t)
          - 2 * Math.cos(3*t)
          -     Math.cos(4*t);
      // normalize to radius
      const s = radius / 17; 
      x *= s;  
      y *= s;
      z = (Math.random() - 0.5) * depth;

    } else if (shape === 'star') {
      // simple 5-point star in X/Y, z jittered
      // parametric angle + alternating radius
      const spikes = 5;
      const outer = radius;
      const inner = radius * 0.5;
      const ang = Math.random() * Math.PI * 2;
      const spikeIndex = Math.floor(ang / (2*Math.PI/spikes));
      const local = (ang % (2*Math.PI/spikes)) / (2*Math.PI/spikes);
      const r = (local < 0.5 ? outer : inner);
      x = Math.cos(ang) * r;
      y = Math.sin(ang) * r;
      z = (Math.random() - 0.5) * depth;

    } else {
      // default: uniform sphere
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      x = radius * Math.sin(phi) * Math.cos(theta);
      y = radius * Math.sin(phi) * Math.sin(theta);
      z = radius * Math.cos(phi);
    }

    const i3 = i * 3;
    pos[i3]     = x;
    pos[i3 + 1] = y;
    pos[i3 + 2] = z;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const mat = new THREE.PointsMaterial({
    color,
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity
  });

  return new THREE.Points(geo, mat);
}


const canvas   = document.getElementById('galaxyCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// Prevent page scroll from hijacking our wheel events
renderer.domElement.style.touchAction = 'none';
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
}, { passive: false });

const scene = new THREE.Scene();
scene.background = new THREE.Color('#161A1D');

// ——————————————————————————————————
// Ambient “Background” Stars
// ——————————————————————————————————
const ambientStars = createAmbientStars({
  shape: 'sphere', // heart, star, sphere
  count:   10000,
  radius:  100,
  color:   '#ffffff',
  size:    0.4,
  opacity: 0.6
});
scene.add(ambientStars);
const heartStars = createAmbientStars({
  shape: 'heart', // heart, star, sphere
  count:   18000,
  radius:  10,
  color:   '#ffffff',
  size:    0.3,
  opacity: 0.6
});
scene.add(heartStars);

// ——————————————————————————————————
// Camera & OrbitControls Setup
// ——————————————————————————————————
const camera   = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);

// tuning
controls.enableDamping  = true;
controls.dampingFactor  = 0.05;
controls.rotateSpeed    = 1.2;
controls.zoomSpeed      = 1.2;
controls.minDistance    = 1;
controls.maxDistance    = 1000;

// start fully disabled until scripted zoom ends
controls.enabled        = false;
controls.enableRotate   = false;
controls.enableZoom     = false;

// ——————————————————————————————————
// Scripted Zoom Parameters
// ——————————————————————————————————
const camStartPos = new THREE.Vector3(0, 4, 20);
const camEndPos   = new THREE.Vector3(30, 15, 50);
const camDelay    = 3;  // seconds before starting zoom
const camDur      = 5;  // seconds to complete zoom

function easeInOutQuad(t) {
  return t < 0.5
    ? 2 * t * t
    : -1 + (4 - 2 * t) * t;
}

// initialize camera at start
camera.position.copy(camStartPos);
camera.lookAt(controls.target);

// schedule re-enable of OrbitControls once zoom complete
setTimeout(() => {
  controls.enabled      = true;
  controls.enableRotate = true;
  controls.enableZoom   = true;
  console.log(`[Galaxy] OrbitControls enabled at ${(camDelay + camDur)}s`);
}, (camDelay + camDur) * 1000);

// ——————————————————————————————————
// Galaxy Point-Cloud Data
// ——————————————————————————————————
const gu    = { time: { value: 0 } };
const sizes = [], shift = [], pts = [];

function pushShift() {
  shift.push(
    Math.random() * Math.PI,
    Math.random() * 2 * Math.PI,
    (Math.random() * 0.9 + 0.1) * Math.PI * 0.1,
    Math.random() * 0.9 + 0.1
  );
}

// spherical core (~50k points)
for (let i = 0; i < 50000; i++) {
  sizes.push(Math.random() * 1.5 + 0.5);
  pushShift();
  pts.push(
    new THREE.Vector3()
      .randomDirection()
      .multiplyScalar(Math.random() * 0.5 + 9.5)
  );
}

// disc/ring (~100k points)
const innerR = 10, outerR = 40;
for (let i = 0; i < 100000; i++) {
  const rand   = Math.pow(Math.random(), 1.5);
  const radius = Math.sqrt(outerR * outerR * rand + (1 - rand) * innerR * innerR);
  sizes.push(Math.random() * 1.5 + 0.5);
  pushShift();
  pts.push(
    new THREE.Vector3().setFromCylindricalCoords(
      radius,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 2
    )
  );
}

// ——————————————————————————————————
// Scatter Image Sprites
// ——————————————————————————————————
const imageURLs = [
  'images/1.jpg','images/2.jpg','images/3.jpg',
  'images/4.jpg','images/5.jpg','images/6.jpg'
];
const spriteGroup     = new THREE.Group();
const texLoader       = new THREE.TextureLoader();
const spritesPerImage = 50;
const validPts        = pts.filter(p => p.length() > 15);
scene.add(spriteGroup);

imageURLs.forEach(url => {
  texLoader.load(url, texture => {
    const mat = new THREE.SpriteMaterial({
      map:         texture,
      transparent: true,
      depthTest:   false,
      blending:    THREE.AdditiveBlending
    });
    for (let i = 0; i < spritesPerImage; i++) {
      const pos    = validPts[Math.floor(Math.random() * validPts.length)];
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(pos);
      const s = Math.random() * 1 + 0.5;
      sprite.scale.set(s, s, 1);
      spriteGroup.add(sprite);
    }
  });
});

// ——————————————————————————————————
// Shader-Driven Points
// ——————————————————————————————————
const geometry = new THREE.BufferGeometry().setFromPoints(pts);
geometry.setAttribute('sizes', new THREE.Float32BufferAttribute(sizes, 1));
geometry.setAttribute('shift', new THREE.Float32BufferAttribute(shift, 4));

const material = new THREE.PointsMaterial({
  size:        0.125,
  transparent: true,
  depthTest:   false,
  blending:    THREE.AdditiveBlending,
  onBeforeCompile: shader => {
    shader.uniforms.time = gu.time;
    shader.vertexShader = `
      uniform float time;
      attribute float sizes;
      attribute vec4 shift;
      varying vec3 vColor;
    ` + shader.vertexShader
      .replace(`gl_PointSize = size;`, `gl_PointSize = size * sizes;`)
      .replace(
        `#include <color_vertex>`,
        `#include <color_vertex>
         float d = length(abs(position) / vec3(40.,10.,40.));
         d = clamp(d, 0., 1.);
         vColor = mix(vec3(227,155,0), vec3(100,50,255), d) / 255.;`
      )
      .replace(
        `#include <begin_vertex>`,
        `#include <begin_vertex>
         float t = time;
         float moveT = mod(shift.x + shift.z*t, PI2);
         float moveS = mod(shift.y + shift.z*t, PI2);
         transformed += vec3(
           cos(moveS)*sin(moveT),
           cos(moveT),
           sin(moveS)*sin(moveT)
         ) * shift.w;`
      );
    shader.fragmentShader = `
      varying vec3 vColor;
    ` + shader.fragmentShader
      .replace(
        `#include <clipping_planes_fragment>`,
        `#include <clipping_planes_fragment>
         float d = length(gl_PointCoord.xy - 0.5);`
      )
      .replace(
        `vec4 diffuseColor = vec4( diffuse, opacity );`,
        `vec4 diffuseColor = vec4(vColor, smoothstep(0.5,0.1,d));`
      );
  }
});
const points = new THREE.Points(geometry, material);
points.rotation.order = 'ZYX';
points.rotation.z     = 0.2;
scene.add(points);

// ——————————————————————————————————
// Shooting-Star Effect
// ——————————————————————————————————
const shootingStars = [];
const clock         = new THREE.Clock();

function createStarTexture() {
  const size = 128;
  const cvs  = document.createElement('canvas');
  cvs.width = cvs.height = size;
  const cx = cvs.getContext('2d');
  const grad = cx.createRadialGradient(size/2, size/2,0,size/2,size/2,size/2);
  grad.addColorStop(0,   'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,255,255,1)');
  grad.addColorStop(1,   'rgba(255,255,255,0)');
  cx.fillStyle = grad;
  cx.fillRect(0,0,size,size);
  return new THREE.CanvasTexture(cvs);
}
const starTexture = createStarTexture();

function spawnShootingStar() {
  const R2    = 50;
  const theta = Math.random() * Math.PI * 2;
  const phi   = Math.random() * Math.PI * 0.3 + 1.2;
  const start = new THREE.Vector3(
    R2*Math.sin(phi)*Math.cos(theta),
    R2*Math.cos(phi),
    R2*Math.sin(phi)*Math.sin(theta)
  );
  const dir = start.clone().negate().normalize();

  const headMat = new THREE.SpriteMaterial({
    map:         starTexture,
    blending:    THREE.AdditiveBlending,
    transparent: true,
    depthTest:   false
  });
  const head = new THREE.Sprite(headMat);
  head.scale.set(2,2,1);
  head.position.copy(start);
  scene.add(head);

  const tailLen = 60;
  const tailGeo = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(6), 3)
  );
  const tailMat = new THREE.LineBasicMaterial({
    color:       0xffffff,
    transparent: true,
    opacity:     0.8,
    depthTest:   false
  });
  const tail = new THREE.Line(tailGeo, tailMat);
  scene.add(tail);

  shootingStars.push({ head, tail, start, dir, tailLen, birth: clock.getElapsedTime(), life: 0.6 + Math.random() * 0.4 });
}

let lastSpawn      = 0;
const spawnInterval = 1;

// ——————————————————————————————————
// Main Animation Loop
// ——————————————————————————————————
function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  const t       = elapsed * 0.5;
  gu.time.value = t * Math.PI;

  // rotate point cloud & sprites
  const rot = t * 0.05;
  points.rotation.y      = rot;
  spriteGroup.rotation.y = rot;

  // scripted pan/zoom
  if (elapsed < camDelay) {
    camera.position.copy(camStartPos);
    camera.lookAt(controls.target);
  } else if (elapsed < camDelay + camDur) {
    const uRaw = (elapsed - camDelay) / camDur;
    const u    = THREE.MathUtils.clamp(uRaw, 0, 1);
    const e    = easeInOutQuad(u);
    camera.position.lerpVectors(camStartPos, camEndPos, e);
    camera.lookAt(controls.target);
  }

  controls.update();
  renderer.render(scene, camera);

  // spawn shooting stars
  if (elapsed - lastSpawn > spawnInterval + (Math.random() - 0.5)) {
    spawnShootingStar();
    if (Math.random() < 0.3) spawnShootingStar();
    lastSpawn = elapsed;
  }
  // update shooting stars
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const s   = shootingStars[i];
    const age = elapsed - s.birth;
    const u   = age / s.life;
    if (u >= 1) {
      scene.remove(s.head, s.tail);
      shootingStars.splice(i,1);
      continue;
    }
    const dist = s.tailLen * (u * 1.2 + 0.1);
    const pos  = s.start.clone().add(s.dir.clone().multiplyScalar(dist));
    s.head.position.copy(pos);
    const arr     = s.tail.geometry.attributes.position.array;
    const tailEnd = pos.clone().sub(s.dir.clone().multiplyScalar(s.tailLen * 0.3));
    arr[0]=tailEnd.x; arr[1]=tailEnd.y; arr[2]=tailEnd.z;
    arr[3]=pos.x;     arr[4]=pos.y;     arr[5]=pos.z;
    s.tail.geometry.attributes.position.needsUpdate = true;
    const fade = 1 - u;
    s.head.material.opacity = fade;
    s.tail.material.opacity = fade * 0.8;
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();