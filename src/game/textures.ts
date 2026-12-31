import * as THREE from 'three';

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export interface CityTextures {
  roadTile: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  facadeGlass: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeBrick: THREE.CanvasTexture;
  facadeArtDeco: THREE.CanvasTexture;
  facadeModern: THREE.CanvasTexture;
  facadeHouse: THREE.CanvasTexture;
  facadeBrownstone: THREE.CanvasTexture;
  facadeApartment: THREE.CanvasTexture;
  facadeShop: THREE.CanvasTexture;
  checkerFloor: THREE.CanvasTexture;
  parkGrassTile: THREE.CanvasTexture;
  lawnGrassTile: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  lightGlow: THREE.CanvasTexture;
  billboards: THREE.CanvasTexture[];
  clockAdTexture: THREE.CanvasTexture;
  shopSigns: THREE.CanvasTexture[];
  bobFace: THREE.CanvasTexture;
  npcFaces: THREE.CanvasTexture[];
  copFace: THREE.CanvasTexture;
}

function downscaleCanvas(
  src: HTMLCanvasElement,
  targetW: number,
  targetH: number,
): HTMLCanvasElement {
  if (src.width === targetW && src.height === targetH) return src;
  const out = makeCanvas(targetW, targetH);
  const ctx = out.getContext('2d');
  if (!ctx) return src;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.drawImage(src, 0, 0, targetW, targetH);
  return out;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(2, maxAnisotropy));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// Character Face CanvasTexture (centered at u=0.5 so rotating SphereGeometry by -PI/2 faces +Z)
function bakeFaceCanvas(
  skinTone: string,
  hairColor: string,
  eyeColor: string,
  hasStubble: boolean,
  expression: 'confident' | 'friendly' | 'stern',
  opts?: {
    hasSunglasses?: boolean;
    hasGlasses?: boolean;
    hasBeard?: boolean;
    lipColor?: string;
    freckles?: boolean;
  },
): HTMLCanvasElement {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, w, h);

  // Back & side hair
  ctx.fillStyle = hairColor;
  ctx.fillRect(0, 0, w, 32);
  ctx.fillRect(0, 0, 80, h * 0.72);
  ctx.fillRect(w - 80, 0, 80, h * 0.72);

  // Sideburns
  ctx.fillRect(80, 30, 8, 28);
  ctx.fillRect(w - 88, 30, 8, 28);

  const cx = 128;

  // Soft warm cheek shading for a charming, lively look
  ctx.fillStyle = 'rgba(236, 112, 112, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx - 22, 74, 9.5, 6.2, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 22, 74, 9.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.freckles) {
    ctx.fillStyle = 'rgba(130, 68, 42, 0.45)';
    for (const fx of [-24, -19, -15, 15, 19, 24]) {
      ctx.fillRect(cx + fx, 71 + (Math.abs(fx) % 3), 2, 2);
    }
  }

  if (opts?.hasBeard) {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(cx, 82, 24, 0.1, Math.PI - 0.1);
    ctx.fill();
    ctx.fillRect(cx - 12, 78, 24, 5);
  } else if (hasStubble) {
    ctx.fillStyle = 'rgba(24, 24, 27, 0.17)';
    ctx.beginPath();
    ctx.arc(cx, 88, 22, 0, Math.PI);
    ctx.fill();
  }

  // Eyebrows
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'stern') {
    ctx.moveTo(cx - 21, 50);
    ctx.lineTo(cx - 9, 55);
    ctx.moveTo(cx + 21, 50);
    ctx.lineTo(cx + 9, 55);
  } else {
    ctx.moveTo(cx - 21, 53);
    ctx.lineTo(cx - 9, 50);
    ctx.moveTo(cx + 9, 50);
    ctx.lineTo(cx + 21, 53);
  }
  ctx.stroke();

  if (opts?.hasSunglasses) {
    ctx.fillStyle = '#090D16';
    ctx.fillRect(cx - 25, 54, 21, 13);
    ctx.fillRect(cx + 4, 54, 21, 13);
    ctx.fillRect(cx - 4, 58, 8, 3);
    ctx.fillStyle = 'rgba(147, 197, 253, 0.38)';
    ctx.fillRect(cx - 23, 56, 7, 4);
    ctx.fillRect(cx + 6, 56, 7, 4);
  } else {
    for (const dir of [-1, 1]) {
      const ex = cx + dir * 14;
      const ey = 62;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 6.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 1.3, ey - 1.3, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - 1.1, ey + 1.1, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts?.hasGlasses) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(cx - 23, 54, 18, 15);
      ctx.strokeRect(cx + 5, 54, 18, 15);
      ctx.beginPath();
      ctx.moveTo(cx - 5, 60);
      ctx.lineTo(cx + 5, 60);
      ctx.stroke();
    }
  }

  // Nose shadow
  ctx.strokeStyle = 'rgba(110, 65, 45, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, 62);
  ctx.lineTo(cx - 2, 74);
  ctx.lineTo(cx + 3, 75);
  ctx.stroke();

  // Mouth
  ctx.strokeStyle = opts?.lipColor ?? '#6B2D26';
  ctx.lineWidth = opts?.lipColor ? 3.2 : 2.6;
  ctx.beginPath();
  if (expression === 'confident') {
    ctx.moveTo(cx - 9, 86);
    ctx.quadraticCurveTo(cx + 2, 91, cx + 11, 84);
  } else if (expression === 'friendly') {
    ctx.moveTo(cx - 10, 84);
    ctx.quadraticCurveTo(cx, 93, cx + 10, 84);
  } else {
    ctx.moveTo(cx - 9, 87);
    ctx.lineTo(cx + 9, 87);
  }
  ctx.stroke();

  return c;
}

function bakeParkGrassCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  // Warm lush Central Park emerald base
  ctx.fillStyle = '#2B6B3B';
  ctx.fillRect(0, 0, size, size);

  // Subtle deterministic PRNG so grass always tiles cleanly
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const drawWrapped = (fn: (ox: number, oy: number) => void) => {
    fn(0, 0);
  };

  // Soft hand-painted sunlit & shaded moss patches (wrapped at edges for seamless tiling)
  const patchColors = ['rgba(68, 134, 70, 0.34)', 'rgba(29, 77, 41, 0.32)', 'rgba(92, 148, 72, 0.24)'];
  for (let i = 0; i < 26; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 18 + rand() * 26;
    const ry = 14 + rand() * 22;
    ctx.fillStyle = patchColors[i % patchColors.length];
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (px + ox < -rx || px + ox > size + rx || py + oy < -ry || py + oy > size + ry) continue;
        ctx.beginPath();
        ctx.ellipse(px + ox, py + oy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle curved soil/clover strokes for organic park ground texture
  for (let i = 0; i < 70; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 108, 62, 0.16)' : 'rgba(24, 62, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3 + rand() * 4, 1.5 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lightweight drawn grass blade tuft clusters (3-stroke curved fans)
  ctx.lineCap = 'round';
  for (let i = 0; i < 95; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const h = 4.5 + rand() * 4.5;
    const isLight = i % 2 === 0;
    ctx.strokeStyle = isLight ? 'rgba(116, 176, 86, 0.68)' : 'rgba(22, 66, 33, 0.62)';
    ctx.lineWidth = isLight ? 1.25 : 1.4;
    drawWrapped(() => {
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx - 2.2, gy - h * 0.6, gx - 3.6, gy - h);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 0.2, gy - h * 0.7, gx + 0.5, gy - h * 1.15);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 2.4, gy - h * 0.6, gx + 3.8, gy - h * 0.9);
      ctx.stroke();
    });
  }

  // Tiny scattered meadow clovers & wildflowers (cream daisies, yellow buttercups, soft lilac)
  for (let i = 0; i < 24; i++) {
    const fx = rand() * size;
    const fy = rand() * size;
    const r = 1.1 + rand() * 1.0;
    const palette = i % 5 === 0 ? '#FEF08A' : i % 5 === 2 ? '#F8FAFC' : i % 5 === 4 ? '#FBCFE8' : '#86EFAC';
    ctx.fillStyle = palette;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
    if (palette === '#F8FAFC') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return c;
}

