import * as THREE from 'three';

/**
 * Clean Engineering Laboratory Workbench & Anti-Static ESD Mat
 */
export function createLabEnvironment(materials) {
  const group = new THREE.Group();
  group.name = 'LabWorkbench';

  // Procedural ESD anti-static bench mat texture
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#18222e';
  ctx.fillRect(0, 0, 1024, 512);

  // Fine engineering grid
  ctx.strokeStyle = 'rgba(110, 168, 220, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // ESD mat border & corner grounding snap emblem
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = 'rgba(140, 185, 225, 0.32)';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText('ESD SAFE TEST BENCH • FLEXTRACE PROTOTYPE LAB', 28, 482);

  const esdTex = new THREE.CanvasTexture(canvas);
  esdTex.colorSpace = THREE.SRGBColorSpace;
  esdTex.anisotropy = 8;

  // Heavy laboratory bench slab
  const benchGeo = new THREE.BoxGeometry(8.5, 0.16, 4.8);
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x161a20,
    roughness: 0.78,
    metalness: 0.15
  });
  const bench = new THREE.Mesh(benchGeo, benchMat);
  bench.position.set(0, -0.08, 0);
  bench.receiveShadow = true;
  group.add(bench);

  // ESD Mat sitting cleanly on top of bench (y = 0.004)
  const matGeo = new THREE.BoxGeometry(5.8, 0.008, 2.75);
  const matMaterial = new THREE.MeshStandardMaterial({
    map: esdTex,
    roughness: 0.74,
    metalness: 0.05
  });
  const esdMat = new THREE.Mesh(matGeo, matMaterial);
  esdMat.position.set(0.05, 0.004, 0.0);
  esdMat.receiveShadow = true;
  group.add(esdMat);

  // Subtle metallic grounding snap on ESD mat corner
  const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 24), materials.steel);
  snap.position.set(-2.65, 0.01, 1.18);
  group.add(snap);

  // Floor plane far below for depth
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x090c11, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.9;
  group.add(floor);

  return group;
}
