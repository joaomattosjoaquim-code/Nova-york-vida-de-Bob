import {
  BRONX_OUTER_POLY,
  BROOKLYN_OUTER_POLY,
  BROOKLYN_QUEENS_CONNECTOR,
  DRIVABLE_BRIDGES,
  GOVERNORS_ISLAND_POLY,
  JAMAICA_BAY_ISLANDS,
  LIBERTY_ISLAND_POLY,
  MapPoint,
  NJ_WEST_POLY,
  PLAYABLE_BOROUGH_BOUNDS,
  PLAYABLE_ISLAND_COAST,
  QUEENS_OUTER_POLY,
  ROCKAWAY_PENINSULA_POLY,
  ROOSEVELT_ISLAND_POLY,
  STATEN_ISLAND_POLY,
  traceSmoothClosedPolygon,
} from './mapGeography';

/** Shared vector coordinate system covering all 5 NYC boroughs + harbor margin at exact 1:1 3D scale. */
export const VECTOR_MAP_HALF = 1940;

const WESTCHESTER_BORDER_POLY: readonly MapPoint[] = [
  [-580, -1980],
  [1360, -1980],
  [1360, -1620],
  [1040, -1620],
  [580, -1760],
  [110, -1830],
  [-310, -1780],
  [-510, -1720],
];

const LONG_ISLAND_EAST_POLY: readonly MapPoint[] = [
  [1710, -1380],
  [1980, -1380],
  [1980, 1280],
  [1580, 1280],
  [1760, 1130],
  [1740, 860],
  [1840, 560],
  [1890, 210],
  [1910, -180],
  [1840, -490],
  [1680, -730],
  [1580, -960],
];

const BROOKLYN_BAY_ISLETS: readonly (readonly MapPoint[])[] = [
  [
    [1100, 1085],
    [1155, 1070],
    [1185, 1120],
    [1125, 1145],
  ],
  [
    [1285, 1125],
    [1345, 1110],
    [1365, 1165],
    [1300, 1185],
  ],
];

const BRONX_SOUND_ISLETS: readonly (readonly MapPoint[])[] = [
  [
    [195, -860],
    [295, -865],
    [315, -818],
    [215, -810],
  ],
  [
    [430, -875],
    [515, -880],
    [525, -830],
    [445, -826],
  ],
];

const MANHATTAN_ROADS = [-704, -576, -448, -320, -192, -64, 64, 192, 320, 448, 576, 704];

function drawAirplaneGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = color;
  ctx.beginPath();
  // Fuselage
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.9, -size * 0.16);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.9, size * 0.16);
  ctx.closePath();
  ctx.fill();
  // Wings
  ctx.beginPath();
  ctx.moveTo(size * 0.18, 0);
  ctx.lineTo(-size * 0.28, -size * 0.95);
  ctx.lineTo(-size * 0.48, -size * 0.95);
  ctx.lineTo(-size * 0.22, 0);
  ctx.lineTo(-size * 0.48, size * 0.95);
  ctx.lineTo(-size * 0.28, size * 0.95);
  ctx.closePath();
  ctx.fill();
  // Tail
  ctx.beginPath();
  ctx.moveTo(-size * 0.65, 0);
  ctx.lineTo(-size * 0.92, -size * 0.42);
  ctx.lineTo(-size * 1.0, -size * 0.42);
  ctx.lineTo(-size * 0.85, 0);
  ctx.lineTo(-size * 1.0, size * 0.42);
  ctx.lineTo(-size * 0.92, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCompassRose(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  // Subtle dark stem + teal arrow head
  ctx.fillStyle = '#4B97A6';
  ctx.strokeStyle = '#18323B';
  ctx.lineWidth = 1.2;

  // Vertical spear
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.9);
  ctx.lineTo(r * 0.34, -r * 0.85);
  ctx.lineTo(0, -r * 0.95);
  ctx.lineTo(-r * 0.34, -r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Circle body
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.fillStyle = '#4B97A6';
  ctx.fill();
  ctx.stroke();

  // Alternating quadrants
  ctx.fillStyle = '#2B5B69';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 0.66, -Math.PI / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 0.66, Math.PI / 2, Math.PI);
  ctx.closePath();
  ctx.fill();

  // Center pin
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#9ECED4';
  ctx.fill();
  ctx.stroke();

  // N label
  ctx.fillStyle = '#18323B';
  ctx.font = `900 ${Math.round(r * 0.95)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, r * 1.28);

  ctx.restore();
}

export interface VectorMapRenderOptions {
  /** Mapping from 3D world (wx, wz) to canvas pixel (cx, cy). */
  toCanvas: (wx: number, wz: number) => { cx: number; cy: number };
  /** Pixels per world meter (used to scale line widths & labels smoothly for both atlas & minimap!). */
  scale: number;
  /** Canvas width & height in pixels. */
  width: number;
  height: number;
  /** Full atlas renders title stamp, compass rose, airport labels & bold borough names. */
  isFullAtlas: boolean;
}

/**
 * Renders the crisp, hand-inked 5-borough NYC vector map inspired directly by the user's
 * colored NYC illustration — with EXACT 1:1 3D world alignment for Manhattan, Central Park,
 * Brooklyn, Queens, Bronx, Staten Island, all 4 drivable bridges, and every road!
 */
export function drawNycVectorMap(ctx: CanvasRenderingContext2D, opts: VectorMapRenderOptions): void {
  const { toCanvas, scale, width, height, isFullAtlas } = opts;
  const inkW = Math.max(0.85, Math.min(2.6, scale * 12));

  // 1. Soft harbor teal water backdrop matching the reference NYC map
  ctx.fillStyle = '#9ECED4';
  ctx.fillRect(0, 0, width, height);

  // Delicate subtle harbor contour lines on full atlas
  if (isFullAtlas) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const p1 = toCanvas(-1850, -900 + i * 700);
      const p2 = toCanvas(1850, -900 + i * 700);
      ctx.beginPath();
      ctx.moveTo(p1.cx, p1.cy);
      ctx.lineTo(p2.cx, p2.cy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Helper to paint an inked organic landmass polygon
  const fillPoly = (pts: readonly MapPoint[], fill: string, stroke = '#1E293B', lw = inkW) => {
    traceSmoothClosedPolygon(ctx, pts, toCanvas);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  // 2. Surrounding muted gray mainland borders (New Jersey, Westchester, Long Island)
  fillPoly(WESTCHESTER_BORDER_POLY, '#C4C6C8', '#334155', inkW * 0.85);
  fillPoly(LONG_ISLAND_EAST_POLY, '#C4C6C8', '#334155', inkW * 0.85);
  fillPoly(NJ_WEST_POLY, '#C4C6C8', '#334155', inkW * 0.9);

  // 3. The 5 color-coded NYC boroughs (exact reference palette, organic inked coasts!)
  // Bronx (olive) + Sound islets
  fillPoly(BRONX_OUTER_POLY, '#B5A55C', '#1F2937', inkW);
  for (const islet of BRONX_SOUND_ISLETS) {
    fillPoly(islet, '#B5A55C', '#1F2937', inkW * 0.75);
  }

  // Queens (rich green) + Rockaway Peninsula + Jamaica Bay marsh islets
  fillPoly(QUEENS_OUTER_POLY, '#469C4B', '#18331B', inkW);
  fillPoly(ROCKAWAY_PENINSULA_POLY, '#469C4B', '#18331B', inkW * 0.8);
  for (const islet of JAMAICA_BAY_ISLANDS) {
    fillPoly(islet, '#469C4B', '#18331B', inkW * 0.65);
  }

  // Brooklyn (teal-blue) + southern islets
  fillPoly(BROOKLYN_OUTER_POLY, '#63B4C2', '#173640', inkW);
  for (const islet of BROOKLYN_BAY_ISLETS) {
    fillPoly(islet, '#63B4C2', '#173640', inkW * 0.65);
  }

  // Shared Queens–Brooklyn subtle border line
  {
    const b1 = toCanvas(932, -132);
    const b2 = toCanvas(1485, -118);
    ctx.save();
    ctx.strokeStyle = '#173640';
    ctx.lineWidth = inkW * 0.8;
    ctx.beginPath();
    ctx.moveTo(b1.cx, b1.cy);
    ctx.lineTo(b2.cx, b2.cy);
    ctx.stroke();
    ctx.restore();
  }

  // Staten Island (warm terracotta)
  fillPoly(STATEN_ISLAND_POLY, '#CF7C52', '#42200F', inkW);

  // Small harbor islands (Liberty, Governors, Roosevelt)
  fillPoly(GOVERNORS_ISLAND_POLY, '#C06EC8', '#3B1842', inkW * 0.75);
  fillPoly(ROOSEVELT_ISLAND_POLY, '#C06EC8', '#3B1842', inkW * 0.75);
  fillPoly(LIBERTY_ISLAND_POLY, '#C06EC8', '#3B1842', inkW * 0.75);

  // Manhattan (iconic vibrant magenta-purple center island!)
  fillPoly(PLAYABLE_ISLAND_COAST, '#C06EC8', '#2E1036', inkW * 1.15);

  // 4. Clean 1:1 PLAYABLE ROAD NETWORKS & PARKS (zero overlap with Central Park or Brooklyn!)
  // Helper for crisp rectangle in world space
  const drawWorldRect = (minX: number, minZ: number, maxX: number, maxZ: number, fill: string, stroke?: string, lw = 1) => {
    const a = toCanvas(minX, minZ);
    const b = toCanvas(maxX, maxZ);
    ctx.fillStyle = fill;
    ctx.fillRect(a.cx, a.cy, b.cx - a.cx, b.cy - a.cy);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.strokeRect(a.cx, a.cy, b.cx - a.cx, b.cy - a.cy);
    }
  };

  // --- Subtle shaded playable road zones in the 4 outer boroughs so players immediately see drivable streets! ---
  const roadColor = isFullAtlas ? 'rgba(255, 255, 255, 0.56)' : 'rgba(28, 34, 44, 0.85)';
  const roadLineW = isFullAtlas ? Math.max(1.2, scale * 16) : Math.max(2.6, scale * 24);
  const centerDashW = isFullAtlas ? 0 : Math.max(0.8, scale * 1.6);

  const drawRoadLine = (x1: number, z1: number, x2: number, z2: number, w = roadLineW, isYellowCenter = true) => {
    const a = toCanvas(x1, z1);
    const b = toCanvas(x2, z2);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = roadColor;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
    if (!isFullAtlas && isYellowCenter && centerDashW > 0.6) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = centerDashW;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(a.cx, a.cy);
      ctx.lineTo(b.cx, b.cy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  };

  // Manhattan: exact crisp 11×11 street grid inside purple island!
  const manRoadW = isFullAtlas ? Math.max(0.65, scale * 9) : Math.max(2.2, scale * 22);
  ctx.save();
  ctx.strokeStyle = isFullAtlas ? 'rgba(255, 245, 255, 0.42)' : 'rgba(30, 36, 46, 0.88)';
  ctx.lineWidth = manRoadW;
  for (const rc of MANHATTAN_ROADS) {
    // Vertical avenues (skip through Central Park interior)
    const a = toCanvas(rc, -704);
    const b = toCanvas(rc, 520);
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
    // Horizontal cross streets
    if (rc <= 520) {
      const c = toCanvas(-704, rc);
      const d = toCanvas(704, rc);
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy);
      ctx.lineTo(d.cx, d.cy);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Battery / Coney golden sandy beach strip along southern Manhattan edge (exact z=515..704)
  drawWorldRect(-680, 520, 680, 712, '#EBD197', isFullAtlas ? 'rgba(120,80,30,0.45)' : '#B89756', Math.max(0.8, inkW * 0.5));

  // CENTRAL PARK — strictly inside Manhattan at exact 3D coords (-54..182, -438..-202), ZERO overlap with Brooklyn!
  drawWorldRect(-54, -438, 182, -202, '#2E7D32', '#14441A', Math.max(1, inkW * 0.65));
  // Central Park Lake
  {
    const lk = toCanvas(64, -320);
    const rPx = Math.max(2, 34 * scale);
    ctx.beginPath();
    ctx.arc(lk.cx, lk.cy, rPx, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = Math.max(0.6, inkW * 0.4);
    ctx.stroke();
  }

  // Brooklyn playable road grid & landmarks (Prospect lawn, Court, Arena)
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.brooklyn;
    if (!isFullAtlas) {
      drawWorldRect(1022, 176, 1148, 272, '#2E7D32', '#164E1E', 1); // Prospect Mini Park
      drawWorldRect(1054, 341, 1126, 389, '#1F6B7A', '#0F3D47', 1); // Basketball court
      const ar = toCanvas(1288, 382);
      ctx.beginPath();
      ctx.arc(ar.cx, ar.cy, Math.max(3, 41 * scale), 0, Math.PI * 2);
      ctx.fillStyle = '#8C5538';
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    drawRoadLine(r.minX, 64, r.maxX, 64);
    drawRoadLine(r.minX, 290, r.maxX, 290);
    drawRoadLine(1200, r.minZ, 1200, r.maxZ);
    drawRoadLine(1370, r.minZ, 1370, r.maxZ);
  }

  // Queens playable road grid & LaGuardia runway / Unisphere pool / Soccer field
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.queens;
    drawWorldRect(1010, -640, 1495, -490, isFullAtlas ? 'rgba(226, 232, 240, 0.55)' : '#94A3B8'); // LGA tarmac
    drawRoadLine(1030, -605, 1475, -605, Math.max(1.5, scale * 32), false);
    const un = toCanvas(1102, -290);
    ctx.beginPath();
    ctx.arc(un.cx, un.cy, Math.max(2, 23 * scale), 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    if (!isFullAtlas) {
      // Soccer field cleanly inside south-east block (zero overlap with z=-210 road!)
      drawWorldRect(1400, -192, 1464, -158, '#2E7D32', '#F8FAFC', 0.9);
    }
    drawRoadLine(r.minX, -384, r.maxX, -384);
    drawRoadLine(r.minX, -210, r.maxX, -210);
    drawRoadLine(1200, r.minZ, 1200, r.maxZ);
  }

  // Bronx playable road grid (Grand Concourse) & Stadium / Botanical Garden / Crotona Park
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.bronx;
    drawWorldRect(-305, -1436, -118, -1340, '#2E7D32', '#164E1E', 0.8); // Botanical Garden
    if (!isFullAtlas) {
      drawWorldRect(196, -1422, 324, -1350, '#2E7D32', '#164E1E', 0.8); // Crotona Park
    }
    const st = toCanvas(208, -1215);
    ctx.beginPath();
    ctx.arc(st.cx, st.cy, Math.max(3, 76 * scale), 0, Math.PI * 2);
    ctx.fillStyle = '#D6D1C4';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = Math.max(1, scale * 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(st.cx, st.cy, Math.max(2, 54 * scale), 0, Math.PI * 2);
    ctx.fillStyle = '#2E7D32';
    ctx.fill();
    drawRoadLine(0, r.minZ, 0, r.maxZ, Math.max(1.8, roadLineW * 1.2));
    drawRoadLine(r.minX, -1100, r.maxX, -1100);
    drawRoadLine(r.minX, -1320, r.maxX, -1320);
  }

  // Staten Island peaceful coastal roads & Clove Lakes Park
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.staten_island;
    if (!isFullAtlas) {
      drawWorldRect(-1152, 445, -1084, 481, '#2E7D32', '#164E1E', 0.8); // Clove Lakes Park (east of x=-1180 road!)
    }
    drawRoadLine(r.minX + 12, 320, r.maxX, 320, Math.max(1.1, roadLineW * 0.85));
    drawRoadLine(-1180, r.minZ + 20, -1180, r.maxZ - 30, Math.max(1.1, roadLineW * 0.85));
    drawRoadLine(-1240, 515, -955, 515, Math.max(1.0, roadLineW * 0.75));
  }

  // 5. The 4 REAL Drivable Bridges + Brooklyn↔Queens Connector!
  const bridgeStrokeColors: Record<string, string> = {
    brooklyn_bridge: '#38BDF8',
    queensboro_bridge: '#4ADE80',
    harlem_bridge: '#FACC15',
    staten_bridge: '#FB923C',
  };
  for (const br of DRIVABLE_BRIDGES) {
    const p1 =
      br.axis === 'ew' ? toCanvas(br.minCoord, br.center) : toCanvas(br.center, br.minCoord);
    const p2 =
      br.axis === 'ew' ? toCanvas(br.maxCoord, br.center) : toCanvas(br.center, br.maxCoord);
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(4, scale * 30);
    ctx.beginPath();
    ctx.moveTo(p1.cx, p1.cy);
    ctx.lineTo(p2.cx, p2.cy);
    ctx.stroke();

    ctx.strokeStyle = bridgeStrokeColors[br.id] ?? '#FACC15';
    ctx.lineWidth = Math.max(1.8, scale * 10);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(p1.cx, p1.cy);
    ctx.lineTo(p2.cx, p2.cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Brooklyn ↔ Queens paved border link
  {
    const c1 = toCanvas(1200, BROOKLYN_QUEENS_CONNECTOR.minZ);
    const c2 = toCanvas(1200, BROOKLYN_QUEENS_CONNECTOR.maxZ);
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(3.5, scale * 28);
    ctx.beginPath();
    ctx.moveTo(c1.cx, c1.cy);
    ctx.lineTo(c2.cx, c2.cy);
    ctx.stroke();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(1.5, scale * 8);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(c1.cx, c1.cy);
    ctx.lineTo(c2.cx, c2.cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 6. Bold Clean Labels, Airport Glyphs, Compass Rose & Title Stamp (matching the reference illustration!)
  if (isFullAtlas) {
    // Airports (LaGuardia, JFK, Newark)
    const drawAirport = (wx: number, wz: number, label: string) => {
      const pt = toCanvas(wx, wz);
      drawAirplaneGlyph(ctx, pt.cx, pt.cy, 7.5, '#1E3A5F');
      ctx.save();
      ctx.fillStyle = '#991B1B';
      ctx.font = 'italic 700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, pt.cx, pt.cy + 14);
      ctx.restore();
    };
    drawAirport(1250, -565, 'LaGuardia Airport');
    drawAirport(1620, 680, 'JFK Airport');
    drawAirport(-1590, -180, 'Newark Airport');

    // Crisp Borough Name Labels placed cleanly in open spots!
    const drawBoroughTitle = (wx: number, wz: number, text: string, color = '#09090B', size = 14) => {
      const pt = toCanvas(wx, wz);
      ctx.save();
      ctx.font = `900 ${size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.strokeText(text, pt.cx, pt.cy);
      ctx.fillStyle = color;
      ctx.fillText(text, pt.cx, pt.cy);
      ctx.restore();
    };

    drawBoroughTitle(0, -1580, 'Bronx', '#111827', 16);
    drawBoroughTitle(0, 14, 'Manhattan', '#1E0824', 15);
    drawBoroughTitle(1020, 880, 'Brooklyn', '#082F49', 16);
    drawBoroughTitle(1640, -120, 'Queens', '#052E16', 16);
    drawBoroughTitle(-1420, 960, 'Staten Island', '#3B1606', 14);

    // Subtle "Central Park" micro-tag right beneath the lake
    {
      const cp = toCanvas(64, -225);
      ctx.save();
      ctx.font = '700 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#064E3B';
      ctx.lineWidth = 2.4;
      ctx.strokeText('Central Park', cp.cx, cp.cy);
      ctx.fillText('Central Park', cp.cx, cp.cy);
      ctx.restore();
    }

    // Poster Header Stamp "New York City" in top-left corner (matching the reference artwork!)
    ctx.save();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
    ctx.strokeStyle = '#1E3A5F';
    ctx.lineWidth = 2.5;
    ctx.fillRect(10, 10, 152, 34);
    ctx.strokeRect(10, 10, 152, 34);
    ctx.fillStyle = '#18323B';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('New York City', 86, 28);
    ctx.restore();

    // Vintage teal compass rose right under the title stamp!
    drawCompassRose(ctx, 28, 76, 12);
  }
}
