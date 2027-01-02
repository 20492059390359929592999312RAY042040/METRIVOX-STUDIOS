import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  List,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PROJECTS } from '../../data/projects';
import type { ProjectId, ProjectRecord } from '../../types/studio';
import {
  buildMetrivoxCore,
  buildMysteryPlanet,
  buildPartnerSculpture,
  buildProjectSculpture,
  EDUCATION_NODES,
  MYSTERY_PLANETS,
  type MysteryPlanetSpec,
  type PartnerNodeSpec,
  type SculptureHandle,
} from './universeSculptures';
import { UniverseFallback } from './UniverseFallback';
import { useDiscovery } from '../easter-eggs/DiscoveryProvider';

interface ProjectUniverseProps {
  compact?: boolean;
  heroBackdrop?: boolean;
  onSwitchToList?: () => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 3.6, 10.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.1, 0);

// Pre-allocated math helpers outside the render loop (zero GC churn)
const _tempTarget = new THREE.Vector3();
const _tempCamGoal = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _dirVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function ProjectUniverse({
  compact = false,
  heroBackdrop = false,
  onSwitchToList,
}: ProjectUniverseProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { unlock } = useDiscovery();

  const [webglFailed, setWebglFailed] = useState(false);
  const [selected, setSelected] = useState<ProjectRecord | null>(null);
  const [selectedMystery, setSelectedMystery] = useState<MysteryPlanetSpec | null>(null);
  const [selectedPartner, setSelectedPartner] = useState<PartnerNodeSpec | null>(null);
  const [hovered, setHovered] = useState<ProjectRecord | null>(null);
  const [hoveredMystery, setHoveredMystery] = useState<MysteryPlanetSpec | null>(null);
  const [hoveredPartner, setHoveredPartner] = useState<PartnerNodeSpec | null>(null);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [hudHidden, setHudHidden] = useState(false);

  // Refs synced into the WebGL loop so React state never tears down the renderer
  const autoOrbitRef = useRef(autoOrbit);
  const selectedRef = useRef<ProjectId | null>(null);
  const hoveredRef = useRef<ProjectId | null>(null);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const unlockRef = useRef(unlock);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    selectedRef.current = selected?.slug ?? null;
  }, [selected]);

  useEffect(() => {
    hoveredRef.current = hovered?.slug ?? null;
  }, [hovered]);

  useEffect(() => {
    unlockRef.current = unlock;
  }, [unlock]);

  const selectedPartnerRef = useRef<string | null>(null);
  const hoveredPartnerRef = useRef<string | null>(null);

  useEffect(() => {
    selectedPartnerRef.current = selectedPartner?.id ?? null;
  }, [selectedPartner]);

  useEffect(() => {
    hoveredPartnerRef.current = hoveredPartner?.id ?? null;
  }, [hoveredPartner]);

  function focusPartner(partner: PartnerNodeSpec) {
    setSelected(null);
    setSelectedMystery(null);
    setSelectedPartner(partner);
    setAutoOrbit(false);
    const nodePos = new THREE.Vector3(...partner.position);
    _dirVec.copy(nodePos).normalize();
    if (_dirVec.lengthSq() < 0.01) _dirVec.set(0, 0, -1);
    cameraGoalRef.current = {
      pos: nodePos.clone().addScaledVector(_dirVec, 3.6).add(new THREE.Vector3(0, 0.95, 0)),
      target: nodePos,
    };
  }

  function focusProject(project: ProjectRecord | null) {
    setSelectedMystery(null);
    setSelectedPartner(null);
    if (!project) {
      setSelected(null);
      cameraGoalRef.current = {
        pos: DEFAULT_CAM_POS.clone(),
        target: DEFAULT_TARGET.clone(),
      };
      return;
    }

    setSelected(project);
    setAutoOrbit(false);
    const [x, y, z] = project.orbitPosition;
    const nodePos = new THREE.Vector3(x, y, z);
    _dirVec.copy(nodePos).normalize();
    if (_dirVec.lengthSq() < 0.01) _dirVec.set(0, 0, 1);

    const camPos = nodePos
      .clone()
      .addScaledVector(_dirVec, 3.6)
      .add(new THREE.Vector3(0, 0.95, 0));

    cameraGoalRef.current = {
      pos: camPos,
      target: nodePos,
    };

    unlockRef.current('first_contact');

    if (heroBackdrop) {
      navigate(`/projects/${project.slug}`);
      return;
    }
  }

  // Keyboard shortcut H to toggle Cinema / Zen HUD
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.key.toLowerCase() === 'h') {
        setHudHidden((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const testCanvas = document.createElement('canvas');
    const hasWebGL = Boolean(
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl')
    );
    if (!hasWebGL) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x031138);
    scene.fog = new THREE.FogExp2(0x031138, 0.028);

    // Studio Environment Map (RoomEnvironment + PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      80
    );
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = !heroBackdrop;
    controls.minDistance = 4.2;
    controls.maxDistance = 17;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();

    controls.addEventListener('start', () => {
      cameraGoalRef.current = null;
    });

    // Warm/Cool 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x88b4f8, 0x10131a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.45);
    rimLight.position.set(-10, 5, -9);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x22d3ee, 3.2, 16, 1.6);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // Organized 3-Tier Orbital Guide Rings:
    // Tier 1 (r=3.8): Studio Core  |  Tier 2 (r=5.4): Education Orbit  |  Tier 3 (r=7.8): Dark Sector
    const orbitTiers: Array<{ radius: number; color: number; opacity: number; y: number }> = [
      { radius: 3.8, color: 0x3b82f6, opacity: 0.26, y: -1.65 },
      { radius: 5.4, color: 0x34d399, opacity: 0.24, y: -1.65 },
      { radius: 7.8, color: 0x6366f1, opacity: 0.2, y: -1.65 },
    ];
    orbitTiers.forEach(({ radius, color, opacity, y }) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i += 1) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      scene.add(new THREE.Line(geo, mat));
    });

    // Starfield dust points
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const r = 10 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbe8ff,
      size: 0.08,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Central Metrivox Core Monolith
    const core = buildMetrivoxCore();
    scene.add(core.group);

    // Build all 5 Project Sculptures + Energy Threads + Traveling Pulse Particles
    const handles = new Map<ProjectId, SculptureHandle>();
    const hitMeshes: THREE.Mesh[] = [];
    const threadPulses: Array<{
      curve: THREE.CatmullRomCurve3;
      mesh: THREE.Mesh;
      offset: number;
      speed: number;
      slug: ProjectId;
    }> = [];
    const threadMats = new Map<ProjectId, THREE.MeshBasicMaterial>();

    PROJECTS.forEach((project, idx) => {
      const sculpture = buildProjectSculpture(project.slug, project.accent);
      const [x, y, z] = project.orbitPosition;
      sculpture.group.position.set(x, y, z);
      scene.add(sculpture.group);
      handles.set(project.slug, sculpture);
      hitMeshes.push(sculpture.hitMesh);

      // Curved Thread from Core -> Project Node
      const mid = new THREE.Vector3(x * 0.5, y * 0.5 + 0.75 * (idx % 2 === 0 ? 1 : -1), z * 0.5);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        mid,
        new THREE.Vector3(x, y, z),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.018, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(project.accent),
        transparent: true,
        opacity: 0.36,
      });
      threadMats.set(project.slug, tubeMat);
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Traveling Energy Pulse Orb along thread
      const pulseMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(project.accent) })
      );
      scene.add(pulseMesh);
      threadPulses.push({
        curve,
        mesh: pulseMesh,
        offset: idx * 0.2,
        speed: 0.24 + idx * 0.03,
        slug: project.slug,
      });

      // Soft constellation thread to next project
      const next = PROJECTS[(idx + 1) % PROJECTS.length];
      const [nx, ny, nz] = next.orbitPosition;
      const arcCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, y, z),
        new THREE.Vector3((x + nx) * 0.5, Math.max(y, ny) + 0.45, (z + nz) * 0.5),
        new THREE.Vector3(nx, ny, nz),
      ]);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(28));
      scene.add(
        new THREE.Line(
          arcGeo,
          new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.14 })
        )
      );
    });

    // Education Orbit Ring — AgroPulse Edu & SkyFall Education
    const partnerHandles = new Map<string, SculptureHandle>();
    const partnerThreads = new Map<string, THREE.MeshBasicMaterial>();
    const partnerPulses: Array<{
      id: string;
      curve: THREE.CatmullRomCurve3;
      mesh: THREE.Mesh;
      offset: number;
      speed: number;
    }> = [];

    EDUCATION_NODES.forEach((spec, idx) => {
      const pHandle = buildPartnerSculpture(spec);
      pHandle.group.position.set(...spec.position);
      scene.add(pHandle.group);
      hitMeshes.push(pHandle.hitMesh);
      partnerHandles.set(spec.id, pHandle);

      const pCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(
          spec.position[0] * 0.5,
          spec.position[1] * 0.5 + (idx % 2 === 0 ? 0.65 : 0.8),
          spec.position[2] * 0.5,
        ),
        new THREE.Vector3(...spec.position),
      ]);
      const pThreadMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.accent),
        transparent: true,
        opacity: 0.4,
      });
      partnerThreads.set(spec.id, pThreadMat);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(pCurve, 36, 0.018, 6, false), pThreadMat));

      const pPulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.accent) }),
      );
      scene.add(pPulse);
      partnerPulses.push({
        id: spec.id,
        curve: pCurve,
        mesh: pPulse,
        offset: 0.25 + idx * 0.4,
        speed: 0.26 + idx * 0.04,
      });
    });

    // Subtle bridge arc connecting AgroPulse Edu & SkyFall Education in the Education Orbit
    if (EDUCATION_NODES.length >= 2) {
      const [a, b] = EDUCATION_NODES;
      const eduArc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...a.position),
        new THREE.Vector3(
          (a.position[0] + b.position[0]) * 0.5,
          Math.max(a.position[1], b.position[1]) + 0.55,
          Math.min(a.position[2], b.position[2]) - 1.15,
        ),
        new THREE.Vector3(...b.position),
      ]);
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(eduArc.getPoints(36)),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 }),
        ),
      );
    }

    // 5 Dark '?' Mystery Planets in the outer ring
    const mysteryHandles: Array<{ spec: MysteryPlanetSpec; handle: SculptureHandle }> = [];
    MYSTERY_PLANETS.forEach((spec) => {
      const mHandle = buildMysteryPlanet(spec);
      mHandle.group.position.set(spec.position[0], spec.position[1], spec.position[2]);
      scene.add(mHandle.group);
      hitMeshes.push(mHandle.hitMesh);
      mysteryHandles.push({ spec, handle: mHandle });
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting setup restricted to dedicated proxy layer 1
    _raycaster.layers.set(1);
    let lastHoverTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    function updatePointer(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerMove(event: PointerEvent) {
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;

      updatePointer(event);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);

      if (hits.length > 0) {
        const partnerId = hits[0].object.userData.partnerId as string | undefined;
        const mysteryId = hits[0].object.userData.mysteryId as string | undefined;
        if (partnerId) {
          const p = EDUCATION_NODES.find((node) => node.id === partnerId) ?? null;
          renderer.domElement.style.cursor = 'pointer';
          setHovered(null);
          setHoveredMystery(null);
          setHoveredPartner(p);
        } else if (mysteryId) {
          const m = MYSTERY_PLANETS.find((p) => p.id === mysteryId) ?? null;
          renderer.domElement.style.cursor = 'pointer';
          setHovered(null);
          setHoveredPartner(null);
          setHoveredMystery(m);
        } else {
          const slug = hits[0].object.userData.projectSlug as ProjectId;
          const proj = PROJECTS.find((p) => p.slug === slug) ?? null;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredMystery(null);
          setHoveredPartner(null);
          if (hoveredRef.current !== slug) {
            setHovered(proj);
          }
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredMystery(null);
        setHoveredPartner(null);
        if (hoveredRef.current !== null) {
          setHovered(null);
        }
      }
    }

    function onPointerDown(event: PointerEvent) {
      pointerDownPos = { x: event.clientX, y: event.clientY };
    }

    function onPointerUp(event: PointerEvent) {
      const dx = event.clientX - pointerDownPos.x;
      const dy = event.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return; // ignore drags

      updatePointer(event);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const partnerId = hits[0].object.userData.partnerId as string | undefined;
        const mysteryId = hits[0].object.userData.mysteryId as string | undefined;
        if (partnerId) {
          const p = EDUCATION_NODES.find((node) => node.id === partnerId);
          if (p) focusPartner(p);
        } else if (mysteryId) {
          const spec = MYSTERY_PLANETS.find((p) => p.id === mysteryId);
          if (spec) {
            setSelected(null);
            setSelectedPartner(null);
            setSelectedMystery(spec);
            setAutoOrbit(false);
            const nodePos = new THREE.Vector3(...spec.position);
            _dirVec.copy(nodePos).normalize();
            cameraGoalRef.current = {
              pos: nodePos.clone().addScaledVector(_dirVec, 3.2).add(new THREE.Vector3(0, 0.7, 0)),
              target: nodePos,
            };
          }
        } else {
          const slug = hits[0].object.userData.projectSlug as ProjectId;
          const proj = PROJECTS.find((p) => p.slug === slug);
          if (proj) {
            focusProject(proj);
          }
        }
      }
    }

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    function onResize() {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    // Render loop with proper software WebGL pacing via fenceSync
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      elapsed += delta;

      // Animate core prism & rings
      core.innerCore.rotation.y += delta * 0.7;
      core.ringA.rotation.z += delta * 0.25;
      core.ringB.rotation.y -= delta * 0.34;
      stars.rotation.y += delta * 0.015;

      // Gentle auto-orbit when idle
      if (autoOrbitRef.current && !cameraGoalRef.current && !isSoftwareGl) {
        const angle = delta * 0.11;
        const cx = camera.position.x - controls.target.x;
        const cz = camera.position.z - controls.target.z;
        camera.position.x = controls.target.x + cx * Math.cos(angle) - cz * Math.sin(angle);
        camera.position.z = controls.target.z + cx * Math.sin(angle) + cz * Math.cos(angle);
      }

      // Smooth damped camera transition
      const goal = cameraGoalRef.current;
      if (goal) {
        if (isSoftwareGl) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          cameraGoalRef.current = null;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, 4.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, 4.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, 4.5, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 5.0, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 5.0, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 5.0, delta);

          _tempCamGoal.copy(goal.pos);
          _tempTarget.copy(goal.target);
          if (
            camera.position.distanceTo(_tempCamGoal) < 0.04 &&
            controls.target.distanceTo(_tempTarget) < 0.04
          ) {
            cameraGoalRef.current = null;
          }
        }
      }

      // Animate individual project sculptures + hover/selection illumination
      PROJECTS.forEach((project, idx) => {
        const handle = handles.get(project.slug);
        if (!handle) return;

        const isFocused = selectedRef.current === project.slug;
        const isHovered = hoveredRef.current === project.slug;

        handle.group.position.y =
          project.orbitPosition[1] + Math.sin(elapsed * 0.9 + idx * 1.4) * 0.12;

        if (handle.spinTarget) {
          handle.spinTarget.rotation.y += delta * (isFocused || isHovered ? 0.9 : 0.28);
        }
        if (handle.secondarySpin) {
          handle.secondarySpin.rotation.x += delta * 0.65;
          handle.secondarySpin.rotation.y += delta * 0.5;
        }
        if (handle.halo) {
          handle.halo.rotation.z += delta * 0.45;
        }
        if (handle.beacon) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
          (handle.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity =
            1.1 + pulse * 1.8;
        }

        const targetScale = isFocused ? 1.24 : isHovered ? 1.14 : 1.0;
        const s = THREE.MathUtils.damp(handle.group.scale.x, targetScale, 6, delta);
        handle.group.scale.setScalar(s);

        handle.emissiveMaterials.forEach((mat) => {
          const targetEmissive = isFocused ? 1.7 : isHovered ? 1.3 : 0.72;
          mat.emissiveIntensity = THREE.MathUtils.damp(
            mat.emissiveIntensity,
            targetEmissive,
            6,
            delta
          );
        });

        const tMat = threadMats.get(project.slug);
        if (tMat) {
          tMat.opacity = isFocused ? 0.92 : isHovered ? 0.74 : 0.34;
        }
      });

      // Animate Education Orbit sculptures & energy pulses
      EDUCATION_NODES.forEach((spec, idx) => {
        const pHandle = partnerHandles.get(spec.id);
        if (!pHandle) return;
        const isPFocused = selectedPartnerRef.current === spec.id;
        const isPHovered = hoveredPartnerRef.current === spec.id;
        pHandle.group.position.y = spec.position[1] + Math.sin(elapsed * 0.82 + idx * 1.6) * 0.14;
        if (pHandle.spinTarget) {
          pHandle.spinTarget.rotation.y += delta * (isPFocused || isPHovered ? 0.85 : 0.3);
        }
        if (pHandle.halo) {
          pHandle.halo.rotation.y += delta * (idx % 2 === 0 ? 0.52 : -0.46);
        }
        if (pHandle.beacon) {
          const glow = 0.5 + 0.5 * Math.sin(elapsed * 2.8 + idx);
          (pHandle.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.68 + glow * 0.85;
        }
        const pScale = THREE.MathUtils.damp(
          pHandle.group.scale.x,
          isPFocused ? 1.24 : isPHovered ? 1.14 : 1.0,
          6,
          delta,
        );
        pHandle.group.scale.setScalar(pScale);
        const tMat = partnerThreads.get(spec.id);
        if (tMat) tMat.opacity = isPFocused ? 0.92 : isPHovered ? 0.74 : 0.38;
      });
      partnerPulses.forEach((pulse) => {
        pulse.curve.getPointAt((elapsed * pulse.speed + pulse.offset) % 1, pulse.mesh.position);
        const active =
          selectedPartnerRef.current === pulse.id || hoveredPartnerRef.current === pulse.id;
        pulse.mesh.scale.setScalar(active ? 1.55 : 0.95);
      });

      // Gently drift & spin the 5 dark '?' mystery planets
      mysteryHandles.forEach(({ spec, handle }, idx) => {
        handle.group.position.y = spec.position[1] + Math.sin(elapsed * 0.55 + idx * 1.9) * 0.2;
        if (handle.spinTarget) handle.spinTarget.rotation.y += delta * 0.16;
        if (handle.halo) handle.halo.rotation.z -= delta * 0.22;
      });

      // Advance traveling light pulses along curved threads
      threadPulses.forEach((pulse) => {
        const t = (elapsed * pulse.speed + pulse.offset) % 1;
        pulse.curve.getPointAt(t, pulse.mesh.position);
        const active =
          selectedRef.current === pulse.slug || hoveredRef.current === pulse.slug;
        pulse.mesh.scale.setScalar(active ? 1.55 : 0.95);
      });

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return <UniverseFallback compact={compact} reason="Interactive 2D mode" />;
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#031138] ${
        heroBackdrop
          ? 'h-full min-h-[calc(100svh-72px)]'
          : compact
            ? 'h-[520px] border border-line shadow-[0_24px_80px_rgba(0,10,48,0.65)] sm:h-[580px]'
            : 'h-[calc(100vh-72px)] min-h-[600px] border-y border-line'
      }`}
    >
      {/* Dedicated empty Three.js WebGL canvas mount */}
      <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D Project Universe" />

      {/* Minimal Top-Left Label */}
      {!heroBackdrop ? (
        <div className="pointer-events-none absolute top-4 left-4 z-10 sm:top-5 sm:left-5">
          <p className="font-mono text-[10px] tracking-[0.12em] text-mv-cyan uppercase">
            Metrivox Universe
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">
            Drag to orbit &middot; Scroll to zoom &middot; Click a sculpture
          </p>
        </div>
      ) : null}

      {/* Hover Tooltip (Minimal, non-blocking) */}
      {hovered && hovered.slug !== selected?.slug ? (
        <div className="pointer-events-none absolute top-4 right-4 z-10 border border-line-hi bg-[#041856]/95 px-3.5 py-2 chamfer-sm sm:top-5 sm:right-5">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2"
              style={{ backgroundColor: hovered.accent }}
              aria-hidden="true"
            />
            <span className="font-display text-xs font-bold text-white">
              {hovered.name}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-fg-muted">{hovered.category}</p>
        </div>
      ) : hoveredPartner ? (
        <div
          className={`pointer-events-none absolute top-4 right-4 z-10 border px-3.5 py-2 sm:top-5 sm:right-5 ${
            hoveredPartner.id === 'skyfall-edu'
              ? 'border-sky-400/60 bg-[#051226]/95'
              : 'border-emerald-400/60 bg-[#051a12]/95'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2"
              style={{ backgroundColor: hoveredPartner.accent }}
              aria-hidden="true"
            />
            <span className="font-display text-xs font-bold text-white">{hoveredPartner.name}</span>
          </div>
          <p
            className={`mt-0.5 text-[11px] ${
              hoveredPartner.id === 'skyfall-edu' ? 'text-sky-200' : 'text-emerald-200'
            }`}
          >
            {hoveredPartner.category}
          </p>
        </div>
      ) : hoveredMystery ? (
        <div className="pointer-events-none absolute top-4 right-4 z-10 border border-indigo-400/50 bg-[#050814]/95 px-3.5 py-2 sm:top-5 sm:right-5">
          <span className="font-mono text-xs font-bold text-slate-200">{hoveredMystery.label}</span>
          <p className="mt-0.5 font-mono text-[10px] uppercase text-indigo-300">Unannounced</p>
        </div>
      ) : null}

      {/* Education Orbit Quick Panel */}
      {selectedPartner && !hudHidden && !heroBackdrop ? (
        <div
          className={`absolute right-4 bottom-24 left-4 z-20 mx-auto max-w-sm border p-5 shadow-2xl sm:right-5 sm:left-auto sm:mx-0 ${
            selectedPartner.id === 'skyfall-edu'
              ? 'border-sky-400/60 bg-[#051226]/95'
              : 'border-emerald-400/60 bg-[#061c14]/95'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-mono text-[10px] tracking-[0.12em] uppercase ${
                selectedPartner.id === 'skyfall-edu' ? 'text-sky-300' : 'text-emerald-300'
              }`}
            >
              {selectedPartner.category}
            </span>
            <button
              type="button"
              onClick={() => focusProject(null)}
              className="cursor-pointer font-mono text-[10px] text-fg-muted hover:text-white"
            >
              Close
            </button>
          </div>
          <h3 className="anton-display mt-2 text-3xl" style={{ color: selectedPartner.accent }}>
            {selectedPartner.name}
          </h3>
          <p
            className={`mt-2 text-xs leading-relaxed ${
              selectedPartner.id === 'skyfall-edu' ? 'text-sky-100/90' : 'text-emerald-100/90'
            }`}
          >
            {selectedPartner.description}
          </p>
        </div>
      ) : null}

      {/* Mystery Planet Quick Panel */}
      {selectedMystery && !hudHidden && !heroBackdrop ? (
        <div className="absolute right-4 bottom-24 left-4 z-20 mx-auto max-w-sm border border-indigo-400/50 bg-[#050814]/95 p-5 shadow-2xl sm:right-5 sm:left-auto sm:mx-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.12em] text-indigo-300 uppercase">
              Dark Sector
            </span>
            <button
              type="button"
              onClick={() => focusProject(null)}
              className="cursor-pointer font-mono text-[10px] text-fg-muted hover:text-white"
            >
              Close
            </button>
          </div>
          <h3 className="anton-display mt-2 text-3xl text-white">{selectedMystery.label}</h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Something dark sits in the outer orbit. Nothing confirmed yet — check back as
            Metrivox Studios grows.
          </p>
          <div className="mt-4 border-t border-indigo-400/20 pt-3">
            <Link
              to="/deep-space"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-indigo-300/90 uppercase transition-colors hover:text-white"
            >
              <span>Uncharted Sky</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}

      {/* Focused Project Quick Card (Lower-Right / Stacked Cleanly Above Dock) */}
      {selected && !hudHidden && !heroBackdrop ? (
        <div className="absolute right-4 bottom-24 left-4 z-20 mx-auto max-w-sm border border-line-hi bg-[#041856]/95 p-5 shadow-2xl chamfer-corner sm:right-5 sm:left-auto sm:mx-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.1em] text-fg-subtle uppercase">
              Node {selected.code} &middot; {selected.status}
            </span>
            <button
              type="button"
              onClick={() => focusProject(null)}
              className="cursor-pointer font-mono text-[10px] text-fg-muted hover:text-white"
            >
              Close
            </button>
          </div>

          <h3
            className="mt-2 font-display text-2xl font-extrabold tracking-tight"
            style={{ color: selected.accent }}
          >
            {selected.name}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-fg-muted">
            {selected.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/projects/${selected.slug}`)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-white px-4 font-display text-[11px] font-bold tracking-[0.06em] uppercase text-void transition-colors hover:bg-mv-cyan"
            >
              <span>Enter Project</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {selected.externalUrl ? (
              <a
                href={selected.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1 border border-line-hi px-3 font-mono text-[11px] text-mv-cyan hover:border-mv-cyan hover:text-white"
              >
                <span>Live</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Unified Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
      {!heroBackdrop ? (
      <div className="pointer-events-none absolute right-0 bottom-4 left-0 z-20 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setHudHidden((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex h-7 cursor-pointer items-center gap-1.5 border border-line bg-[#041856]/95 px-3 font-mono text-[10px] tracking-[0.08em] text-fg-muted uppercase transition-colors hover:border-mv-cyan hover:text-white"
        >
          {hudHidden ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudHidden ? (
          <div className="pointer-events-auto flex max-w-[min(1040px,96vw)] flex-wrap items-center justify-center gap-1.5 border border-line-hi bg-[#041856]/95 p-1.5 shadow-2xl chamfer-sm">
            <span className="hidden pl-2 pr-1 font-mono text-[9px] tracking-[0.12em] text-fg-subtle uppercase md:inline-block">
              Studio
            </span>
            {PROJECTS.map((project) => {
              const active = selected?.slug === project.slug;
              return (
                <button
                  key={project.slug}
                  type="button"
                  onClick={() => focusProject(project)}
                  className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 font-display text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-white bg-white text-void'
                      : 'border-transparent text-fg-muted hover:border-line-hi hover:text-white'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0"
                    style={{ backgroundColor: active ? '#05070C' : project.accent }}
                    aria-hidden="true"
                  />
                  <span>{project.name}</span>
                </button>
              );
            })}

            <span className="mx-1 hidden h-4 w-px bg-line sm:inline-block" aria-hidden="true" />
            <span className="hidden pr-1 font-mono text-[9px] tracking-[0.12em] text-emerald-300/80 uppercase md:inline-block">
              Education
            </span>
            {EDUCATION_NODES.map((node) => {
              const active = selectedPartner?.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => focusPartner(node)}
                  className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 font-display text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-white bg-white text-void'
                      : 'border-transparent text-fg-muted hover:border-sky-400/60 hover:text-white'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0"
                    style={{ backgroundColor: active ? '#05070C' : node.accent }}
                    aria-hidden="true"
                  />
                  <span>{node.name}</span>
                </button>
              );
            })}

            <span className="mx-1 hidden h-4 w-px bg-line sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setAutoOrbit((prev) => !prev)}
              aria-label={autoOrbit ? 'Pause orbit rotation' : 'Resume orbit rotation'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-line text-fg-muted transition-colors hover:border-mv-cyan hover:text-white"
            >
              {autoOrbit ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoOrbit(true);
                focusProject(null);
              }}
              aria-label="Reset camera view"
              title="Reset view"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-line text-fg-muted transition-colors hover:border-mv-cyan hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            {onSwitchToList ? (
              <button
                type="button"
                onClick={onSwitchToList}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-line px-2.5 font-mono text-[10px] text-fg-muted transition-colors hover:border-mv-cyan hover:text-white"
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            ) : null}

            <Link
              to="/deep-space"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 border border-sky-400/50 bg-sky-500/10 px-2.5 font-mono text-[10px] tracking-[0.06em] text-sky-200 uppercase transition-colors hover:border-sky-300 hover:bg-sky-400 hover:text-[#02081a]"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Star Atlas</span>
            </Link>
          </div>
        ) : null}
      </div>
      ) : null}
    </div>
  );
}
