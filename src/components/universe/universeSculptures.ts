import * as THREE from 'three';
import type { ProjectId } from '../../types/studio';

export interface SculptureHandle {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  spinTarget?: THREE.Object3D;
  secondarySpin?: THREE.Object3D;
  beacon?: THREE.Mesh;
  halo?: THREE.Object3D;
}

export interface CoreHandle {
  group: THREE.Group;
  innerCore: THREE.Object3D;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
}

/**
 * Central Metrivox Studios sculpted 3D tubular wave-M emblem,
 * directly honoring the studio's official logo mark.
 */
export function buildMetrivoxCore(): CoreHandle {
  const group = new THREE.Group();

  const logoWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.25,
    metalness: 0.15,
    roughness: 0.2,
  });

  const royalRingMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.22,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.25,
    metalness: 0.2,
    roughness: 0.24,
  });

  // Continuous smooth tubular wave-M matching the official Metrivox logo
  const mPoints: THREE.Vector3[] = [];
  // Long left stem going up
  for (let i = 0; i <= 8; i += 1) {
    mPoints.push(new THREE.Vector3(-0.78, -0.78 + (i / 8) * 1.15, 0));
  }
  // Left top arch
  for (let i = 1; i <= 10; i += 1) {
    const a = Math.PI - (i / 10) * Math.PI;
    mPoints.push(new THREE.Vector3(-0.39 + Math.cos(a) * 0.39, 0.37 + Math.sin(a) * 0.39, 0));
  }
  // Center bottom trough
  for (let i = 1; i <= 10; i += 1) {
    const a = Math.PI + (i / 10) * Math.PI;
    mPoints.push(new THREE.Vector3(Math.cos(a) * 0.39, -0.18 + Math.sin(a) * 0.34, 0));
  }
  // Right top arch
  for (let i = 1; i <= 10; i += 1) {
    const a = Math.PI - (i / 10) * Math.PI;
    mPoints.push(new THREE.Vector3(0.39 + Math.cos(a) * 0.39, 0.37 + Math.sin(a) * 0.39, 0));
  }
  // Shorter right stem descending
  for (let i = 1; i <= 5; i += 1) {
    mPoints.push(new THREE.Vector3(0.78, 0.37 - (i / 5) * 0.56, 0));
  }

  const mGroup = new THREE.Group();
  const mCurve = new THREE.CatmullRomCurve3(mPoints);
  const mTube = new THREE.Mesh(new THREE.TubeGeometry(mCurve, 80, 0.145, 16, false), logoWhiteMat);
  mGroup.add(mTube);

  // Rounded tubular end caps
  const capGeo = new THREE.SphereGeometry(0.145, 16, 16);
  const leftCap = new THREE.Mesh(capGeo, logoWhiteMat);
  leftCap.position.set(-0.78, -0.78, 0);
  mGroup.add(leftCap);
  const rightCap = new THREE.Mesh(capGeo, logoWhiteMat);
  rightCap.position.set(0.78, -0.19, 0);
  mGroup.add(rightCap);

  mGroup.position.y = 0.08;
  group.add(mGroup);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.03, 14, 72), royalRingMat);
  ringA.rotation.x = Math.PI * 0.38;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.02, 12, 72), cyanGlowMat);
  ringB.rotation.y = Math.PI * 0.28;
  ringB.rotation.x = -Math.PI * 0.22;
  group.add(ringB);

  return { group, innerCore: mGroup, ringA, ringB };
}

/**
 * Multi-part composite PBR sculpture for each of the 5 official Metrivox projects.
 */
