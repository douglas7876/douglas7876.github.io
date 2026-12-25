import * as THREE from 'three';

const box = document.getElementById('emoji3d');

// ===== 1. SET, KAMERA, JURUKAMERA =====
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.z = 6;                                   // kamera undur ke belakang

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });  // alpha: latar telus
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
box.appendChild(renderer.domElement);

// ===== 2. LAMPU =====
scene.add(new THREE.AmbientLight('white', 1.2));         // cahaya rata dari semua arah
const sun = new THREE.DirectionalLight('white', 2.5);    // cahaya utama dari atas kanan
sun.position.set(3, 4, 5);
scene.add(sun);

// ===== 3. EMOJI: semua bahagian dalam satu kumpulan =====
const emoji = new THREE.Group();
scene.add(emoji);

// Muka: bola kuning
const face = new THREE.Mesh(
  new THREE.SphereGeometry(1.5, 64, 64),
  new THREE.MeshStandardMaterial({ color: '#ffc83d', roughness: 0.35 })
);
emoji.add(face);

// Cermin mata: dua kanta hitam + penyambung
const black = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.2, metalness: 0.3 });

for (const x of [-0.55, 0.55]) {
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.15, 48), black);
  lens.rotation.x = Math.PI / 2;                         // pusing 90° supaya menghadap depan
  lens.position.set(x, 0.3, 1.5);
  emoji.add(lens);
}

const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08), black);
bridge.position.set(0, 0.42, 1.52);
emoji.add(bridge);

// Senyuman: separuh donut, diterbalikkan
const smile = new THREE.Mesh(
  new THREE.TorusGeometry(0.55, 0.07, 16, 48, Math.PI),
  new THREE.MeshStandardMaterial({ color: '#5a2d0c' })
);
smile.rotation.set(0.28, 0, Math.PI);                    // terbalik + condong ikut muka
smile.position.set(0, -0.35, 1.33);
emoji.add(smile);

// ===== 4. SAIZ: ikut kotak, termasuk bila page bertukar dari tersorok ke nampak =====
new ResizeObserver(() => {
  const w = box.clientWidth;
  const h = box.clientHeight;
  if (!w || !h) return;                                  // page masih tersorok: tunggu
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(box);

// ===== 5. ANIMASI: kira-kira 60 gambar sesaat =====
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();                      // saat sejak mula
  emoji.rotation.y = t * 0.8;                            // berpusing
  emoji.position.y = Math.sin(t * 2) * 0.08;             // terapung naik turun
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();