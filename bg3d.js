import * as THREE from 'three';

const canvas = document.getElementById('bg3d');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.z = 10;

// ===== A soft round dot, drawn once on a tiny 2D canvas =====
function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)');    // solid in the middle
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');    // fades out at the edge
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// ===== 400 dust particles at random spots =====
const COUNT = 400;
const positions = new Float32Array(COUNT * 3);       // x, y, z for every dot

for (let i = 0; i < COUNT; i++) {
  positions[i * 3]     = (Math.random() - 0.5) * 30; // x: -15 to 15
  positions[i * 3 + 1] = (Math.random() - 0.5) * 20; // y: -10 to 10
  positions[i * 3 + 2] = (Math.random() - 0.5) * 10; // z: -5 to 5
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

const dust = new THREE.Points(geometry, new THREE.PointsMaterial({
  map: softDot(),
  color: '#cd9d77',           // your tan
  size: 0.15,
  transparent: true,
  opacity: 0.7,
  depthWrite: false
}));
scene.add(dust);

// ===== Size: always fill the whole window =====
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ===== Mouse: for the parallax =====
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', event => {
  mouse.x = (event.clientX / innerWidth) * 2 - 1;
  mouse.y = (event.clientY / innerHeight) * 2 - 1;
});

// ===== Animation =====
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();

  dust.rotation.y = t * 0.02;                     // very slow turn
  dust.position.y = Math.sin(t * 0.3) * 0.3;      // gentle drift up and down

  // Camera follows the mouse a little (with easing): this is the parallax
  camera.position.x += (mouse.x * 1.5 - camera.position.x) * 0.03;
  camera.position.y += (-mouse.y * 1.0 - camera.position.y) * 0.03;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();