export function buildProjectSculpture(slug: ProjectId, accentHex: string): SculptureHandle {
  const group = new THREE.Group();
  const accentColor = new THREE.Color(accentHex);
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.75,
    metalness: 0.35,
    roughness: 0.28,
  });
  emissiveMaterials.push(accentMat);

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x181e2a,
    metalness: 0.78,
    roughness: 0.35,
  });

  const lightMetal = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.22,
  });

  let spinTarget: THREE.Object3D | undefined;
  let secondarySpin: THREE.Object3D | undefined;
  let beacon: THREE.Mesh | undefined;
  let halo: THREE.Object3D | undefined;

  if (slug === 'ezbible') {
    // Open clothbound codex resting on beveled basalt plinth with golden meridian halo
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.76, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.78, metalness: 0.15 })
    );
    plinth.position.y = -0.34;
    group.add(plinth);

    const bookGroup = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({
      color: 0x1d2538,
      roughness: 0.68,
      metalness: 0.18,
    });
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      emissive: 0x7c5c20,
      emissiveIntensity: 0.25,
      roughness: 0.86,
      metalness: 0.0,
    });

    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.76), coverMat);
    leftCover.position.set(-0.28, 0, 0);
    leftCover.rotation.z = 0.22;
    bookGroup.add(leftCover);

    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.76), coverMat);
    rightCover.position.set(0.28, 0, 0);
    rightCover.rotation.z = -0.22;
    bookGroup.add(rightCover);

    const leftPages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.7), pageMat);
    leftPages.position.set(-0.25, 0.06, 0);
    leftPages.rotation.z = 0.22;
    bookGroup.add(leftPages);

    const rightPages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.7), pageMat);
    rightPages.position.set(0.25, 0.06, 0);
    rightPages.rotation.z = -0.22;
    bookGroup.add(rightPages);

    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 12), accentMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.y = -0.05;
    bookGroup.add(spine);

    bookGroup.rotation.x = 0.28;
    group.add(bookGroup);
    spinTarget = bookGroup;

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.022, 12, 48), accentMat);
    haloRing.rotation.x = Math.PI * 0.42;
    group.add(haloRing);
    halo = haloRing;
  } else if (slug === 'american-table') {
    // Heritage hearth pedestal + cast-iron ring + glowing amber lantern core + brass collar
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.78, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.74, metalness: 0.12 })
    );
    base.position.y = -0.35;
    group.add(base);

    const ironBowl = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.11, 14, 32),
      new THREE.MeshStandardMaterial({ color: 0x1a1818, roughness: 0.52, metalness: 0.72 })
    );
    ironBowl.rotation.x = Math.PI / 2;
    ironBowl.position.y = -0.14;
    group.add(ironBowl);

    const emberCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), accentMat);
    emberCore.position.y = 0.22;
    group.add(emberCore);
    spinTarget = emberCore;

    const brassCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.026, 12, 42),
      new THREE.MeshStandardMaterial({ color: 0xd99a4c, roughness: 0.28, metalness: 0.88 })
    );
    brassCollar.rotation.x = Math.PI * 0.5;
    brassCollar.position.y = 0.22;
    group.add(brassCollar);
    halo = brassCollar;

    const pillarGeo = new THREE.BoxGeometry(0.06, 0.65, 0.06);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const p = new THREE.Mesh(pillarGeo, darkMetal);
      p.position.set(Math.cos(a) * 0.52, 0.02, Math.sin(a) * 0.52);
      group.add(p);
    }
  } else if (slug === 'overtime-tools') {
    // Precision interlocking gear ring + machined titanium prism + cyan axle
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 16), lightMetal);
    axle.rotation.z = Math.PI * 0.15;
    group.add(axle);

    const outerGear = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 32), darkMetal);
    outerGear.add(ring);

    const toothGeo = new THREE.BoxGeometry(0.14, 0.18, 0.16);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, lightMetal);
      tooth.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
      tooth.rotation.z = a;
      outerGear.add(tooth);
    }
    group.add(outerGear);
    spinTarget = outerGear;

    const innerPrism = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), accentMat);
    innerPrism.rotation.set(0.45, 0.78, 0.25);
    group.add(innerPrism);
    secondarySpin = innerPrism;

    const caliperRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.018, 10, 48), accentMat);
    caliperRing.rotation.y = Math.PI * 0.35;
    group.add(caliperRing);
    halo = caliperRing;
  } else if (slug === 'project-wachita') {
    // Iconic small-town water tower + lone red aviation warning beacon!
    const towerGroup = new THREE.Group();

    const groundSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.75, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x161916, roughness: 0.9, metalness: 0.1 })
    );
    groundSlab.position.y = -0.58;
    towerGroup.add(groundSlab);

    const legGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.78, 8);
    const legOffsets: Array<[number, number]> = [
      [0.32, 0.32],
      [-0.32, 0.32],
      [0.32, -0.32],
      [-0.32, -0.32],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkMetal);
      leg.position.set(lx * 0.85, -0.18, lz * 0.85);
      leg.rotation.z = lx > 0 ? 0.14 : -0.14;
      leg.rotation.x = lz > 0 ? -0.14 : 0.14;
      towerGroup.add(leg);
    });

    const tankMat = new THREE.MeshStandardMaterial({
      color: 0x8e9588,
      roughness: 0.68,
      metalness: 0.35,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.48, 20), tankMat);
    tank.position.y = 0.34;
    towerGroup.add(tank);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.428, 0.02, 8, 24), darkMetal);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.24;
    towerGroup.add(band);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.34, 20), darkMetal);
    roof.position.y = 0.74;
    towerGroup.add(roof);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xff4b3a,
      emissive: 0xd1483b,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1,
    });
    emissiveMaterials.push(beaconMat);
    const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), beaconMat);
    beaconMesh.position.y = 0.94;
    towerGroup.add(beaconMesh);
    beacon = beaconMesh;

    // Sodium streetlight beside tower base
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.56, 6), darkMetal);
    pole.position.set(0.48, -0.26, 0.22);
    towerGroup.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.07),
      new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
      })
    );
    bulb.position.set(0.44, 0.02, 0.22);
    towerGroup.add(bulb);

    group.add(towerGroup);
    spinTarget = towerGroup;

    const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.014, 10, 40), accentMat);
    fogRing.rotation.x = Math.PI * 0.5;
    fogRing.position.y = -0.35;
    group.add(fogRing);
    halo = fogRing;
  } else {
    // ASPEN: Twin alpine crystalline peaks + studio architectural glass plinth
    const hexBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.78, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0x111a26, roughness: 0.42, metalness: 0.68 })
    );
    hexBase.position.y = -0.4;
    group.add(hexBase);

    const iceBand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 6), accentMat);
    iceBand.position.y = -0.28;
    group.add(iceBand);

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d63,
      roughness: 0.65,
      metalness: 0.28,
    });
    const peakMain = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 5), lightMetal);
    peakMain.position.set(-0.1, 0.28, 0.04);
    peakMain.rotation.y = 0.4;
    group.add(peakMain);

    const peakSub = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 5), rockMat);
    peakSub.position.set(0.32, 0.11, -0.14);
    peakSub.rotation.y = 1.1;
    group.add(peakSub);

    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
    spire.position.set(-0.1, 0.96, 0.04);
    group.add(spire);
    secondarySpin = spire;

    const alpineRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.018, 12, 48), accentMat);
    alpineRing.rotation.x = Math.PI * 0.38;
    alpineRing.rotation.y = -0.28;
    group.add(alpineRing);
    halo = alpineRing;
  }

  // Generous invisible proxy sphere for effortless mouse & touch raycasting
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.userData.projectSlug = slug;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    emissiveMaterials,
    spinTarget,
    secondarySpin,
    beacon,
    halo,
  };
}

