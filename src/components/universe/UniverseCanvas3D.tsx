import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  getUniverseComponentSpec,
  getWorldPinPosition,
  LAB_ENVIRONMENT_THEMES,
  WIRE_COLORS,
  type LabEnvironmentThemeId,
  type PlacedComponent3D,
  type UniverseSimulationResult,
  type WireConnection3D,
} from '../../engines/universeGraph';
import {
  buildComponentMesh3D,
  buildWireTube3D,
  type BuiltComponent3D,
} from './componentMeshes';

export type CameraPreset = 'iso' | 'top' | 'front' | 'side';

interface UniverseCanvas3DProps {
  components: PlacedComponent3D[];
  wires: WireConnection3D[];
  environmentId: LabEnvironmentThemeId;
  appTheme: 'dark' | 'light';
  selectedInstanceId: string | null;
  activeTool: 'select' | 'wire';
  pendingWireStart: { instanceId: string; pinId: string; label: string } | null;
  snapToGrid: boolean;
  gridStep: number;
  simRunning: boolean;
  simSpeed: number;
  simResult: UniverseSimulationResult;
  cameraPresetTrigger: { preset: CameraPreset; seq: number };
  onSelectComponent: (instanceId: string | null) => void;
  onMoveComponent: (instanceId: string, newPos: [number, number, number]) => void;
  onPinClick: (instanceId: string, pinId: string, label: string) => void;
}

