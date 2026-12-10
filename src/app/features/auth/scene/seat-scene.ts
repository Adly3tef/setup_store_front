import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildWoodenChair } from './wooden-chair';

export type SeatVariant = 'chair' | 'sofa';

/**
 * الكرسي: خشب مبني بالكود (wooden-chair.ts) من غير ملف خارجي.
 * الكنبة: موديل glTF في public/models. الأحجام بتتظبط أوتوماتيك على حسب "size" (أكبر عرض).
 */
const MODELS: Record<SeatVariant, { url: string | null; size: number }> = {
  chair: { url: null, size: 1.2 },
  sofa: { url: 'models/GlamVelvetSofa.glb', size: 3.0 },
};

interface Entry {
  group: THREE.Group;
  radius: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) && !(o instanceof THREE.Points)) return;
    o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
      m.dispose();
    }
  });
}

/**
 * مشهد 3D: موديل حقيقي (كرسي/كنبة) بيلف على قاعدة.
 * - السحب بالماوس/الصباع بيلف القطعة
 * - setVariant بيعمل لفّة سريعة + تبديل القطعة
 */
export class SeatScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  private readonly holder = new THREE.Group();
  private readonly spinner = new THREE.Group();
  private readonly podium: THREE.Mesh;
  private readonly ring1: THREE.Mesh;
  private readonly host: HTMLElement;
  private readonly camBase = new THREE.Vector3();
  private ringR = 1.5;
  private px = 0;
  private py = 0;
  private tx = 0;
  private ty = 0;
  private readonly envTexture: THREE.Texture;
  private readonly resizeObserver: ResizeObserver;
  private readonly loader = new GLTFLoader();
  private readonly cache = new Map<SeatVariant, Entry>();
  private readonly baseSpeed: number;

  private current: Entry | null = null;
  private variant: SeatVariant;
  private pending: SeatVariant | null = null;
  private trans = { t: 0.5, swapped: true }; // بداية: ظهور تدريجي أول ما الموديل يتحمّل
  private raf = 0;
  private last = 0;
  private angle = 0.6;
  private vel: number;
  private dragging = false;
  private lastX = 0;
  private lastT = 0;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement, variant: SeatVariant, reduced: boolean) {
    this.variant = variant;
    this.baseSpeed = reduced ? 0.06 : 0.18;
    this.vel = this.baseSpeed;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping; // بيحافظ على ألوان الخامات الحقيقية
    this.renderer.toneMappingExposure = 1;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(room, 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.7;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xf4f2ec, 0xd6d1c2, 0.7));
    const key = new THREE.DirectionalLight(0xfff6ea, 1.25);
    key.position.set(4, 6, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.camera.left = key.shadow.camera.bottom = -3.2;
    key.shadow.camera.right = key.shadow.camera.top = 3.2;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 8;
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xeaf0ff, 0.45);
    fill.position.set(-4, 3, -3);
    this.scene.add(fill);

    // قاعدة دوّارة فاتحة + ظل ناعم
    this.podium = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 0.07, 96),
      new THREE.MeshStandardMaterial({ color: 0xd2cbb8, roughness: 0.85, metalness: 0 }),
    );
    this.podium.position.y = -0.035;
    this.podium.receiveShadow = true;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.12 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.071;
    floor.receiveShadow = true;

    // خط دهبي رفيع وهادي حوالين القاعدة (بدل الحلقات والشرارات)
    this.ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.006, 12, 160),
      new THREE.MeshBasicMaterial({ color: 0xa8976a, transparent: true, opacity: 0.45 }),
    );
    this.ring1.rotation.x = Math.PI / 2;
    this.ring1.position.y = 0.012;

    this.holder.add(this.podium, floor, this.ring1, this.spinner);
    this.holder.scale.setScalar(0.001);
    this.scene.add(this.holder);

    this.host = canvas.parentElement ?? canvas;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.resize();

    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    this.host.addEventListener('pointermove', this.onHover);
    this.host.addEventListener('pointerleave', this.onLeave);

    // نحمّل الأول اللي هيظهر، وبعدين التاني في الخلفية
    const other: SeatVariant = variant === 'chair' ? 'sofa' : 'chair';
    void this.load(variant).then(() => this.load(other));

    this.raf = requestAnimationFrame(this.tick);
  }

  /** بدّل القطعة (كرسي ↔ كنبة) بحركة لفّة */
  setVariant(next: SeatVariant): void {
    if (this.disposed || next === (this.pending ?? this.variant)) return;
    this.pending = next;
    this.trans = { t: 0, swapped: false };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.host.removeEventListener('pointermove', this.onHover);
    this.host.removeEventListener('pointerleave', this.onLeave);
    disposeObject(this.holder);
    for (const e of this.cache.values()) disposeObject(e.group);
    this.cache.clear();
    this.envTexture.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ===== داخلي =====
  private async load(v: SeatVariant): Promise<void> {
    try {
      const { url, size } = MODELS[v];
      const model = url ? (await this.loader.loadAsync(url)).scene : buildWoodenChair();
      if (this.disposed) return;

      const group = new THREE.Group();
      group.add(model);
      model.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      // نظبط الحجم، ونوسّط الموديل، ونحطه على الأرض
      const raw = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(size / Math.max(raw.x, raw.z));
      group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(group);
      const c = box.getCenter(new THREE.Vector3());
      model.position.set(-c.x, -box.min.y, -c.z);
      const s = box.getSize(new THREE.Vector3());

      this.cache.set(v, { group, radius: Math.hypot(s.x, s.z) / 2 + 0.25 });
    } catch (err) {
      console.warn(`تعذّر تحميل الموديل ${v}`, err);
    }
  }

  private show(v: SeatVariant): void {
    const entry = this.cache.get(v);
    if (!entry) return;
    if (this.current) this.spinner.remove(this.current.group);
    this.current = entry;
    this.spinner.add(entry.group);
    this.podium.scale.set(entry.radius, 1, entry.radius);
    this.ringR = entry.radius;
  }

  private readonly tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min((now - (this.last || now)) / 1000, 0.05);
    this.last = now;

    if (!this.current) {
      if (!this.cache.has(this.variant)) return; // لسه بيتحمّل
      this.show(this.variant);
    }

    if (!this.dragging) {
      this.vel += (this.baseSpeed - this.vel) * Math.min(dt * 1.6, 1);
      this.angle += this.vel * dt;
    }

    const tr = this.trans;
    if (tr.t < 1) {
      tr.t = Math.min(1, tr.t + dt);
      let s: number;
      if (tr.t < 0.5) {
        s = 1 - easeInOut(tr.t / 0.5);
      } else {
        if (!tr.swapped && this.pending) {
          if (this.cache.has(this.pending)) {
            this.variant = this.pending;
            this.pending = null;
            this.show(this.variant);
            tr.swapped = true;
          } else {
            tr.t = 0.5; // الموديل التاني لسه بيتحمّل، استنى
          }
        }
        s = tr.swapped ? easeInOut((tr.t - 0.5) / 0.5) : 0.001;
      }
      this.holder.scale.setScalar(Math.max(s, 0.001));
      this.angle += 2.2 * dt * (1 - tr.t * 0.6);
    }

    this.spinner.rotation.y = this.angle;

    this.ring1.scale.set(this.ringR * 1.04, this.ringR * 1.04, 1);

    // الكاميرا بتميل شوية مع الماوس
    const k = Math.min(dt * 3, 1);
    this.px += (this.tx - this.px) * k;
    this.py += (this.ty - this.py) * k;
    this.camera.position.set(this.camBase.x + this.px * 0.35, this.camBase.y - this.py * 0.2, this.camBase.z);
    this.camera.lookAt(0, 0.7, 0);

    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    const el = this.host;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const d = Math.max(8.2, 6.6 / this.camera.aspect);
    this.camBase.set(0, d * 0.24, d);
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(0, 0.7, 0);
    this.camera.updateProjectionMatrix();
  }

  private readonly onDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastX = e.clientX;
    this.lastT = e.timeStamp;
    this.vel = 0;
    this.canvas.setPointerCapture(e.pointerId);
  };
  private readonly onMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = (e.clientX - this.lastX) * 0.012;
    const dtMs = Math.max(e.timeStamp - this.lastT, 1);
    this.angle += dx;
    this.vel = Math.max(-6, Math.min(6, (dx / dtMs) * 1000));
    this.lastX = e.clientX;
    this.lastT = e.timeStamp;
  };
  private readonly onHover = (e: PointerEvent) => {
    const b = this.host.getBoundingClientRect();
    this.tx = ((e.clientX - b.left) / b.width) * 2 - 1;
    this.ty = ((e.clientY - b.top) / b.height) * 2 - 1;
  };
  private readonly onLeave = () => {
    this.tx = 0;
    this.ty = 0;
  };
  private readonly onUp = () => {
    this.dragging = false;
  };
}
