// Strive Vision — "Just Enter." hero
// A businessman walks the glowing path from "Your Business", climbs one step per service
// and enters the Strive Vision portal. Mouse X (or touch drag) controls how far he climbs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.getElementById('heroCanvas');
const hero = canvas.closest('.hero');
const hint = document.getElementById('heroHint');
const playBtn = document.getElementById('playClimb');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';

/* ------------------------------------------------------------------ */
/* Content: bottom step first                                          */
/* ------------------------------------------------------------------ */
const STEPS = [
  { l1: 'Web & Software', l2: 'Development', icon: 'code', light: '#2563EB', dark: '#3B82F6', href: '#svc-web' },
  { l1: 'Digital', l2: 'Marketing & SEO', icon: 'megaphone', light: '#7C3AED', dark: '#8B5CF6', href: '#svc-marketing' },
  { l1: 'Branding &', l2: 'Creative', icon: 'layers', light: '#C026D3', dark: '#D946EF', href: '#svc-branding' },
  { l1: 'Video', l2: 'Production', icon: 'video', light: '#DB2777', dark: '#EC4899', href: '#svc-video' },
  { l1: 'AI &', l2: 'Automation', icon: 'cpu', light: '#0D9488', dark: '#14B8A6', href: '#svc-ai' },
  { l1: 'Print &', l2: 'Packaging', icon: 'package', light: '#D97706', dark: '#F59E0B', href: '#svc-print' },
];

// 24x24 stroke icons drawn onto the step faces
const ICONS = {
  code: 'M3 5h18v11H3z M1 20h22 M10 8.5 7.5 10.5 10 12.5 M14 8.5l2.5 2-2.5 2',
  megaphone: 'M3 10v4h3l6 4V6L6 10z M15 9.5a3.5 3.5 0 0 1 0 5 M18 7a7 7 0 0 1 0 10 M6 14l1 5h3l-1-4',
  layers: 'M12 3 21 8 12 13 3 8z M3 12.5l9 5 9-5 M3 17l9 5 9-5',
  video: 'M2 6h13v12H2z M15 10l6-3.5v11L15 14 M7 9.5v5l4-2.5z',
  cpu: 'M6 6h12v12H6z M9.5 9.5h5v5h-5z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4',
  package: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z M3 7.5l9 4.5 9-4.5 M12 12v9 M7.5 5.2l9 4.6',
  building: 'M4 21V7l6-3v17 M10 21V9l5 2v10 M15 21v-7l5 2v5 M2 21h20 M6.5 9v1 M6.5 12.5v1 M6.5 16v1 M12.5 13v1 M12.5 16.5v1',
  crown: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z M5 21h14',
};

/* ------------------------------------------------------------------ */
/* Renderer, scene, camera                                             */
/* ------------------------------------------------------------------ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
  canvas.style.display = 'none';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc8ff, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(-8, 14, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
sun.shadow.camera.far = 50;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);

/* Everything lives in a "local" frame: stairs climb along -Z, step faces point +Z.
   The world group turns that frame so the stairs rise up and to the right. */
const world = new THREE.Group();
world.rotation.y = -0.8;
scene.add(world);
sun.target = world;

const W = 5.2;   // step width
const D = 1.05;  // step depth
const H = 0.85;  // step height
const N = STEPS.length;
const TOP = N * H;
const PZ = -(N * D + 2.0);  // portal z
const LX = 1.15;            // walking line, right of centre so labels stay visible

/* ------------------------------------------------------------------ */
/* Canvas-texture helpers (text on steps, portal and signs)            */
/* ------------------------------------------------------------------ */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function makeTex(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
}
function paint(tex, draw) {
  const c = tex.image;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.clearRect(0, 0, c.width, c.height);
  draw(ctx, c.width, c.height);
  ctx.restore();
  tex.needsUpdate = true;
}
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function drawIcon(ctx, name, x, y, size, color, glow) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 14; }
  ctx.stroke(new Path2D(ICONS[name]));
  ctx.restore();
}
const FONT = '"Plus Jakarta Sans", "Segoe UI", sans-serif';

function drawStep(ctx, w, h, step, light) {
  const col = light ? step.light : step.dark;
  const pad = 14, r = 30;
  const g = ctx.createLinearGradient(0, 0, w, h);
  if (light) {
    g.addColorStop(0, 'rgba(255,255,255,0.97)');
    g.addColorStop(0.55, 'rgba(250,248,255,0.92)');
    g.addColorStop(1, rgba(col, 0.28));
  } else {
    g.addColorStop(0, rgba(col, 0.6));
    g.addColorStop(0.5, 'rgba(28,22,78,0.82)');
    g.addColorStop(1, rgba(col, 0.45));
  }
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = col;
  ctx.shadowBlur = light ? 16 : 34;
  ctx.lineWidth = light ? 5 : 7;
  ctx.strokeStyle = light ? rgba(col, 0.85) : col;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const fs = h * 0.27;
  ctx.font = `italic 800 ${fs}px ${FONT}`;
  const tw = Math.max(ctx.measureText(step.l1).width, ctx.measureText(step.l2).width);
  const isz = h * 0.48, gap = h * 0.32;
  const x0 = w / 2 - (isz + gap + tw) / 2;
  drawIcon(ctx, step.icon, x0 + isz / 2, h / 2, isz, light ? col : '#ffffff', light ? null : col);
  ctx.fillStyle = light ? '#18123F' : '#ffffff';
  ctx.textBaseline = 'middle';
  if (!light) { ctx.shadowColor = rgba(col, 0.9); ctx.shadowBlur = 10; }
  ctx.fillText(step.l1, x0 + isz + gap, h * 0.34);
  ctx.fillText(step.l2, x0 + isz + gap, h * 0.67);
}

