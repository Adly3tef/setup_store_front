import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** مولّد أرقام عشوائية ثابت (عشان شكل العروق يبقى نفسه كل مرة) */
function rng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** ملمس خشب بعروق رأسية ناعمة (بيتولّد بالكود، من غير أي صورة خارجية) */
function grainTexture(base: string, dark: string, seed: number, grainAlongX: boolean): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const rand = rng(seed);

  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  // تدرّج لوني واسع زي ألواح الخشب الحقيقية
  for (let i = 0; i < 9; i++) {
    const x = rand() * S;
    const w = 40 + rand() * 90;
    const grad = g.createLinearGradient(x - w, 0, x + w, 0);
    const a = 0.05 + rand() * 0.07;
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, `rgba(${dark},${a})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x - w, 0, w * 2, S);
  }

  // خطوط العروق
  g.lineCap = 'round';
  for (let i = 0; i < 170; i++) {
    const x0 = rand() * S;
    const amp = 1.5 + rand() * 5;
    const freq = 0.004 + rand() * 0.012;
    const phase = rand() * Math.PI * 2;
    g.strokeStyle = `rgba(${dark},${0.04 + rand() * 0.16})`;
    g.lineWidth = 0.5 + rand() * 1.8;
    g.beginPath();
    for (let y = -4; y <= S + 4; y += 8) {
      const x = x0 + Math.sin(y * freq * 6 + phase) * amp + Math.sin(y * freq) * amp * 2;
      if (y < 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (grainAlongX) {
    tex.center.set(0.5, 0.5);
    tex.rotation = Math.PI / 2;
  }
  return tex;
}

function woodMaterial(base: string, dark: string, seed: number, alongX = false): THREE.MeshStandardMaterial {
  const map = grainTexture(base, dark, seed, alongX);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.35, roughness: 0.62, metalness: 0 });
}

/**
 * كرسي خشب كلاسيك: أرجل مخروطية، حزام تحت القعدة، مسند ضهر مايل بشرائح رأسية.
 * القياسات بوحدات تصميم (العرض ≈ 1)، والتكبير النهائي بيتم في SeatScene.
 */
export function buildWoodenChair(): THREE.Group {
  const chair = new THREE.Group();

  // الإطار أغمق (جوز)، والقعدة والشرائح أفتح (سنديان) عشان يبقى فيه تباين مريح
  const frameV = woodMaterial('#8d5f3c', '110,70,38', 11);
  const frameH = woodMaterial('#8d5f3c', '110,70,38', 12, true);
  const lightV = woodMaterial('#c4a279', '125,90,55', 21);
  const lightH = woodMaterial('#c4a279', '125,90,55', 22, true);

  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r);

  const X = 0.38; // نص المسافة بين الأرجل
  const Z = 0.36;
  const SEAT_TOP = 0.84;
  const SEAT_T = 0.07;

  // --- القعدة ---
  add(chair, rbox(0.94, SEAT_T, 0.9, 0.028), lightH, 0, SEAT_TOP - SEAT_T / 2, 0.02);

  // --- الأرجل الأمامية (مخروطية) ---
  const frontH = SEAT_TOP - SEAT_T;
  for (const sx of [-1, 1]) {
    add(chair, new THREE.CylinderGeometry(0.046, 0.028, frontH, 24), frameV, sx * X, frontH / 2, Z);
  }

  // --- الأرجل الخلفية (من تحت للقعدة) ---
  for (const sx of [-1, 1]) {
    add(chair, new THREE.CylinderGeometry(0.04, 0.028, frontH, 24), frameV, sx * X, frontH / 2, -Z);
  }

  // --- حزام تحت القعدة ---
  const apronY = SEAT_TOP - SEAT_T - 0.045;
  add(chair, rbox(0.76, 0.09, 0.04, 0.01), frameH, 0, apronY, Z);
  add(chair, rbox(0.76, 0.09, 0.04, 0.01), frameH, 0, apronY, -Z);
  for (const sx of [-1, 1]) add(chair, rbox(0.04, 0.09, 0.68, 0.01), frameV, sx * X, apronY, 0);

  // --- عوارض تحت (بتقوّي الرجلين) ---
  const stretchY = 0.24;
  const bar = (len: number, rotZ: number, rotX: number, x: number, z: number) => {
    const m = add(chair, new THREE.CylinderGeometry(0.019, 0.019, len, 14), frameV, x, stretchY, z);
    m.rotation.set(rotX, 0, rotZ);
  };
  for (const sx of [-1, 1]) bar(0.7, 0, Math.PI / 2, sx * X, 0); // جانبية
  bar(0.74, Math.PI / 2, 0, 0, Z); // أمامية
  bar(0.74, Math.PI / 2, 0, 0, -Z); // خلفية

  // --- مسند الضهر (مايل لورا حوالين محور القعدة) ---
  const back = new THREE.Group();
  back.position.set(0, SEAT_TOP - SEAT_T, -Z);
  back.rotation.x = -0.1;
  chair.add(back);

  const postH = 0.9; // من تحت القعدة لحد قمة الضهر
  for (const sx of [-1, 1]) {
    add(back, new THREE.CylinderGeometry(0.034, 0.04, postH, 24), frameV, sx * X, postH / 2, 0);
    add(back, new THREE.SphereGeometry(0.048, 20, 16), frameV, sx * X, postH + 0.01, 0); // رأس الرجل
  }
  // عارضة علوية عريضة
  add(back, rbox(0.8, 0.17, 0.055, 0.022), lightH, 0, postH - 0.1, 0);
  // عارضة سفلية رفيعة
  add(back, rbox(0.76, 0.06, 0.04, 0.012), frameH, 0, 0.17, 0);
  // شرائح رأسية
  const slats = [-0.255, -0.085, 0.085, 0.255];
  for (const x of slats) add(back, rbox(0.1, 0.52, 0.028, 0.012), lightV, x, 0.5, 0);

  return chair;
}
