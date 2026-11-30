import * as THREE from 'three';

const DEPARTMENTS = {
  A: { name: 'Snacks & Bakery', short: 'Snacks & Bakery', x: -8.4, z: -6.8, color: '#eb6a49', soft: '#f5c1a9' },
  B: { name: 'Kitchen & Daily Essentials', short: 'Kitchen Essentials', x: 8.4, z: -6.8, color: '#418a78', soft: '#abccbe' },
  C: { name: 'Dry Fruits & Nuts', short: 'Dry Fruits & Nuts', x: -8.4, z: 4.6, color: '#cf932a', soft: '#efd5a0' },
  D: { name: 'Personal Care & Hygiene', short: 'Personal Care & Hygiene', x: 8.4, z: 4.6, color: '#83679d', soft: '#d9c7e6' },
};

const KIOSK_COLOR = '#167464';
const BOUNDS = { x: 16.8, front: 11.8, back: -12.3 };
const PACKAGE_COLORS = ['#ef7053', '#e6a545', '#6c9a65', '#7aadcb', '#a687bc', '#e7be62'];
const NAV_STEP = 0.68;
const NAV_X = -16.45;
const NAV_Z = -11.98;
const NAV_WIDTH = 49;
const NAV_HEIGHT = 35;
const ROUTE_CAPACITY = 128;
const DIRECTIONS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const TARGET_REACH = { kiosk: 2.45, staff: 2.05, cashier: 2.05 };
const DIRECTION_KEYS = {
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
};

function texturedCanvas(width, height, draw, anisotropy = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function shortText(text, length) {
  return text.length <= length ? text : `${text.slice(0, length - 1).trim()}…`;
}

function normalizedProduct(item, index) {
  const id = String(item.id ?? item.sku ?? `item-${index}`);
  const name = String(item.name ?? item.label ?? id);
  const shelf = String(item.shelf ?? item.shelfCode ?? '').toUpperCase();
  return { ...item, id, name, shelf, color: item.color || PACKAGE_COLORS[index % PACKAGE_COLORS.length] };
}

function lookAtYaw(current, target, dt) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * (1 - Math.exp(-dt * 15));
}

