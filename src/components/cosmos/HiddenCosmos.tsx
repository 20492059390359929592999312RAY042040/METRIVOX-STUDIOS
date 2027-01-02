import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  CONSTELLATIONS,
  SOLAR_WORLDS,
  type ConstellationSpec,
  type SolarWorldSpec,
} from './cosmosData';
import {
  createEarthTextures,
  createMilkyWayDomeTexture,
  createSaturnRingTexture,
  createWorldTexture,
} from './cosmosTextures';

// Pre-allocated math helpers outside the render loop
const _tempTarget = new THREE.Vector3();
const _tempCamGoal = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _worldPos = new THREE.Vector3();
const _dirVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();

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

function createTextSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text.toUpperCase(), 160, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.4, 1.48, 1);
  return sprite;
}

/** Fix UV mapping on RingGeometry so radial gradient textures map cleanly from inner->outer edge */
function makeRadialRingGeo(inner: number, outer: number, segments = 96): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(inner, outer, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v3.fromBufferAttribute(pos, i);
    const u = (v3.length() - inner) / Math.max(outer - inner, 0.001);
    uv.setXY(i, u, 0.5);
  }
  return geo;
}

/** Subtle Fresnel blue atmosphere glow shader for Earth & gas worlds */
function createAtmosphereMaterial(hexColor: number, intensity = 0.75): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(hexColor) },
      intensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float rim = 1.0 - max(dot(vNormal, viewDir), 0.0);
        float alpha = pow(rim, 3.2) * intensity;
        gl_FragColor = vec4(glowColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

const DEFAULT_CAM_POS = new THREE.Vector3(6.5, 9.2, 22.8);
const DEFAULT_TARGET = new THREE.Vector3(1.5, 0.2, 0.5);

type FocusSelection =
  | { type: 'planet'; item: SolarWorldSpec }
  | { type: 'constellation'; item: ConstellationSpec }
  | null;

export default function HiddenCosmos() {
  const mountRef = useRef<HTMLDivElement>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [orbitsActive, setOrbitsActive] = useState(true);
  const [showLines, setShowLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [hudHidden, setHudHidden] = useState(false);
  const [dockTab, setDockTab] = useState<'planets' | 'constellations'>('planets');
  const [selected, setSelected] = useState<FocusSelection>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const orbitsActiveRef = useRef(orbitsActive);
  const showLinesRef = useRef(showLines);
  const showLabelsRef = useRef(showLabels);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const followPlanetIdRef = useRef<string | null>(null);
  const planetGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const constellationCentersRef = useRef<Map<string, THREE.Vector3>>(new Map());

  useEffect(() => {
    orbitsActiveRef.current = orbitsActive;
  }, [orbitsActive]);

  useEffect(() => {
    showLinesRef.current = showLines;
  }, [showLines]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  function resetView() {
    setSelected(null);
    followPlanetIdRef.current = null;
    cameraGoalRef.current = {
      pos: DEFAULT_CAM_POS.clone(),
      target: DEFAULT_TARGET.clone(),
    };
  }

  function focusPlanet(spec: SolarWorldSpec) {
    setSelected({ type: 'planet', item: spec });
    followPlanetIdRef.current = spec.id;
    const grp = planetGroupsRef.current.get(spec.id);
    const target = grp ? grp.position.clone() : new THREE.Vector3(0, 0, 0);
    const dist = Math.max(spec.size * (spec.id === 'earth' ? 3.2 : spec.hasRing ? 4.4 : 3.9), 2.8);
    _dirVec.copy(target);
    if (_dirVec.lengthSq() < 0.01) _dirVec.set(0.3, 0.35, 1).normalize();
    else _dirVec.normalize();
    // Side-lit 3/4 view so Earth's continents + terminator + atmosphere shine!
    const sideOffset = new THREE.Vector3(-_dirVec.z, 0.32, _dirVec.x).normalize();
    cameraGoalRef.current = {
      pos: target
        .clone()
        .addScaledVector(sideOffset, dist * 0.72)
        .addScaledVector(_dirVec, dist * 0.68)
        .add(new THREE.Vector3(0, spec.size * 0.65, 0)),
      target,
    };
  }

  function focusConstellation(spec: ConstellationSpec) {
    setSelected({ type: 'constellation', item: spec });
    followPlanetIdRef.current = null;
    const center =
      constellationCentersRef.current.get(spec.id)?.clone() ?? new THREE.Vector3(...spec.center);
    const inward = center.clone().normalize().multiplyScalar(-18);
    cameraGoalRef.current = {
      pos: center.clone().add(inward),
      target: center,
    };
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.key.toLowerCase() === 'h') setHudHidden((prev) => !prev);
      if (event.key.toLowerCase() === 'e') {
        const earth = SOLAR_WORLDS.find((w) => w.id === 'earth');
        if (earth) focusPlanet(earth);
      }
      if (event.key === 'Escape') resetView();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) {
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
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040c);
    scene.fog = new THREE.FogExp2(0x02040c, 0.0022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      420,
    );
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 88;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();

    controls.addEventListener('start', () => {
      cameraGoalRef.current = null;
      followPlanetIdRef.current = null;
    });

    // Warm sun point light + subtle cool starlight fill so dark sides still read clearly
    scene.add(new THREE.HemisphereLight(0x88b4f8, 0x0b1026, 0.85));
    const sunLight = new THREE.PointLight(0xfff4d4, 28, 72, 0.55);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);
    const rimFill = new THREE.DirectionalLight(0x60a5fa, 0.72);
    rimFill.position.set(-28, 18, -24);
    scene.add(rimFill);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // 0. Panoramic 360° Milky Way Sky Dome (Great Rift dust lanes + Sagittarius core!)
    const milkyWayTex = createMilkyWayDomeTexture();
    const milkyWayDome = new THREE.Mesh(
      new THREE.SphereGeometry(185, 64, 48),
      new THREE.MeshBasicMaterial({
        map: milkyWayTex,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    milkyWayDome.rotation.z = 0.42;
    milkyWayDome.rotation.y = 0.7;
    scene.add(milkyWayDome);

    // 1. Dense multi-temperature starfield (4,200 stars, concentrated along the galactic plane!)
    const starCount = 4200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const spectral = [
      new THREE.Color(0xbfdbfe),
      new THREE.Color(0xffffff),
      new THREE.Color(0x93c5fd),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xfdba74),
      new THREE.Color(0xe0e7ff),
    ];
    for (let i = 0; i < starCount; i += 1) {
      const inBand = i < 2400;
      const r = 48 + Math.random() * 112;
      const theta = Math.random() * Math.PI * 2;
      const phi = inBand
        ? Math.PI * 0.5 + (Math.random() + Math.random() - 1) * 0.28
        : Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const c = spectral[Math.floor(Math.random() * spectral.length)];
      const b = 0.58 + Math.random() * 0.42;
      starCol[i * 3] = c.r * b;
      starCol[i * 3 + 1] = c.g * b;
      starCol[i * 3 + 2] = c.b * b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const deepStars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.3,
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
        sizeAttenuation: true,
      }),
    );
    deepStars.rotation.z = 0.42;
    scene.add(deepStars);

    // 2. Layered Milky Way Nebula Ribbon
    const nebCount = 920;
    const nebPos = new Float32Array(nebCount * 3);
    const nebCol = new Float32Array(nebCount * 3);
    const nebPalette = [
      new THREE.Color(0x1d4ed8),
      new THREE.Color(0x4338ca),
      new THREE.Color(0x0284c7),
      new THREE.Color(0x7c3aed),
      new THREE.Color(0x38bdf8),
    ];
    for (let i = 0; i < nebCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spread = (Math.random() - 0.5) * 14;
      const r = 42 + Math.random() * 34;
      nebPos[i * 3] = Math.cos(a) * r;
      nebPos[i * 3 + 1] = spread + Math.sin(a * 2) * 8.5;
      nebPos[i * 3 + 2] = Math.sin(a) * r;
      const c = nebPalette[i % nebPalette.length];
      nebCol[i * 3] = c.r;
      nebCol[i * 3 + 1] = c.g;
      nebCol[i * 3 + 2] = c.b;
    }
    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    const nebulaBand = new THREE.Points(
      nebGeo,
      new THREE.PointsMaterial({
        size: 1.7,
        vertexColors: true,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    nebulaBand.rotation.z = 0.44;
    scene.add(nebulaBand);

    // 3. Full Solar System (Sun + Mercury + Venus + Detailed Earth + Mars + Jupiter + Saturn + Uranus + Neptune)
    const hitMeshes: THREE.Mesh[] = [];
    const planetHandles: Array<{
      spec: SolarWorldSpec;
      group: THREE.Group;
      body: THREE.Mesh;
      clouds?: THREE.Mesh;
      moonPivot?: THREE.Group;
      satellitePivot?: THREE.Group;
      ring?: THREE.Mesh;
      angle: number;
    }> = [];
    planetGroupsRef.current.clear();

    const moonTex = createWorldTexture('moon', maxAniso);

    SOLAR_WORLDS.forEach((spec) => {
      const grp = new THREE.Group();

      if (spec.orbitRadius > 0) {
        const orbitPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 128; i += 1) {
          const a = (i / 128) * Math.PI * 2;
          orbitPts.push(
            new THREE.Vector3(Math.cos(a) * spec.orbitRadius, spec.yOffset, Math.sin(a) * spec.orbitRadius),
          );
        }
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(orbitPts),
            new THREE.LineBasicMaterial({
              color: spec.id === 'earth' ? 0x38bdf8 : 0x3b82f6,
              transparent: true,
              opacity: spec.id === 'earth' ? 0.34 : 0.14,
            }),
          ),
        );
      }

      let body: THREE.Mesh;
      let clouds: THREE.Mesh | undefined;
      let ring: THREE.Mesh | undefined;
      let moonPivot: THREE.Group | undefined;
      let satellitePivot: THREE.Group | undefined;

      if (spec.id === 'sun') {
        const sunTex = createWorldTexture('sun', maxAniso);
        body = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size, 42, 42),
          new THREE.MeshBasicMaterial({ map: sunTex }),
        );
        grp.add(body);

        const coronaInner = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size * 1.18, 32, 32),
          new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        grp.add(coronaInner);

        const coronaOuter = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size * 1.48, 32, 32),
          createAtmosphereMaterial(0xfb923c, 0.55),
        );
        grp.add(coronaOuter);

        ring = new THREE.Mesh(
          new THREE.TorusGeometry(spec.size * 1.56, 0.025, 10, 80),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.26 }),
        );
        ring.rotation.x = Math.PI * 0.42;
        grp.add(ring);
      } else if (spec.id === 'earth') {
        // HIGH-DETAIL EARTH: Continents, ocean specular, bump relief, city lights, clouds, Fresnel sky halo, Moon & ISS
        const maps = createEarthTextures(maxAniso);
        body = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size, 48, 48),
          new THREE.MeshStandardMaterial({
            map: maps.albedo,
            bumpMap: maps.bump,
            bumpScale: 0.045,
            roughnessMap: maps.roughness,
            roughness: 0.85,
            metalness: 0.08,
            emissive: new THREE.Color(0xffbe66),
            emissiveMap: maps.night,
            emissiveIntensity: 0.55,
          }),
        );
        body.rotation.z = spec.axialTilt ?? 0.41;
        grp.add(body);

        // Rotating semi-transparent cloud shell
        clouds = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size * 1.022, 42, 42),
          new THREE.MeshStandardMaterial({
            map: maps.clouds,
            transparent: true,
            opacity: 0.82,
            depthWrite: false,
            roughness: 0.9,
          }),
        );
        clouds.rotation.z = spec.axialTilt ?? 0.41;
        grp.add(clouds);

        // Fresnel blue atmospheric halo shell
        const atmo = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size * 1.13, 36, 36),
          createAtmosphereMaterial(0x38bdf8, 0.85),
        );
        grp.add(atmo);

        // Earth's cratered Moon
        moonPivot = new THREE.Group();
        moonPivot.rotation.z = 0.09;
        const moon = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size * 0.24, 24, 24),
          new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.92, metalness: 0.04 }),
        );
        moon.position.set(spec.size * 2.15, 0.14, 0);
        moonPivot.add(moon);
        grp.add(moonPivot);

        // Passing low-orbit satellite beacon (tiny ISS tribute)
        satellitePivot = new THREE.Group();
        satellitePivot.rotation.x = 0.65;
        const satGroup = new THREE.Group();
        satGroup.position.set(spec.size * 1.24, 0, 0);
        const satCore = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.025, 0.025),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 }),
        );
        const satPanels = new THREE.Mesh(
          new THREE.BoxGeometry(0.015, 0.012, 0.14),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.6,
            metalness: 0.7,
            roughness: 0.3,
          }),
        );
        satGroup.add(satCore, satPanels);
        satellitePivot.add(satGroup);
        grp.add(satellitePivot);
      } else {
        const tex = createWorldTexture(spec.id, maxAniso);
        body = new THREE.Mesh(
          new THREE.SphereGeometry(spec.size, 36, 36),
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: spec.id === 'mercury' || spec.id === 'mars' ? 0.88 : 0.56,
            metalness: spec.id === 'mercury' ? 0.18 : 0.05,
          }),
        );
        if (spec.axialTilt) body.rotation.z = spec.axialTilt;
        grp.add(body);

        if (spec.id === 'venus' || spec.id === 'mars' || spec.id === 'neptune') {
          const haloCol = spec.id === 'venus' ? 0xfde68a : spec.id === 'mars' ? 0xf97316 : 0x60a5fa;
          grp.add(
            new THREE.Mesh(
              new THREE.SphereGeometry(spec.size * 1.11, 24, 24),
              createAtmosphereMaterial(haloCol, 0.35),
            ),
          );
        }

        if (spec.hasRing === 'saturn') {
          const ringGeo = makeRadialRingGeo(spec.size * 1.32, spec.size * 2.42, 96);
          const ringMat = new THREE.MeshStandardMaterial({
            map: createSaturnRingTexture(maxAniso),
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
            roughness: 0.65,
            metalness: 0.1,
            depthWrite: false,
          });
          ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = Math.PI * 0.44;
          ring.rotation.y = 0.28;
          grp.add(ring);
        } else if (spec.hasRing === 'uranus') {
          const ringGeo = makeRadialRingGeo(spec.size * 1.36, spec.size * 1.88, 72);
          const ringMat = new THREE.MeshStandardMaterial({
            color: 0xa5f3fc,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
          });
          ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.y = 0.42;
          ring.rotation.x = 0.18;
          grp.add(ring);
        }

        if (spec.moonCount && spec.moonCount > 0) {
          moonPivot = new THREE.Group();
          for (let m = 0; m < spec.moonCount; m += 1) {
            const ang = (m / spec.moonCount) * Math.PI * 2;
            const dist = spec.size * (1.7 + m * 0.45);
            const moon = new THREE.Mesh(
              new THREE.SphereGeometry(Math.max(spec.size * (0.14 - m * 0.02), 0.08), 14, 14),
              new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.9 }),
            );
            moon.position.set(Math.cos(ang) * dist, (m % 2 === 0 ? 1 : -1) * 0.12, Math.sin(ang) * dist);
            moonPivot.add(moon);
          }
          grp.add(moonPivot);
        }
      }

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(spec.size * 1.5, 0.95), 12, 12),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hit.userData.planetId = spec.id;
      hit.layers.set(1);
      grp.add(hit);
      hitMeshes.push(hit);

      grp.position.set(
        Math.cos(spec.angle) * spec.orbitRadius,
        spec.yOffset,
        Math.sin(spec.angle) * spec.orbitRadius,
      );
      scene.add(grp);
      planetGroupsRef.current.set(spec.id, grp);
      planetHandles.push({ spec, group: grp, body, clouds, moonPivot, satellitePivot, ring, angle: spec.angle });
    });

    // 4. Dense Main Asteroid Belt (260 irregular asteroids between Mars & Jupiter)
    const asteroidCount = 260;
    const asteroidGeo = new THREE.DodecahedronGeometry(0.1, 0);
    const asteroidMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.9,
      metalness: 0.18,
    });
    const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
    const beltTint = new THREE.Color();
    for (let i = 0; i < asteroidCount; i += 1) {
      const a = (i / asteroidCount) * Math.PI * 2 + Math.random() * 0.2;
      const r = 11.4 + Math.random() * 1.8;
      const y = (Math.random() - 0.5) * 1.1;
      _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      _dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      const s = 0.55 + Math.random() * 1.35;
      _dummy.scale.set(s, s * (0.6 + Math.random() * 0.65), s);
      _dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, _dummy.matrix);
      const shade = 0.45 + Math.random() * 0.5;
      beltTint.setRGB(shade * 0.84, shade * 0.82, shade * 0.8);
      asteroidBelt.setColorAt(i, beltTint);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    // 5. All 20 Interactive 3D Constellations surrounding the entire sky sphere
    const constellationLines: THREE.LineSegments[] = [];
    const constellationLabels: THREE.Sprite[] = [];
    constellationCentersRef.current.clear();

    CONSTELLATIONS.forEach((spec) => {
      const grp = new THREE.Group();
      const centerVec = new THREE.Vector3(...spec.center);
      grp.position.copy(centerVec);
      grp.lookAt(0, 0, 0);
      constellationCentersRef.current.set(spec.id, centerVec.clone());

      const starGeoNode = new THREE.SphereGeometry(0.32, 12, 12);
      const starMatNode = new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.accent) });
      const haloGeoNode = new THREE.SphereGeometry(0.74, 10, 10);
      const haloMatNode = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.accent),
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      spec.stars.forEach(([sx, sy, sz], idx) => {
        const s = idx === 0 ? 1.3 : 0.85 + (idx % 3) * 0.16;
        const node = new THREE.Mesh(starGeoNode, starMatNode);
        node.position.set(sx, sy, sz);
        node.scale.setScalar(s);
        grp.add(node);

        const halo = new THREE.Mesh(haloGeoNode, haloMatNode);
        halo.position.set(sx, sy, sz);
        halo.scale.setScalar(s);
        grp.add(halo);
      });

      const lineCoords: number[] = [];
      spec.edges.forEach(([a, b]) => {
        const pA = spec.stars[a];
        const pB = spec.stars[b];
        if (!pA || !pB) return;
        lineCoords.push(pA[0], pA[1], pA[2], pB[0], pB[1], pB[2]);
      });
      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
      const edgeLines = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({
          color: new THREE.Color(spec.accent),
          transparent: true,
          opacity: 0.65,
        }),
      );
      grp.add(edgeLines);
      constellationLines.push(edgeLines);

      const label = createTextSprite(spec.name, spec.accent);
      label.position.set(0, 5.2, 0);
      grp.add(label);
      constellationLabels.push(label);

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(5.0, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hit.userData.constellationId = spec.id;
      hit.layers.set(1);
      grp.add(hit);
      hitMeshes.push(hit);

      scene.add(grp);
    });

    // 6. Dual streaking Shooting Stars
    const meteors = [0, 1].map((idx) => {
      const posArr = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      const mat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      return {
        posArr,
        geo,
        mat,
        life: 0,
        timer: 2.0 + idx * 3.8,
        start: new THREE.Vector3(),
        vel: new THREE.Vector3(),
      };
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting on layer 1
    _raycaster.layers.set(1);
    let lastHover = 0;
    let downPos = { x: 0, y: 0 };

    function updatePointer(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerMove(event: PointerEvent) {
      const now = performance.now();
      if (now - lastHover < 45) return;
      lastHover = now;
      updatePointer(event);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as string | undefined;
        const cid = hits[0].object.userData.constellationId as string | undefined;
        renderer.domElement.style.cursor = 'pointer';
        if (pid) {
          setHoveredLabel(SOLAR_WORLDS.find((p) => p.id === pid)?.name ?? null);
        } else if (cid) {
          setHoveredLabel(CONSTELLATIONS.find((c) => c.id === cid)?.name ?? null);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredLabel(null);
      }
    }

    function onPointerDown(event: PointerEvent) {
      downPos = { x: event.clientX, y: event.clientY };
    }

    function onPointerUp(event: PointerEvent) {
      if (Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y) > 8) return;
      updatePointer(event);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as string | undefined;
        const cid = hits[0].object.userData.constellationId as string | undefined;
        if (pid) {
          const spec = SOLAR_WORLDS.find((p) => p.id === pid);
          if (spec) focusPlanet(spec);
        } else if (cid) {
          const spec = CONSTELLATIONS.find((c) => c.id === cid);
          if (spec) focusConstellation(spec);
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

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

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

      planetHandles.forEach((h) => {
        h.body.rotation.y += delta * (h.spec.spinSpeed ?? 0.25);
        if (h.clouds) h.clouds.rotation.y += delta * 0.34;
        if (h.moonPivot) h.moonPivot.rotation.y += delta * 0.72;
        if (h.satellitePivot) h.satellitePivot.rotation.y += delta * 1.4;
        if (h.ring && h.spec.id === 'sun') h.ring.rotation.z += delta * 0.1;
        if (orbitsActiveRef.current && h.spec.orbitRadius > 0) {
          h.angle += delta * h.spec.orbitSpeed;
          h.group.position.set(
            Math.cos(h.angle) * h.spec.orbitRadius,
            h.spec.yOffset,
            Math.sin(h.angle) * h.spec.orbitRadius,
          );
        }
      });

      if (orbitsActiveRef.current) {
        asteroidBelt.rotation.y += delta * 0.025;
        deepStars.rotation.y += delta * 0.0028;
        nebulaBand.rotation.y -= delta * 0.0022;
      }

      constellationLines.forEach((l) => {
        l.visible = showLinesRef.current;
      });
      constellationLabels.forEach((s) => {
        s.visible = showLabelsRef.current;
      });

      meteors.forEach((m) => {
        if (m.life > 0) {
          m.life = Math.max(0, m.life - delta * 1.05);
          const t = 1 - m.life;
          const tail = Math.max(0, t - 0.18);
          m.posArr[0] = m.start.x + m.vel.x * tail;
          m.posArr[1] = m.start.y + m.vel.y * tail;
          m.posArr[2] = m.start.z + m.vel.z * tail;
          m.posArr[3] = m.start.x + m.vel.x * t;
          m.posArr[4] = m.start.y + m.vel.y * t;
          m.posArr[5] = m.start.z + m.vel.z * t;
          m.geo.attributes.position.needsUpdate = true;
          m.mat.opacity = Math.sin(m.life * Math.PI) * 0.88;
        } else {
          m.mat.opacity = 0;
          m.timer -= delta;
          if (m.timer <= 0) {
            m.timer = 3.5 + Math.random() * 5.0;
            m.start.set((Math.random() - 0.5) * 48, 16 + Math.random() * 18, -32 - Math.random() * 18);
            m.vel.set((Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 12), -9 - Math.random() * 7, 6);
            m.life = 1.0;
          }
        }
      });

      const followId = followPlanetIdRef.current;
      const goal = cameraGoalRef.current;
      if (followId && !goal) {
        const grp = planetGroupsRef.current.get(followId);
        if (grp) {
          _worldPos.copy(grp.position);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _worldPos.x, 4, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _worldPos.y, 4, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _worldPos.z, 4, delta);
        }
      }
      if (goal) {
        if (isSoftwareGl) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          cameraGoalRef.current = null;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, 3.8, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, 3.8, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, 3.8, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 4.4, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 4.4, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 4.4, delta);
          _tempCamGoal.copy(goal.pos);
          _tempTarget.copy(goal.target);
          if (camera.position.distanceTo(_tempCamGoal) < 0.08 && controls.target.distanceTo(_tempTarget) < 0.08) {
            cameraGoalRef.current = null;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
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

  const earthSpec = SOLAR_WORLDS.find((w) => w.id === 'earth')!;

  if (webglFailed) {
    return (
      <div className="flex h-[calc(100vh-72px)] min-h-[600px] w-full flex-col items-center justify-center bg-[#020410] px-6 text-center text-white">
        <Sparkles className="h-8 w-8 text-sky-300" aria-hidden="true" />
        <h1 className="anton-display mt-4 text-4xl">CELESTIAL ATLAS</h1>
        <p className="mt-2 max-w-md text-sm text-slate-300">
          WebGL is currently unavailable in this browser. Open on a hardware-accelerated device to explore Earth, the solar system, and all 20 constellations.
        </p>
        <Link
          to="/universe"
          className="mt-6 inline-flex h-10 items-center gap-2 border border-sky-400/60 px-5 font-mono text-xs uppercase text-sky-200 hover:bg-sky-500/20"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Project Universe</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-72px)] min-h-[620px] w-full overflow-hidden bg-[#020410] text-white">
      {/* Dedicated WebGL Mount */}
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label="Interactive 3D Solar System with Earth and 20 Constellations"
      />

      {/* Top-Left Title + Direct Focus Earth Button */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 sm:top-5 sm:left-6">
        <div className="pointer-events-auto mb-2 flex flex-wrap items-center gap-2">
          <Link
            to="/universe"
            className="inline-flex h-7 items-center gap-1.5 border border-white/15 bg-[#05091e]/90 px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-slate-300 transition-colors hover:border-sky-400/60 hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            <span>Universe</span>
          </Link>
          <button
            type="button"
            onClick={() => focusPlanet(earthSpec)}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 border border-sky-400/60 bg-[#061838]/95 px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-sky-200 transition-colors hover:bg-sky-400 hover:text-[#020410]"
          >
            <Globe className="h-3 w-3" aria-hidden="true" />
            <span>Focus Earth</span>
          </button>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-300">
          Milky Way Atlas &middot; Earth &middot; 9 Worlds &middot; 20 Constellations
        </p>
        <p className="mt-0.5 text-xs text-slate-400">
          Drag to orbit &middot; Scroll to zoom &middot; Press E for Earth
        </p>
      </div>

      {/* Hover Label */}
      {hoveredLabel ? (
        <div className="pointer-events-none absolute top-4 right-4 z-10 border border-sky-400/50 bg-[#05091e]/95 px-3.5 py-2 sm:top-5 sm:right-6">
          <span className="font-mono text-xs font-semibold text-white">{hoveredLabel}</span>
        </div>
      ) : null}

      {/* Focused Info Card */}
      {selected && !hudHidden ? (
        <div className="absolute right-4 bottom-36 left-4 z-20 mx-auto max-w-sm border border-sky-400/50 bg-[#05091e]/95 p-5 shadow-2xl sm:right-6 sm:bottom-32 sm:left-auto sm:mx-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-sky-300">
              {selected.type === 'planet'
                ? selected.item.kind
                : `${selected.item.latin} · ${selected.item.region}`}
            </span>
            <button
              type="button"
              onClick={resetView}
              className="cursor-pointer font-mono text-[10px] text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <h2 className="anton-display mt-2 text-3xl" style={{ color: selected.item.accent }}>
            {selected.item.name}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{selected.item.summary}</p>
        </div>
      ) : null}

      {/* Collapsible Bottom Atlas Dock */}
      <div className="pointer-events-none absolute right-0 bottom-4 left-0 z-20 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setHudHidden((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex h-7 cursor-pointer items-center gap-1.5 border border-white/20 bg-[#05091e]/95 px-3 font-mono text-[10px] uppercase tracking-[0.08em] text-slate-300 hover:border-sky-400 hover:text-white"
        >
          {hudHidden ? (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              <span>Show Atlas</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
              <span>Hide Atlas</span>
            </>
          )}
        </button>

        {!hudHidden ? (
          <div className="pointer-events-auto flex max-w-[min(1080px,96vw)] flex-col items-center gap-2 border border-sky-400/35 bg-[#05091e]/95 p-2 shadow-2xl">
            <div className="flex w-full items-center justify-between gap-2 border-b border-white/10 pb-1.5">
              <div className="flex items-center border border-white/15">
                <button
                  type="button"
                  onClick={() => setDockTab('planets')}
                  className={`h-7 cursor-pointer px-3 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                    dockTab === 'planets'
                      ? 'bg-sky-400 text-[#020410] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Solar System (9)
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('constellations')}
                  className={`h-7 cursor-pointer px-3 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                    dockTab === 'constellations'
                      ? 'bg-sky-400 text-[#020410] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Constellations (20)
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLines((v) => !v)}
                  title={showLines ? 'Hide constellation lines' : 'Show constellation lines'}
                  aria-label="Toggle constellation lines"
                  className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center border transition-colors ${
                    showLines
                      ? 'border-sky-400/60 text-sky-300 hover:text-white'
                      : 'border-white/15 text-slate-500 hover:text-white'
                  }`}
                >
                  {showLines ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  title={showLabels ? 'Hide labels' : 'Show labels'}
                  aria-label="Toggle star labels"
                  className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center border transition-colors ${
                    showLabels
                      ? 'border-sky-400/60 text-sky-300 hover:text-white'
                      : 'border-white/15 text-slate-500 hover:text-white'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOrbitsActive((v) => !v)}
                  title={orbitsActive ? 'Pause orbit' : 'Resume orbit'}
                  aria-label="Toggle planet orbits"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-sky-400 hover:text-white"
                >
                  {orbitsActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  title="Reset camera view"
                  aria-label="Reset camera view"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-sky-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex max-h-16 w-full flex-wrap items-center justify-center gap-1 overflow-y-auto">
              {dockTab === 'planets'
                ? SOLAR_WORLDS.map((p) => {
                    const active = selected?.type === 'planet' && selected.item.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => focusPlanet(p)}
                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors ${
                          active
                            ? 'border-white bg-white text-[#020410] font-semibold'
                            : p.id === 'earth'
                              ? 'border-sky-400/50 bg-sky-500/10 text-sky-200 hover:border-sky-300 hover:text-white'
                              : 'border-transparent text-slate-300 hover:border-sky-400/50 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0"
                          style={{ backgroundColor: active ? '#020410' : p.accent }}
                          aria-hidden="true"
                        />
                        <span>{p.name}</span>
                      </button>
                    );
                  })
                : CONSTELLATIONS.map((c) => {
                    const active = selected?.type === 'constellation' && selected.item.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => focusConstellation(c)}
                        className={`inline-flex h-6 cursor-pointer items-center gap-1.5 border px-2 font-mono text-[10px] whitespace-nowrap transition-colors ${
                          active
                            ? 'border-white bg-white text-[#020410] font-semibold'
                            : 'border-transparent text-slate-300 hover:border-sky-400/50 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0"
                          style={{ backgroundColor: active ? '#020410' : c.accent }}
                          aria-hidden="true"
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
