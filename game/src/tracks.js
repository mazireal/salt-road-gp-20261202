// Track definitions for Salt Road GP: three salt-flat circuits, each a closed
// loop of control points smoothed into a sampled centreline with curvature.
// The sampled track drives rendering, off-road checks, lap progress and the
// AI racing line, so every system reads the same geometry.

export const TRACK_WIDTH = 96; // world units of asphalt across the centreline

export const TRACKS = [
  {
    id: 'salt-pan-loop',
    name: 'Salt Pan Loop',
    tagline: 'A teardrop pan with one long hairpin — brake early or slide wide.',
    laps: 3,
    points: [
      [0, -1088], [646, -1020], [1122, -646], [1190, -136], [884, 306], [510, 425],
      [561, 799], [136, 1020], [-442, 918], [-884, 510], [-1020, -68], [-714, -612],
      [-374, -952],
    ],
  },
  {
    id: 'brine-causeway',
    name: 'Brine Causeway',
    tagline: 'An S-bend causeway over the brine pools — rhythm beats raw speed.',
    laps: 3,
    points: [
      [0, -1088], [646, -1020], [1088, -646], [884, -204], [408, -102], [102, 204],
      [306, 561], [816, 731], [714, 1088], [102, 1190], [-612, 1088], [-1054, 714],
      [-952, 238], [-510, -68], [-646, -561], [-374, -986],
    ],
  },
  {
    id: 'dune-crescent',
    name: 'Dune Crescent',
    tagline: 'A crescent sweep with a tight chicane at the dune gate.',
    laps: 3,
    points: [
      [0, -1122], [782, -952], [1258, -408], [1190, 306], [731, 714], [306, 561],
      [68, 884], [-102, 1190], [-714, 1122], [-1156, 646], [-1122, -68], [-782, -646],
      [-408, -1020],
    ],
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the sampled centreline: positions, headings, curvature (signed, per
// world unit), cumulative distance and the racing-line offset for each sample.
export function buildTrack(def) {
  const pts = def.points;
  const n = pts.length;
  const samples = [];
  const perSegment = 40;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / perSegment);
      samples.push({ x, y, angle: 0, curve: 0, dist: 0, line: 0 });
    }
  }
  const m = samples.length;
  let total = 0;
  for (let i = 0; i < m; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % m];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    a.dist = total;
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  // Signed curvature from heading change, smoothed over a window so braking
  // zones read as one corner instead of sample noise.
  const raw = samples.map((s, i) => {
    const prev = samples[(i - 3 + m) % m];
    const next = samples[(i + 3) % m];
    let d = next.angle - prev.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d / Math.max(1, next.dist - prev.dist + (next.dist < prev.dist ? total : 0));
  });
  for (let i = 0; i < m; i++) {
    let sum = 0;
    for (let k = -6; k <= 6; k++) sum += raw[(i + k + m) % m];
    samples[i].curve = sum / 13;
  }
  // Racing line: drift toward the inside of the bend ahead, so corners have
  // an apex the AI (and a watching player) can aim for.
  for (let i = 0; i < m; i++) {
    let ahead = 0;
    for (let k = 4; k <= 16; k++) ahead += samples[(i + k) % m].curve;
    ahead /= 13;
    samples[i].line = clamp(-ahead * 2600, -TRACK_WIDTH * 0.34, TRACK_WIDTH * 0.34);
  }
  // Corner speed cap per sample: the speed a car can carry through here.
  for (let i = 0; i < m; i++) {
    const c = Math.abs(samples[i].curve);
    samples[i].cornerSpeed = c < 0.0004 ? 9999 : Math.sqrt(520 / c);
  }
  return { def, samples, length: total, width: TRACK_WIDTH };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Nearest centreline sample to a world point, searching around a hint index
// first (cars move continuously) and falling back to a coarse full scan.
export function nearestSample(track, x, y, hint = -1) {
  const samples = track.samples;
  const m = samples.length;
  let best = -1;
  let bestD = Infinity;
  const test = (i) => {
    const s = samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  };
  if (hint >= 0) {
    for (let k = -40; k <= 40; k++) test((hint + k + m) % m);
    if (bestD < 220 * 220) return { index: best, dist: Math.sqrt(bestD) };
  }
  for (let i = 0; i < m; i += 4) test(i);
  const coarse = best;
  for (let k = -4; k <= 4; k++) test((coarse + k + m) % m);
  return { index: best, dist: Math.sqrt(bestD) };
}

// A point on the racing line `ahead` samples past index i, offset sideways by
// `side` extra units (positive = left of travel).
export function linePoint(track, i, ahead, side = 0) {
  const m = track.samples.length;
  const s = track.samples[(((i + ahead) % m) + m) % m];
  const off = s.line + side;
  return {
    x: s.x + Math.cos(s.angle + Math.PI / 2) * off,
    y: s.y + Math.sin(s.angle + Math.PI / 2) * off,
    angle: s.angle,
  };
}

// Slowest corner speed over the next `look` samples — the braking reference.
export function brakingSpeed(track, i, look) {
  const m = track.samples.length;
  const base = ((i % m) + m) % m;
  let slowest = 9999;
  for (let k = 0; k < look; k++) {
    const v = track.samples[(base + k) % m].cornerSpeed;
    if (v < slowest) slowest = v;
  }
  return slowest;
}