export interface MysteryPlanetSpec {
  id: string;
  label: string;
  position: [number, number, number];
  radius: number;
  ringTilt: number;
}

export const MYSTERY_PLANETS: MysteryPlanetSpec[] = [
  { id: 'mystery-1', label: 'Sector I — ???', position: [0, 1.4, 7.8], radius: 0.62, ringTilt: 0.42 },
  { id: 'mystery-2', label: 'Sector II — ???', position: [7.4, -0.6, 2.4], radius: 0.68, ringTilt: -0.35 },
  { id: 'mystery-3', label: 'Sector III — ???', position: [4.6, 1.9, -6.3], radius: 0.58, ringTilt: 0.58 },
  { id: 'mystery-4', label: 'Sector IV — ???', position: [-4.6, -1.0, -6.3], radius: 0.64, ringTilt: -0.48 },
  { id: 'mystery-5', label: 'Sector V — ???', position: [-7.4, 1.2, 2.4], radius: 0.6, ringTilt: 0.32 },
];

function createQuestionSprite(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = 'bold 92px Anton, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('?', 64, 68);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.88, 0.88, 1);
  return sprite;
}

export function buildMysteryPlanet(spec: MysteryPlanetSpec): SculptureHandle {
  const group = new THREE.Group();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x05070e,
    emissive: 0x0b1636,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.82,
  });
  emissiveMaterials.push(bodyMat);

  const planet = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 28, 28), bodyMat);
  group.add(planet);

  // Subtle dark orbital rim ring
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x1f2b4d,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    metalness: 0.7,
    roughness: 0.4,
    transparent: true,
    opacity: 0.72,
  });
  emissiveMaterials.push(ringMat);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(spec.radius * 1.48, 0.025, 10, 48),
    ringMat,
  );
  ring.rotation.x = Math.PI * 0.42;
  ring.rotation.y = spec.ringTilt;
  group.add(ring);

  // Crisp always-facing '?' sprite inside/slightly above planet silhouette
  const qSprite = createQuestionSprite();
  qSprite.position.set(0, 0, 0);
  qSprite.renderOrder = 10;
  group.add(qSprite);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(spec.radius * 1.6, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.userData.mysteryId = spec.id;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    emissiveMaterials,
    spinTarget: planet,
    halo: ring,
  };
}

