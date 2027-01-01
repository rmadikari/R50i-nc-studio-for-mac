// Our own simple 3D shapes by style. Not copies of any product.
import * as THREE from './node_modules/three/build/three.module.js';

export function createViewer(stage) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { return { show() {}, color() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 2, 0.1, 100);
  camera.position.z = 9;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(3, 4, 5); scene.add(sun);

  const shell = new THREE.MeshPhysicalMaterial({ color: 0xeef0f4, roughness: 0.28, clearcoat: 1 });
  const soft = new THREE.MeshStandardMaterial({ color: 0x5b5e66, roughness: 0.85 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x7c5cff, roughness: 0.35 });
  const target = new THREE.Color(0x7c5cff);
  const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); return m;
  };

  function bud(side, stem) {
    const g = new THREE.Group();
    const head = mesh(new THREE.SphereGeometry(0.75, 48, 32), shell);
    head.scale.set(1, stem ? 1 : 1.1, 0.8);
    g.add(head, mesh(new THREE.SphereGeometry(0.42, 32, 24), soft, -side * 0.3, 0.1, -0.6));
    if (stem) g.add(mesh(new THREE.CapsuleGeometry(0.27, 1.3, 8, 24), shell, 0, -1.05, 0));
    g.add(mesh(new THREE.TorusGeometry(0.34, 0.05, 12, 48), accent, 0, 0, 0.61));
    g.position.set(side * 1.25, stem ? 0.45 : 0, 0);
    g.rotation.set(0, -side * 0.35, -side * (stem ? 0.15 : 0.35));
    return g;
  }

  function headphones() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.TorusGeometry(1.7, 0.16, 16, 64, Math.PI), shell, 0, 0.1, 0));
    for (const side of [-1, 1]) {
      const cup = new THREE.Group();
      const body = mesh(new THREE.CapsuleGeometry(0.62, 0.7, 12, 32), shell);
      body.scale.z = 0.7;
      const ring = mesh(new THREE.TorusGeometry(0.36, 0.05, 12, 48), accent, 0, 0, 0.46);
      const pad = mesh(new THREE.TorusGeometry(0.5, 0.2, 16, 40), soft, -side * 0.45, 0, 0);
      pad.rotation.y = Math.PI / 2; pad.scale.y = 1.4;
      cup.add(body, ring, pad);
      cup.position.set(side * 1.7, -0.6, 0);
      g.add(cup);
    }
    return g;
  }

  let model = new THREE.Group(), born = 0, dragX = 0, last = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.addEventListener('pointerdown', e => { last = e.clientX; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => { if (last !== null) { dragX += (e.clientX - last) / 100; last = e.clientX; } });
  stage.addEventListener('pointerup', () => { last = null; });
  new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.aspect = stage.clientWidth / stage.clientHeight; camera.updateProjectionMatrix();
  }).observe(stage);

  renderer.setAnimationLoop(time => {
    const t = still ? 1 : Math.min((time - born) / 600, 1);
    model.scale.setScalar(0.85 + 0.15 * (1 - (1 - t) ** 3));
    model.rotation.y = dragX + (still ? 0 : Math.sin(time / 1600) * 0.35);
    model.position.y = still ? 0 : Math.sin(time / 900) * 0.07;
    accent.color.lerp(target, still ? 1 : 0.07);
    renderer.render(scene, camera);
  });

  return {
    show(style) {
      scene.remove(model);
      model.traverse(o => o.geometry && o.geometry.dispose());
      model = new THREE.Group();
      if (style === 'over') model.add(headphones());
      else model.add(bud(-1, style === 'stem'), bud(1, style === 'stem'));
      born = performance.now(); dragX = 0;
      scene.add(model);
    },
    color(hex) { target.set(hex); },
  };
}