export function UniverseCanvas3D({
  components,
  wires,
  environmentId,
  appTheme,
  selectedInstanceId,
  activeTool,
  pendingWireStart,
  snapToGrid,
  gridStep,
  simRunning,
  simSpeed,
  simResult,
  cameraPresetTrigger,
  onSelectComponent,
  onMoveComponent,
  onPinClick,
}: UniverseCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Latest callbacks & reactive state refs so WebGL lifecycle stays clean without recreating renderer
  const callbacksRef = useRef({ onSelectComponent, onMoveComponent, onPinClick });
  callbacksRef.current = { onSelectComponent, onMoveComponent, onPinClick };

  const interactionRef = useRef({
    activeTool,
    snapToGrid,
    gridStep,
    selectedInstanceId,
    pendingWireStart,
  });
  interactionRef.current = {
    activeTool,
    snapToGrid,
    gridStep,
    selectedInstanceId,
    pendingWireStart,
  };

  const simRef = useRef({ simRunning, simSpeed, simResult });
  simRef.current = { simRunning, simSpeed, simResult };

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    compLayer: THREE.Group;
    wireLayer: THREE.Group;
    benchMat: THREE.MeshStandardMaterial;
    gridHelper: THREE.GridHelper | null;
    builtMap: Map<string, BuiltComponent3D>;
    isSoftwareGl: boolean;
    requestRender: () => void;
  } | null>(null);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // Detect software GL (SwiftShader / llvmpipe) to enforce software-WebGL budget
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        isSoftwareGl = /SwiftShader|llvmpipe|Software|Apple Software/i.test(rendererStr);
      }
    } catch {
      isSoftwareGl = true;
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);
    camera.position.set(11.5, 9.5, 13.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.4, 0);

    // Three-point studio lab lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.45);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(10, 18, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 48;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    // Workbench mat surface grounded cleanly at y = -0.05
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x162235,
      roughness: 0.78,
      metalness: 0.08,
    });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(30, 0.1, 22), benchMat);
    bench.position.set(0, -0.05, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    const compLayer = new THREE.Group();
    const wireLayer = new THREE.Group();
    scene.add(compLayer);
    scene.add(wireLayer);

    // Coalesced static render scheduler
    let renderQueued = false;
    const renderNow = () => {
      renderQueued = false;
      controls.update();
      renderer.render(scene, camera);
    };
    const requestRender = () => {
      if (renderQueued) return;
      renderQueued = true;
      requestAnimationFrame(renderNow);
    };

    controls.addEventListener('change', requestRender);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      compLayer,
      wireLayer,
      benchMat,
      gridHelper: null,
      builtMap: new Map(),
      isSoftwareGl,
      requestRender,
    };

    // Raycast selection, pin wiring, and bench dragging
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const benchPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let draggingId: string | null = null;
    const dragOffset = new THREE.Vector3();
    let dragDirty = false;
    let pendingDragPos: [number, number, number] | null = null;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    const findComponentRootId = (obj: THREE.Object3D | null): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.instanceId === 'string') {
          return cur.userData.instanceId;
        }
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      updatePointer(ev);
      const hits = raycaster.intersectObjects(compLayer.children, true);

      if (hits.length === 0) {
        callbacksRef.current.onSelectComponent(null);
        return;
      }

      // Prioritize clicking pin markers if in wire mode OR clicked directly on pin sphere
      const pinHit = hits.find((h) => h.object.userData?.pinMeta);
      if (pinHit && (interactionRef.current.activeTool === 'wire' || pinHit.distance < hits[0].distance + 0.35)) {
        const meta = pinHit.object.userData.pinMeta as {
          instanceId: string;
          pinId: string;
          label: string;
        };
        callbacksRef.current.onSelectComponent(meta.instanceId);
        callbacksRef.current.onPinClick(meta.instanceId, meta.pinId, meta.label);
        return;
      }

      const rootId = findComponentRootId(hits[0].object);
      if (rootId) {
        callbacksRef.current.onSelectComponent(rootId);
        if (interactionRef.current.activeTool === 'select') {
          const built = sceneRefs.current?.builtMap.get(rootId);
          const hitPlane = new THREE.Vector3();
          if (built && raycaster.ray.intersectPlane(benchPlane, hitPlane)) {
            draggingId = rootId;
            dragOffset.copy(built.group.position).sub(hitPlane);
            controls.enabled = false;
            dragDirty = false;
          }
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingId) return;
      updatePointer(ev);
      const hitPlane = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(benchPlane, hitPlane)) {
        const target = hitPlane.add(dragOffset);
        const { snapToGrid: snap, gridStep: step } = interactionRef.current;
        const gx = snap ? Math.round(target.x / step) * step : target.x;
        const gz = snap ? Math.round(target.z / step) * step : target.z;
        const clampedX = Math.max(-13, Math.min(13, Number(gx.toFixed(2))));
        const clampedZ = Math.max(-9, Math.min(9, Number(gz.toFixed(2))));

        const built = sceneRefs.current?.builtMap.get(draggingId);
        if (built) {
          built.group.position.set(clampedX, 0, clampedZ);
          pendingDragPos = [clampedX, 0, clampedZ];
          dragDirty = true;
          requestRender();
        }
      }
    };

    const onPointerUp = () => {
      if (draggingId) {
        const id = draggingId;
        const pos = pendingDragPos;
        draggingId = null;
        pendingDragPos = null;
        controls.enabled = true;
        if (dragDirty && pos) {
          callbacksRef.current.onMoveComponent(id, pos);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObs.observe(container);

    // Paced continuous animation loop ONLY when simulation is running and motors spin
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (fn: () => void) => {
      const gl = renderer.getContext();
      if (isSoftwareGl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        let polls = 0;
        const poll = () => {
          if (disposed) return;
          if (!fence || polls >= 4) {
            if (fence) gl.deleteSync(fence);
            fn();
            return;
          }
          const status = gl.clientWaitSync(fence, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(fence);
            fn();
          } else {
            polls++;
            setTimeout(poll, 20);
          }
        };
        setTimeout(poll, 20);
      } else {
        requestAnimationFrame(fn);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const { simRunning: active, simSpeed: speed, simResult: res } = simRef.current;
      let needsSpinFrame = false;

      if (active && sceneRefs.current) {
        for (const [instId, built] of sceneRefs.current.builtMap.entries()) {
          const rpm = res.motorRpm[instId] ?? 0;
          if (built.rotorMesh && rpm > 0) {
            built.rotorMesh.rotation.z += dt * speed * Math.min(18, rpm / 140);
            needsSpinFrame = true;
          }
        }
      }

      if (needsSpinFrame) {
        controls.update();
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        setTimeout(() => {
          if (!disposed) tick();
        }, 180);
      }
    };
    tick();
    requestRender();

    return () => {
      disposed = true;
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Update environment theme & background
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const env = LAB_ENVIRONMENT_THEMES.find((e) => e.id === environmentId) ?? LAB_ENVIRONMENT_THEMES[0];
    refs.scene.background = new THREE.Color(appTheme === 'dark' ? env.bgDarkHex : env.bgLightHex);
    refs.benchMat.color.setHex(appTheme === 'dark' ? env.benchColorHex : 0xdbe4ef);

    if (refs.gridHelper) {
      refs.scene.remove(refs.gridHelper);
      refs.gridHelper.dispose();
    }
    const grid = new THREE.GridHelper(
      28,
      28,
      env.gridPrimaryHex,
      appTheme === 'dark' ? env.gridSecondaryHex : 0xb4c2d4,
    );
    grid.position.y = 0.005;
    refs.scene.add(grid);
    refs.gridHelper = grid;
    refs.requestRender();
  }, [environmentId, appTheme]);

  // Camera perspective presets
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || cameraPresetTrigger.seq === 0) return;
    const { preset } = cameraPresetTrigger;
    if (preset === 'iso') refs.camera.position.set(11.5, 9.5, 13.5);
    else if (preset === 'top') refs.camera.position.set(0, 19, 0.01);
    else if (preset === 'front') refs.camera.position.set(0, 4.5, 16);
    else if (preset === 'side') refs.camera.position.set(16, 5.5, 0);
    refs.controls.target.set(0, 0.3, 0);
    refs.controls.update();
    refs.requestRender();
  }, [cameraPresetTrigger]);

  // Rebuild 3D components and wires whenever placed list or selection/sim props change
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    // Clear old component meshes
    while (refs.compLayer.children.length > 0) {
      refs.compLayer.remove(refs.compLayer.children[0]);
    }
    refs.builtMap.clear();

    for (const comp of components) {
      const spec = getUniverseComponentSpec(comp.typeId);
      if (!spec) continue;
      const built = buildComponentMesh3D(comp, spec);

      // Selection ring
      built.selectionRing.visible = comp.instanceId === selectedInstanceId;

      // Live LED emissive glow from simulation result
      if (built.ledDomeMat) {
        const glow = simRunning ? simResult.ledGlow[comp.instanceId] ?? 0 : 0.1;
        built.ledDomeMat.emissiveIntensity = 0.15 + glow * 2.6;
      }

      // Live Servo horn angle
      if (built.hornMesh) {
        const angleDeg = simResult.servoAngle[comp.instanceId] ?? comp.props.servoAngleDeg ?? 90;
        built.hornMesh.rotation.y = ((angleDeg - 90) * Math.PI) / 180;
      }

      // Switch state lever
      if (built.switchLever) {
        built.switchLever.rotation.z = comp.props.closed === false ? 0.55 : -0.55;
      }

      // Highlight pending wire start pin
      if (pendingWireStart && pendingWireStart.instanceId === comp.instanceId) {
        const pm = built.pinMarkers.get(pendingWireStart.pinId);
        if (pm) {
          pm.scale.setScalar(1.65);
          (pm.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4;
        }
      }

      refs.builtMap.set(comp.instanceId, built);
      refs.compLayer.add(built.group);
    }

    // Rebuild 3D catenary wires
    while (refs.wireLayer.children.length > 0) {
      const child = refs.wireLayer.children[0] as THREE.Mesh;
      child.geometry?.dispose();
      refs.wireLayer.remove(child);
    }

    for (const w of wires) {
      const fromComp = components.find((c) => c.instanceId === w.fromInstanceId);
      const toComp = components.find((c) => c.instanceId === w.toInstanceId);
      if (!fromComp || !toComp) continue;
      const pA = getWorldPinPosition(fromComp, w.fromPinId);
      const pB = getWorldPinPosition(toComp, w.toPinId);
      const wireMesh = buildWireTube3D(
        new THREE.Vector3(pA[0], pA[1] + 0.15, pA[2]),
        new THREE.Vector3(pB[0], pB[1] + 0.15, pB[2]),
        WIRE_COLORS[w.color].hex,
        w.id,
      );
      refs.wireLayer.add(wireMesh);
    }

    refs.requestRender();
  }, [components, wires, selectedInstanceId, pendingWireStart, simRunning, simResult]);

  return (
    <div
      ref={mountRef}
      data-testid="universe-3d-canvas"
      className="w-full h-full relative select-none cursor-grab active:cursor-grabbing"
    />
  );
}