export interface PartnerNodeSpec {
  id: 'agropulse-edu' | 'skyfall-edu';
  name: string;
  category: string;
  description: string;
  accent: string;
  position: [number, number, number];
}

// Organized Education Orbit Ring (radius ~5.4, symmetric opposite flanks behind main projects)
export const EDUCATION_NODES: PartnerNodeSpec[] = [
  {
    id: 'agropulse-edu',
    name: 'AgroPulse Edu',
    category: 'Education Orbit · Agriculture',
    description: 'An educational foundation for agriculture.',
    accent: '#4ADE80',
    position: [3.4, 0.85, -4.2],
  },
  {
    id: 'skyfall-edu',
    name: 'SkyFall Education',
    category: 'Education Orbit · Learning',
    description: 'Part of the Metrivox Education Orbit alongside AgroPulse Edu.',
    accent: '#60A5FA',
    position: [-3.4, 1.05, -4.2],
  },
];

export function buildPartnerSculpture(spec: PartnerNodeSpec): SculptureHandle {
  if (spec.id === 'skyfall-edu') return buildSkyFallSculpture(spec);
  return buildAgroPulseSculpture(spec);
}

/**
 * Custom PBR 3D sculpture for AgroPulse Edu:
 * tiered earth & terraced farmland plinth, glowing emerald botanical sprout,
 * harvest-gold orbital ring, and orbiting seed satellite.
 */
