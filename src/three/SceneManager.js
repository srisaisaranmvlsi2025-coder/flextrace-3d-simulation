import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Manages the Three.js WebGLRenderer, studio/lab lighting, camera rig,
 * smooth cinematic camera transitions, raycasting, and 2D projected labels.
 */
export class SceneManager {
  constructor(container, labelsLayer, onSelectComponent) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.onSelectComponent = onSelectComponent;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0f16);
    this.scene.fog = new THREE.FogExp2(0x0b0f16, 0.048);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 60);
    this.camera.position.set(3.2, 2.35, 3.6);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);

    // Procedural PBR Studio/Lab Environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 10.5;
    this.controls.target.set(0.15, 0.32, 0.0);

    this.setupLighting();

    // Camera tween state
    this.camAnim = null;

    // Registered interactive objects and floating callouts
    this.interactives = [];
    this.callouts = []; // { id, obj, offset, title, subtitle, category, visibleFn }
    this.labelsEnabled = true;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = new THREE.Vector2();

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
      // Cancel scripted camera tween if user manually grabs orbit
      if (this.camAnim && !this.camAnim.locked) {
        this.camAnim = null;
      }
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6) {
        this.handleClick(e);
      }
    });

    window.addEventListener('resize', () => this.onResize());
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0xdce8ff, 0x1e242d, 0.55);
    this.scene.add(hemi);

    // Key studio directional light
    const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.3);
    keyLight.position.set(3.5, 5.2, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 3.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    // Cool technical fill light
    const fillLight = new THREE.DirectionalLight(0x8bb8ff, 0.9);
    fillLight.position.set(-4.0, 2.6, 2.0);
    this.scene.add(fillLight);

    // Rim backlight for crisp chamfer & metallic edge highlights
    const rimLight = new THREE.DirectionalLight(0x74d4ff, 1.15);
    rimLight.position.set(-1.5, 3.0, -4.0);
    this.scene.add(rimLight);

    // Dedicated warm-white PCB inspection spotlight
    const pcbSpot = new THREE.SpotLight(0xffffff, 1.6, 6, Math.PI / 4.5, 0.55, 1.5);
    pcbSpot.position.set(-1.0, 2.4, 0.8);
    pcbSpot.target.position.set(-1.05, 0.25, 0.1);
    this.scene.add(pcbSpot);
    this.scene.add(pcbSpot.target);
  }

  registerInteractive(rootObj, componentKey) {
    rootObj.traverse((child) => {
      if (child.isMesh) {
        child.userData.componentKey = componentKey;
        this.interactives.push(child);
      }
    });
  }

  addCallout(opts) {
    const el = document.createElement('div');
    el.className = `callout-badge ${opts.type || ''}`;
    el.innerHTML = `<span class="callout-dot"></span><span class="callout-text">${opts.label}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (opts.componentKey && this.onSelectComponent) {
        this.onSelectComponent(opts.componentKey);
      }
    });
    this.labelsLayer.appendChild(el);
    this.callouts.push({ ...opts, el });
  }

  setLabelsVisible(visible) {
    this.labelsEnabled = visible;
    this.labelsLayer.style.display = visible ? 'block' : 'none';
  }

  handleClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactives, false);
    if (hits.length > 0) {
      const key = hits[0].object.userData.componentKey;
      if (key && this.onSelectComponent) {
        this.onSelectComponent(key);
      }
    }
  }

  moveCameraTo(pos, target, duration = 1.15, locked = false) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      elapsed: 0,
      duration,
      locked
    };
  }

  setOrbitEnabled(enabled) {
    this.controls.enabled = enabled;
  }

  onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  update(dt) {
    if (this.camAnim) {
      this.camAnim.elapsed += dt;
      const t = Math.min(1, this.camAnim.elapsed / this.camAnim.duration);
      // Smooth cubic ease in-out
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (t >= 1) {
        this.camAnim = null;
      }
    }

    this.controls.update();

    if (this.labelsEnabled) {
      this.updateCallouts();
    }

    this.renderer.render(this.scene, this.camera);
  }

  updateCallouts() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const tmp = new THREE.Vector3();

    for (const c of this.callouts) {
      const show = c.visibleFn ? c.visibleFn() : true;
      if (!show) {
        c.el.style.display = 'none';
        continue;
      }
      c.obj.getWorldPosition(tmp);
      if (c.offset) tmp.add(c.offset);

      tmp.project(this.camera);
      if (tmp.z > 1 || tmp.z < -1) {
        c.el.style.display = 'none';
        continue;
      }

      const x = (tmp.x * 0.5 + 0.5) * w;
      const y = (-tmp.y * 0.5 + 0.5) * h;
      if (x < 40 || x > w - 40 || y < 50 || y > h - 40) {
        c.el.style.display = 'none';
        continue;
      }

      c.el.style.display = 'flex';
      c.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
}