const brandIcon = new Image();
brandIcon.src = new URL('../images/icon.png', import.meta.url).href;
brandIcon.addEventListener('load', () => { try { applyTheme(); } catch (e) { /* scene not built yet; first applyTheme will draw it */ } });

function drawLogo(ctx, w, h, light) {
  const tri = h * 0.62;
  ctx.font = `800 ${h * 0.4}px ${FONT}`;
  const title = 'Strive Vision';
  const tw = ctx.measureText(title).width;
  const total = tri + h * 0.14 + tw;
  const x0 = w / 2 - total / 2;
  // brand mark (images/icon.png), repainted once the image has loaded
  if (brandIcon.complete && brandIcon.naturalWidth) {
    ctx.save();
    if (!light) { ctx.filter = 'brightness(1.9) saturate(1.15)'; ctx.shadowColor = '#8B5CF6'; ctx.shadowBlur = 20; }
    const isz = tri * 1.15;
    ctx.drawImage(brandIcon, x0 + tri / 2 - isz / 2, h * 0.5 - isz / 2, isz, isz);
    ctx.restore();
  }
  ctx.fillStyle = light ? '#18123F' : '#ffffff';
  if (!light) { ctx.shadowColor = 'rgba(167,139,250,.8)'; ctx.shadowBlur = 16; }
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x0 + tri + h * 0.14, h * 0.56);
  ctx.font = `600 ${h * 0.13}px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${h * 0.07}px`;
  ctx.fillText('TECHNOLOGIES', x0 + tri + h * 0.16, h * 0.8);
}