function buildAgroPulseSculpture(spec: PartnerNodeSpec): SculptureHandle {
  const group = new THREE.Group();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.88,
    metalness: 0.08,
  });

  const terraceMat = new THREE.MeshStandardMaterial({
    color: 0x1e6b3a,
    emissive: 0x14532d,
    emissiveIntensity: 0.35,
    roughness: 0.65,
    metalness: 0.12,
  });
  emissiveMaterials.push(terraceMat);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.18,
  });
  emissiveMaterials.push(leafMat);

  const harvestGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.62,
  });
  emissiveMaterials.push(harvestGoldMat);

  const spinGroup = new THREE.Group();

  const baseSoil = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.2, 24), soilMat);
  baseSoil.position.y = -0.36;
  spinGroup.add(baseSoil);

  const fieldLower = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.12, 24), terraceMat);
  fieldLower.position.y = -0.2;
  spinGroup.add(fieldLower);

  const fieldUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 24), terraceMat);
  fieldUpper.position.y = -0.08;
  spinGroup.add(fieldUpper);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.78, 12), leafMat);
  stem.position.y = 0.34;
  spinGroup.add(stem);

  const leafGeo = new THREE.SphereGeometry(0.26, 16, 12);
  leafGeo.scale(1.45, 0.24, 0.68);

  const leftLeaf = new THREE.Mesh(leafGeo, leafMat);
  leftLeaf.position.set(-0.26, 0.52, 0);
  leftLeaf.rotation.z = 0.48;
  leftLeaf.rotation.y = 0.18;
  spinGroup.add(leftLeaf);

  const rightLeaf = new THREE.Mesh(leafGeo, leafMat);
  rightLeaf.position.set(0.26, 0.62, 0);
  rightLeaf.rotation.z = -0.44;
  rightLeaf.rotation.y = -0.18;
  spinGroup.add(rightLeaf);

  const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), harvestGoldMat);
  beaconMesh.position.y = 0.9;
  spinGroup.add(beaconMesh);

  group.add(spinGroup);

  const haloGroup = new THREE.Group();
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.022, 12, 56), harvestGoldMat);
  haloRing.rotation.x = Math.PI * 0.42;
  haloRing.rotation.y = 0.22;
  haloGroup.add(haloRing);

  const seedSat = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), leafMat);
  seedSat.position.set(0.96, 0.18, 0.12);
  haloGroup.add(seedSat);
  group.add(haloGroup);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.userData.partnerId = spec.id;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    emissiveMaterials,
    spinTarget: spinGroup,
    beacon: beaconMesh,
    halo: haloGroup,
  };
}

/**
 * Custom PBR 3D sculpture for SkyFall Education:
 * floating celestial observatory dome, tilted brushed-silver sky ring,
 * falling-star beacon spire, drifting cloud band, and orbiting star node.
 */
function buildSkyFallSculpture(spec: PartnerNodeSpec): SculptureHandle {
  const group = new THREE.Group();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const skyMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 0.65,
    roughness: 0.26,
    metalness: 0.35,
  });
  emissiveMaterials.push(skyMat);

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.85,
  });

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.52,
    metalness: 0.55,
  });

  const starGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.15,
  });
  emissiveMaterials.push(starGlowMat);

  const spinGroup = new THREE.Group();

  // Floating beveled sky-island pedestal
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.22, 0.42, 8), slateMat);
  islandBase.position.y = -0.36;
  spinGroup.add(islandBase);

  // Soft glowing cloud band ring
  const cloudRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.075, 12, 32),
    new THREE.MeshStandardMaterial({
      color: 0xebf5ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  cloudRing.rotation.x = Math.PI / 2;
  cloudRing.position.y = -0.14;
  spinGroup.add(cloudRing);

  // Celestial observatory dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    skyMat,
  );
  dome.position.y = -0.1;
  spinGroup.add(dome);

  // Slanted silver telescope barrel pointing skyward
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.68, 12), silverMat);
  scope.position.set(0.22, 0.36, 0.08);
  scope.rotation.z = -0.52;
  scope.rotation.x = 0.2;
  spinGroup.add(scope);

  // Shooting-star spire & glowing comet tip above
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), starGlowMat);
  spire.position.set(0.38, 0.76, 0.14);
  spinGroup.add(spire);

  group.add(spinGroup);

  // Tilted double comet orbital rings + star satellite
  const haloGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.022, 12, 56), skyMat);
  outerRing.rotation.x = Math.PI * 0.38;
  outerRing.rotation.y = -0.36;
  haloGroup.add(outerRing);

  const innerArc = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.014, 10, 48), silverMat);
  innerArc.rotation.x = -Math.PI * 0.32;
  innerArc.rotation.z = 0.28;
  haloGroup.add(innerArc);

  const cometSat = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), starGlowMat);
  cometSat.position.set(-0.96, 0.24, 0.14);
  haloGroup.add(cometSat);
  group.add(haloGroup);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.userData.partnerId = spec.id;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    emissiveMaterials,
    spinTarget: spinGroup,
    beacon: spire,
    halo: haloGroup,
  };
}