function bakeRoadBlockCanvas(): HTMLCanvasElement {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const margin = Math.round(size * 0.105);

  ctx.fillStyle = '#1D222B';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect((i * 73) % size, (i * 137) % size, 2, 2);
  }

  // Crisp double yellow avenue center lines
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(margin, 2, size - margin * 2, 4);
  ctx.fillRect(margin, size - 6, size - margin * 2, 4);
  ctx.fillRect(2, margin, 4, size - margin * 2);
  ctx.fillRect(size - 6, margin, 4, size - margin * 2);

  // Sharp white dashed lane dividers
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  for (let p = margin + 12; p < size - margin - 12; p += 26) {
    ctx.fillRect(p, Math.round(margin * 0.5) - 1, 14, 3);
    ctx.fillRect(p, size - Math.round(margin * 0.5) - 1, 14, 3);
    ctx.fillRect(Math.round(margin * 0.5) - 1, p, 3, 14);
    ctx.fillRect(size - Math.round(margin * 0.5) - 1, p, 3, 14);
  }

  // Bright zebra crosswalks
  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  for (let s = 8; s < margin - 8; s += 9) {
    ctx.fillRect(margin + 6, s, 16, 5);
    ctx.fillRect(size - margin - 22, s, 16, 5);
    ctx.fillRect(margin + 6, size - s - 5, 16, 5);
    ctx.fillRect(size - margin - 22, size - s - 5, 16, 5);

    ctx.fillRect(s, margin + 6, 5, 16);
    ctx.fillRect(s, size - margin - 22, 5, 16);
    ctx.fillRect(size - s - 5, margin + 6, 5, 16);
    ctx.fillRect(size - s - 5, size - margin - 22, 5, 16);
  }

  // Concrete sidewalk
  const innerSize = size - margin * 2;
  ctx.fillStyle = '#525A66';
  ctx.fillRect(margin, margin, innerSize, innerSize);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 1.5;
  const step = innerSize / 8;
  for (let i = 1; i < 8; i++) {
    const pos = margin + i * step;
    ctx.beginPath();
    ctx.moveTo(pos, margin);
    ctx.lineTo(pos, size - margin);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(margin, pos);
    ctx.lineTo(size - margin, pos);
    ctx.stroke();
  }

  ctx.strokeStyle = '#717B8A';
  ctx.lineWidth = 4;
  ctx.strokeRect(margin + 2, margin + 2, innerSize - 4, innerSize - 4);

  // Subtle dark road gutter strip right outside the raised sidewalk curb
  ctx.strokeStyle = 'rgba(10, 14, 22, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(margin - 1.5, margin - 1.5, innerSize + 3, innerSize + 3);

  return c;
}

function bakeSidewalkCanvas(): HTMLCanvasElement {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;

  // Warm light-concrete NYC sidewalk base
  ctx.fillStyle = '#C9C6BE';
  ctx.fillRect(0, 0, size, size);

  // Crisp concrete paving slab grid (16x16 flags per 101m block)
  const cells = 16;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const shade = ((gx * 7 + gy * 13) % 5) - 2; // -2 .. +2
      const baseR = 200 + shade * 4;
      const baseG = 197 + shade * 4;
      const baseB = 190 + shade * 3;
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(gx * step + 1, gy * step + 1, step - 2, step - 2);
    }
  }

  // Subtle speckled concrete aggregate
  for (let i = 0; i < 900; i++) {
    const px = (i * 89 + 17) % size;
    const py = (i * 151 + 43) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(45,52,64,0.07)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Clean dark expansion joints between flags
  ctx.strokeStyle = 'rgba(55, 65, 81, 0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Prominent light-granite raised curb bevel around all 4 outer block edges
  const curbW = 14;
  ctx.strokeStyle = '#E5E2D9';
  ctx.lineWidth = curbW;
  ctx.strokeRect(curbW / 2, curbW / 2, size - curbW, size - curbW);

  // Inner curb shadow line separating granite curb from concrete paving flags
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(curbW, curbW, size - curbW * 2, size - curbW * 2);

  // Crisp outer edge trim right against the asphalt gutter
  ctx.strokeStyle = '#8F969F';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  return c;
}

function bakeSkyscraperCanvas(
  baseBg: string,
  litColors: string[],
  darkWindow: string,
  cols = 8,
  rows = 20,
  stripeColor?: string,
): HTMLCanvasElement {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, w, h);

  const cellW = w / cols;
  const cellH = h / rows;

  let seed = 42 + cols * 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle vertical structural pilasters / limestone piers for authentic Manhattan massing
  for (let col = 0; col <= cols; col++) {
    const px = col * cellW;
    ctx.fillStyle = stripeColor ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.28)';
    ctx.fillRect(px - 1.5, 0, 3, h);
  }

  for (let r = 0; r < rows; r++) {
    const isMechFloor = rows >= 14 && (r === 1 || r === Math.floor(rows * 0.52));
    if (isMechFloor) {
      // Dark louvered mechanical/utility floor breaking up skyscraper height
      ctx.fillStyle = 'rgba(0,0,0,0.46)';
      ctx.fillRect(0, r * cellH, w, cellH);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let ly = r * cellH + 3; ly < (r + 1) * cellH - 2; ly += 4) {
        ctx.fillRect(4, ly, w - 8, 1.5);
      }
      continue;
    }

    for (let col = 0; col < cols; col++) {
      const x = col * cellW + 4;
      const y = r * cellH + 5;
      const ww = cellW - 8;
      const wh = cellH - 10;
      const lit = rand() > 0.52;
      if (lit) {
        const colHex = litColors[Math.floor(rand() * litColors.length)];
        const wg = ctx.createLinearGradient(x, y, x, y + wh);
        wg.addColorStop(0, colHex);
        wg.addColorStop(1, 'rgba(255,255,255,0.18)');
        ctx.fillStyle = wg;
        ctx.fillRect(x, y, ww, wh);
      } else {
        // Subtle sky reflection sheen on unlit glass panes
        const dg = ctx.createLinearGradient(x, y, x + ww, y + wh);
        dg.addColorStop(0, darkWindow);
        dg.addColorStop(1, 'rgba(148,163,184,0.14)');
        ctx.fillStyle = dg;
        ctx.fillRect(x, y, ww, wh);
      }
      // Fine interior mullion bar
      ctx.fillStyle = 'rgba(15,23,42,0.38)';
      ctx.fillRect(x + ww * 0.5 - 0.7, y, 1.4, wh);
      // Warm sill line
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x, y + wh - 1.5, ww, 1.5);
    }

    if (stripeColor && r % 2 === 0) {
      ctx.fillStyle = stripeColor;
      ctx.fillRect(0, r * cellH, w, 3);
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.fillRect(0, r * cellH, w, 2.2);
    }
  }

  // Crisp top parapet cornice trim
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 6, w, 3);

  return c;
}

function bakeHouseFacadeCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  // Horizontal clapboard siding (tinted by instanceColor)
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(0, y, w, 2);
  }
  // Stone foundation
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, h - 26, w, 26);

  // Cozy cottage windows with shutters (2 rows x 3 cols)
  const cols = [36, 114, 192];
  const rows = [42, 134];
  for (const ry of rows) {
    for (const cx of cols) {
      // Wooden shutters
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 10, ry, 8, 44);
      ctx.fillRect(cx + 30, ry, 8, 44);
      // White frame
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 2, ry - 2, 32, 48);
      // Warm interior window glass
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(cx + 1, ry + 1, 26, 42);
      // Cross muntins
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx + 13, ry + 1, 2, 42);
      ctx.fillRect(cx + 1, ry + 21, 26, 2);
    }
  }
  return c;
}

function bakeApartmentFacadeCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  // Classic NYC Brownstone / Terracotta brick
  ctx.fillStyle = '#7C3F30';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 12) {
    ctx.fillRect(0, y, w, 2);
  }

  // Stone ground lobby band
  ctx.fillStyle = '#57534E';
  ctx.fillRect(0, h - 68, w, 68);

  const cols = 4;
  const rows = 9;
  const cellW = w / cols;
  const cellH = (h - 76) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + 10;
      const wy = 14 + r * cellH;
      const ww = cellW - 20;
      const wh = cellH - 18;
      // Stone lintel & sill
      ctx.fillStyle = '#D6D3D1';
      ctx.fillRect(wx - 2, wy - 4, ww + 4, 4);
      ctx.fillRect(wx - 2, wy + wh, ww + 4, 4);
      // Warm lit apartment window or dark curtain
      ctx.fillStyle = (r * 3 + col) % 3 === 0 ? '#1E293B' : '#FDE68A';
      ctx.fillRect(wx, wy, ww, wh);
    }
    // Fire escape horizontal railing every 2 floors
    if (r % 2 === 1) {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(14, 14 + r * cellH + cellH - 12, w - 28, 3);
    }
  }
  return c;
}

function bakeStreetShopFacadeCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  // Brick upper facade
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, w, 118);
  // Upper small windows
  for (const wx of [26, 98, 170]) {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(wx - 2, 24, 54, 62);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(wx + 2, 28, 46, 54);
  }

  // Ground-floor wide storefront showcase windows!
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 118, w, 138);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(14, 134, 96, 96);
  ctx.fillRect(146, 134, 96, 96);
  // Bright retail interior glow highlight
  ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.fillRect(20, 140, 84, 84);
  ctx.fillRect(152, 140, 84, 84);

  return c;
}

function bakeCheckerFloorCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const tile = 32;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const even = ((x / tile) + (y / tile)) % 2 === 0;
      ctx.fillStyle = even ? '#E2E8F0' : '#334155';
      ctx.fillRect(x, y, tile, tile);
    }
  }
  return c;
}

type AdArtKind =
  | 'times_sq'
  | 'burger'
  | 'broadway'
  | 'car'
  | 'beach'
  | 'iny'
  | 'bank'
  | 'radio'
  | 'pizza'
  | 'moto'
  | 'news'
  | 'fashion'
  | 'coffee'
  | 'skyline'
  | 'homes'
  | 'baseball';

