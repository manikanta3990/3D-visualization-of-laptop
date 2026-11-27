import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { buildLaptopModel, type BuiltLaptopModel } from './buildLaptopModel';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  CAMERA_PRESETS,
  SUBSYSTEM_SPECS,
  type CameraPresetId,
  type FinishId,
  type SubsystemId,
} from './types';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _pointer = new THREE.Vector2();

export interface StageCallbacks {
  onSelectSubsystem: (id: SubsystemId | null) => void;
  onHoverSubsystem: (id: SubsystemId | null) => void;
  onExplodeSettled?: (value: number) => void;
  onContextLost: (lost: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class LaptopStage {
  private container: HTMLElement;
  private callbacks: StageCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private textures: ProceduralTextureSet;
  private materials: MaterialLibrary;
  private laptop: BuiltLaptopModel;
  private envRT: THREE.WebGLRenderTarget;

  private raycaster = new THREE.Raycaster();
  private lastRaycastMs = 0;
  private pointerDownPos = new THREE.Vector2();

  // Animated state
  private currentExplode = 0;
  private targetExplode = 0.78; // Start with an inviting smooth unfold into exploded view!
  private currentLidAngle = -0.314;
  private targetLidAngle = -0.314;
  private fansSpinning = false;
  private hoveredId: SubsystemId | null = null;
  private selectedId: SubsystemId | null = null;

  // Smooth camera transition targets
  private camTransitionActive = false;
  private camTargetPos = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();

  // Selection visual indicator ring
  private selectionRing: THREE.Mesh;

  // Pacing / RAF state
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastTimeMs = performance.now();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: StageCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Scene + Horizon-matched atmosphere
    const bgHex = 0x0d1017;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.042);

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    this.camera.position.set(3.35, 2.55, 4.15);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = true;
    this.controls.minDistance = 1.9;
    this.controls.maxDistance = 9.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.target.set(0, 1.05, -0.15);

    // Cancel scripted camera transition immediately when user interacts
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // Studio IBL Environment on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Studio Lighting + Softboxes
    this.setupLighting();

    // Procedural Assets & Model
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createMaterialLibrary(this.textures, this.isSoftwareGl);
    this.laptop = buildLaptopModel(this.materials);
    this.scene.add(this.laptop.root);

    // Ground Plinth + Contact Shadow
    this.setupGroundStage();

    // Selection target indicator ring
    const ringGeo = new THREE.RingGeometry(0.14, 0.165, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x8ea2ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.selectionRing = new THREE.Mesh(ringGeo, ringMat);
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    // Raycaster configured strictly for interactive subsystem layer 1
    this.raycaster.layers.set(1);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.requestRender();
  }

  private setupLighting() {
    // Cool sky / warm ground hemisphere fill
    const hemi = new THREE.HemisphereLight(0xcbd9ff, 0x1e2230, 0.65);
    this.scene.add(hemi);

    // Warm key directional light
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.1);
    keyLight.position.set(4.5, 6.8, 4.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // Cool rim light separating chassis silhouette from dark background
    const rimLight = new THREE.DirectionalLight(0x9bb8ff, 1.35);
    rimLight.position.set(-4.5, 4.2, -5.0);
    this.scene.add(rimLight);

    // Soft front fill
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    fillLight.position.set(-3.5, 2.0, 4.5);
    this.scene.add(fillLight);

    // Studio overhead & side RectAreaLight softboxes on GPU
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xffffff, 2.2, 4.8, 2.4);
      topSoftbox.position.set(0, 5.2, 0.8);
      topSoftbox.lookAt(0, 1.0, 0);
      this.scene.add(topSoftbox);

      const leftStrip = new THREE.RectAreaLight(0xbfd4ff, 1.6, 1.4, 3.6);
      leftStrip.position.set(-4.2, 2.4, 1.2);
      leftStrip.lookAt(0, 1.0, 0);
      this.scene.add(leftStrip);
    }
  }

  private setupGroundStage() {
    // Matte dark studio floor
    const floorGeo = new THREE.CircleGeometry(24, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x10141e,
      roughness: 0.88,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    floor.position.y = 0;
    this.scene.add(floor);

    // Subtle concentric studio reference ring on floor (offset >= 0.004 to prevent Z-fighting)
    const studioRingGeo = new THREE.RingGeometry(2.38, 2.4, 72);
    studioRingGeo.rotateX(-Math.PI / 2);
    const studioRingMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const studioRing = new THREE.Mesh(studioRingGeo, studioRingMat);
    studioRing.position.y = 0.004;
    this.scene.add(studioRing);

    // Radial contact shadow beneath laptop
    const shadowGeo = new THREE.PlaneGeometry(4.6, 3.8);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadowMap,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.set(0, 0.002, -0.1);
    this.scene.add(contactShadow);
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
    this.requestRender();
  };

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastSubsystem(): SubsystemId | null {
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.laptop.root, true);
    for (const hit of hits) {
      const subId = hit.object.userData.subsystemId as SubsystemId | undefined;
      if (subId) return subId;
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 45) return;
    this.lastRaycastMs = now;

    this.updatePointerNDC(e);
    const hitId = this.raycastSubsystem();
    if (hitId !== this.hoveredId) {
      this.hoveredId = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      this.callbacks.onHoverSubsystem(hitId);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    // Only treat as click if pointer didn't drag OrbitControls
    if (dist > 6) return;

    this.updatePointerNDC(e);
    const hitId = this.raycastSubsystem();
    this.selectSubsystem(hitId);
  };

  public setExplodeTarget(value: number) {
    this.targetExplode = THREE.MathUtils.clamp(value, 0, 1);
    this.requestRender();
  }

  public setLidAngleDegrees(deg: number) {
    // 90 deg = 0 rad (upright), 110 deg = -0.349 rad, 135 deg = -0.785 rad
    const clamped = THREE.MathUtils.clamp(deg, 92, 135);
    this.targetLidAngle = THREE.MathUtils.degToRad(90 - clamped);
    this.requestRender();
  }

  public setFinish(finishId: FinishId) {
    this.materials.setFinish(finishId);
    this.requestRender();
  }

  public setXrayShell(enabled: boolean) {
    this.materials.setXrayShell(enabled);
    this.requestRender();
  }

  public setFansSpinning(spinning: boolean) {
    this.fansSpinning = spinning;
    if (spinning) {
      this.lastTimeMs = performance.now();
      this.requestRender();
    }
  }

  public applyCameraPreset(presetId: CameraPresetId) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.camTargetPos.set(...preset.position);
    this.camTargetLook.set(...preset.target);
    this.camTransitionActive = true;
    if (preset.recommendedExplode !== undefined) {
      this.targetExplode = preset.recommendedExplode;
      this.callbacks.onExplodeSettled?.(preset.recommendedExplode);
    }
    this.requestRender();
  }

  public selectSubsystem(id: SubsystemId | null, focusCamera = false) {
    this.selectedId = id;
    this.callbacks.onSelectSubsystem(id);

    if (id) {
      const layer = this.laptop.layers[id];
      const box = new THREE.Box3().setFromObject(layer.group);
      box.getCenter(_vec3A);
      this.selectionRing.position.set(_vec3A.x, Math.max(0.02, _vec3A.y - 0.04), _vec3A.z);
      this.selectionRing.visible = true;

      if (focusCamera) {
        const spec = SUBSYSTEM_SPECS[id];
        this.camTargetLook.copy(_vec3A);
        this.camTargetPos.set(
          _vec3A.x + 1.9,
          Math.max(0.65, spec.focusOffset[1] + 0.55),
          _vec3A.z + 2.4
        );
        this.camTransitionActive = true;
      }
    } else {
      this.selectionRing.visible = false;
    }
    this.requestRender();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public requestRender = () => {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const delta = Math.min((now - this.lastTimeMs) / 1000, 0.08);
      this.lastTimeMs = now;

      let needsNextFrame = false;

      // Smooth exponential damping for explosion progress
      if (Math.abs(this.currentExplode - this.targetExplode) > 0.0008) {
        this.currentExplode = THREE.MathUtils.damp(
          this.currentExplode,
          this.targetExplode,
          7.5,
          delta
        );
        needsNextFrame = true;
      } else {
        this.currentExplode = this.targetExplode;
      }

      // Smooth lid hinge damping
      if (Math.abs(this.currentLidAngle - this.targetLidAngle) > 0.0008) {
        this.currentLidAngle = THREE.MathUtils.damp(
          this.currentLidAngle,
          this.targetLidAngle,
          8.0,
          delta
        );
        needsNextFrame = true;
      } else {
        this.currentLidAngle = this.targetLidAngle;
      }

      this.laptop.updateExplode(this.currentExplode, this.currentLidAngle);

      // Keep selection indicator anchored to selected layer if moving
      if (this.selectedId && this.selectionRing.visible) {
        const layer = this.laptop.layers[this.selectedId];
        const box = new THREE.Box3().setFromObject(layer.group);
        box.getCenter(_vec3A);
        this.selectionRing.position.set(_vec3A.x, Math.max(0.02, _vec3A.y - 0.04), _vec3A.z);
      }

      // Spin dual blower impellers if active
      if (this.fansSpinning) {
        this.laptop.fanImpellers.forEach((imp, idx) => {
          imp.rotation.y += delta * (idx === 0 ? 18 : -18);
        });
        needsNextFrame = true;
      }

      // Smooth camera preset interpolation
      if (this.camTransitionActive) {
        const k = 1 - Math.exp(-6.5 * delta);
        this.camera.position.lerp(this.camTargetPos, k);
        this.controls.target.lerp(this.camTargetLook, k);

        const posDist = _vec3B.copy(this.camera.position).distanceTo(this.camTargetPos);
        const lookDist = _vec3A.copy(this.controls.target).distanceTo(this.camTargetLook);
        if (posDist < 0.015 && lookDist < 0.015) {
          this.camera.position.copy(this.camTargetPos);
          this.controls.target.copy(this.camTargetLook);
          this.camTransitionActive = false;
        } else {
          needsNextFrame = true;
        }
      }

      const controlsChanged = this.controls.update();
      if (controlsChanged) {
        needsNextFrame = true;
      }

      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || needsNextFrame) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.laptop.dispose();
    this.materials.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.selectionRing.geometry.dispose();
    (this.selectionRing.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