export function mountStore({ container, products = [], onNearby = () => {}, onInteract = () => {}, onInspect = () => {}, onShelfNearby = () => {}, onPosition = () => {}, onReady = () => {} }) {
  container = typeof container === 'string' ? document.querySelector(container) : container;
  if (!container) throw new Error('The supermarket needs a display container.');

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'store-canvas';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.setAttribute('aria-label', '3D supermarket. Use arrows or WASD to follow the green path to the voice kiosk. Press E near it to talk.');
  container.replaceChildren(renderer.domElement);

  const world = new THREE.Scene();
  world.background = new THREE.Color('#b7cabc');
  world.fog = new THREE.Fog('#b7cabc', 76, 126);
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 125);
  const aim = new THREE.Vector3();
  const cameraGoal = new THREE.Vector3();
  const aimGoal = new THREE.Vector3();
  const blockers = [];
  const targets = new Map();
  const shelves = new Map();
  const pickables = [];
  const compartmentPickables = [];
  const staff = [];
  const heldKeys = new Set();
  const controls = new Set();
  const meshesBySku = new Map();
  const gapsBySku = new Map();
  const loosePackages = [];
  const backdrop = new THREE.Group();
  const ceilingFixtures = new THREE.Group();
  world.add(backdrop, ceilingFixtures);
  let nearby = null;
  let activeShelf = null;
  let kioskReached = false;
  let overview = false;
  let inspectedShelf = null;
  let nearbyShelf = null;
  let lastMapPoint = '';
  let navigationKey = '';
  let frame = 0;
  let lastTime = 0;
  let disposed = false;

  const unit = new THREE.BoxGeometry(1, 1, 1);
  const round = new THREE.SphereGeometry(1, 13, 10);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);
  const capsule = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
  const sticker = new THREE.PlaneGeometry(1, 1);
  const pool = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function material(color, metalness = 0, roughness = 0.76) {
    const key = `${color}/${metalness}/${roughness}`;
    if (!pool.has(key)) pool.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    return pool.get(key);
  }

  function mesh(parent, geometry, surface, x, y, z, sx, sy, sz, shadows = false) {
    const object = new THREE.Mesh(geometry, typeof surface === 'string' ? material(surface) : surface);
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    object.castShadow = shadows;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, surface, x, y, z, sx, sy, sz, shadows = false) {
    return mesh(parent, unit, surface, x, y, z, sx, sy, sz, shadows);
  }

  function plane(parent, texture, width, height, x, y, z, { flat = false, lit = false, transparent = false } = {}) {
    const Surface = lit ? THREE.MeshStandardMaterial : THREE.MeshBasicMaterial;
    const surface = new Surface({ map: texture, transparent, side: THREE.DoubleSide, depthWrite: !transparent, toneMapped: lit });
    const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), surface);
    object.position.set(x, y, z);
    if (flat) object.rotation.x = -Math.PI / 2;
    parent.add(object);
    return object;
  }

  function block(x, z, width, depth) {
    blockers.push({ x1: x - width / 2, x2: x + width / 2, z1: z - depth / 2, z2: z + depth / 2 });
  }

  function label(parent, text, width, height, x, y, z, background, foreground = '#ffffff', type = 'bold') {
    const texture = texturedCanvas(1024, Math.max(100, Math.floor(1024 * height / width)), (ctx, w, h) => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = foreground;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${type} ${Math.floor(h * 0.61)}px Arial, sans-serif`;
      ctx.fillText(text, w / 2, h * 0.53, w * 0.88);
    }, 4);
    return plane(parent, texture, width, height, x, y, z);
  }

  const shadowTexture = texturedCanvas(128, 128, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gradient.addColorStop(0, 'rgba(18,32,24,0.34)');
    gradient.addColorStop(0.48, 'rgba(18,32,24,0.19)');
    gradient.addColorStop(1, 'rgba(18,32,24,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });

  function contactShadow(parent, width, depth, x, z) {
    const object = plane(parent, shadowTexture, width, depth, x, 0.027, z, { transparent: true, flat: true });
    object.material.polygonOffset = true;
    object.material.polygonOffsetFactor = -1;
    return object;
  }

  const hemisphere = new THREE.HemisphereLight('#e0eee8', '#655f71', 1.65);
  world.add(hemisphere);
  const sunlight = new THREE.DirectionalLight('#ffe7bf', 2.4);
  sunlight.position.set(-16, 24, 15);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -22;
  sunlight.shadow.camera.right = 22;
  sunlight.shadow.camera.top = 19;
  sunlight.shadow.camera.bottom = -19;
  sunlight.shadow.camera.near = 1;
  sunlight.shadow.camera.far = 65;
  sunlight.shadow.normalBias = 0.055;
  sunlight.shadow.bias = -0.00022;
  world.add(sunlight);
  const fill = new THREE.DirectionalLight('#b8dcd3', 0.76);
  fill.position.set(16, 10, -12);
  world.add(fill);

  function buildRoom() {
    const floorTexture = texturedCanvas(256, 256, (ctx) => {
      const tints = ['#dddcd1', '#e9e7dd', '#e3e2d8', '#e9e6dc'];
      for (let i = 0; i < 4; i++) {
        const x = i % 2 * 128;
        const y = Math.floor(i / 2) * 128;
        ctx.fillStyle = tints[i];
        ctx.fillRect(x, y, 128, 128);
        ctx.strokeStyle = '#bbbdb0';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 128, 128);
        for (let speckle = 0; speckle < 24; speckle++) {
          const px = (speckle * 53 + i * 73) % 116;
          const py = (speckle * 31 + i * 52) % 116;
          ctx.fillStyle = speckle % 2 ? '#d2d1c6' : '#efede5';
          ctx.fillRect(x + 5 + px, y + 5 + py, 2, 1);
        }
      }
    }, 6);
    floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(12, 8.5);
    const floor = plane(backdrop, floorTexture, 35.5, 25.8, 0, 0, -0.15, { flat: true, lit: true });
    floor.receiveShadow = true;
    floor.material.roughness = 0.48;
    box(backdrop, '#3f5c53', 0, -0.28, -0.15, 35.9, 0.53, 26.2);
    box(backdrop, '#88aa9b', 0, -0.57, -0.15, 37.2, 0.08, 27.6);

    box(backdrop, '#f2e9d2', 0, 2.3, -12.67, 35.55, 4.6, 0.32, true);
    box(backdrop, '#23584c', 0, 1.02, -12.49, 35.55, 2.04, 0.05);
    box(backdrop, '#d3a766', 0, 2.06, -12.45, 35.5, 0.08, 0.09);
    box(backdrop, '#d0ad75', 0, 4.46, -12.47, 35.55, 0.12, 0.2);
    box(backdrop, '#584f45', 0, 0.23, -12.44, 35.5, 0.32, 0.14);
    box(backdrop, '#ebeadb', -17.55, 1.7, -0.16, 0.32, 3.4, 25.5, true);
    box(backdrop, '#2e6658', -17.33, 0.52, -0.16, 0.16, 1.04, 25.48);
    box(backdrop, '#d0ad75', -17.35, 3.35, -0.15, 0.32, 0.09, 25.7);
    box(backdrop, '#628176', 17.52, 0.4, -0.15, 0.34, 0.8, 25.65);
    box(backdrop, '#9bbaa9', 17.52, 0.82, -0.15, 0.45, 0.07, 25.65);
    box(backdrop, '#638276', -11.32, 0.22, 12.67, 12.9, 0.44, 0.3);
    box(backdrop, '#638276', 11.32, 0.22, 12.67, 12.9, 0.44, 0.3);

    for (const x of [-14.25, -7.18, 0, 7.18, 14.25]) {
      box(backdrop, '#c8b392', x, 2.26, -12.42, 0.36, 4.5, 0.39);
      box(backdrop, '#61766b', x, 0.34, -12.34, 0.46, 0.68, 0.45);
    }

    for (const x of [-10.7, 10.7]) {
      box(backdrop, '#ddc29c', x, 3.21, -12.38, 6.04, 1.41, 0.32);
      for (let i = 0; i < 4; i++) {
        const paneX = x + (i - 1.5) * 1.43;
        box(backdrop, '#8faeb4', paneX, 3.21, -12.2, 1.36, 1.23, 0.02);
        box(backdrop, '#d0ded4', paneX, 3.47, -12.16, 1.33, 0.035, 0.02);
        box(backdrop, '#c2ddd9', paneX - 0.39, 3.21, -12.15, 0.16, 1.2, 0.02);
      }
    }

    box(backdrop, '#ead4a5', 0, 3.26, -12.19, 8.3, 1.65, 0.26, true);
    const brandTexture = texturedCanvas(1536, 300, (ctx, w, h) => {
      ctx.fillStyle = '#235849';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#cfae6e';
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 128px Georgia, serif';
      ctx.fillStyle = '#ffefd4';
      ctx.fillText('MALL SAATHI', w / 2, h / 2 + 14);
    }, 4);
    plane(backdrop, brandTexture, 8.06, 1.43, 0, 3.27, -12.045);

    const matTexture = texturedCanvas(512, 260, (ctx, w, h) => {
      ctx.fillStyle = '#2a594b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b4a16d';
      ctx.lineWidth = 4;
      ctx.strokeRect(11, 11, w - 22, h - 22);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e9dbb1';
      ctx.font = '700 70px Georgia, serif';
      ctx.fillText('ENTRANCE', w / 2, h / 2);
    }, 4);
    plane(backdrop, matTexture, 4.4, 2.05, 0, 0.019, 11.25, { flat: true });

    const markerTexture = texturedCanvas(256, 256, (ctx) => {
      ctx.fillStyle = '#77998a';
      ctx.globalAlpha = 0.70;
      ctx.beginPath();
      ctx.moveTo(128, 45);
      ctx.lineTo(181, 104);
      ctx.lineTo(156, 104);
      ctx.lineTo(156, 191);
      ctx.lineTo(100, 191);
      ctx.lineTo(100, 104);
      ctx.lineTo(75, 104);
      ctx.closePath();
      ctx.fill();
    });
    for (const z of [-8.7, -1.0, 5.8]) plane(backdrop, markerTexture, 0.96, 0.96, 0, 0.021, z, { transparent: true, flat: true });

    for (const x of [-15.9, 14.9]) {
      for (const z of [-10.5, 10.4]) buildPlant(x, z, z < 0 ? 1 : 0.78);
    }
    for (const x of [-15.45, 15.45]) {
      box(backdrop, '#435b4f', x, 0.26, -1.02, 1.2, 0.52, 1.6);
      box(backdrop, '#778d74', x, 0.52, -1.02, 1.29, 0.08, 1.67);
    }

    for (const x of [-2.18, 2.18]) {
      box(backdrop, '#66796e', x, 0.014, -0.27, 0.065, 0.02, 23.9);
      box(backdrop, '#b6a476', x + 0.118, 0.013, -0.27, 0.034, 0.02, 23.9);
    }

    for (const [x, copy, tint] of [[-5.34, 'FRESH BAKERY', '#a9553f'], [5.35, 'VOICE KIOSKS', '#226e5d']]) {
      box(backdrop, '#9f7d4e', x, 3.02, -12.34, 1.68, 1.16, 0.10, true);
      label(backdrop, copy, 1.52, 0.99, x, 3.02, -12.28, tint, '#fff0ce');
    }

    const ceiling = texturedCanvas(192, 192, (ctx, w, h) => {
      ctx.fillStyle = '#b9b3a8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#999488';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 3 ? '#a29c92' : '#ccc6bc';
        ctx.fillRect((i * 57) % w, (i * i * 23) % h, 2, 1);
      }
    }, 4);
    ceiling.wrapS = ceiling.wrapT = THREE.RepeatWrapping;
    ceiling.repeat.set(18, 13);
    plane(ceilingFixtures, ceiling, 35.52, 25.8, 0, 4.83, -0.15, { flat: true });
    box(ceilingFixtures, '#bcae91', 0, 4.68, -12.46, 35.55, 0.31, 0.26);
    const diffuser = new THREE.MeshStandardMaterial({
      color: '#fff2dd', emissive: '#ffd7a0', emissiveIntensity: 0.75, roughness: 0.42,
    });
    for (const x of [-13, -4, 4, 13]) {
      for (const z of [-8.5, -2.6, 3.25, 9.1]) {
        box(ceilingFixtures, '#454449', x, 4.44, z, 0.24, 0.095, 3.15);
        box(ceilingFixtures, diffuser, x, 4.38, z, 0.186, 0.041, 2.96);
        for (const end of [-1.43, 1.43]) box(ceilingFixtures, '#7d807e', x, 4.61, z + end, 0.039, 0.36, 0.046);
      }
    }
    for (const [x, text, tint] of [[-6, 'DRY FRUITS & NUTS', '#8c571f'], [6, 'PERSONAL CARE', '#6f567e']]) {
      box(ceilingFixtures, '#252628', x, 3.85, 7.15, 3.45, 0.55, 0.13, true);
      label(ceilingFixtures, text, 3.33, 0.43, x, 3.85, 7.221, tint, '#fff2da');
      for (const end of [-1.48, 1.48]) box(ceilingFixtures, '#7f8277', x + end, 4.28, 7.15, 0.033, 0.45, 0.033);
    }

    buildBasketStation();
  }

  function buildBasketStation() {
    const station = new THREE.Group();
    station.position.set(-6.45, 0, 11.56);
    backdrop.add(station);
    contactShadow(station, 3.4, 1.8, 0, 0);
    box(station, '#688074', 0, 0.12, 0, 2.86, 0.24, 1.19, true);
    for (const x of [-0.65, 0.65]) {
      for (let i = 0; i < 4; i++) {
        const y = 0.32 + i * 0.13;
        const width = 0.99 + i * 0.018;
        box(station, '#d98a4a', x, y, 0, width, 0.09, 0.68, true);
        box(station, '#513d29', x, y + 0.035, 0.315, width - 0.1, 0.018, 0.061);
        box(station, '#f3b772', x, y + 0.06, -0.31, width - 0.1, 0.025, 0.061);
      }
    }
    label(station, 'BASKETS', 1.25, 0.18, 0, 0.145, 0.609, '#314f43', '#f5e9ca');
    block(-6.45, 11.56, 2.86, 1.19);
  }

  function buildPlant(x, z, scale = 1) {
    const plant = new THREE.Group();
    plant.position.set(x, 0, z);
    plant.scale.setScalar(scale);
    world.add(plant);
    contactShadow(plant, 1.5, 1.5, 0, 0);
    const pot = new THREE.CylinderGeometry(0.43, 0.32, 0.59, 14);
    mesh(plant, pot, '#b4754f', 0, 0.33, 0, 1, 1, 1, true);
    mesh(plant, cylinder, '#9b6348', 0, 0.58, 0, 0.455, 0.11, 0.455);
    mesh(plant, cylinder, '#513c30', 0, 0.643, 0, 0.384, 0.07, 0.384);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI * 0.74;
      const drop = 0.3 + (i % 3) * 0.1;
      const leaf = mesh(plant, round, ['#496c41', '#437956', '#6e9153'][i % 3], Math.cos(angle) * drop, 0.96 + i * 0.051, Math.sin(angle) * drop, 0.15, 0.48, 0.074, true);
      leaf.rotation.set(Math.sin(angle) * 0.65, angle, Math.cos(angle) * 0.65);
    }
  }

  function departmentMarker(section, id) {
    const texture = texturedCanvas(1536, 280, (ctx, w, h) => {
      ctx.fillStyle = section.soft;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = section.color;
      ctx.fillRect(0, 0, 280, h);
      ctx.fillStyle = '#fff9ec';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'bold 155px Arial, sans-serif';
      ctx.fillText(id, 140, h / 2 + 5);
      ctx.fillStyle = '#24332d';
      ctx.textAlign = 'left';
      ctx.font = 'bold 108px Arial, sans-serif';
      ctx.fillText(section.name, 340, h / 2 + 6, w - 400);
    }, 4);
    const sw = 7.76;
    const z = section.z + 3.35;
    plane(world, texture, sw, 1.4, section.x, 0.016, z, { flat: true });
    for (const x of [section.x - 4.42, section.x + 4.42]) {
      box(world, section.color, x, 0.013, section.z - 0.13, 0.07, 0.015, 6.4);
    }

    const rear = section.z - 1.63;
    for (const x of [section.x - 2.88, section.x + 2.88]) {
      box(world, '#34463e', x, 3.02, rear + 0.07, 0.074, 0.64, 0.076);
    }
    box(world, '#32463b', section.x, 3.47, rear + 0.09, 6.22, 0.67, 0.12, true);
    box(world, section.color, section.x, 3.164, rear + 0.16, 6.16, 0.053, 0.04);
    const header = texturedCanvas(1536, 162, (ctx, w, h) => {
      ctx.fillStyle = '#293b32';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = section.soft;
      ctx.fillRect(10, 10, 150, h - 20);
      ctx.fillStyle = '#26342d';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'bold 100px Arial, sans-serif';
      ctx.fillText(id, 85, h / 2 + 5);
      ctx.fillStyle = '#fff2db';
      ctx.textAlign = 'left';
      ctx.font = 'bold 92px Georgia, serif';
      ctx.fillText(section.name, 207, h / 2 + 5, w - 244);
    }, 4);
    plane(world, header, 6.12, 0.59, section.x, 3.482, rear + 0.153);
  }

  const packageSurfaces = new Map();

  function packageSurface(item) {
    if (packageSurfaces.has(item.id)) return packageSurfaces.get(item.id);
    const color = item.color;
    const texture = texturedCanvas(192, 248, (ctx, w, h) => {
      const food = item.section === 'A' || item.section === 'C';
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.55, color);
      gradient.addColorStop(1, '#352630');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff31';
      ctx.fillRect(9, 0, 7, h);
      ctx.fillStyle = '#271e25a0';
      ctx.fillRect(0, 0, w, 20);
      ctx.fillRect(0, h - 17, w, 17);

      ctx.fillStyle = food ? '#ffe9b9' : '#f7f0e6';
      ctx.beginPath();
      if (food) ctx.ellipse(w / 2, 101, 83, 65, -0.22, 0, Math.PI * 2);
      else ctx.roundRect(15, 38, w - 30, 148, [5, 5, 23, 23]);
      ctx.fill();

      const words = item.name.split(/\s+/);
      const title = item.id === 'good-day' ? words.splice(0, 2).join(' ') : words.shift();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = food ? '#4a292f' : '#263037';
      ctx.font = food ? 'bold 37px Georgia, serif' : '900 35px Arial, sans-serif';
      ctx.fillText(shortText(title, 14), w / 2, 86, 145);
      ctx.font = '700 16px Arial, sans-serif';
      ctx.fillText(shortText(words.join(' ') || item.name, 24), w / 2, 111, 145);
      if (food) {
        for (let i = 0; i < 3; i++) {
          const x = 65 + i * 30;
          const y = 154 - (i % 2) * 10;
          ctx.fillStyle = '#794730';
          ctx.beginPath();
          ctx.ellipse(x, y, 16, 11, -0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#dba35d';
          ctx.beginPath();
          ctx.ellipse(x, y - 4, 15, 9, -0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#855135';
          for (const dot of [-6, 0, 6]) ctx.fillRect(x + dot, y - 6 + (dot % 4), 2, 2);
        }
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(41, 145);
        ctx.bezierCurveTo(84, 128, 96, 164, 149, 145);
        ctx.stroke();
      }

      ctx.fillStyle = '#f9edda';
      ctx.fillRect(w - 64, h - 54, 46, 25);
      ctx.fillStyle = '#352832';
      for (let i = 0; i < 11; i++) ctx.fillRect(w - 60 + i * 3.45, h - 50, 1 + (i % 2), 15);
    }, 6);
    const surface = new THREE.MeshStandardMaterial({
      map: texture, roughness: ['bottle', 'jar'].includes(item.shape) ? 0.42 : 0.59,
    });
    packageSurfaces.set(item.id, surface);
    return surface;
  }

  function packageMesh(rack, item, x, y, z, index, slotWidth) {
    const name = item.name.toLowerCase();
    const shape = String(item.shape || '').toLowerCase();
    const jar = shape === 'jar';
    const bottle = !jar && /bottle|shampoo|conditioner|lotion|face.?wash/.test(`${shape} ${name}`);
    const cupcake = /cupcake/.test(name);
    const pouch = /bag|pouch|bread|bun|badam|cashew|nut|kajur|date/.test(`${shape} ${name}`);
    const wide = /pack|box|pad|diaper|biscuit/.test(`${shape} ${name}`) && !bottle && !cupcake;
    const width = Math.min(slotWidth * 0.86, (bottle ? 0.25 : wide ? 0.44 : 0.36) + (index % 3) * 0.025);
    const height = bottle ? 0.54 : jar ? 0.34 : pouch ? 0.38 : 0.43 + (index % 4) * 0.028;
    const depth = bottle || jar ? width : 0.24;
    const part = new THREE.Group();
    part.position.set(x, y, z);
    part.rotation.y = (index % 3 - 1) * 0.032;
    rack.add(part);

    if (cupcake) {
      mesh(part, cylinder, '#cb856c', 0, height * 0.29, 0, width * 0.47, height * 0.56, width * 0.47);
      mesh(part, round, '#eee0c9', 0, height * 0.59, 0, width * 0.51, height * 0.18, width * 0.51);
      mesh(part, round, item.color, 0, height * 0.75, 0, width * 0.38, height * 0.15, width * 0.38);
      mesh(part, round, '#a94943', 0, height * 0.91, 0, width * 0.13, height * 0.085, width * 0.13);
    } else if (jar) {
      mesh(part, cylinder, item.color, 0, height * 0.43, 0, width * 0.47, height * 0.86, depth * 0.47);
      mesh(part, cylinder, '#e0c396', 0, height * 0.95, 0, width * 0.51, height * 0.17, depth * 0.51);
      mesh(part, cylinder, '#fff0d5', 0, height * 0.9, 0, width * 0.49, height * 0.045, depth * 0.49);
    } else if (bottle) {
      mesh(part, cylinder, item.color, 0, height * 0.46, 0, width * 0.49, height * 0.86, depth * 0.49);
      mesh(part, round, item.color, 0, height * 0.84, 0, width * 0.46, height * 0.13, depth * 0.45);
      mesh(part, cylinder, '#ddd9c9', 0, height * 0.99, 0, width * 0.27, height * 0.16, depth * 0.27);
    } else {
      box(part, item.color, 0, height / 2, 0, width, height, depth);
      if (pouch) box(part, '#e6d9b8', 0, height, 0, width, 0.045, depth * 0.85);
    }
    if (!cupcake) {
      const container = bottle || jar;
      mesh(part, sticker, packageSurface(item), 0, height * (jar ? 0.4 : 0.51), depth * 0.506, width * (container ? 0.66 : 0.98), height * (container ? 0.63 : 0.98), 1);
    }
    loosePackages.push({ part, item });
  }

  const outOfStockMatrix = new THREE.Matrix4().makeTranslation(0, -1000, 0);

  function inStock(item) {
    return item.available !== false && item.stock !== 0 && item.inStock !== false;
  }

  const shelfTags = new Map();

  function skuSign(item, gap) {
    const key = `${item.id}/${item.shelf}/${gap}`;
    if (!shelfTags.has(key)) {
      const texture = texturedCanvas(512, gap ? 110 : 80, (ctx, width, height) => {
        const w = 768, h = gap ? 165 : 120;
        ctx.scale(width / w, height / h);
        ctx.fillStyle = gap ? '#503334' : '#f6f1e5';
        ctx.fillRect(0, 0, w, h);
        ctx.textBaseline = 'middle';
        if (gap) {
          ctx.fillStyle = '#ffd2be';
          ctx.font = 'bold 63px Arial, sans-serif';
          ctx.fillText(`${item.shelf}  ·  OUT OF STOCK`, 28, h * 0.34, w - 56);
          ctx.font = 'bold 42px Arial, sans-serif';
          ctx.fillText(item.name, 28, h * 0.76, w - 56);
        } else {
          ctx.fillStyle = '#202a30';
          ctx.fillRect(0, 0, 148, h);
          ctx.fillStyle = '#fff3d6';
          ctx.font = '900 72px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(item.shelf, 74, h / 2, 128);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#202a30';
          ctx.font = 'bold 52px Arial, sans-serif';
          ctx.fillText(item.name, 175, h / 2, item.price == null ? 555 : 428);
          if (item.price != null) {
            ctx.textAlign = 'right';
            ctx.fillText(`₹${item.price}`, w - 22, h / 2, 127);
          }
        }
      }, 4);
      shelfTags.set(key, texture);
    }
    return shelfTags.get(key);
  }

  function installPackageBatches() {
    const batches = new Map();
    world.updateMatrixWorld(true);
    for (const { part, item } of loosePackages) {
      for (const object of part.children) {
        const key = `${object.geometry.uuid}/${object.material.uuid}`;
        if (!batches.has(key)) batches.set(key, { geometry: object.geometry, material: object.material, packages: [] });
        batches.get(key).packages.push({ id: item.id, matrix: object.matrixWorld.clone(), available: inStock(item) });
      }
      part.removeFromParent();
    }
    loosePackages.length = 0;
    for (const { geometry, material: surface, packages } of batches.values()) {
      const batch = new THREE.InstancedMesh(geometry, surface, packages.length);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.frustumCulled = false;
      batch.receiveShadow = true;
      world.add(batch);
      for (const [index, entry] of packages.entries()) {
        batch.setMatrixAt(index, entry.available ? entry.matrix : outOfStockMatrix);
        if (!meshesBySku.has(entry.id)) meshesBySku.set(entry.id, []);
        meshesBySku.get(entry.id).push({ batch, index, matrix: entry.matrix });
      }
      batch.instanceMatrix.needsUpdate = true;
    }
  }

  function buildShelf(section, id, x, z, items) {
    const rack = new THREE.Group();
    rack.position.set(x, 0, z);
    world.add(rack);
    const width = 7.25;
    const heights = [0.22, 0.85, 1.49, 2.13];
    contactShadow(rack, 8.2, 1.6, 0, 0.03);
    block(x, z, 7.5, 0.99);
    box(rack, '#414b44', 0, 0.118, 0, width, 0.22, 0.92, true);
    box(rack, '#797364', 0, 1.29, -0.4, width, 2.25, 0.1, true);
    box(rack, '#b9aa88', 0, 1.28, -0.344, width - 0.21, 2.11, 0.024);
    for (let i = -3; i <= 3; i++) box(rack, '#a09173', i * 1.02, 1.28, -0.328, 0.024, 2.13, 0.02);
    for (const side of [-1, 1]) {
      box(rack, '#58615a', side * (width / 2 - 0.05), 1.25, 0, 0.11, 2.51, 0.96, true);
      box(rack, '#d5c6a8', side * (width / 2 + 0.018), 1.26, 0.006, 0.085, 2.29, 0.82);
      box(rack, section.color, side * (width / 2 + 0.071), 1.33, 0.01, 0.022, 1.86, 0.62);
    }

    for (const [level, y] of heights.entries()) {
      box(rack, '#e0d4b9', 0, y, 0.01, width, 0.081, 0.96, true);
      box(rack, level === heights.length - 1 ? section.color : '#e3dbcc', 0, y - 0.012, 0.496, width, 0.076, 0.023);
    }

    box(rack, section.color, 0, 2.66, 0.08, width + 0.1, 0.36, 0.89, true);
    box(rack, '#fcdfa7', 0, 2.494, 0.544, width + 0.1, 0.031, 0.03);
    label(rack, `${id[0]} / RACK 0${id[1]}`, 1.45, 0.34, -2.67, 2.662, 0.532, '#241f26', '#fff2ce');
    label(rack, section.short, 2.62, 0.33, 1.48, 2.661, 0.532, section.color, '#fffaf0');

    if (!items.length) return;
    const lane = (width - 0.44) / items.length;
    const outlineGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(lane - 0.035, 0.6, 0.91));
    for (const [column, product] of items.entries()) {
      const center = -width / 2 + 0.22 + (column + 0.5) * lane;
      if (column) {
        box(rack, '#544b4a', center - lane / 2, 1.32, 0, 0.052, 2.24, 0.88, true);
        box(rack, '#c8b394', center - lane / 2, 1.32, 0.448, 0.031, 2.24, 0.035);
      }
      for (const [index, shelf] of product.compartments.entries()) {
        const item = { ...product, shelf };
        const y = heights[heights.length - 1 - index];
        box(rack, '#fff0ca', center, y + 0.585, 0.37, lane * 0.91, 0.019, 0.025);
        const tag = plane(rack, skuSign(item, false), lane * 0.94, 0.146, center, y - 0.025, 0.532);
        tag.userData.compartment = shelf;
        compartmentPickables.push(tag);

        const gap = plane(rack, skuSign(item, true), lane * 0.88, 0.34, center, y + 0.28, -0.265);
        gap.visible = !inStock(item);
        if (!gapsBySku.has(item.id)) gapsBySku.set(item.id, []);
        gapsBySku.get(item.id).push(gap);

        const outline = new THREE.LineSegments(outlineGeometry,
          new THREE.LineBasicMaterial({ color: '#ffb078', transparent: true, opacity: 0.86, toneMapped: false }));
        outline.position.set(center, y + 0.268, 0.048);
        outline.visible = false;
        rack.add(outline);
        shelves.set(shelf, { rack, item, center, lane, y, outline });

        const packageCount = Math.max(2, Math.round(lane / 0.45));
        const pitch = lane / packageCount;
        for (let col = 0; col < packageCount; col++) {
          const px = center - lane / 2 + pitch * (col + 0.5);
          packageMesh(rack, item, px, y + 0.045, 0.29, col + index, pitch);
          if ((col + index) % 2 === 0) packageMesh(rack, item, px, y + 0.047, -0.025, col + index + 1, pitch);
        }
      }
    }
  }

  function makeBubble(text, background, foreground = '#ffffff', tag = '') {
    const texture = texturedCanvas(512, 144, (ctx, w, h) => {
      const hasTag = Boolean(tag);
      ctx.shadowColor = 'rgba(20,35,26,.24)';
      ctx.shadowOffsetY = 6;
      ctx.shadowBlur = 16;
      ctx.fillStyle = background;
      ctx.beginPath();
      ctx.roundRect(18, 17, w - 36, h - 35, 42);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (hasTag) {
        ctx.fillStyle = 'rgba(255,255,255,.21)';
        ctx.beginPath();
        ctx.roundRect(33, 29, 77, 83, 28);
        ctx.fill();
        ctx.font = '800 38px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = foreground;
        ctx.fillText(tag, 71, 71, 64);
      }
      ctx.textAlign = hasTag ? 'left' : 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = foreground;
      ctx.font = '700 42px Arial, sans-serif';
      ctx.fillText(text, hasTag ? 135 : w / 2, h / 2 + 2, hasTag ? w - 168 : w - 81);
    });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    sprite.scale.set(2.82, 0.79, 1);
    sprite.renderOrder = 9;
    return sprite;
  }

  function registerTarget(target, object, label, approach, interaction = {}) {
    const hit = box(object, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, 1.14, 0, 1.15, 2.5, 1.0);
    hit.userData.targetId = target.id;
    pickables.push(hit);
    targets.set(target.id, { data: target, object, label, approach, ...interaction });
  }

  function buildKiosk(id, x, z, zone) {
    const section = DEPARTMENTS[zone];
    const station = new THREE.Group();
    station.position.set(x, 0, z);
    world.add(station);
    contactShadow(station, 2.14, 2.03, 0, 0);
    block(x, z - 0.07, 0.96, 0.83);

    const pad = texturedCanvas(320, 320, (ctx, w, h) => {
      ctx.strokeStyle = '#2a9d86';
      ctx.fillStyle = 'rgba(71,160,139,.16)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(34, 34, w - 68, h - 68, 60);
      ctx.fill();
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + side * 70, h * 0.77);
        ctx.lineTo(w / 2 + side * 42, h * 0.77);
        ctx.stroke();
      }
    });
    plane(station, pad, 2.55, 2.4, 0, 0.035, 0.37, { transparent: true, flat: true });
    box(station, '#43584e', 0, 0.06, 0, 0.87, 0.12, 0.65, true);
    box(station, '#2e6255', 0, 0.6, -0.04, 0.34, 1.11, 0.31, true);
    box(station, '#afd6bb', 0, 0.71, 0.126, 0.074, 0.9, 0.016);
    box(station, '#214e43', 0, 1.15, -0.018, 0.82, 0.31, 0.58, true);
    box(station, '#eff2d6', 0, 1.58, 0, 1.05, 0.83, 0.2, true);
    box(station, '#1b3640', 0, 1.605, 0.104, 0.93, 0.68, 0.032);
    box(station, '#734f42', 0, 1.14, 0.279, 0.41, 0.143, 0.05);
    for (let grille = 0; grille < 6; grille++) {
      box(station, '#e1ad81', -0.138 + grille * 0.055, 1.145, 0.308, 0.021, 0.077, 0.01);
    }
    const approachLight = new THREE.MeshStandardMaterial({ color: '#91cfa4', emissive: '#70d9a1', emissiveIntensity: 0.29 });
    mesh(station, cylinder, approachLight, 0.32, 1.132, 0.29, 0.05, 0.08, 0.052).rotation.x = Math.PI / 2;

    const screen = texturedCanvas(320, 236, (ctx, w, h) => {
      ctx.fillStyle = '#173e38';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8cedae';
      ctx.strokeStyle = '#a6f5bd';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 16, h * 0.16, 32, 58, 15);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.37, 27, 0, Math.PI);
      ctx.stroke();
      ctx.fillRect(w / 2 - 3, h * 0.46, 6, 18);
      ctx.fillRect(w / 2 - 14, h * 0.53, 28, 6);
      ctx.fillStyle = '#fcf1cd';
      ctx.textAlign = 'center';
      ctx.font = 'bold 31px Arial, sans-serif';
      ctx.fillText('VOICE KIOSK', w / 2, h * 0.76);
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText(`SECTION ${zone}`, w / 2, h * 0.91);
    }, 4);
    plane(station, screen, 0.85, 0.61, 0, 1.62, 0.127);
    label(station, zone, 0.18, 0.11, -0.39, 1.185, 0.28, section.color);
    const info = makeBubble('Voice kiosk', '#246d55', '#ffffff', zone);
    info.position.set(0, 2.52, 0.04);
    station.add(info);
    const prompt = makeBubble('Speak to kiosk', '#e4f5b0', '#2c4433', 'E');
    prompt.position.copy(info.position);
    prompt.visible = false;
    station.add(prompt);
    const wayfinding = zone === 'A' ? makeBubble('Follow the green path', '#d7f1bf', '#263f32', 'A') : null;
    if (wayfinding) {
      wayfinding.position.copy(info.position);
      wayfinding.scale.set(4.2, 1.16, 1);
      station.add(wayfinding);
    }
    registerTarget({ id, type: 'kiosk', name: `Section ${zone} kiosk`, zone }, station, info, { x, z: z + 1.05 }, { prompt, approachLight, wayfinding });
  }

  function buildHuman({ shirt, pants, skin, hair, shoes, badge = false, hat = false, apron = false, bag = false }) {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const shadow = contactShadow(root, 1.18, 0.75, 0, 0.07);
    const decorate = (geometry, color, x, y, z, sx, sy, sz, parent = body) => mesh(parent, geometry, color, x, y, z, sx, sy, sz, true);
    const rotateLeg = (side) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.158, 0.87, 0);
      body.add(leg);
      decorate(capsule, pants, 0, -0.33, 0, 0.244, 0.34, 0.27, leg);
      decorate(round, shoes, 0, -0.695, 0.066, 0.148, 0.093, 0.221, leg);
      decorate(round, '#dbded2', 0, -0.743, 0.07, 0.15, 0.045, 0.214, leg);
      return leg;
    };
    const rotateArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.338, 1.45, 0);
      arm.rotation.z = side * 0.08;
      body.add(arm);
      decorate(capsule, shirt, 0, -0.12, 0, 0.205, 0.19, 0.21, arm);
      decorate(capsule, skin, 0, -0.32, 0.021, 0.155, 0.185, 0.164, arm);
      decorate(round, skin, 0, -0.497, 0.028, 0.088, 0.095, 0.096, arm);
      return arm;
    };

    const leftLeg = rotateLeg(-1);
    const rightLeg = rotateLeg(1);
    decorate(capsule, shirt, 0, 1.14, -0.011, 0.62, 0.39, 0.35);
    decorate(round, shirt, 0, 1.37, -0.03, 0.345, 0.19, 0.18);
    const leftArm = rotateArm(-1);
    const rightArm = rotateArm(1);
    decorate(cylinder, skin, 0, 1.54, 0, 0.125, 0.22, 0.127);
    decorate(round, skin, 0, 1.78, 0.005, 0.23, 0.285, 0.216);
    decorate(round, hair, 0, 1.936, -0.049, 0.238, 0.186, 0.201);
    decorate(round, hair, -0.181, 1.805, -0.028, 0.066, 0.143, 0.119);
    decorate(round, skin, -0.213, 1.76, 0.033, 0.043, 0.072, 0.052);
    decorate(round, skin, 0.213, 1.76, 0.033, 0.043, 0.072, 0.052);
    for (const x of [-0.073, 0.073]) {
      decorate(round, '#363331', x, 1.797, 0.198, 0.022, 0.025, 0.016);
      box(body, hair, x, 1.847, 0.201, 0.049, 0.012, 0.014);
    }
    decorate(round, skin, 0, 1.759, 0.224, 0.044, 0.045, 0.042);
    decorate(round, '#a76157', 0, 1.697, 0.199, 0.061, 0.011, 0.013);
    if (badge) box(body, '#f5d894', -0.15, 1.36, 0.172, 0.115, 0.076, 0.023);
    if (apron) {
      box(body, '#294139', 0, 1.075, 0.161, 0.42, 0.447, 0.061);
      box(body, '#a87e5f', -0.105, 1.35, 0.181, 0.047, 0.25, 0.039);
      box(body, '#a87e5f', 0.105, 1.35, 0.181, 0.047, 0.25, 0.039);
      box(body, '#405a48', 0, 0.995, 0.206, 0.29, 0.126, 0.04);
    }
    if (hat) {
      decorate(round, shirt, 0, 2.018, -0.009, 0.248, 0.105, 0.22);
      decorate(round, shirt, 0, 1.967, 0.13, 0.228, 0.04, 0.226);
    }
    if (bag) {
      box(body, '#e1b97c', 0, 1.235, -0.258, 0.437, 0.521, 0.19, true);
      box(body, '#b88a56', 0, 1.29, -0.366, 0.439, 0.39, 0.057);
      box(body, '#e6c28a', 0, 1.27, -0.405, 0.31, 0.234, 0.056);
      const strap = box(body, '#e4bf80', 0.01, 1.226, 0.182, 0.04, 0.514, 0.025);
      strap.rotation.z = -0.34;
    }

    return {
      root, rightArm,
      motion(phase, intensity, time) {
        const stride = Math.sin(phase) * intensity;
        leftLeg.rotation.x = stride * 0.58;
        rightLeg.rotation.x = -stride * 0.58;
        leftArm.rotation.x = -stride * 0.43;
        rightArm.rotation.x = stride * 0.43;
        body.position.y = Math.abs(stride) * 0.046 + Math.sin(time * 2.05) * 0.009;
        shadow.scale.set(1 + Math.abs(stride) * 0.09, 1, 1);
      },
    };
  }

  function buildEmployee(id, zone, name, waypoints, skin, style) {
    const employee = buildHuman({
      shirt: style, pants: '#43534d', skin, hair: '#3f3029', shoes: '#333d35', badge: true, apron: true,
    });
    world.add(employee.root);
    employee.root.position.set(waypoints[0][0], 0, waypoints[0][1]);
    employee.waypoints = waypoints;
    employee.next = 1;
    employee.phase = 0;
    const info = makeBubble(name, '#283d33', '#fdf0d9', zone);
    info.position.set(0, 2.53, 0.04);
    employee.root.add(info);
    registerTarget({ id, type: 'staff', name, zone }, employee.root, info);
    staff.push(employee);
  }

  let registerActive = false;
  function checkout() {
    const x = 11.35;
    const z = 10.43;
    const desk = new THREE.Group();
    world.add(desk);
    desk.position.set(x, 0, z);
    contactShadow(desk, 6.2, 2.9, 0, 0);
    block(x, z, 4.9, 1.16);
    box(desk, '#4b6860', 0, 0.53, 0, 4.65, 1.02, 1.11, true);
    box(desk, '#a3b9a0', 0, 0.52, 0.565, 4.28, 0.72, 0.04);
    box(desk, '#ecd7ad', 0, 1.057, 0, 4.82, 0.116, 1.22, true);
    box(desk, '#4a4c46', -0.96, 1.129, 0.025, 2.65, 0.071, 0.79);
    for (let i = 0; i < 8; i++) box(desk, '#77776a', -2.1 + i * 0.325, 1.168, 0.025, 0.018, 0.005, 0.78);
    box(desk, '#2f4341', 1.78, 1.19, 0.11, 0.54, 0.17, 0.31);
    box(desk, '#3b4b43', 1.44, 1.49, -0.18, 0.29, 0.63, 0.23);
    box(desk, '#252e2b', 1.44, 1.713, -0.05, 0.83, 0.49, 0.11);
    const display = texturedCanvas(640, 320, () => {});
    plane(desk, display, 1.09, 0.55, 1.44, 1.72, 0.035);
    function showTotal(title, total) {
      const ctx = display.image.getContext('2d');
      ctx.fillStyle = '#102e2a';
      ctx.fillRect(0, 0, 640, 320);
      ctx.fillStyle = '#a6e7cf';
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(title, 24, 82, 592);
      ctx.fillStyle = '#fff4d5';
      ctx.font = 'bold 116px sans-serif';
      ctx.fillText(`₹${total}`, 24, 240, 592);
      display.needsUpdate = true;
    }
    showTotal('CHECKOUT', 0);
    const laser = box(desk, '#ff6354', 0.08, 1.185, 0.03, 0.045, 0.018, 0.64);
    laser.visible = false;
    box(desk, '#2b403a', 0.83, 1.181, 0.45, 0.22, 0.13, 0.28).rotation.x = -0.2;
    box(desk, '#b0d2a8', 0.83, 1.251, 0.435, 0.14, 0.012, 0.083).rotation.x = -0.2;
    box(desk, '#fcf0d0', 0.43, 1.18, -0.31, 0.26, 0.018, 0.39).rotation.y = 0.19;
    for (const [x, z] of [[9.05, 7.74], [9.05, 9.06], [10.63, 7.74], [12.21, 7.74]]) {
      mesh(world, cylinder, '#cebc95', x, 0.039, z, 0.44, 0.033, 0.44);
    }
    box(world, '#5d7a6c', 9.05, 0.021, 8.4, 0.054, 0.019, 1.55);
    box(world, '#5d7a6c', 10.63, 0.021, 7.74, 3.16, 0.019, 0.054);
    label(desk, 'CHECKOUT', 2, 0.31, 0.85, 0.575, 0.596, '#355d4b', '#f5e9ca');
    box(desk, '#334943', -1.37, 1.29, 0.28, 0.89, 0.3, 0.084);
    label(desk, 'ENGLISH SERVICE', 0.79, 0.24, -1.37, 1.29, 0.326, '#344944', '#fdebba');
    for (const [i, tint] of ['#cf815b', '#79a980', '#c09b53'].entries()) box(desk, tint, -1.92 + i * 0.33, 1.34 - i * 0.043, 0.035, 0.224, 0.31 - i * 0.07, 0.32);
    const cashier = buildHuman({ shirt: '#b45944', pants: '#49534f', skin: '#ab7655', hair: '#302623', shoes: '#343b36', badge: true, apron: true });
    cashier.root.position.set(x + 0.42, 0, z - 0.96);
    world.add(cashier.root);
    const sign = makeBubble('Cashier', '#7d533e', '#fff6dd');
    sign.position.y = 2.57;
    cashier.root.add(sign);
    registerTarget({ id: 'cashier', type: 'cashier', name: 'Cashier' }, cashier.root, sign, { x: x + 0.42, z: z - 1.92 });
    return { ...cashier, desk, laser, showTotal };
  }

  buildRoom();
  const stock = products.map(normalizedProduct);
  for (const [id, section] of Object.entries(DEPARTMENTS)) {
    departmentMarker(section, id);
    for (const [index, offset] of [-1.63, 1.2].entries()) {
      const shelf = `${id}${index + 1}`;
      buildShelf(section, shelf, section.x, section.z + offset, stock.filter((item) => item.rack === shelf));
    }
  }
  installPackageBatches();

  buildKiosk('kiosk-a', -14.64, -6.15, 'A');
  buildKiosk('kiosk-b', 14.65, -6.15, 'B');
  buildKiosk('kiosk-c', -13.64, 8.88, 'C');
  buildKiosk('kiosk-d', 13.56, 3.55, 'D');
  buildEmployee('staff-a', 'A', 'Anil', [[-3.8, -7.1], [-3.85, -10.6], [-12.7, -10.6], [-12.7, -7.1]], '#a97152', '#e6bb70');
  buildEmployee('staff-b', 'B', 'Maya', [[3.8, -6.9], [3.86, -9.96], [13, -9.96], [13, -6.9]], '#aa7559', '#bcca86');
  buildEmployee('staff-c', 'C', 'Riya', [[-3.56, 7.24], [-3.56, 4.36], [-12.72, 4.36], [-12.72, 7.24]], '#c38967', '#d2c08a');
  buildEmployee('staff-d', 'D', 'Kiran', [[3.9, 5.11], [3.9, 1.68], [12.83, 1.68], [12.83, 5.11]], '#8f5d47', '#bf9fc2');
  const till = checkout();

  const shopper = buildHuman({ shirt: '#de6b44', pants: '#40536a', skin: '#b67d57', hair: '#322a29', shoes: '#f0e6ce', bag: true });
  shopper.root.position.set(-0.18, 0, 8.44);
  shopper.root.rotation.y = Math.PI;
  world.add(shopper.root);
  const shopperRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.523, 40), new THREE.MeshBasicMaterial({ color: '#ed915a', transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  shopperRing.rotation.x = -Math.PI / 2;
  shopperRing.position.y = 0.038;
  shopper.root.add(shopperRing);

  const nearestMark = new THREE.Mesh(new THREE.RingGeometry(0.69, 0.736, 42), new THREE.MeshBasicMaterial({ color: '#55c49b', transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  nearestMark.rotation.x = -Math.PI / 2;
  nearestMark.position.y = 0.049;
  nearestMark.visible = false;
  world.add(nearestMark);

  const trailSurface = new THREE.MeshBasicMaterial({ color: '#bd6c23', toneMapped: false });
  const routeDashes = new THREE.InstancedMesh(unit, trailSurface, ROUTE_CAPACITY);
  routeDashes.count = 0;
  routeDashes.frustumCulled = false;
  routeDashes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(routeDashes);
  const destination = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.44, 36), trailSurface);
  destination.rotation.x = -Math.PI / 2;
  destination.position.y = 0.052;
  destination.visible = false;
  world.add(destination);
  const dash = new THREE.Object3D();
  const navGrid = new Uint8Array(NAV_WIDTH * NAV_HEIGHT);
  for (let col = 0; col < NAV_WIDTH; col++) {
    for (let row = 0; row < NAV_HEIGHT; row++) {
      navGrid[row * NAV_WIDTH + col] = Number(canMove(NAV_X + col * NAV_STEP, NAV_Z + row * NAV_STEP));
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let phase = 0;

  function canMove(x, z) {
    return Math.abs(x) < BOUNDS.x && z > BOUNDS.back && z < BOUNDS.front
      && !blockers.some((obstacle) => x + 0.31 > obstacle.x1 && x - 0.31 < obstacle.x2 && z + 0.31 > obstacle.z1 && z - 0.31 < obstacle.z2);
  }

  function pathCell(point) {
    const col = Math.round((point.x - NAV_X) / NAV_STEP);
    const row = Math.round((point.z - NAV_Z) / NAV_STEP);
    let best = -1;
    let maxDistance = Infinity;
    for (let z = Math.max(0, row - 2); z < Math.min(NAV_HEIGHT, row + 3); z++) {
      for (let x = Math.max(0, col - 2); x < Math.min(NAV_WIDTH, col + 3); x++) {
        const index = z * NAV_WIDTH + x;
        if (!navGrid[index]) continue;
        const gap = Math.hypot(NAV_X + x * NAV_STEP - point.x, NAV_Z + z * NAV_STEP - point.z);
        if (gap < maxDistance) {
          best = index;
          maxDistance = gap;
        }
      }
    }
    return best;
  }

  function worldPoint(cell) {
    return { x: NAV_X + (cell % NAV_WIDTH) * NAV_STEP, z: NAV_Z + Math.floor(cell / NAV_WIDTH) * NAV_STEP };
  }

  function lineIsWalkable(from, to) {
    const points = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.23);
    for (let i = 1; i <= points; i++) {
      const part = i / points;
      if (!canMove(THREE.MathUtils.lerp(from.x, to.x, part), THREE.MathUtils.lerp(from.z, to.z, part))) return false;
    }
    return true;
  }

  function shelfPath(start, end, from) {
    if (start < 0 || end < 0) return [];
    const previous = new Int16Array(navGrid.length).fill(-1);
    const queue = new Int16Array(navGrid.length);
    queue[0] = start;
    previous[start] = start;
    let tail = 1;
    for (let head = 0; head < tail && previous[end] < 0; head++) {
      const cell = queue[head];
      const col = cell % NAV_WIDTH;
      const row = Math.floor(cell / NAV_WIDTH);
      for (const [dx, dz] of DIRECTIONS) {
        const nextCol = col + dx;
        const nextRow = row + dz;
        if (nextCol < 0 || nextRow < 0 || nextCol >= NAV_WIDTH || nextRow >= NAV_HEIGHT) continue;
        const next = nextRow * NAV_WIDTH + nextCol;
        if (!navGrid[next] || previous[next] >= 0) continue;
        previous[next] = cell;
        queue[tail++] = next;
      }
    }
    if (previous[end] < 0) return [];
    const points = [];
    for (let index = end; index !== start; index = previous[index]) points.push(worldPoint(index));
    const origin = { x: from.x, z: from.z };
    points.push(worldPoint(start));
    points.push(origin);
    points.reverse();
    const route = [origin];
    for (let next = 1; next < points.length;) {
      let farthest = points.length - 1;
      while (farthest > next && !lineIsWalkable(route.at(-1), points[farthest])) farthest--;
      route.push(points[farthest]);
      next = farthest + 1;
    }
    return route;
  }

  function updateNavigation() {
    const intro = !activeShelf && !kioskReached;
    const shelf = activeShelf?.rack.position;
    const goal = shelf ? { x: shelf.x + activeShelf.center, z: shelf.z + 1.18 } : intro ? targets.get('kiosk-a')?.approach : null;
    if (!goal) {
      routeDashes.count = 0;
      destination.visible = false;
      navigationKey = '';
      return;
    }
    const player = shopper.root.position;
    const start = pathCell(player);
    const end = pathCell(goal);
    const key = `${intro}/${start}/${end}`;
    if (navigationKey === key) return;
    navigationKey = key;
    const route = shelfPath(start, end, player);
    trailSurface.color.set(intro ? '#237a59' : '#bd6c23');
    let count = 0;
    for (let index = 1; index < route.length && count < ROUTE_CAPACITY; index++) {
      const from = route[index - 1];
      const to = route[index];
      const distance = Math.hypot(to.x - from.x, to.z - from.z);
      dash.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      dash.scale.set(intro ? 0.14 : 0.105, 0.012, intro ? 0.30 : 0.255);
      for (let at = 0.31; at < distance - 0.11 && count < ROUTE_CAPACITY; at += 0.43) {
        dash.position.set(THREE.MathUtils.lerp(from.x, to.x, at / distance), 0.045, THREE.MathUtils.lerp(from.z, to.z, at / distance));
        dash.updateMatrix();
        routeDashes.setMatrixAt(count++, dash.matrix);
      }
    }
    routeDashes.count = count;
    routeDashes.instanceMatrix.needsUpdate = true;
    destination.visible = route.length > 0;
    if (destination.visible) {
      const endPoint = route.at(-1);
      destination.position.x = endPoint.x;
      destination.position.z = endPoint.z;
    }
  }

  function enterRange(target) {
    if (nearby === target) return;
    nearby = target;
    if (target?.data.type === 'kiosk') kioskReached = true;
    nearestMark.visible = Boolean(target);
    onNearby(target?.data ?? null);
  }

  function findNearbyTarget(player, interactables) {
    let result = null;
    let closest = Infinity;
    for (const target of interactables) {
      const distance = Math.hypot(target.object.position.x - player.x, target.object.position.z - player.z);
      if (distance >= TARGET_REACH[target.data.type]) continue;
      const weighted = distance - (target.data.type === 'kiosk' ? 0.17 : 0);
      if (weighted < closest) {
        closest = weighted;
        result = target;
      }
    }
    return result;
  }

  function lookForTarget() {
    enterRange(findNearbyTarget(shopper.root.position, targets.values()));
  }

  function selectTarget(id) {
    const target = targets.get(id);
    if (!target) return false;
    const here = target.object.position;
    const options = [target.approach, { x: here.x, z: here.z + 1.38 }, { x: here.x + 1.38, z: here.z }, { x: here.x, z: here.z - 1.38 }, { x: here.x - 1.38, z: here.z }];
    const place = options.find((option) => option && canMove(option.x, option.z));
    if (!place) return false;
    shopper.root.position.set(place.x, 0, place.z);
    shopper.root.rotation.y = Math.atan2(here.x - place.x, here.z - place.z);
    enterRange(target);
    updateShelfProximity();
    placeCamera(4, true);
    return true;
  }

  function usePointer(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects([...pickables, ...compartmentPickables], false)[0];
    if (!hit) return;
    if (hit.object.userData.compartment) {
      inspectShelf(hit.object.userData.compartment);
      return;
    }
    const target = targets.get(hit.object.userData.targetId);
    if (target === nearby) onInteract(target.data);
    else selectTarget(target.data.id);
  }

  function isEditing(node) {
    return node?.matches?.('input, textarea, select, [contenteditable="true"], [role="textbox"]');
  }

  function keyDown(event) {
    if (registerActive || isEditing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (DIRECTION_KEYS[key] && !inspectedShelf) {
      heldKeys.add(key);
      event.preventDefault();
    } else if (key === 'f' && !event.repeat && (inspectedShelf || nearbyShelf)) {
      event.preventDefault();
      inspectShelf(inspectedShelf ? null : nearbyShelf.item.shelf);
    } else if (key === 'e' && !inspectedShelf && !event.repeat && nearby && !event.defaultPrevented) {
      event.preventDefault();
      onInteract(nearby.data);
    }
  }

  function keyUp(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    heldKeys.delete(key);
  }

  function release() {
    heldKeys.clear();
    controls.clear();
  }

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.fov = width < 640 ? 61 : 43;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function highlightShelf(id) {
    if (activeShelf) activeShelf.outline.visible = activeShelf === inspectedShelf;
    activeShelf = shelves.get(id) ?? null;
    navigationKey = '';
    if (activeShelf) activeShelf.outline.visible = true;
    updateNavigation();
  }

  function inspectShelf(id) {
    const previous = inspectedShelf;
    if (previous) previous.outline.visible = previous === activeShelf;
    inspectedShelf = shelves.get(id) ?? null;
    if (inspectedShelf) {
      overview = false;
      release();
      inspectedShelf.outline.visible = true;
    }
    if (previous?.rack !== inspectedShelf?.rack) placeCamera(4, true);
    onInspect(inspectedShelf?.item ?? null);
    return Boolean(inspectedShelf);
  }

  function updateShelfProximity() {
    const person = shopper.root.position;
    let best = null;
    let bestDistance = 2.05;
    for (const entry of shelves.values()) {
      if (entry.item.shelf !== entry.item.compartments[0]) continue;
      const dz = person.z - entry.rack.position.z;
      if (dz < 0.55) continue;
      const distance = Math.hypot(person.x - entry.rack.position.x - entry.center, dz);
      if (distance >= bestDistance) continue;
      best = entry;
      bestDistance = distance;
    }
    if (best !== nearbyShelf) {
      nearbyShelf = best;
      onShelfNearby(best?.item ?? null);
    }
    const x = Math.round((person.x + BOUNDS.x) / (2 * BOUNDS.x) * 100);
    const y = Math.round((person.z - BOUNDS.back) / (BOUNDS.front - BOUNDS.back) * 100);
    const coordinate = `${x}/${y}`;
    if (coordinate !== lastMapPoint) {
      lastMapPoint = coordinate;
      onPosition(x, y);
    }
  }

  function updatePeople(dt, time) {
    const used = new Set([...heldKeys].map((key) => DIRECTION_KEYS[key]));
    for (const direction of controls) used.add(direction);
    if (registerActive) used.clear();
    let dx = Number(used.has('right')) - Number(used.has('left'));
    let dz = Number(used.has('down')) - Number(used.has('up'));
    const length = Math.hypot(dx, dz);
    if (length) {
      dx /= length;
      dz /= length;
      const current = shopper.root.position;
      const speed = dt * 4.3;
      if (canMove(current.x + dx * speed, current.z)) current.x += dx * speed;
      if (canMove(current.x, current.z + dz * speed)) current.z += dz * speed;
      shopper.root.rotation.y = lookAtYaw(shopper.root.rotation.y, Math.atan2(dx, dz), dt);
      phase += dt * 11;
    }
    shopper.motion(phase, Number(Boolean(length)), time);
    for (const [index, employee] of staff.entries()) {
      const p = employee.root.position;
      const [tx, tz] = employee.waypoints[employee.next];
      const ex = tx - p.x;
      const ez = tz - p.z;
      const gap = Math.hypot(ex, ez);
      const isEngaged = nearby?.object === employee.root && Math.hypot(p.x - shopper.root.position.x, p.z - shopper.root.position.z) < 1.85;
      if (!isEngaged && gap > 0.1) {
        p.x += ex / gap * dt * (1.01 + index * 0.13);
        p.z += ez / gap * dt * (1.01 + index * 0.13);
        employee.root.rotation.y = lookAtYaw(employee.root.rotation.y, Math.atan2(ex, ez), dt);
        employee.phase += dt * 6.2;
      } else if (isEngaged) {
        const visitor = shopper.root.position;
        employee.root.rotation.y = lookAtYaw(employee.root.rotation.y, Math.atan2(visitor.x - p.x, visitor.z - p.z), dt);
      } else {
        employee.next = (employee.next + 1) % employee.waypoints.length;
      }
      employee.motion(employee.phase, isEngaged ? 0 : 0.67, time);
    }
    if (!registerActive) till.motion(0, 0, time);
  }

  function placeCamera(dt = 4, cameraCut = false) {
    const person = shopper.root.position;
    const narrow = camera.aspect < 1.24;
    let fieldOfView = narrow ? 64 : 52;
    if (registerActive) {
      const { x, z } = till.desk.position;
      cameraGoal.set(x + 0.24, 2.52, z + (narrow ? 4.4 : 3.05));
      aimGoal.set(x + 0.33, 1.36, z - 0.12);
    } else if (inspectedShelf) {
      const { rack, center, lane, y } = inspectedShelf;
      const focusHeight = THREE.MathUtils.lerp(y + 0.27, 1.34, narrow ? 0.70 : 0.89);
      const x = rack.position.x + center - (narrow ? lane * 0.29 : 0);
      fieldOfView = narrow ? 78 : 74;
      cameraGoal.set(x + (narrow ? 0.06 : 0.24), focusHeight + 0.12, rack.position.z + 2.21);
      aimGoal.set(x, focusHeight, rack.position.z + 0.38);
    } else if (overview) {
      fieldOfView = narrow ? 61 : 43;
      const fit = Math.max(1, 0.88 / camera.aspect);
      cameraGoal.set(3.8, (narrow ? 33 : 29.6) * fit, (narrow ? 29.8 : 23.1) * fit);
      aimGoal.set(0, 0.75, -0.25);
    } else {
      cameraGoal.set(person.x + 1.05, 3.38, person.z + (narrow ? 4.25 : 4.05));
      aimGoal.set(person.x + (narrow ? 0.38 : 0.72), 1.28, person.z - 2.53);
      if (nearby) {
        const target = nearby.object.position;
        aimGoal.x = THREE.MathUtils.lerp(aimGoal.x, target.x, 0.27);
        aimGoal.z = THREE.MathUtils.lerp(aimGoal.z, target.z, 0.27);
      }
    }
    shopper.root.visible = !inspectedShelf && !registerActive;
    ceilingFixtures.visible = !overview;
    camera.fov = cameraCut ? fieldOfView : THREE.MathUtils.lerp(camera.fov, fieldOfView, 1 - Math.exp(-dt * 7));
    camera.updateProjectionMatrix();
    const weight = cameraCut ? 1 : 1 - Math.exp(-dt * (reducedMotion ? 14 : 5.0));
    camera.position.lerp(cameraGoal, weight);
    aim.lerp(aimGoal, weight);
    camera.lookAt(aim);
  }

  function counterAnimation(duration, pose) {
    return new Promise((resolve) => {
      let start;
      function frame(now) {
        start ??= now;
        const t = Math.min(1, (now - start) / duration);
        pose(t);
        if (t === 1 || disposed) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function setRegister(active) {
    registerActive = active;
    release();
    if (active) till.showTotal('READY TO SCAN', 0);
    placeCamera(4, true);
  }

  async function scanUnit(item, total, onScan) {
    packageMesh(till.desk, item, -0.85, 1.18, 0.04, 0, 0.47);
    const { part } = loosePackages.pop();
    let scanned = false;
    try {
      await counterAnimation(reducedMotion ? 330 : 870, (t) => {
        part.position.x = -0.85 + 1.72 * t;
        part.position.y = 1.18 + 0.10 * Math.sin(Math.PI * t);
        till.rightArm.rotation.x = -0.94 * Math.sin(Math.PI * t);
        till.rightArm.rotation.z = 0.53 * Math.cos(Math.PI * t);
        till.laser.visible = t > 0.42 && t < 0.72;
        if (t >= 0.54 && !scanned) {
          scanned = true;
          till.showTotal(item.name, total);
          onScan();
        }
      });
    } finally {
      part.removeFromParent();
      till.laser.visible = false;
      till.rightArm.rotation.x = till.rightArm.rotation.z = 0;
    }
  }

  async function handReceipt(receipt) {
    till.showTotal('PAID', receipt.total);
    const texture = texturedCanvas(320, 480, (ctx) => {
      ctx.fillStyle = '#fff8df';
      ctx.fillRect(0, 0, 320, 480);
      ctx.fillStyle = '#263333';
      ctx.font = 'bold 31px monospace';
      ctx.fillText('MALL SAATHI', 20, 48);
      ctx.font = '19px monospace';
      receipt.lines.slice(0, 9).forEach((line, index) => ctx.fillText(`${line.quantity} × ${line.name}`, 20, 92 + index * 30, 280));
      ctx.font = 'bold 32px monospace';
      ctx.fillText(`PAID ₹${receipt.total}`, 20, 435, 280);
    });
    const paper = plane(till.desk, texture, 0.36, 0.55, 0.55, 1.25, -0.29);
    const receivingHand = new THREE.Group();
    till.desk.add(receivingHand);
    mesh(receivingHand, capsule, '#de6b44', 0.05, -0.06, 0.24, 0.22, 0.17, 0.37);
    mesh(receivingHand, round, '#b67d57', 0, 0, 0, 0.12, 0.073, 0.16);
    mesh(receivingHand, round, '#b67d57', -0.075, 0.045, -0.07, 0.057, 0.046, 0.079);
    try {
      await counterAnimation(reducedMotion ? 450 : 1500, (t) => {
        paper.scale.y = Math.min(1, t * 3);
        const reach = Math.max(0, (t - 0.32) / 0.68);
        paper.position.set(0.55 - 0.35 * reach, 1.25 + 0.32 * Math.sin(Math.PI * t), -0.29 + 1.48 * reach);
        paper.rotation.x = -0.75 + reach * 0.63;
        receivingHand.visible = reach > 0;
        receivingHand.position.set(0.32 + (1 - reach) * 0.4, 1.12 + reach * 0.12, 2.05 - reach * 0.73);
        till.rightArm.rotation.x = -1.24 * Math.sin(t * Math.PI);
      });
    } finally {
      receivingHand.removeFromParent();
      paper.removeFromParent();
      paper.geometry.dispose();
      paper.material.dispose();
      texture.dispose();
      till.rightArm.rotation.x = 0;
    }
  }

  let pickup = null;
  function animatePickup() {
    if (!inspectedShelf || reducedMotion) return;
    pickup?.part.removeFromParent();
    const { rack, center, y, item } = inspectedShelf;
    packageMesh(world, item, rack.position.x + center, y + 0.05, rack.position.z + 0.43, 0, 0.48);
    const { part } = loosePackages.pop();
    pickup = { part, origin: part.position.clone(), start: performance.now() };
  }

  function draw(now) {
    if (disposed) return;
    const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
    const time = now / 1000;
    lastTime = now;
    if (pickup) {
      const t = Math.min(1, Math.max(0, (now - pickup.start) / 630));
      const { part, origin } = pickup;
      part.position.set(origin.x + t * 0.46, origin.y + Math.sin(t * Math.PI) * 0.37 - t * t * 0.65, origin.z + t * 1.05);
      part.rotation.z = -0.32 * t;
      part.scale.setScalar(1 - t * t);
      if (t === 1) { part.removeFromParent(); pickup = null; }
    }
    updatePeople(dt, time);
    lookForTarget();
    updateShelfProximity();
    if (activeShelf || !kioskReached || routeDashes.count || destination.visible) updateNavigation();
    if (nearby) {
      nearestMark.position.x = nearby.object.position.x;
      nearestMark.position.z = nearby.object.position.z;
      nearestMark.material.opacity = reducedMotion ? 0.88 : 0.8 + Math.sin(time * 4) * 0.16;
    }
    for (const target of targets.values()) {
      const withinReach = target === nearby;
      const distance = target.object.position.distanceTo(shopper.root.position);
      const showLabel = !registerActive && !inspectedShelf && (overview || withinReach || distance < 10);
      target.label.visible = showLabel;
      target.label.material.opacity = withinReach ? 1 : 0.91;
      const width = withinReach ? 3.12 : target.data.type === 'kiosk' ? 2.78 : 2.35;
      target.label.scale.set(width, width / 3.55, 1);
      if (target.prompt) {
        target.prompt.visible = withinReach && !inspectedShelf;
        const hasIntro = showLabel && target.wayfinding && !kioskReached;
        if (target.wayfinding) target.wayfinding.visible = Boolean(hasIntro);
        target.label.visible = showLabel && !withinReach && !hasIntro;
        target.prompt.scale.set(3.19, 0.9, 1);
        target.approachLight.emissiveIntensity = withinReach ? (reducedMotion ? 0.97 : 0.86 + 0.2 * Math.sin(time * 4)) : 0.29;
      }
    }
    if (activeShelf) activeShelf.outline.material.opacity = reducedMotion ? 0.88 : 0.76 + Math.sin(time * 3.8) * 0.19;
    placeCamera(dt);
    renderer.render(world, camera);
    frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', release);
  renderer.domElement.addEventListener('click', usePointer);
  resize();
  placeCamera();
  updateNavigation();
  renderer.render(world, camera);
  frame = requestAnimationFrame(draw);
  onReady();

  return {
    setRegister, scanUnit, handReceipt,
    showRegisterTotal: till.showTotal,
    animatePickup,
    selectTarget,
    highlightShelf,
    inspectShelf,
    setDirection(direction, down) {
      if (down && !inspectedShelf) controls.add(direction);
      else controls.delete(direction);
    },
    setOverview(enabled) { if (inspectedShelf) inspectShelf(); overview = Boolean(enabled); },
    setProducts(items) {
      for (const [index, raw] of items.entries()) {
        const item = normalizedProduct(raw, index);
        const available = inStock(item);
        for (const { batch, index: instance, matrix } of meshesBySku.get(item.id) ?? []) {
          batch.setMatrixAt(instance, available ? matrix : outOfStockMatrix);
          batch.instanceMatrix.needsUpdate = true;
        }
        for (const gap of gapsBySku.get(item.id) ?? []) gap.visible = !available;
      }
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', release);
      renderer.domElement.removeEventListener('click', usePointer);
      const textures = new Set();
      const materials = new Set();
      const geometries = new Set();
      world.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      for (const surface of materials) {
        if (surface.map) textures.add(surface.map);
        surface.dispose();
      }
      geometries.forEach((geometry) => geometry.dispose());
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