function drawBillboardArtwork(
  ctx: CanvasRenderingContext2D,
  art: AdArtKind,
  accent: string,
  w: number,
  h: number,
): void {
  const ax = 365;
  const ay = 132;
  ctx.save();

  if (art === 'burger') {
    // Stacked glowing cheeseburger illustration
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(ax, ay - 22, 54, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    for (const sx of [-26, -8, 12, 28]) {
      ctx.beginPath();
      ctx.ellipse(ax + sx, ay - 46 + Math.abs(sx) * 0.25, 4, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(ax - 58, ay - 20, 116, 10);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(ax - 56, ay - 10);
    ctx.lineTo(ax + 56, ay - 10);
    ctx.lineTo(ax + 42, ay + 6);
    ctx.lineTo(ax + 12, ay - 6);
    ctx.lineTo(ax - 18, ay + 8);
    ctx.lineTo(ax - 44, ay - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.roundRect(ax - 56, ay - 6, 112, 20, 9);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.roundRect(ax - 54, ay + 16, 108, 18, 8);
    ctx.fill();
  } else if (art === 'car') {
    // Sleek sports car silhouette + speed streaks + headlights
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(265, 92 + i * 22, 65 - i * 10, 4);
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(288, 165);
    ctx.lineTo(302, 134);
    ctx.lineTo(334, 112);
    ctx.lineTo(395, 110);
    ctx.lineTo(432, 134);
    ctx.lineTo(476, 142);
    ctx.lineTo(480, 165);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(338, 116);
    ctx.lineTo(392, 115);
    ctx.lineTo(420, 133);
    ctx.lineTo(328, 133);
    ctx.closePath();
    ctx.fill();
    for (const wx of [324, 438]) {
      ctx.fillStyle = '#090D16';
      ctx.beginPath();
      ctx.arc(wx, 166, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(wx, 166, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(476, 146);
    ctx.lineTo(506, 136);
    ctx.lineTo(506, 164);
    ctx.closePath();
    ctx.fill();
  } else if (art === 'moto') {
    // Superbike silhouette
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 7;
    for (const wx of [314, 446]) {
      ctx.beginPath();
      ctx.arc(wx, 162, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(308, 146);
    ctx.lineTo(366, 112);
    ctx.lineTo(424, 114);
    ctx.lineTo(458, 140);
    ctx.lineTo(412, 152);
    ctx.lineTo(340, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(452, 126, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'pizza') {
    // Melted pepperoni pizza slice
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(ax, ay + 64);
    ctx.lineTo(ax - 56, ay - 46);
    ctx.lineTo(ax + 56, ay - 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(ax - 62, ay - 58, 124, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    for (const [px, py, r] of [[-18, -22, 11], [18, -18, 10], [-2, 12, 11], [12, 34, 7]]) {
      ctx.beginPath();
      ctx.arc(ax + px, ay + py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'beach') {
    // Warm tropical sunset, sea waves & palm tree
    const sunGrad = ctx.createRadialGradient(ax, ay - 10, 6, ax, ay - 10, 56);
    sunGrad.addColorStop(0, '#FEF08A');
    sunGrad.addColorStop(1, '#F97316');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(ax, ay - 4, 46, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(285, ay - 4, 185, 58);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(295, ay + 12, 165, 5);
    ctx.fillRect(310, ay + 28, 130, 5);
    // Palm silhouette
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(436, ay + 54);
    ctx.quadraticCurveTo(426, ay, 412, ay - 48);
    ctx.stroke();
    ctx.fillStyle = '#15803D';
    for (const ang of [-2.5, -1.8, -0.9, -0.2, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(412 + Math.cos(ang) * 26, ay - 48 + Math.sin(ang) * 18, 24, 7, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'iny') {
    // Giant Iconic Red Heart + bold NY Monogram
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(ax, ay + 48);
    ctx.bezierCurveTo(ax - 75, ay + 6, ax - 70, ay - 56, ax, ay - 22);
    ctx.bezierCurveTo(ax + 70, ay - 56, ax + 75, ay + 6, ax, ay + 48);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 42px serif';
    ctx.textAlign = 'center';
    ctx.fillText('NY', ax, ay + 14);
  } else if (art === 'broadway') {
    // Twin theater spotlight beams + star
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.beginPath();
    ctx.moveTo(310, 24);
    ctx.lineTo(395, 224);
    ctx.lineTo(335, 224);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(445, 24);
    ctx.lineTo(415, 224);
    ctx.lineTo(355, 224);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 48 : 20;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(ax + Math.cos(a) * r, ay + Math.sin(a) * r);
      else ctx.lineTo(ax + Math.cos(a) * r, ay + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (art === 'radio') {
    // Neon equalizer bars
    const bars = [34, 72, 98, 54, 112, 82, 46, 88, 62];
    for (let i = 0; i < bars.length; i++) {
      const bh = bars[i];
      ctx.fillStyle = i % 2 === 0 ? accent : '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(292 + i * 20, 185 - bh, 12, bh, 4);
      ctx.fill();
    }
  } else if (art === 'coffee') {
    // Warm espresso cup + rising aroma steam
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 4;
    for (const sx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(ax + sx, ay - 28);
      ctx.quadraticCurveTo(ax + sx - 10, ay - 52, ax + sx + 6, ay - 72);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ax - 44, ay - 16, 88, 64, [4, 4, 34, 34]);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(ax + 48, ay + 12, 16, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(ax - 54, ay + 50, 108, 10);
  } else if (art === 'fashion') {
    // Stylish oversized runway sunglasses
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    for (const lx of [ax - 38, ax + 38]) {
      ctx.beginPath();
      ctx.roundRect(lx - 32, ay - 24, 64, 42, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(lx - 20, ay - 16, 18, 10);
      ctx.fillStyle = '#0F172A';
    }
    ctx.fillRect(ax - 6, ay - 12, 12, 6);
  } else if (art === 'bank') {
    // Classic golden pillars + stacked coins
    ctx.fillStyle = accent;
    for (const px of [-46, -16, 14, 44]) {
      ctx.fillRect(ax + px - 7, ay - 30, 14, 72);
    }
    ctx.beginPath();
    ctx.moveTo(ax - 64, ay - 32);
    ctx.lineTo(ax, ay - 66);
    ctx.lineTo(ax + 64, ay - 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(ax - 62, ay + 42, 124, 14);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', ax, ay - 38);
  } else if (art === 'baseball') {
    // Giant baseball + stitches
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ax, ay, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ax - 44, ay, 42, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax + 44, ay, 42, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
  } else if (art === 'homes') {
    // Cozy illuminated house icon + key
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(ax - 56, ay - 4);
    ctx.lineTo(ax, ay - 56);
    ctx.lineTo(ax + 56, ay - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ax - 42, ay - 4, 84, 58);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ax - 12, ay + 16, 24, 38);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(ax - 32, ay + 10, 14, 16);
    ctx.fillRect(ax + 18, ay + 10, 14, 16);
  } else {
    // 'times_sq' | 'skyline' | 'news': Dramatic Manhattan skyscraper skyline silhouette
    const heights = [62, 108, 84, 146, 94, 118, 72];
    for (let i = 0; i < heights.length; i++) {
      const bx = 286 + i * 28;
      const bh = heights[i];
      ctx.fillStyle = i === 3 ? accent : 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx, 206 - bh, 22, bh);
      ctx.fillStyle = '#0F172A';
      for (let wy = 212 - bh; wy < 198; wy += 12) {
        ctx.fillRect(bx + 4, wy, 5, 6);
        ctx.fillRect(bx + 13, wy, 5, 6);
      }
    }
    // Empire antenna spire
    ctx.fillStyle = accent;
    ctx.fillRect(286 + 3 * 28 + 9, 36, 4, 24);
  }

  ctx.restore();
}

function bakeUniqueBillboard(index: number): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  const frameThin = (color: string, width = 6) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(width / 2, width / 2, w - width, h - width);
  };

  switch (index % 16) {
    case 0: {
      // 0: TIMES SQUARE — Sleek dark LED ticker wall with massive stacked neon type & live skyline
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#040712');
      g.addColorStop(0.6, '#13163b');
      g.addColorStop(1, '#2d114f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Glowing cyan top ticker strip
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(0, 0, w, 28);
      ctx.fillStyle = '#040712';
      ctx.font = '900 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('● AO VIVO  42ND ST · BROADWAY · MANHATTAN · 24H  ●', 14, 19);
      // Illuminated skyline silhouette across bottom
      const skyH = [52, 92, 68, 128, 152, 98, 76, 134, 88, 60, 110, 70];
      skyH.forEach((sh, i) => {
        const bx = i * 44;
        ctx.fillStyle = i === 4 ? '#facc15' : 'rgba(56,189,248,0.22)';
        ctx.fillRect(bx + 2, h - sh, 36, sh);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        for (let wy = h - sh + 10; wy < h - 8; wy += 12) {
          ctx.fillRect(bx + 8, wy, 5, 6);
          ctx.fillRect(bx + 20, wy, 5, 6);
        }
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 72px sans-serif';
      ctx.fillText('TIMES SQ', w / 2, 136);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px monospace';
      ctx.fillText('CROSSROADS OF THE WORLD', w / 2, 174);
      frameThin('#0f172a', 8);
      break;
    }

    case 1: {
      // 1: Mc'JUNIOR'S — Retro American diner red/yellow sunburst poster (giant burger left, starburst right)
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, w, h);
      // Sunburst rays from left burger
      ctx.save();
      ctx.translate(145, 132);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#991b1b';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(360, -28);
        ctx.lineTo(360, 28);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Giant juicy burger illustration on left half
      ctx.save();
      ctx.translate(-225, 0);
      drawBillboardArtwork(ctx, 'burger', '#facc15', w, h);
      ctx.restore();
      // Big bold retro diner title on right
      ctx.textAlign = 'right';
      ctx.fillStyle = '#450a0a';
      ctx.font = '900 46px sans-serif';
      ctx.fillText("Mc'JUNIOR'S", 488, 120);
      ctx.fillStyle = '#facc15';
      ctx.fillText("Mc'JUNIOR'S", 484, 116);
      ctx.fillStyle = '#fff7ed';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('SMASH BURGER DUPLO', 482, 152);
      // Round price sticker badge
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(432, 202, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.textAlign = 'center';
      ctx.font = '900 28px sans-serif';
      ctx.fillText('$32', 432, 211);
      frameThin('#facc15', 6);
      break;
    }

    case 2: {
      // 2: BROADWAY — Ornate gilded theater marquee with perimeter marquee bulbs & crimson curtains
      ctx.fillStyle = '#18050b';
      ctx.fillRect(0, 0, w, h);
      // Velvet crimson side curtains
      const leftC = ctx.createLinearGradient(0, 0, 96, 0);
      leftC.addColorStop(0, '#7f1d1d');
      leftC.addColorStop(0.5, '#be123c');
      leftC.addColorStop(1, 'rgba(24,5,11,0)');
      ctx.fillStyle = leftC;
      ctx.fillRect(0, 0, 100, h);
      const rightC = ctx.createLinearGradient(w, 0, w - 96, 0);
      rightC.addColorStop(0, '#7f1d1d');
      rightC.addColorStop(0.5, '#be123c');
      rightC.addColorStop(1, 'rgba(24,5,11,0)');
      ctx.fillStyle = rightC;
      ctx.fillRect(w - 100, 0, 100, h);
      // Twin golden spotlights
      ctx.fillStyle = 'rgba(253,224,71,0.14)';
      ctx.beginPath();
      ctx.moveTo(80, 0);
      ctx.lineTo(270, h);
      ctx.lineTo(150, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(432, 0);
      ctx.lineTo(362, h);
      ctx.lineTo(242, h);
      ctx.closePath();
      ctx.fill();
      // Perimeter marquee glowing bulbs
      for (let x = 22; x < w - 16; x += 28) {
        for (const y of [16, h - 16]) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let y = 44; y < h - 36; y += 28) {
        for (const x of [16, w - 16]) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 16px serif';
      ctx.fillText('★  ESTA NOITE · 20H00  ★', w / 2, 72);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 62px serif';
      ctx.fillText('BROADWAY', w / 2, 146);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'italic 22px serif';
      ctx.fillText('O Grande Musical de Nova York', w / 2, 192);
      frameThin('#b45309', 4);
      break;
    }

    case 3: {
      // 3: VIPER GT — Sleek automotive glossy studio spread (full-width horizon + italic headline)
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#020617');
      g.addColorStop(0.55, '#0f172a');
      g.addColorStop(0.58, '#1e3a8a');
      g.addColorStop(1, '#090d16');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Glowing light horizon line
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 146, w, 3);
      // Minimalist top spec strip
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '700 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('V10 BI-TURBO   ·   0–100 EM 2.8s   ·   340 KM/H', 24, 30);
      // Oversized dramatic sports car scaled wide
      ctx.save();
      ctx.translate(-90, 22);
      ctx.scale(1.22, 1.15);
      drawBillboardArtwork(ctx, 'car', '#38bdf8', w, h);
      ctx.restore();
      // Right-aligned italic chrome title
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'italic 900 54px sans-serif';
      ctx.fillText('VIPER GT', 488, 92);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(310, 102, 178, 4);
      frameThin('#0f172a', 5);
      break;
    }

    case 4: {
      // 4: PRAIA DE CONEY — Sunny vintage polaroid travel postcard
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(0, 0, w, h);
      // Inner painted sky/sea window
      const sg = ctx.createLinearGradient(0, 20, 0, 145);
      sg.addColorStop(0, '#0284c7');
      sg.addColorStop(0.55, '#38bdf8');
      sg.addColorStop(1, '#fb923c');
      ctx.fillStyle = sg;
      ctx.fillRect(18, 18, w - 36, 130);
      // Sun
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(385, 118, 44, Math.PI, 0);
      ctx.fill();
      // Ocean & beach
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(18, 128, w - 36, 46);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(18, 168, w - 36, 30);
      // White waves
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(38, 144, 180, 4);
      ctx.fillRect(240, 158, 210, 4);
      // Palm tree on right
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(435, 196);
      ctx.quadraticCurveTo(420, 120, 400, 66);
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      for (const ang of [-2.6, -1.9, -1.1, -0.3, 0.4]) {
        ctx.beginPath();
        ctx.ellipse(400 + Math.cos(ang) * 28, 66 + Math.sin(ang) * 18, 26, 7, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 48px serif';
      ctx.fillText('Coney Island', 36, 98);
      // Polaroid white caption strip bottom
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('VERÃO EM NOVA YORK · SOL & MAR', w / 2, 232);
      frameThin('#e5e7eb', 4);
      break;
    }

    case 5: {
      // 5: I ♥ NY — Iconic ultra-minimalist white poster (NO clutter, NO boxes!)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      // Subtle warm print paper vignette
      ctx.fillStyle = 'rgba(15,23,42,0.03)';
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, h - 12, w, 12);
      // Giant classic black serif "I"
      ctx.fillStyle = '#09090b';
      ctx.font = '900 138px serif';
      ctx.textAlign = 'center';
      ctx.fillText('I', 112, 174);
      // Glossy scarlet red heart center
      const hx = 256;
      const hy = 132;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 68);
      ctx.bezierCurveTo(hx - 102, hy + 6, hx - 94, hy - 84, hx, hy - 30);
      ctx.bezierCurveTo(hx + 94, hy - 84, hx + 102, hy + 6, hx, hy + 68);
      ctx.fill();
      // Subtle heart highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(hx - 32, hy - 28, 18, 9, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // Giant classic black serif "NY"
      ctx.fillStyle = '#09090b';
      ctx.font = '900 124px serif';
      ctx.fillText('NY', 402, 170);
      frameThin('#e4e4e7', 6);
      break;
    }

    case 6: {
      // 6: LIBERTY BANK — Heritage deep emerald & gold Wall Street institutional crest
      ctx.fillStyle = '#063326';
      ctx.fillRect(0, 0, w, h);
      // Double gold pinstripe frame
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      // Centered gold temple columns
      ctx.fillStyle = '#d4af37';
      for (const px of [-36, -12, 12, 36]) {
        ctx.fillRect(w / 2 + px - 5, 58, 10, 40);
      }
      ctx.beginPath();
      ctx.moveTo(w / 2 - 52, 56);
      ctx.lineTo(w / 2, 32);
      ctx.lineTo(w / 2 + 52, 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(w / 2 - 50, 99, 100, 6);
      // Centered serif typography
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 44px serif';
      ctx.fillText('LIBERTY BANK', w / 2, 162);
      // Bottom gold ticker bar
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(88, 186, w - 176, 2);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '600 14px monospace';
      ctx.fillText('WALL STREET · EST. 1892 · ▲ +2.4%', w / 2, 212);
      break;
    }

    case 7: {
      // 7: RÁDIO 104.5 — Bold magenta/cyan synthwave concert flyer with full-width equalizer
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#4c1d95');
      g.addColorStop(0.5, '#be185d');
      g.addColorStop(1, '#0e7490');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Concentric neon vinyl rings
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 3;
      for (const r of [42, 74, 106, 138]) {
        ctx.beginPath();
        ctx.arc(395, 118, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Full-width bottom equalizer bars
      const bars = [26, 48, 72, 42, 86, 64, 38, 92, 54, 76, 36, 68, 96, 58, 44, 80, 62, 34, 52];
      bars.forEach((bh, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f472b6';
        ctx.fillRect(14 + i * 26, h - bh, 18, bh);
      });
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde047';
      ctx.font = 'italic 900 84px sans-serif';
      ctx.fillText('104.5', 26, 118);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 28px monospace';
      ctx.fillText('FM · HITS 24H', 30, 152);
      frameThin('#0f172a', 5);
      break;
    }

    case 8: {
      // 8: PIZZA 5ª AV — Italian chalkboard menu with red/white checkerboard top strip
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, w, h);
      // Checkerboard awning band across top
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fafaf9';
        ctx.fillRect(i * 32, 0, 32, 26);
      }
      // Tilted giant pepperoni slice on right
      ctx.save();
      ctx.translate(45, 18);
      drawBillboardArtwork(ctx, 'pizza', '#facc15', w, h);
      ctx.restore();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'italic 700 22px serif';
      ctx.fillText('Autentica Italiana', 30, 78);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '900 72px serif';
      ctx.fillText('PIZZA', 28, 152);
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 46px sans-serif';
      ctx.fillText('$5 / fatia', 30, 212);
      frameThin('#44403c', 6);
      break;
    }

    case 9: {
      // 9: LIBERTY 900 — Aggressive dark-carbon street racing slash poster
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, w, h);
      // Diagonal electric scarlet slash
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(0, 165);
      ctx.lineTo(w, 25);
      ctx.lineTo(w, 96);
      ctx.lineTo(0, 236);
      ctx.closePath();
      ctx.fill();
      // Subtle angled racing grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + 80, h - 90);
        ctx.stroke();
      }
      // Giant condensed headline
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f4f4f5';
      ctx.font = 'italic 900 96px sans-serif';
      ctx.fillText('900CC', 24, 108);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('LIBERTY SUPERBIKE', 28, 224);
      // Glowing superbike right side
      ctx.save();
      ctx.translate(22, 16);
      drawBillboardArtwork(ctx, 'moto', '#ffffff', w, h);
      ctx.restore();
      frameThin('#27272a', 5);
      break;
    }

    case 10: {
      // 10: THE NEW YORK CHRONICLE — Crisp authentic black-on-cream newspaper front page!
      ctx.fillStyle = '#f5f5f0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, 16, w - 36, 4);
      ctx.textAlign = 'center';
      ctx.font = '900 32px serif';
      ctx.fillText('The New York Chronicle', w / 2, 54);
      ctx.fillRect(18, 64, w - 36, 2);
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText('MANHATTAN EDITION  ·  DAILY NEWS  ·  $5.00', w / 2, 80);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, 88, w - 36, 1.5);
      // Photo block left
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(22, 102, 220, 132);
      const nsH = [42, 74, 58, 96, 68, 82, 50];
      nsH.forEach((sh, i) => {
        ctx.fillStyle = i === 3 ? '#facc15' : '#94a3b8';
        ctx.fillRect(30 + i * 29, 234 - sh, 22, sh);
      });
      // Bold editorial headline & lines right
      ctx.textAlign = 'left';
      ctx.fillStyle = '#09090b';
      ctx.font = '900 28px serif';
      ctx.fillText('A CIDADE QUE', 260, 128);
      ctx.fillText('NUNCA DORME', 260, 158);
      ctx.fillStyle = '#52525b';
      for (let ly = 176; ly <= 224; ly += 12) {
        ctx.fillRect(260, ly, ly === 224 ? 140 : 220, 5);
      }
      frameThin('#d6d3d1', 4);
      break;
    }

    case 11: {
      // 11: SOHO MODA — Luxury Vogue-style split blush/noir runway editorial
      ctx.fillStyle = '#fce7f3';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f0a12';
      ctx.fillRect(w * 0.56, 0, w * 0.44, h);
      // Huge editorial serif spanning top
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f0a12';
      ctx.font = '900 84px serif';
      ctx.fillText('SOHO', 24, 122);
      ctx.fillStyle = '#be185d';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('N E W   Y O R K   ·   M I L Ã O', 28, 156);
      ctx.fillStyle = '#3f3f46';
      ctx.font = 'italic 22px serif';
      ctx.fillText('Alta Costura 2026', 28, 212);
      // Stylish sunglasses right side on dark panel
      ctx.save();
      ctx.translate(34, 4);
      drawBillboardArtwork(ctx, 'fashion', '#f472b6', w, h);
      ctx.restore();
      frameThin('#0f0a12', 4);
      break;
    }

    case 12: {
      // 12: BROOKLYN ROAST — Warm matte kraft espresso café stamp poster
      ctx.fillStyle = '#291d16';
      ctx.fillRect(0, 0, w, h);
      // Kraft paper circular center seal
      ctx.fillStyle = '#d6b999';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 114, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 102, 0, Math.PI * 2);
      ctx.stroke();
      // Espresso cup centered inside seal
      ctx.save();
      ctx.translate(-108, -14);
      ctx.scale(0.85, 0.85);
      // Steam
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4;
      for (const sx of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.moveTo(428 + sx, 118);
        ctx.quadraticCurveTo(428 + sx - 8, 96, 428 + sx + 6, 78);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(390, 128, 76, 54, [4, 4, 28, 28]);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(468, 152, 13, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#291d16';
      ctx.font = '900 22px serif';
      ctx.fillText('BROOKLYN COFFEE', w / 2, 186);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'italic 20px serif';
      ctx.textAlign = 'left';
      ctx.fillText('Torra', 28, 126);
      ctx.textAlign = 'right';
      ctx.fillText('Artesanal', w - 28, 126);
      frameThin('#78350f', 6);
      break;
    }

    case 13: {
      // 13: EMPIRE 360° — Atmospheric twilight spire rising straight up the center
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0c1445');
      g.addColorStop(0.55, '#1d4ed8');
      g.addColorStop(1, '#f97316');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Soft glowing stars
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 83 + 17) % w, (i * 41 + 9) % 120, 2.5, 2.5);
      }
      // Stepped Art Deco Empire silhouette dead center
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w / 2 - 44, 158, 88, 98);
      ctx.fillRect(w / 2 - 30, 118, 60, 44);
      ctx.fillRect(w / 2 - 16, 86, 32, 34);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(w / 2 - 2, 32, 4, 56);
      ctx.beginPath();
      ctx.arc(w / 2, 28, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('EMPIRE', 26, 98);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('360°', w - 26, 98);
      frameThin('#1e3a8a', 5);
      break;
    }

    case 14: {
      // 14: CASAS NY — Clean architectural blueprint grid card
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(147,197,253,0.22)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      // Architectural wireframe house on right
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 4;
      ctx.strokeRect(306, 114, 152, 92);
      ctx.beginPath();
      ctx.moveTo(290, 114);
      ctx.lineTo(382, 44);
      ctx.lineTo(474, 114);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeRect(366, 154, 34, 52);
      ctx.fillStyle = '#4ade80';
      ctx.font = '900 18px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('[ IMÓVEIS PRONTOS ]', 28, 72, 240);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px sans-serif';
      ctx.fillText('CASAS NY', 28, 142, 250);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Hudson · Park · Coney', 28, 184, 250);
      frameThin('#60a5fa', 4);
      break;
    }

    default: {
      // 15: NY YANKS — Authentic crisp navy & white vertical pinstripe stadium banner!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      for (let px = 0; px < w; px += 22) {
        ctx.fillRect(px, 0, 5, h);
      }
      // Deep navy ribbon center band
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 74, w, 108);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 78, w, 3);
      ctx.fillRect(0, 175, w, 3);
      // Giant detailed stitched baseball overlapping right edge
      ctx.save();
      ctx.translate(46, -4);
      drawBillboardArtwork(ctx, 'baseball', '#dc2626', w, h);
      ctx.restore();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 50px serif';
      ctx.fillText('NEW YORK', 28, 134, 300);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('BRONX STADIUM · CLÁSSICO', 32, 162, 290);
      frameThin('#0f172a', 6);
      break;
    }
  }

  return c;
}

function bakeShopSignCanvas(
  label: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
): HTMLCanvasElement {
  const w = 512;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  // Rich subtle gradient backdrop
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  const sheen = ctx.createLinearGradient(0, 0, 0, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Crisp double-bevel frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Auto-fit font size so long Portuguese names NEVER clip on the edges!
  const maxTextW = w - 52;
  let fontSize = 44;
  ctx.font = `900 ${fontSize}px sans-serif`;
  while (fontSize > 22 && ctx.measureText(label).width > maxTextW) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px sans-serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Crisp text shadow for instant legibility day & night
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(label, w / 2 + 2, h / 2 + 3, maxTextW);
  ctx.fillStyle = textColor;
  ctx.fillText(label, w / 2, h / 2, maxTextW);
  return c;
}

function bakeContactShadowCanvas(): HTMLCanvasElement {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0, 'rgba(3, 5, 10, 0.80)');
  g.addColorStop(0.55, 'rgba(3, 5, 10, 0.44)');
  g.addColorStop(0.82, 'rgba(3, 5, 10, 0.14)');
  g.addColorStop(1, 'rgba(3, 5, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function bakeLightGlowCanvas(): HTMLCanvasElement {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 1, half, half, half);
  g.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  g.addColorStop(0.24, 'rgba(255, 224, 150, 0.55)');
  g.addColorStop(0.58, 'rgba(255, 188, 92, 0.18)');
  g.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function bakeBrownstoneFacadeCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7C3F2C';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal stone courses
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(0, y, w, 2);
  }
  // Top brownstone cornice
  ctx.fillStyle = '#4A251B';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#9C5A44';
  ctx.fillRect(0, 18, w, 6);

  // Tall arched / stone-framed NYC townhouse windows
  for (let row = 0; row < 3; row++) {
    const wy = 34 + row * 72;
    for (let col = 0; col < 3; col++) {
      const wx = 22 + col * 78;
      ctx.fillStyle = '#D6C7B8';
      ctx.fillRect(wx - 4, wy - 5, 52, 54);
      ctx.fillStyle = (row + col) % 2 === 0 ? '#FEF08A' : '#1E293B';
      ctx.fillRect(wx, wy, 44, 44);
      // Window cross mullions
      ctx.fillStyle = '#D6C7B8';
      ctx.fillRect(wx + 20, wy, 3, 44);
      ctx.fillRect(wx, wy + 20, 44, 3);
    }
    // Iconic NYC black fire escape bars across middle floor
    if (row === 1) {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(14, wy + 44, w - 28, 4);
      for (let rx = 20; rx < w - 20; rx += 14) {
        ctx.fillRect(rx, wy + 28, 2, 16);
      }
    }
  }
  return c;
}

export function updateClockAdTexture(
  tex: THREE.CanvasTexture,
  timeStr: string,
  weatherLabel: string,
  tempStr: string,
  isNight: boolean,
): void {
  const c = tex.image as HTMLCanvasElement;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const w = c.width;
  const h = c.height;

  // Sleek Manhattan sidewalk digital plaque
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, isNight ? '#0B1224' : '#0F172A');
  grad.addColorStop(1, isNight ? '#1E1B4B' : '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Outer metallic/neon frame
  ctx.strokeStyle = isNight ? '#38BDF8' : '#FACC15';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Top Ad Header
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(12, 12, w - 24, 52);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VISITE NOVA YORK · 24H', w / 2, 46);

  // Live Clock Display
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 62px monospace';
  ctx.fillText(timeStr, w / 2, 134);

  // Climate & Temp Pill
  ctx.fillStyle = isNight ? '#172554' : '#064E3B';
  ctx.fillRect(18, 154, w - 36, 72);
  ctx.strokeStyle = isNight ? '#60A5FA' : '#34D399';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 154, w - 36, 72);

  ctx.fillStyle = isNight ? '#93C5FD' : '#6EE7B7';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(weatherLabel, w / 2, 184);

  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(tempStr, w / 2, 214);

  // Bottom street ad slogan
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText("MC'JUNIOR'S · METRÔ · TIMES SQ", w / 2, 245);

  tex.needsUpdate = true;
}

export function createCityTextures(maxAnisotropy: number): CityTextures {
  const aniso = Math.max(1, Math.min(2, maxAnisotropy));
  const roadTile = finalizeTexture(downscaleCanvas(bakeRoadBlockCanvas(), 256, 256), aniso, true);
  const sidewalkTile = finalizeTexture(downscaleCanvas(bakeSidewalkCanvas(), 256, 256), aniso, false);
  const facadeGlass = finalizeTexture(
    downscaleCanvas(bakeSkyscraperCanvas('#1E293B', ['#93C5FD', '#FEF08A', '#BAE6FD'], '#0F172A', 8, 20), 128, 128),
    1,
  );
  const facadeWarm = finalizeTexture(
    downscaleCanvas(bakeSkyscraperCanvas('#27272A', ['#FDE68A', '#FDBA74', '#E2E8F0'], '#18181B', 6, 18), 128, 128),
    1,
  );
  const facadeBrick = finalizeTexture(
    downscaleCanvas(bakeSkyscraperCanvas('#5B2C24', ['#FDE047', '#FED7AA', '#CBD5E1'], '#1E1412', 5, 12), 128, 128),
    1,
  );
  const facadeArtDeco = finalizeTexture(
    downscaleCanvas(
      bakeSkyscraperCanvas(
        '#8B7E74',
        ['#FEF3C7', '#E0F2FE', '#FDE68A'],
        '#292524',
        6,
        22,
        'rgba(217, 179, 108, 0.45)',
      ),
      128,
      128,
    ),
    1,
  );
  const facadeModern = finalizeTexture(
    downscaleCanvas(
      bakeSkyscraperCanvas(
        '#0F2942',
        ['#67E8F9', '#BAE6FD', '#A7F3D0'],
        '#081B2E',
        10,
        24,
        'rgba(56, 189, 248, 0.25)',
      ),
      128,
      128,
    ),
    1,
  );
  const facadeHouse = finalizeTexture(downscaleCanvas(bakeHouseFacadeCanvas(), 128, 128), 1);
  const facadeBrownstone = finalizeTexture(downscaleCanvas(bakeBrownstoneFacadeCanvas(), 128, 128), 1);
  const facadeApartment = finalizeTexture(downscaleCanvas(bakeApartmentFacadeCanvas(), 128, 128), 1);
  const facadeShop = finalizeTexture(downscaleCanvas(bakeStreetShopFacadeCanvas(), 128, 128), 1);

  const checkerFloor = finalizeTexture(downscaleCanvas(bakeCheckerFloorCanvas(), 128, 128), aniso, true);
  checkerFloor.repeat.set(6, 6);

  const contactShadow = finalizeTexture(bakeContactShadowCanvas(), 1);
  const lightGlow = finalizeTexture(bakeLightGlowCanvas(), 1);

  const billboards = Array.from({ length: 16 }, (_, idx) =>
    finalizeTexture(downscaleCanvas(bakeUniqueBillboard(idx), 256, 128), aniso),
  );

  const clockAdTexture = finalizeTexture(makeCanvas(256, 256), aniso);
  updateClockAdTexture(clockAdTexture, '09:45', 'Ensolarado', '24°C', false);

  const shopSigns = [
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('PIZZARIA 24H', '#7F1D1D', '#FACC15', '#FEF08A'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('CAFÉ CENTRAL', '#292524', '#F59E0B', '#FDE68A'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('MODA & ROUPAS', '#500724', '#F472B6', '#FCE7F3'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('BANCO LIBERTY', '#0F172A', '#38BDF8', '#E0F2FE'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('METRÔ NYC', '#064E3B', '#34D399', '#ECFDF5'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('SUPER CARS ZONE', '#0C4A6E', '#38BDF8', '#FFFFFF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('CONCESSIONÁRIA NYC', '#0F172A', '#38BDF8', '#FACC15'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('OFICINA PINTURA', '#3B0764', '#C084FC', '#F3E8FF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas("MC'JUNIOR'S BURGERS", '#991B1B', '#FACC15', '#FEF08A'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('DELEGACIA NYPD', '#1E3A8A', '#93C5FD', '#FFFFFF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('BOMBEIROS FDNY', '#7F1D1D', '#F97316', '#FEF08A'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('PRAIA DE NYC', '#0E7490', '#FDE047', '#FFFFFF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('MERCADO 24H', '#065F46', '#34D399', '#ECFDF5'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('ESPORTES & TECH', '#1E1B4B', '#38BDF8', '#E0F2FE'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('FEIRINHA CENTRAL PARK', '#78350F', '#FACC15', '#FEF3C7'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('BANCA DE JORNAL', '#064E3B', '#FACC15', '#FEF9C3'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('PONTO ÔNIBUS NYC', '#1E3A8A', '#38BDF8', '#FFFFFF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('BANCO DE NOVA YORK', '#0F172A', '#FACC15', '#FEF08A'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('ESTACIONAMENTO · P', '#1E3A8A', '#FFFFFF', '#FACC15'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('LOJA DE ARMAS', '#18181B', '#EF4444', '#FCA5A5'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('SUA CASA', '#14532D', '#4ADE80', '#FFFFFF'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('CASA À VENDA', '#78350F', '#FACC15', '#FEF9C3'), 256, 64), aniso),
    finalizeTexture(downscaleCanvas(bakeShopSignCanvas('PRISÃO DE NOVA YORK', '#1E293B', '#F97316', '#FED7AA'), 256, 64), aniso),
  ];

  const bobFace = finalizeTexture(
    bakeFaceCanvas('#E5AE87', '#1C1613', '#2563EB', true, 'confident'),
    aniso,
  );
  const npcFaces = [
    finalizeTexture(bakeFaceCanvas('#D69872', '#27272A', '#3F2E21', false, 'friendly'), aniso),
    finalizeTexture(bakeFaceCanvas('#8D5534', '#18181B', '#1C1917', true, 'friendly', { hasBeard: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#F2C5A5', '#92400E', '#15803D', false, 'friendly', { lipColor: '#DC2626', freckles: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#C88A65', '#451A03', '#1E293B', false, 'confident', { hasSunglasses: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#EBB896', '#F59E0B', '#2563EB', false, 'friendly', { hasGlasses: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#6F3E22', '#0F0F12', '#1C1917', false, 'confident', { hasSunglasses: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#F5D2B8', '#18181B', '#0284C7', false, 'friendly', { lipColor: '#DB2777' }), aniso),
    finalizeTexture(bakeFaceCanvas('#B97A57', '#451A03', '#3F2E21', true, 'stern', { hasBeard: true, hasGlasses: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#E2AD86', '#7C2D12', '#15803D', false, 'friendly', { freckles: true }), aniso),
    finalizeTexture(bakeFaceCanvas('#A66A48', '#18181B', '#1E293B', false, 'confident', { lipColor: '#B91C1C', hasSunglasses: true }), aniso),
    // 10: Older warm grandmother face (Dona Rosa) — soft silver-gray eyebrows, gentle smile, zero beard
    finalizeTexture(bakeFaceCanvas('#E5B999', '#A1A1AA', '#4B5563', false, 'friendly', { lipColor: '#BE185D' }), aniso),
    // 11: Confident professional woman doctor face (Dra. Helena) — glasses, crisp smile, zero beard
    finalizeTexture(bakeFaceCanvas('#EBC3A6', '#27272A', '#0F766E', false, 'confident', { hasGlasses: true, lipColor: '#DB2777' }), aniso),
  ];
  const copFace = finalizeTexture(
    bakeFaceCanvas('#DFAA84', '#18181B', '#1E3A8A', true, 'stern'),
    aniso,
  );

  const parkGrassTile = finalizeTexture(bakeParkGrassCanvas(), aniso, true);
  parkGrassTile.repeat.set(14, 14);
  const lawnGrassTile = finalizeTexture(bakeParkGrassCanvas(), aniso, true);
  lawnGrassTile.repeat.set(3, 3);

  return {
    roadTile,
    sidewalkTile,
    facadeGlass,
    facadeWarm,
    facadeBrick,
    facadeArtDeco,
    facadeModern,
    facadeHouse,
    facadeBrownstone,
    facadeApartment,
    facadeShop,
    checkerFloor,
    parkGrassTile,
    lawnGrassTile,
    contactShadow,
    lightGlow,
    billboards,
    clockAdTexture,
    shopSigns,
    bobFace,
    npcFaces,
    copFace,
  };
}

export function setTextureFilterQuality(
  textures: CityTextures,
  tier: 'low' | 'medium' | 'high',
  maxAnisotropy: number,
): void {
  const aniso = tier === 'low' ? 1 : tier === 'medium' ? Math.min(2, maxAnisotropy) : Math.min(4, maxAnisotropy);
  const magFilter = tier === 'low' ? THREE.NearestFilter : THREE.LinearFilter;
  const apply = (t: THREE.Texture) => {
    t.anisotropy = Math.max(1, aniso);
    t.magFilter = magFilter;
    t.needsUpdate = true;
  };
  const applyFacade = (t: THREE.Texture) => {
    t.anisotropy = 1;
    t.magFilter = magFilter;
    t.needsUpdate = true;
  };
  apply(textures.roadTile);
  apply(textures.sidewalkTile);
  applyFacade(textures.facadeGlass);
  applyFacade(textures.facadeWarm);
  applyFacade(textures.facadeBrick);
  applyFacade(textures.facadeArtDeco);
  applyFacade(textures.facadeModern);
  applyFacade(textures.facadeHouse);
  applyFacade(textures.facadeBrownstone);
  applyFacade(textures.facadeApartment);
  applyFacade(textures.facadeShop);
  apply(textures.checkerFloor);
  apply(textures.parkGrassTile);
  apply(textures.lawnGrassTile);
  textures.billboards.forEach(apply);
  textures.shopSigns.forEach(apply);
}

export function disposeCityTextures(textures: CityTextures): void {
  const disposeTex = (t: THREE.Texture | undefined) => {
    if (t) t.dispose();
  };
  disposeTex(textures.roadTile);
  disposeTex(textures.sidewalkTile);
  disposeTex(textures.facadeGlass);
  disposeTex(textures.facadeWarm);
  disposeTex(textures.facadeBrick);
  disposeTex(textures.facadeArtDeco);
  disposeTex(textures.facadeModern);
  disposeTex(textures.facadeHouse);
  disposeTex(textures.facadeBrownstone);
  disposeTex(textures.facadeApartment);
  disposeTex(textures.facadeShop);
  disposeTex(textures.checkerFloor);
  disposeTex(textures.parkGrassTile);
  disposeTex(textures.lawnGrassTile);
  disposeTex(textures.contactShadow);
  disposeTex(textures.lightGlow);
  disposeTex(textures.clockAdTexture);
  disposeTex(textures.bobFace);
  disposeTex(textures.copFace);
  textures.billboards.forEach(disposeTex);
  textures.shopSigns.forEach(disposeTex);
  textures.npcFaces.forEach(disposeTex);
}