function drawPanel(ctx, w, h, light, border) {
  const pad = 16;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 44);
  const g = ctx.createLinearGradient(0, 0, w, h);
  if (light) { g.addColorStop(0, 'rgba(255,255,255,0.97)'); g.addColorStop(1, 'rgba(240,236,255,0.92)'); }
  else { g.addColorStop(0, 'rgba(46,44,96,0.95)'); g.addColorStop(1, 'rgba(22,20,58,0.95)'); }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = border;
  ctx.shadowBlur = light ? 18 : 40;
  ctx.lineWidth = light ? 6 : 9;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawSign(ctx, w, h, light) {
  drawPanel(ctx, w, h, light, light ? 'rgba(168,85,247,.55)' : '#F59E0B');
  drawIcon(ctx, 'crown', w / 2, h * 0.2, h * 0.17, '#F59E0B', light ? null : '#F59E0B');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = light ? '#18123F' : '#ffffff';
  ctx.font = `italic 800 ${h * 0.12}px ${FONT}`;
  ctx.fillText('A', w / 2, h * 0.39);
  ctx.fillText('Powerful', w / 2, h * 0.55);
  const g = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  if (light) { g.addColorStop(0, '#7C3AED'); g.addColorStop(1, '#3B82F6'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#FDE68A'); }
  ctx.fillStyle = g;
  ctx.font = `italic 800 ${h * 0.16}px ${FONT}`;
  ctx.fillText('Brand', w / 2, h * 0.75);
}

function drawPedestal(ctx, w, h, light) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (light) { g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#ECEAF8'); }
  else { g.addColorStop(0, '#4A4D6B'); g.addColorStop(1, '#2C2E47'); }
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 40);
  ctx.fillStyle = g;
  ctx.fill();
  if (!light) {
    ctx.shadowColor = '#FDBA74'; ctx.shadowBlur = 30;
    ctx.strokeStyle = 'rgba(253,186,116,.65)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.shadowBlur = 0;
  }
  drawIcon(ctx, 'building', w / 2, h * 0.26, h * 0.26, light ? '#7C3AED' : '#FFFFFF', light ? null : '#FDBA74');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = light ? '#18123F' : '#FFFFFF';
  if (!light) { ctx.shadowColor = '#FDBA74'; ctx.shadowBlur = 18; }
  ctx.font = `800 ${h * 0.17}px ${FONT}`;
  ctx.fillText('Your', w / 2, h * 0.56);
  ctx.fillText('Business', w / 2, h * 0.77);
}

function drawCity(ctx, w, h, light) {
  const horizon = h * 0.6;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  if (light) { sky.addColorStop(0, '#A9BCFF'); sky.addColorStop(0.6, '#F3CBEA'); sky.addColorStop(1, '#FFE6C7'); }
  else { sky.addColorStop(0, '#3A1F8F'); sky.addColorStop(0.55, '#B24BD3'); sky.addColorStop(1, '#FFB070'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  // sun
  const sunG = ctx.createRadialGradient(w * 0.62, horizon, 0, w * 0.62, horizon, w * 0.5);
  sunG.addColorStop(0, 'rgba(255,240,210,1)');
  sunG.addColorStop(0.25, 'rgba(255,200,150,.55)');
  sunG.addColorStop(1, 'rgba(255,200,150,0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, w, h);
  // clouds
  ctx.fillStyle = light ? 'rgba(255,255,255,.55)' : 'rgba(255,200,240,.25)';
  [[0.2, 0.18, 0.18], [0.7, 0.12, 0.22], [0.45, 0.3, 0.14]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.ellipse(w * x, h * y, w * r, h * 0.035, 0, 0, Math.PI * 2); ctx.fill();
  });
  // towers
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 16; i++) {
      const bw = w * (0.035 + rnd() * 0.05);
      const bx = w * (0.08 + rnd() * 0.84);
      const bh = h * (layer ? 0.1 + rnd() * 0.26 : 0.06 + rnd() * 0.12) * (1 - Math.abs(bx / w - 0.6) * 0.9);
      const tg = ctx.createLinearGradient(0, horizon - bh, 0, horizon);
      if (light) {
        tg.addColorStop(0, layer ? 'rgba(160,150,255,.95)' : 'rgba(200,190,255,.7)');
        tg.addColorStop(1, 'rgba(255,220,235,.9)');
      } else {
        tg.addColorStop(0, layer ? 'rgba(140,110,255,.95)' : 'rgba(190,120,240,.6)');
        tg.addColorStop(1, 'rgba(255,160,190,.9)');
      }
      ctx.fillStyle = tg;
      ctx.fillRect(bx, horizon - bh, bw, bh);
      if (layer && bh > h * 0.15) { // spire
        ctx.beginPath();
        ctx.moveTo(bx + bw / 2, horizon - bh - h * 0.05);
        ctx.lineTo(bx + bw * 0.7, horizon - bh);
        ctx.lineTo(bx + bw * 0.3, horizon - bh);
        ctx.fill();
      }
      if (!light) { // lit windows
        ctx.fillStyle = 'rgba(255,214,150,.7)';
        for (let wy = horizon - bh + 8; wy < horizon - 6; wy += 12) {
          for (let wx = bx + 4; wx < bx + bw - 4; wx += 9) if (rnd() > 0.55) ctx.fillRect(wx, wy, 3, 4);
        }
      }
    }
  }
  // ground + winding road
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  if (light) { ground.addColorStop(0, '#FFE9D6'); ground.addColorStop(1, '#F1ECFF'); }
  else { ground.addColorStop(0, '#FF9F7A'); ground.addColorStop(1, '#5B3BB5'); }
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.strokeStyle = light ? 'rgba(255,255,255,.95)' : 'rgba(255,236,200,.95)';
  ctx.shadowColor = light ? '#ffffff' : '#FFD39B';
  ctx.shadowBlur = 20;
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.05;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h);
  ctx.bezierCurveTo(w * 0.85, h * 0.85, w * 0.2, h * 0.75, w * 0.62, horizon + 4);
  ctx.stroke();
}

function drawGlow(ctx, w, h) {
  // soft rounded-rect glow, tinted by the material colour
  ctx.filter = `blur(${w * 0.06}px)`;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(w * 0.18, h * 0.22, w * 0.64, h * 0.56, w * 0.06);
  ctx.fill();
  ctx.filter = 'none';
}

/* ------------------------------------------------------------------ */
/* Materials (colours set per theme in applyTheme)                     */
/* ------------------------------------------------------------------ */
const stoneMat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25 });
const archMat = new THREE.MeshPhysicalMaterial({ roughness: 0.25, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
const floorMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false });
const shadowMat = new THREE.ShadowMaterial({ opacity: 0.2 });

const glowTex = makeTex(256, 256);
paint(glowTex, drawGlow);

/* ------------------------------------------------------------------ */
/* Floor with a soft radial fade                                       */
/* ------------------------------------------------------------------ */
const fadeTex = makeTex(512, 512);
paint(fadeTex, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#fff'); g.addColorStop(1, '#000');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
fadeTex.colorSpace = THREE.NoColorSpace;
floorMat.alphaMap = fadeTex;
const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 64), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, -2);
world.add(floor);
const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), shadowMat);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0.003;
shadowFloor.receiveShadow = true;
world.add(shadowFloor);

