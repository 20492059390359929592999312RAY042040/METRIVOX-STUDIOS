import * as THREE from 'three';

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * High-detail procedural Earth maps: albedo (continents, deserts, rainforests,
 * shallow shelves, deep oceans, ice caps), bump relief, roughness (shiny ocean
 * vs matte land), night city lights, and translucent cloud shell.
 */
export function createEarthTextures(maxAniso: number) {
  const W = 1024;
  const H = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const actx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rctx = roughCanvas.getContext('2d')!;

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = W;
  nightCanvas.height = H;
  const nctx = nightCanvas.getContext('2d')!;

  // Deep ocean gradient background
  const oceanGrad = actx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#0f2c59');
  oceanGrad.addColorStop(0.2, '#0a3a7a');
  oceanGrad.addColorStop(0.5, '#06458f');
  oceanGrad.addColorStop(0.8, '#0a3a7a');
  oceanGrad.addColorStop(1, '#123363');
  actx.fillStyle = oceanGrad;
  actx.fillRect(0, 0, W, H);

  bctx.fillStyle = '#141414';
  bctx.fillRect(0, 0, W, H);

  // Shiny ocean roughness (dark = smooth specular reflection)
  rctx.fillStyle = '#383838';
  rctx.fillRect(0, 0, W, H);

  nctx.fillStyle = '#000000';
  nctx.fillRect(0, 0, W, H);

  // Recognizable continent silhouettes mapped onto equirectangular UV
  const continents: Array<{
    pts: Array<[number, number]>;
    biome: 'forest' | 'desert' | 'steppe' | 'ice';
  }> = [
    // North America
    {
      biome: 'forest',
      pts: [
        [0.08, 0.2], [0.15, 0.14], [0.24, 0.16], [0.3, 0.24], [0.28, 0.34],
        [0.24, 0.41], [0.22, 0.47], [0.25, 0.52], [0.21, 0.51], [0.16, 0.42],
        [0.12, 0.33], [0.09, 0.27],
      ],
    },
    // Greenland
    {
      biome: 'ice',
      pts: [
        [0.32, 0.08], [0.39, 0.07], [0.42, 0.14], [0.37, 0.21], [0.31, 0.18],
      ],
    },
    // South America
    {
      biome: 'forest',
      pts: [
        [0.25, 0.53], [0.31, 0.54], [0.37, 0.62], [0.35, 0.72],
        [0.31, 0.84], [0.27, 0.87], [0.25, 0.76], [0.24, 0.64],
      ],
    },
    // Europe
    {
      biome: 'steppe',
      pts: [
        [0.47, 0.18], [0.54, 0.15], [0.6, 0.19], [0.59, 0.29],
        [0.54, 0.33], [0.48, 0.32], [0.45, 0.25],
      ],
    },
    // Africa
    {
      biome: 'desert',
      pts: [
        [0.46, 0.34], [0.56, 0.34], [0.62, 0.43], [0.61, 0.54],
        [0.58, 0.68], [0.54, 0.77], [0.5, 0.74], [0.48, 0.59], [0.44, 0.48],
      ],
    },
    // Asia
    {
      biome: 'steppe',
      pts: [
        [0.58, 0.15], [0.7, 0.12], [0.84, 0.16], [0.91, 0.23], [0.88, 0.34],
        [0.82, 0.42], [0.77, 0.48], [0.71, 0.47], [0.66, 0.39], [0.6, 0.34],
      ],
    },
    // Australia
    {
      biome: 'desert',
      pts: [
        [0.8, 0.65], [0.88, 0.63], [0.93, 0.7], [0.91, 0.78], [0.83, 0.79], [0.78, 0.73],
      ],
    },
  ];

  const drawPoly = (ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, expand = 0) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const dx = px - cx;
      const dy = py - cy;
      const x = (px + dx * expand) * W;
      const y = (py + dy * expand) * H;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };

  // Shallow turquoise coastal continental shelf glow
  continents.forEach((c) => {
    drawPoly(actx, c.pts, 0.12);
    actx.fillStyle = 'rgba(20, 128, 178, 0.52)';
    actx.fill();
  });

  // Main landmass colors + biomes
  continents.forEach((c) => {
    drawPoly(actx, c.pts, 0);
    actx.fillStyle =
      c.biome === 'ice'
        ? '#e2e8f0'
        : c.biome === 'desert'
          ? '#a68b52'
          : c.biome === 'steppe'
            ? '#3c6e47'
            : '#27673f';
    actx.fill();

    // Soft organic biome blotches inside each continent
    actx.save();
    drawPoly(actx, c.pts, 0);
    actx.clip();
    for (let i = 0; i < 42; i += 1) {
      const px = (c.pts[i % c.pts.length][0] + (hash2d(i, c.pts.length) - 0.5) * 0.16) * W;
      const py = (c.pts[i % c.pts.length][1] + (hash2d(c.pts.length, i) - 0.5) * 0.14) * H;
      const r = 10 + hash2d(i, i * 2) * 32;
      actx.fillStyle =
        c.biome === 'ice'
          ? 'rgba(248, 250, 252, 0.4)'
          : i % 3 === 0
            ? 'rgba(182, 148, 86, 0.34)'
            : i % 3 === 1
              ? 'rgba(29, 89, 52, 0.42)'
              : 'rgba(104, 130, 86, 0.3)';
      actx.beginPath();
      actx.ellipse(px, py, r * 1.4, r * 0.85, hash2d(i, 7) * Math.PI, 0, Math.PI * 2);
      actx.fill();
    }
    actx.restore();

    // Land bump height & matte roughness
    drawPoly(bctx, c.pts, 0);
    bctx.fillStyle = '#9c9c9c';
    bctx.fill();

    drawPoly(rctx, c.pts, 0);
    rctx.fillStyle = '#d4d4d4';
    rctx.fill();
  });

  // Polar ice caps (Arctic & Antarctica)
  const northCap = actx.createLinearGradient(0, 0, 0, 44);
  northCap.addColorStop(0, '#f1f5f9');
  northCap.addColorStop(0.7, 'rgba(226,232,240,0.8)');
  northCap.addColorStop(1, 'rgba(226,232,240,0)');
  actx.fillStyle = northCap;
  actx.fillRect(0, 0, W, 44);

  const southCap = actx.createLinearGradient(0, H - 56, 0, H);
  southCap.addColorStop(0, 'rgba(226,232,240,0)');
  southCap.addColorStop(0.35, 'rgba(241,245,249,0.92)');
  southCap.addColorStop(1, '#f8fafc');
  actx.fillStyle = southCap;
  actx.fillRect(0, H - 56, W, 56);

  // Subtle mountain ridge strokes for bump texture
  bctx.fillStyle = 'rgba(255,255,255,0.45)';
  [
    [0.14, 0.28, 0.04, 0.14], // Rockies
    [0.27, 0.62, 0.02, 0.2],  // Andes
    [0.53, 0.24, 0.05, 0.03], // Alps
    [0.72, 0.34, 0.08, 0.04], // Himalayas
  ].forEach(([x, y, w, h]) => {
    bctx.beginPath();
    bctx.ellipse(x * W, y * H, w * W * 0.5, h * H * 0.5, 0.3, 0, Math.PI * 2);
    bctx.fill();
  });

  // Subtle warm golden city light clusters
  const cityHubs: Array<[number, number, number]> = [
    [0.25, 0.29, 26], [0.16, 0.3, 18], [0.22, 0.36, 16], // North America
    [0.34, 0.68, 16], [0.31, 0.78, 10],                   // South America
    [0.5, 0.23, 28], [0.55, 0.25, 22], [0.57, 0.34, 14],  // Europe & Nile
    [0.69, 0.38, 22], [0.81, 0.31, 28], [0.86, 0.29, 18], // India, China, Japan
    [0.9, 0.74, 12],                                       // Eastern Australia
  ];
  cityHubs.forEach(([hx, hy, count]) => {
    for (let i = 0; i < count; i += 1) {
      const lx = (hx + (hash2d(i, hx * 100) - 0.5) * 0.055) * W;
      const ly = (hy + (hash2d(hy * 100, i) - 0.5) * 0.045) * H;
      nctx.fillStyle = i % 3 === 0 ? 'rgba(255, 214, 130, 0.85)' : 'rgba(255, 188, 90, 0.55)';
      nctx.fillRect(lx, ly, 1.8, 1.8);
    }
  });

  // Cloud layer canvas (wispy cyclonic arcs & equatorial puffs)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = W;
  cloudCanvas.height = H;
  const cctx = cloudCanvas.getContext('2d')!;
  cctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 190; i += 1) {
    const cx = hash2d(i * 3, 19) * W;
    const cy = 28 + hash2d(11, i * 5) * (H - 56);
    const rx = 18 + hash2d(i, 41) * 74;
    const ry = 4 + hash2d(7, i) * 18;
    const alpha = 0.08 + hash2d(i, 99) * 0.26;
    cctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
    cctx.beginPath();
    cctx.ellipse(cx, cy, rx, ry, (hash2d(i, 13) - 0.5) * 0.45, 0, Math.PI * 2);
    cctx.fill();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = maxAniso;

  const night = new THREE.CanvasTexture(nightCanvas);
  night.colorSpace = THREE.SRGBColorSpace;

  const clouds = new THREE.CanvasTexture(cloudCanvas);
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.anisotropy = maxAniso;

  return { albedo, bump, roughness, night, clouds };
}

