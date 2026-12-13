// Small three.js helpers: stage, starfield, glow, tweening, picking, labels. Pages need the import map from prototypes/index.html's comment.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { reduced } from './ui.js';

export { THREE, CSS2DObject };

export const ease = {
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  out: (k) => 1 - (1 - k) ** 3,
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};
/** Calls fn(progress 0..1) over ms. Resolves when done. */
export function tween(ms, fn, e = ease.inOut) {
  return new Promise((res) => {
    const t0 = performance.now(), d = reduced ? 1 : ms;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / d);
      fn(e(k));
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
}

/** Renderer + scene + camera + CSS2D labels + optional OrbitControls on the page's canvas.bg. */
export function stage({ fov = 45, pos = [0, 8, 22], target = [0, 0, 0], controls = true, env = false } = {}) {
  const canvas = document.querySelector('canvas.bg');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  if (env) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 600);
  camera.position.set(...pos);
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'labels';
  document.body.append(labels.domElement);

  let ctl = null;
  if (controls) {
    ctl = new OrbitControls(camera, canvas);
    ctl.enableDamping = true;
    ctl.enablePan = false;
    ctl.target.set(...target);
    ctl.autoRotateSpeed = 0.35;
    ctl.autoRotate = !reduced;
  } else camera.lookAt(...target);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    labels.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);

  const tickers = [];
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    for (const f of tickers) f(dt, t);
    ctl?.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  });

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  /** First hit among `objects` under the pointer event, or null. */
  const pick = (e, objects) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(objects, true).find((h) => !h.object.isSprite && !h.object.isPoints) ?? null;
  };
  /** Pointer events on the 3D scene only (not on glass panels): hover(e) and click(e) without drag. */
  const on = ({ hover, click }) => {
    let down = null;
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) click?.(e);
      down = null;
    });
    canvas.addEventListener('pointermove', (e) => hover?.(e));
    canvas.addEventListener('pointerleave', () => hover?.(null));
  };
  /** Glide camera (and orbit target) to a new spot. A newer flight cancels this one; resolves true if it finished. */
  let flight = 0;
  const flyTo = (to, look, ms = 1400) => {
    const my = ++flight;
    const p0 = camera.position.clone(), t0 = ctl ? ctl.target.clone() : new THREE.Vector3(...target);
    const p1 = new THREE.Vector3(...to), t1 = new THREE.Vector3(...look);
    if (ctl) ctl.autoRotate = false;
    return tween(ms, (k) => {
      if (my !== flight) return;
      camera.position.lerpVectors(p0, p1, k);
      const t = t0.clone().lerp(t1, k);
      ctl ? ctl.target.copy(t) : camera.lookAt(t);
    }).then(() => my === flight);
  };
  return { THREE, scene, camera, renderer, canvas, controls: ctl, onTick: (f) => tickers.push(f), pick, on, flyTo };
}

/** Remove a rebuilt group: detach it, drop its HTML labels, free GPU geometry and materials. */
export function disposeGroup(g) {
  g.parent?.remove(g);
  g.traverse((o) => { o.element?.remove(); if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); [].concat(o.material ?? []).forEach((m) => m.dispose()); });
}

/** Slowly turning starfield. */
export function starfield(scene, n = 2500, r = 220) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(r * (0.35 + Math.random() * 0.65));
    pos.set([v.x, v.y, v.z], i * 3);
    c.setHSL(0.6 + Math.random() * 0.2, 0.6, 0.7 + Math.random() * 0.3);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.6, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, map: glowTexture() }));
  scene.add(pts);
  return pts;
}

let glowTex;
/** Soft round sprite texture. */
export function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.2, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return (glowTex = new THREE.CanvasTexture(cv));
}
/** Additive glow sprite. */
export function glow(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}
/** HTML label that follows a 3D object. */
export function label(html, cls = 'lbl') {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  return new CSS2DObject(el);
}
/** Glass material for physical "glass" meshes (needs stage({ env: true })). */
export const glassMat = (color, extra = {}) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.12, metalness: 0, transmission: 0.85, thickness: 0.8, ior: 1.4,
  clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.95, ...extra,
});