/* ------------------------------------------------------------------ */
/* Stairs                                                               */
/* ------------------------------------------------------------------ */
const risers = [];
STEPS.forEach((step, i) => {
  const blockH = (i + 1) * H;
  const block = new THREE.Mesh(new RoundedBoxGeometry(W, blockH, D + 0.02, 3, 0.05), stoneMat);
  block.position.set(0, blockH / 2, -(i * D + D / 2));
  block.castShadow = block.receiveShadow = true;
  world.add(block);

  const tex = makeTex(1800, 300);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.1, H - 0.06),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
  );
  face.position.set(0, i * H + H / 2, -i * D + 0.015);
  face.userData.href = step.href;
  world.add(face);

  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.12, 0.03, 0.03),
    new THREE.MeshBasicMaterial({ toneMapped: false })
  );
  edge.position.set(0, (i + 1) * H - 0.02, -i * D + 0.02);
  world.add(edge);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 1.6, H + 1.4),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  );
  halo.position.set(0, i * H + H / 2, -i * D + 0.05);
  world.add(halo);

  risers.push({ step, tex, face, edge, halo, level: 0.8 });
});

// Landing that leads into the portal
const landing = new THREE.Mesh(new RoundedBoxGeometry(W, TOP, 3.2, 3, 0.05), stoneMat);
landing.position.set(0, TOP / 2, -(N * D + 1.6));
landing.castShadow = landing.receiveShadow = true;
world.add(landing);

/* ------------------------------------------------------------------ */
/* Portal                                                               */
/* ------------------------------------------------------------------ */
const OW = 3.0, OH = 3.5; // opening
const portal = new THREE.Group();
portal.position.set(0, TOP, PZ);
world.add(portal);
[-1, 1].forEach((s) => {
  const pillar = new THREE.Mesh(new RoundedBoxGeometry(0.85, OH + 1.0, 1.2, 4, 0.18), archMat);
  pillar.position.set(s * (OW / 2 + 0.42), (OH + 1.0) / 2, 0);
  pillar.castShadow = pillar.receiveShadow = true;
  portal.add(pillar);
});
const beam = new THREE.Mesh(new RoundedBoxGeometry(OW + 2.1, 1.15, 1.35, 4, 0.22), archMat);
beam.position.set(0, OH + 0.55, 0);
beam.castShadow = true;
portal.add(beam);

const logoTex = makeTex(1600, 360);
const logo = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.99), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }));
logo.position.set(0, OH + 0.55, 0.69);
portal.add(logo);

// City seen through the door
const cityTex = makeTex(600, 700);
const city = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), new THREE.MeshBasicMaterial({ map: cityTex, toneMapped: false }));
city.position.set(0, OH / 2, -0.2);
portal.add(city);

// Glowing rim around the opening
const rimShape = new THREE.CurvePath();
{
  const r = 0.35, x = OW / 2 - 0.03, y0 = 0.02, y1 = OH - 0.03;
  const pts = [
    [-x, y0], [-x, y1 - r], null, [-x + r, y1], [x - r, y1], null, [x, y1 - r], [x, y0],
  ];
  rimShape.add(new THREE.LineCurve3(new THREE.Vector3(-x, y0, 0), new THREE.Vector3(-x, y1 - r, 0)));
  rimShape.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-x, y1 - r, 0), new THREE.Vector3(-x, y1, 0), new THREE.Vector3(-x + r, y1, 0)));
  rimShape.add(new THREE.LineCurve3(new THREE.Vector3(-x + r, y1, 0), new THREE.Vector3(x - r, y1, 0)));
  rimShape.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x - r, y1, 0), new THREE.Vector3(x, y1, 0), new THREE.Vector3(x, y1 - r, 0)));
  rimShape.add(new THREE.LineCurve3(new THREE.Vector3(x, y1 - r, 0), new THREE.Vector3(x, y0, 0)));
  void pts;
}
const rimMat = new THREE.MeshBasicMaterial({ color: 0xffc48a, toneMapped: false });
const rim = new THREE.Mesh(new THREE.TubeGeometry(rimShape, 120, 0.06, 10, false), rimMat);
rim.position.z = 0.62;
portal.add(rim);
const rimBack = rim.clone();
rimBack.material = rimMat;
rimBack.position.z = -0.1;
rimBack.scale.set(0.97, 0.98, 1);
portal.add(rimBack);

const portalHalo = new THREE.Mesh(
  new THREE.PlaneGeometry(OW * 2.6, OH * 2.1),
  new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffb27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
);
portalHalo.position.set(0, OH / 2, 0.66);
portal.add(portalHalo);

const portalLight = new THREE.PointLight(0xffb070, 6, 9, 1.6);
portalLight.position.set(0, OH * 0.45, 1.2);
portal.add(portalLight);

/* "A Powerful Brand" sign on the right pillar */
const signTex = makeTex(600, 680);
const sign = new THREE.Group();
sign.position.set(OW / 2 + 1.95, 2.35, 0.55);
sign.rotation.y = -0.18;
sign.rotation.z = -0.04;
portal.add(sign);
const signBody = new THREE.Mesh(new RoundedBoxGeometry(1.95, 2.2, 0.16, 3, 0.07), archMat);
signBody.castShadow = true;
sign.add(signBody);
const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.2), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false }));
signFace.position.z = 0.085;
sign.add(signFace);
const signArm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.14), archMat);
signArm.position.set(-1.1, 0.4, -0.1);
sign.add(signArm);