/**
 * Rich procedural planetary textures for Sun, Mercury, Venus, Mars,
 * Jupiter (with Great Red Spot!), Saturn, Uranus, Neptune, and Moon.
 */
export function createWorldTexture(worldId: string, maxAniso: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  if (worldId === 'sun') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i += 1) {
      const x = hash2d(i, 2) * W;
      const y = hash2d(4, i) * H;
      const r = 6 + hash2d(i, i) * 26;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,205,0.28)' : 'rgba(234,88,12,0.26)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (worldId === 'mercury' || worldId === 'moon') {
    ctx.fillStyle = worldId === 'moon' ? '#b8bec8' : '#8c8a85';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 140; i += 1) {
      const x = hash2d(i, 8) * W;
      const y = hash2d(9, i) * H;
      const r = 3 + hash2d(i, 23) * 18;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(70,74,82,0.34)' : 'rgba(210,214,222,0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (worldId === 'venus') {
    ctx.fillStyle = '#d9b578';
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? 'rgba(254,243,199,0.28)' : 'rgba(180,126,52,0.22)';
      ctx.fillRect(0, y, W, 6 + Math.sin(y * 0.14) * 3);
    }
  } else if (worldId === 'mars') {
    ctx.fillStyle = '#b4532a';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i += 1) {
      const x = hash2d(i, 5) * W;
      const y = hash2d(6, i) * H;
      const r = 10 + hash2d(i, 12) * 36;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120,42,18,0.34)' : 'rgba(217,119,69,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.4, r * 0.7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dark canyon scar (Valles Marineris)
    ctx.strokeStyle = 'rgba(72,22,12,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W * 0.34, H * 0.54);
    ctx.lineTo(W * 0.58, H * 0.52);
    ctx.stroke();
    // Polar ice caps
    ctx.fillStyle = 'rgba(241,245,249,0.85)';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 14, W, 14);
  } else if (worldId === 'jupiter') {
    const bands = ['#d8b992', '#b8764a', '#efe0c6', '#9a5a35', '#e4caa8', '#c68a5e', '#d6b68c'];
    for (let y = 0; y < H; y += 8) {
      ctx.fillStyle = bands[Math.floor(y / 8) % bands.length];
      ctx.fillRect(0, y, W, 9);
    }
    for (let i = 0; i < 80; i += 1) {
      const y = hash2d(i, 15) * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,230,0.18)' : 'rgba(124,58,28,0.18)';
      ctx.fillRect(hash2d(12, i) * W, y, 48 + hash2d(i, 3) * 80, 3);
    }
    // Great Red Spot
    ctx.fillStyle = '#b44128';
    ctx.beginPath();
    ctx.ellipse(W * 0.62, H * 0.63, 34, 17, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254,226,202,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (worldId === 'saturn') {
    const bands = ['#e7d2a8', '#cfb280', '#f3e5c3', '#c8a770', '#dfd0ab'];
    for (let y = 0; y < H; y += 10) {
      ctx.fillStyle = bands[Math.floor(y / 10) % bands.length];
      ctx.fillRect(0, y, W, 11);
    }
  } else if (worldId === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#a5f3fc');
    grad.addColorStop(0.5, '#67e8f9');
    grad.addColorStop(1, '#22d3ee');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Neptune
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(0.45, '#2563eb');
    grad.addColorStop(0.7, '#1e3a8a');
    grad.addColorStop(1, '#3b82f6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i += 1) {
      ctx.fillStyle = 'rgba(191,219,254,0.22)';
      ctx.fillRect(hash2d(i, 3) * W, hash2d(5, i) * H, 65, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Multi-band radial Saturn ring texture with Cassini Division transparency gap.
 */
export function createSaturnRingTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0.0, 'rgba(200,175,135,0.0)');
  grad.addColorStop(0.1, 'rgba(180,156,120,0.32)');
  grad.addColorStop(0.28, 'rgba(232,208,166,0.82)');
  grad.addColorStop(0.54, 'rgba(244,226,190,0.88)');
  // Cassini Division gap
  grad.addColorStop(0.6, 'rgba(20,20,30,0.05)');
  grad.addColorStop(0.67, 'rgba(20,20,30,0.05)');
  grad.addColorStop(0.72, 'rgba(218,194,152,0.7)');
  grad.addColorStop(0.92, 'rgba(196,174,136,0.45)');
  grad.addColorStop(1.0, 'rgba(196,174,136,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Panoramic 2048x1024 equirectangular Milky Way sky-dome texture:
 * glowing Sagittarius galactic core, sweeping spiral star arms, dark Great Rift
 * dust lane splitting the luminous band, subtle rose/cyan H-II emission knots,
 * and dense background star pinpoints.
 */
export function createMilkyWayDomeTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#02040c';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  // Continuous tilted galactic band running seamlessly around the full 360° dome
  for (let i = 0; i < 640; i += 1) {
    const t = i / 640;
    const x = t * W;
    const centerY = H * 0.5 + Math.sin(t * Math.PI * 2 - 0.6) * H * 0.14;
    const distFromCore = Math.abs(t - 0.5);
    const coreWeight = Math.exp(-distFromCore * distFromCore * 18);
    const spreadY = 82 + coreWeight * 138 + Math.sin(t * 24) * 16;

    const grad = ctx.createRadialGradient(x, centerY, 4, x, centerY, spreadY);
    if (coreWeight > 0.32) {
      grad.addColorStop(0, `rgba(255, 224, 178, ${(0.075 + coreWeight * 0.16).toFixed(3)})`);
      grad.addColorStop(0.34, `rgba(186, 158, 222, ${(0.045 + coreWeight * 0.085).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(48, 86, 176, ${(0.03 + coreWeight * 0.045).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(2, 4, 12, 0)');
    } else {
      grad.addColorStop(0, 'rgba(130, 176, 255, 0.08)');
      grad.addColorStop(0.45, 'rgba(56, 92, 184, 0.045)');
      grad.addColorStop(1, 'rgba(2, 4, 12, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, centerY, 68, spreadY, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm golden Sagittarius Galactic Center core bulge
  const coreX = W * 0.5;
  const coreY = H * 0.5 + Math.sin(Math.PI - 0.6) * H * 0.14;
  const coreGlow = ctx.createRadialGradient(coreX, coreY, 12, coreX, coreY, 290);
  coreGlow.addColorStop(0, 'rgba(255, 238, 204, 0.44)');
  coreGlow.addColorStop(0.28, 'rgba(244, 194, 142, 0.2)');
  coreGlow.addColorStop(0.62, 'rgba(98, 128, 214, 0.08)');
  coreGlow.addColorStop(1, 'rgba(2, 4, 12, 0)');
  ctx.fillStyle = coreGlow;
  ctx.fillRect(coreX - 310, coreY - 310, 620, 620);

  // Subtle star-forming H-II emission knots (Lagoon/Eagle rose & Veil/Orion blue)
  const knots: Array<[number, number, number, string]> = [
    [0.44, -24, 62, 'rgba(232, 121, 169, 0.16)'],
    [0.54, 18, 72, 'rgba(244, 148, 118, 0.17)'],
    [0.37, 14, 78, 'rgba(56, 189, 248, 0.12)'],
    [0.62, -18, 72, 'rgba(129, 140, 248, 0.13)'],
    [0.24, 24, 58, 'rgba(96, 165, 250, 0.1)'],
    [0.77, -12, 66, 'rgba(192, 132, 252, 0.12)'],
  ];
  knots.forEach(([t, dy, r, col]) => {
    const x = t * W;
    const y = H * 0.5 + Math.sin(t * Math.PI * 2 - 0.6) * H * 0.14 + dy;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(2,4,12,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Iconic Great Rift dark cosmic dust lanes carving cleanly down the Milky Way band
  for (let i = 0; i < 230; i += 1) {
    const t = 0.06 + (i / 230) * 0.88;
    const x = t * W + (hash2d(i, 31) - 0.5) * 28;
    const baseY = H * 0.5 + Math.sin(t * Math.PI * 2 - 0.6) * H * 0.14;
    const y = baseY + (hash2d(19, i) - 0.5) * 38;
    const rx = 26 + hash2d(i, 7) * 62;
    const ry = 8 + hash2d(5, i) * 22;
    const dust = ctx.createRadialGradient(x, y, 2, x, y, rx);
    const opacity = t > 0.3 && t < 0.72 ? 0.4 : 0.22;
    dust.addColorStop(0, `rgba(2, 4, 12, ${opacity})`);
    dust.addColorStop(1, 'rgba(2, 4, 12, 0)');
    ctx.fillStyle = dust;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (hash2d(i, 11) - 0.5) * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense background star sprinkle concentrated heavily inside the galactic plane
  for (let i = 0; i < 4200; i += 1) {
    const t = hash2d(i * 1.7, 43);
    const x = t * W;
    const inBand = i < 2800;
    const bandCenter = H * 0.5 + Math.sin(t * Math.PI * 2 - 0.6) * H * 0.14;
    const spread = (hash2d(17, i * 2.3) + hash2d(i * 3.1, 7) - 1) * (inBand ? 140 : H * 0.5);
    const y = inBand ? bandCenter + spread : hash2d(i * 2.7, 91) * H;
    const size = hash2d(i, 53) > 0.94 ? 2.0 : hash2d(i, 29) > 0.72 ? 1.35 : 0.9;
    const warm = t > 0.35 && t < 0.65 && inBand;
    ctx.fillStyle = warm
      ? `rgba(255, ${220 + Math.floor(hash2d(i, 3) * 35)}, ${180 + Math.floor(hash2d(i, 5) * 65)}, ${(0.48 + hash2d(i, 13) * 0.5).toFixed(2)})`
      : `rgba(${200 + Math.floor(hash2d(i, 9) * 55)}, ${215 + Math.floor(hash2d(i, 12) * 40)}, 255, ${(0.38 + hash2d(i, 17) * 0.58).toFixed(2)})`;
    ctx.fillRect(x, y, size, size);
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