/* ------------------------------------------------------------------ */
/* "Your Business" pedestal + glowing path to the first step           */
/* ------------------------------------------------------------------ */
const PED = new THREE.Vector3(-0.2, 0, 4.4);
const pedestal = new THREE.Group();
pedestal.position.copy(PED);
pedestal.rotation.y = 0.25;
world.add(pedestal);
const pedBase = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.3, 1.6, 3, 0.08), stoneMat);
pedBase.position.y = 0.15;
pedBase.castShadow = pedBase.receiveShadow = true;
pedestal.add(pedBase);
const pedBlock = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.9, 0.6, 4, 0.16), archMat);
pedBlock.position.y = 0.3 + 0.95;
pedBlock.castShadow = true;
pedestal.add(pedBlock);
const pedTex = makeTex(600, 456);
const pedFace = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.82), new THREE.MeshBasicMaterial({ map: pedTex, transparent: true, toneMapped: false }));
pedFace.position.set(0, 0.3 + 0.95, 0.31);
pedestal.add(pedFace);

const pathCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(PED.x + 1.0, 0.04, PED.z + 1.05),
  new THREE.Vector3(2.2, 0.04, 5.9),
  new THREE.Vector3(3.3, 0.04, 4.4),
  new THREE.Vector3(2.4, 0.04, 2.4),
  new THREE.Vector3(LX, 0.04, 1.3),
  new THREE.Vector3(LX, 0.04, 0.25),
]);
const pathMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uLit: { value: 0 }, uBoost: { value: 1 }, uAlpha: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform float uLit; uniform float uBoost; uniform float uAlpha; varying vec2 vUv;
    void main(){
      vec3 a = vec3(1.0, 0.62, 0.86), b = vec3(0.66, 0.45, 1.0), c = vec3(0.36, 0.62, 1.0);
      vec3 col = vUv.x < 0.5 ? mix(a, b, vUv.x * 2.0) : mix(b, c, vUv.x * 2.0 - 1.0);
      float lit = vUv.x < uLit ? 1.0 : 0.6;
      gl_FragColor = vec4(col * lit * uBoost, uAlpha);
    }`,
});
const pathTube = new THREE.Mesh(new THREE.TubeGeometry(pathCurve, 200, 0.05, 8, false), pathMat);
world.add(pathTube);
const pathGlow = new THREE.Mesh(
  new THREE.TubeGeometry(pathCurve, 200, 0.18, 8, false),
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: pathMat.uniforms,
    vertexShader: pathMat.vertexShader,
    fragmentShader: pathMat.fragmentShader.replace('gl_FragColor = vec4(col * lit * uBoost, uAlpha);', 'gl_FragColor = vec4(col * lit, 0.22 * uAlpha * uBoost);'),
  })
);
world.add(pathGlow);

/* ------------------------------------------------------------------ */
/* Plants                                                               */
/* ------------------------------------------------------------------ */
const leafMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }));
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a5a44, roughness: 0.9 });
let plantSeed = 3;
const prand = () => ((plantSeed = (plantSeed * 16807) % 2147483647) / 2147483647);
function bush(x, y, z, s, tree) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  if (tree) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.6, 6), trunkMat);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    g.add(trunk);
  }
  for (let i = 0; i < 7; i++) {
    const r = 0.28 + prand() * 0.3;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leafMats[i % 3]);
    m.position.set((prand() - 0.5) * 0.9, (tree ? 1.6 : 0.2) + prand() * 0.5, (prand() - 0.5) * 0.7);
    m.rotation.set(prand() * 3, prand() * 3, 0);
    m.castShadow = true;
    g.add(m);
  }
  world.add(g);
}
bush(-2.4, 0, 3.6, 1.0, true);
bush(-2.0, 0, 5.4, 0.8);
bush(4.2, 0, 5.4, 0.6);
bush(4.4, 0, PZ + 1.6, 1.4, true);
bush(3.4, 0, -2.2, 1.0);
bush(5.6, 0, 1.2, 1.3, true);
bush(-3.4, 0, -4.5, 1.2, true);
bush(2.8, TOP, PZ + 1.0, 0.55);
bush(-2.8, TOP, PZ + 1.0, 0.55);

/* ------------------------------------------------------------------ */
/* The businessman                                                      */
/* ------------------------------------------------------------------ */
function makePerson() {
  const suit = new THREE.MeshStandardMaterial({ color: 0x1f2a5a, roughness: 0.55 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1a2350, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a07a, roughness: 0.6 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.8 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xf4f5fb, roughness: 0.6 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x23232b, roughness: 0.35, metalness: 0.2 });

  const limb = (len, r, mat) => {
    const geo = new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 2), 4, 10);
    geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const HIP = 0.7;

  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.085, HIP, 0);
    body.add(hip);
    hip.add(limb(0.36, 0.068, pants));
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);
    knee.add(limb(0.34, 0.058, pants));
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.24, 2, 0.03), shoe);
    foot.position.set(0, -0.34, 0.05);
    foot.castShadow = true;
    knee.add(foot);
    return { hip, knee };
  });

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.5, 0.22, 3, 0.08), suit);
  torso.position.y = HIP + 0.24;
  torso.castShadow = true;
  body.add(torso);
  const collar = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 3), shirt);
  collar.rotation.set(Math.PI, 0, 0);
  collar.position.set(0, HIP + 0.4, 0.105);
  body.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10), skin);
  neck.position.y = HIP + 0.52;
  body.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), skin);
  head.scale.set(1, 1.12, 1);
  head.position.y = HIP + 0.66;
  head.castShadow = true;
  body.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairCap.position.y = HIP + 0.68;
  hairCap.rotation.x = -0.25;
  body.add(hairCap);

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.215, HIP + 0.44, 0);
    shoulder.rotation.z = s * 0.06;
    body.add(shoulder);
    shoulder.add(limb(0.29, 0.052, suit));
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    elbow.add(limb(0.26, 0.046, suit));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
    hand.position.y = -0.28;
    elbow.add(hand);
    return { shoulder, elbow, hand };
  });
  // briefcase in the right hand
  const bag = new THREE.Group();
  bag.position.set(0, -0.42, 0);
  arms[1].elbow.add(bag);
  const bagBox = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.24, 0.32, 2, 0.02), bagMat);
  bagBox.castShadow = true;
  bag.add(bagBox);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), bagMat);
  handle.rotation.y = Math.PI / 2;
  handle.position.y = 0.12;
  bag.add(handle);

  return { root, body, legs, arms };
}
const PERSON_SCALE = 0.95;
const person = makePerson();
world.add(person.root);

/* ------------------------------------------------------------------ */
/* Walking route: path → steps → landing → portal                      */
/* ------------------------------------------------------------------ */
const route = [];
pathCurve.getSpacedPoints(60).forEach((p) => route.push(new THREE.Vector2(p.x, p.z)));
route.push(new THREE.Vector2(LX, -0.2));
route.push(new THREE.Vector2(LX, -(N * D) - 0.4));
route.push(new THREE.Vector2(LX * 0.4, -(N * D) - 1.1));
route.push(new THREE.Vector2(0, PZ + 0.6));
route.push(new THREE.Vector2(0, PZ + 0.05));
const cum = [0];
for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + route[i].distanceTo(route[i - 1]));
const TOTAL = cum[cum.length - 1];
const FLOOR_LEN = cum[60];

function sampleRoute(s) {
  const d = THREE.MathUtils.clamp(s, 0, 1) * TOTAL;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return {
    x: THREE.MathUtils.lerp(route[i - 1].x, route[i].x, t),
    z: THREE.MathUtils.lerp(route[i - 1].y, route[i].y, t),
    d,
  };
}
const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function surfaceY(z) {
  const k = -z / D;
  if (k < 0) return H * smooth(-0.28, 0, k);
  if (k >= N - 1) return TOP;
  const f = Math.floor(k);
  return H * (f + 1) + H * smooth(0.72, 1, k - f);
}

/* ------------------------------------------------------------------ */
/* Theme                                                                */
/* ------------------------------------------------------------------ */
const LEVELS = { light: { dim: 0.8, lit: 1.0, active: 1.18 }, dark: { dim: 0.42, lit: 1.0, active: 1.55 } };
function applyTheme() {
  const light = isLight();
  stoneMat.color.set(light ? '#F7F6FF' : '#2A2E5C');
  stoneMat.roughness = light ? 0.3 : 0.35;
  stoneMat.metalness = light ? 0 : 0.35;
  archMat.color.set(light ? '#F1F0FB' : '#3A3F6E');
  archMat.metalness = light ? 0 : 0.3;
  floorMat.color.set(light ? '#ECEBFB' : '#0C1038');
  floorMat.roughness = light ? 0.35 : 0.3;
  floorMat.metalness = light ? 0 : 0.25;
  shadowMat.opacity = light ? 0.16 : 0.45;
  hemi.intensity = light ? 1.15 : 0.45;
  hemi.groundColor.set(light ? '#d8d2ff' : '#2a1f6b');
  sun.intensity = light ? 1.7 : 0.7;
  sun.color.set(light ? '#ffffff' : '#b9b5ff');
  scene.environmentIntensity = light ? 1 : 0.55; // three r160 supports this on Scene
  renderer.toneMappingExposure = light ? 1.0 : 1.05;
  const greens = light ? ['#4FAE5D', '#6CC36F', '#3A8F4E'] : ['#2F6E45', '#3E8A52', '#245738'];
  leafMats.forEach((m, i) => m.color.set(greens[i]));

  risers.forEach((r) => {
    const col = light ? r.step.light : r.step.dark;
    paint(r.tex, (ctx, w, h) => drawStep(ctx, w, h, r.step, light));
    r.edge.material.color.set(col);
    r.halo.material.color.set(col);
    r.halo.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    r.halo.material.needsUpdate = true;
  });
  paint(logoTex, (ctx, w, h) => drawLogo(ctx, w, h, light));
  paint(signTex, (ctx, w, h) => drawSign(ctx, w, h, light));
  paint(pedTex, (ctx, w, h) => drawPedestal(ctx, w, h, light));
  paint(cityTex, (ctx, w, h) => drawCity(ctx, w, h, light));
  portalHalo.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
  portalHalo.material.needsUpdate = true;
  pathGlow.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
  pathGlow.material.needsUpdate = true;
  needsRender = true;
}
window.addEventListener('sv-themechange', applyTheme);

/* ------------------------------------------------------------------ */
/* Camera framing                                                       */
/* ------------------------------------------------------------------ */
let mobile = false;
const lookTarget = new THREE.Vector3();
const camBase = new THREE.Vector3();
function layout() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  mobile = w < 860;
  if (mobile) {
    camera.fov = 34;
    camBase.set(-1.0, 11.2, 27.5);
    lookTarget.set(1.6, 3.2, -3.2);
    camera.clearViewOffset();
  } else {
    camera.fov = 30;
    const far = THREE.MathUtils.clamp(2.2 - camera.aspect * 0.7, 0.95, 1.35);
    camBase.set(-1.5 * far, 9.6 * far, 24.0 * far);
    lookTarget.set(1.2, 3.2, -2.6);
    // push the scene into the right part of the frame, leaving room for the headline
    camera.setViewOffset(w, h, -w * 0.175, h * 0.04, w, h);
  }
  camera.updateProjectionMatrix();
  needsRender = true;
}

/* ------------------------------------------------------------------ */
/* Interaction                                                          */
/* ------------------------------------------------------------------ */
let s = 0;            // current progress along the route (0..1)
let target = 0.04;    // where the cursor asks him to be
let mode = 'pointer'; // 'pointer' | 'play' | 'auto'
let holdUntil = 0;
let userMoved = false;
const pointer = { x: 0, y: 0, ty: 0 };

function setTargetFromClientX(clientX) {
  const r = hero.getBoundingClientRect();
  const x = (clientX - r.left) / r.width;
  target = THREE.MathUtils.clamp((x - 0.12) / 0.78, 0, 1);
}
window.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  if (e.clientY < r.top || e.clientY > r.bottom) return;
  if (e.pointerType === 'mouse' && mode !== 'play') {
    mode = 'pointer';
    setTargetFromClientX(e.clientX);
    if (!userMoved && target > 0.12) { userMoved = true; hint.classList.add('is-hidden'); }
  }
  pointer.ty = (e.clientY - r.top) / r.height - 0.5;
}, { passive: true });

// Touch: drag across the scene to walk him
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') { mode = 'pointer'; setTargetFromClientX(e.clientX); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' && e.buttons) { mode = 'pointer'; setTargetFromClientX(e.clientX); hint.classList.add('is-hidden'); }
});

// "Watch How It Works": play the whole climb from the start
playBtn.addEventListener('click', () => {
  mode = 'play';
  s = 0;
  target = 1;
  playBtn.setAttribute('aria-pressed', 'true');
  hint.classList.add('is-hidden');
});

// Touch devices with no input: walk up on their own, then start again
if (!finePointer && !reduce) mode = 'auto';
if (!finePointer) hint.querySelector('span').textContent = 'Drag across the scene to climb';

// Click a step to jump to that service
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const faces = risers.map((r) => r.face);
function pickStep(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(faces, false)[0];
  return hit ? hit.object : null;
}
canvas.addEventListener('click', (e) => {
  const face = pickStep(e);
  if (face) location.hash = face.userData.href;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') hero.classList.toggle('is-hovering-step', !!pickStep(e));
});

/* ------------------------------------------------------------------ */
/* Animation loop                                                       */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();
let phase = 0, walkAmt = 0, heading = Math.PI * 0.6, portalGlow = 0, appear = 1;
let visible = true;
let needsRender = true;
new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);
window.addEventListener('resize', layout);
new ResizeObserver(layout).observe(canvas);

function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = clock.elapsedTime;

  // Autoplay modes
  if (mode === 'auto' || mode === 'play') {
    if (s >= 0.999) {
      if (!holdUntil) holdUntil = now + 1.6;
      if (now > holdUntil) {
        holdUntil = 0;
        if (mode === 'play') { mode = 'pointer'; playBtn.setAttribute('aria-pressed', 'false'); target = 1; }
        else { s = 0; appear = 0; target = 1; }
      }
    } else target = 1;
  }

  // Move toward the target at walking speed
  const speed = (mode === 'pointer' ? 3.4 : 2.3) / TOTAL;
  const before = sampleRoute(s);
  const delta = THREE.MathUtils.clamp(target - s, -speed * dt, speed * dt);
  s += delta;
  const pos = sampleRoute(s);
  const moved = Math.abs(pos.d - before.d);

  const y = surfaceY(pos.z);
  person.root.position.set(pos.x, y, pos.z);

  // Face the direction of travel
  if (moved > 1e-4) {
    const want = Math.atan2(pos.x - before.x, pos.z - before.z);
    let diff = want - heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    heading += diff * Math.min(1, dt * 10);
  }
  person.root.rotation.y = heading;

  // Walk cycle driven by distance travelled
  walkAmt += ((moved > 1e-4 ? 1 : 0) - walkAmt) * Math.min(1, dt * 8);
  phase += moved * 6.5;
  const onStairs = pos.z < 0.2 && pos.z > -(N * D) - 0.1 ? 1 : 0;
  const sw = Math.sin(phase);
  const lift = onStairs * 0.45;
  person.legs[0].hip.rotation.x = (-sw * 0.55 - Math.max(0, sw) * lift) * walkAmt;
  person.legs[1].hip.rotation.x = (sw * 0.55 - Math.max(0, -sw) * lift) * walkAmt;
  person.legs[0].knee.rotation.x = (0.12 + Math.max(0, sw) * (0.7 + lift)) * walkAmt;
  person.legs[1].knee.rotation.x = (0.12 + Math.max(0, -sw) * (0.7 + lift)) * walkAmt;
  person.arms[0].shoulder.rotation.x = sw * 0.5 * walkAmt;
  person.arms[1].shoulder.rotation.x = -sw * 0.22 * walkAmt;
  person.arms[0].elbow.rotation.x = -0.25 - Math.max(0, sw) * 0.3 * walkAmt;
  person.arms[1].elbow.rotation.x = -0.08;
  person.body.position.y = Math.abs(Math.cos(phase)) * 0.035 * walkAmt + (reduce ? 0 : Math.sin(now * 2) * 0.004);
  person.body.rotation.x = (0.05 + onStairs * 0.08) * walkAmt;

  // Pop back in at the start after entering the portal (autoplay loop)
  appear += (1 - appear) * Math.min(1, dt * 4);
  const fadeIn = s > 0.985 ? THREE.MathUtils.mapLinear(s, 0.985, 1, 1, 0.75) : 1;
  person.root.scale.setScalar(PERSON_SCALE * appear * fadeIn);

  // Which step is he on?
  const k = -pos.z / D;
  const onStep = s > 0.97 ? N : k < 0 ? -1 : Math.min(N - 1, Math.floor(k));
  const lv = isLight() ? LEVELS.light : LEVELS.dark;
  risers.forEach((r, i) => {
    const want = i < onStep ? lv.lit : i === onStep ? lv.active : onStep === N ? lv.lit : lv.dim;
    r.level += (want - r.level) * Math.min(1, dt * 6);
    r.face.material.color.setScalar(r.level);
    r.edge.material.color.set(isLight() ? r.step.light : r.step.dark).multiplyScalar(r.level * (isLight() ? 1 : 1.6));
    r.halo.material.opacity = isLight() ? 0.1 + (r.level - lv.dim) * 0.6 : (r.level - 0.3) * 0.55;
  });

  // Path lights up behind him; portal brightens as he arrives
  pathMat.uniforms.uLit.value = THREE.MathUtils.clamp(pos.d / FLOOR_LEN, 0, 1.0001) * 1.0;
  pathMat.uniforms.uBoost.value = isLight() ? 1.3 : 1.5;
  const reach = smooth(0.8, 1, s);
  portalGlow += (reach - portalGlow) * Math.min(1, dt * 4);
  rimMat.color.set('#ffc48a').multiplyScalar(isLight() ? 1 + portalGlow * 0.4 : 1.5 + portalGlow * 1.8);
  portalHalo.material.opacity = isLight() ? 0.25 + portalGlow * 0.35 : 0.35 + portalGlow * 0.6;
  portalLight.intensity = (isLight() ? 2 : 6) + portalGlow * 10;
  signFace.material.color.setScalar(1 + portalGlow * (isLight() ? 0.1 : 0.5));
  sign.rotation.y = -0.18 + Math.sin(now * 0.8) * (reduce ? 0 : 0.02);

  // Gentle camera parallax from the cursor height
  pointer.y += (pointer.ty - pointer.y) * 0.05;
  camera.position.set(camBase.x, camBase.y - pointer.y * 0.8, camBase.z);
  camera.lookAt(lookTarget);

  renderer.render(scene, camera);
  needsRender = false;
}

/* ------------------------------------------------------------------ */
/* Start once the display font is ready (text is drawn into textures)  */
/* ------------------------------------------------------------------ */
const fontsReady = document.fonts
  ? Promise.all([
      document.fonts.load(`italic 800 40px "Plus Jakarta Sans"`),
      document.fonts.load(`800 40px "Plus Jakarta Sans"`),
      document.fonts.load(`600 40px "Plus Jakarta Sans"`),
    ]).catch(() => {})
  : Promise.resolve();

applyTheme();
layout();
frame();
fontsReady.then(applyTheme);
