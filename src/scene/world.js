import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { NOISE } from './noise.glsl.js';
import { SHOTS } from './shots.js';
import {
  PLANET_RADIUS, GROUND_Y, WARDEN_POS, MONOLITH_CENTER, MONOLITH_RADIUS,
  SENTINEL_POS, CITADEL_POS, TUNNEL_START, TUNNEL_END, CORE_POS,
  CONSTELLATION_POS, HORIZON_Z, COLORS,
} from './layout.js';

const C = (hex) => new THREE.Color(hex);
const rand = mulberry32(2026);
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shared GLSL hologram shader for art-directed Doomsday projections.
 * Pure-black backgrounds become fully transparent via luminance + radial edge
 * feathering, overlaid with scanlines, subtle RGB drift, and emerald rim pulse.
 */
function createHologramMaterial(texture, uniforms, { opacity = 1.0, scanDensity = 160.0, tintStrength = 0.25 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: uniforms.uTime,
      uEmerald: uniforms.uEmerald,
      uPhosphor: uniforms.uPhosphor,
      uEmber: uniforms.uEmber,
      uCorruption: uniforms.uCorruption,
      uOpacity: { value: opacity },
      uScan: { value: scanDensity },
      uTint: { value: tintStrength },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap;
      uniform float uTime, uOpacity, uScan, uTint, uCorruption;
      uniform vec3 uEmerald, uPhosphor, uEmber;
      varying vec2 vUv;
      void main() {
        // subtle holographic micro-jitter on periodic pulse
        float glitchWave = smoothstep(0.92, 1.0, sin(uTime * 1.9 + vUv.y * 9.0));
        float shift = glitchWave * 0.004 * (0.4 + uCorruption * 0.6);

        vec3 col;
        col.r = texture2D(uMap, vUv + vec2(shift, 0.0)).r;
        col.g = texture2D(uMap, vUv).g;
        col.b = texture2D(uMap, vUv - vec2(shift, 0.0)).b;

        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        // soft feathering on all 4 edges so the plane never shows a hard box
        float ex = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float ey = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float edge = ex * ey;

        // animated scanlines + sweeping telemetry bar
        float scan = 0.84 + 0.16 * sin(vUv.y * uScan - uTime * 5.0);
        float sweep = exp(-pow(fract(vUv.y - uTime * 0.18) - 0.5, 2.0) * 90.0);

        vec3 holo = col * scan;
        holo += uEmerald * sweep * lum * 0.45;
        holo = mix(holo, holo * (0.7 + uEmerald * 0.8), uTint);

        float alpha = smoothstep(0.035, 0.24, lum) * edge * uOpacity;
        gl_FragColor = vec4(holo * alpha * 1.25, alpha);
      }`,
  });
}

/**
 * Builds the whole cinematic world and returns a controller.
 * The world never reads the DOM: it is driven by `update(story, dt)`.
 */
export function createWorld(canvas, { mobile = false, reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance', alpha: false });
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(COLORS.void, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(COLORS.void, 0.017);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);
  camera.position.set(0, 1.6, 20.5);

  const uniforms = {
    uTime: { value: 0 },
    uCorruption: { value: 1 },
    uDawn: { value: 0 },
    uCity: { value: 0 },
    uCam: { value: camera.position },
    uEmerald: { value: C(COLORS.emerald) },
    uPhosphor: { value: C(COLORS.phosphor) },
    uEmber: { value: C(COLORS.ember) },
    uVoid: { value: C(COLORS.void) },
    uVerdigris: { value: C(COLORS.verdigris) },
  };
  const disposables = [];
  const track = (o) => (disposables.push(o), o);

  const texLoader = new THREE.TextureLoader();
  const loadTex = (url) => {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return track(tex);
  };

  // ───────────────────────── Stars (follow the camera) ─────────────────────────
  const stars = (() => {
    const n = mobile ? 1500 : 3600;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1, th = rand() * Math.PI * 2, r = 600 + rand() * 320;
      const s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
      size[i] = rand() < 0.05 ? 3.4 : 0.8 + rand() * 1.5;
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const m = track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, fog: false,
      vertexShader: /* glsl */`
        attribute float aSize; uniform float uTime; varying float vTw;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.);
          vTw = 0.6 + 0.4*sin(uTime*1.7 + position.x*0.13 + position.y*0.07);
          gl_PointSize = aSize * ${dpr.toFixed(2)};
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uPhosphor; uniform float uDawn; varying float vTw;
        void main(){
          float d = length(gl_PointCoord-0.5); if(d>0.5) discard;
          float a = smoothstep(0.5,0.0,d) * vTw * (1.0 - uDawn*0.55);
          gl_FragColor = vec4(mix(vec3(0.85,1.0,0.95), uPhosphor, 0.35)*a, a);
        }`,
    }));
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  })();

  // ───────────────────────── Gothic Doomsday Castle + Live 3D Lightning (Hero) ─────────────────────────
  const castleGroup = new THREE.Group();
  castleGroup.position.set(0, 1.2, -14);
  scene.add(castleGroup);
  const castleHeroMat = (() => {
    const tex = loadTex('/art/castle-hero.jpg');
    const g = track(new THREE.PlaneGeometry(58, 32.6));
    const m = track(new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: uniforms.uTime,
        uEmerald: uniforms.uEmerald,
        uOpacity: { value: 1.0 },
        uFlash: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap;
        uniform float uTime, uOpacity, uFlash;
        uniform vec3 uEmerald;
        varying vec2 vUv;
        void main() {
          vec3 col = texture2D(uMap, vUv).rgb;
          // live storm flash illuminates clouds and spires
          float skyMask = smoothstep(0.32, 0.92, vUv.y);
          col += (uEmerald * 0.42 + vec3(0.75, 0.95, 0.88) * 0.25) * uFlash * skyMask;
          // rolling volumetric emerald mist near the valley floor
          float mist = smoothstep(0.38, 0.04, vUv.y) * (0.5 + 0.5 * sin(vUv.x * 7.0 + uTime * 0.45));
          col += uEmerald * mist * 0.09;
          // cinematic edge vignette so the castle melts cleanly into obsidian space
          float ex = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float ey = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          float a = ex * ey * uOpacity;
          gl_FragColor = vec4(col * a, a);
        }`,
    }));
    castleGroup.add(new THREE.Mesh(g, m));
    return m;
  })();

  // Live 3D branching lightning forks striking above the castle spires
  const bolts = [];
  {
    const makeBolt = (startX, startY, endX, endY, z) => {
      const segs = [];
      const steps = 11;
      let px = startX, py = startY;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const nx = startX + (endX - startX) * t + (i < steps ? (rand() - 0.5) * 3.2 : 0);
        const ny = startY + (endY - startY) * t;
        segs.push(new THREE.Vector3(px, py, z), new THREE.Vector3(nx, ny, z));
        // occasional fork branch
        if (i > 2 && i < steps - 2 && rand() < 0.45) {
          segs.push(new THREE.Vector3(nx, ny, z), new THREE.Vector3(nx + (rand() - 0.5) * 3.8, ny - 2.2 - rand() * 2.0, z));
        }
        px = nx; py = ny;
      }
      const g = track(new THREE.BufferGeometry().setFromPoints(segs));
      const m = track(new THREE.LineBasicMaterial({
        color: COLORS.phosphor, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      const line = new THREE.LineSegments(g, m);
      castleGroup.add(line);
      return { line, mat: m, phase: rand() * 10 };
    };
    bolts.push(
      makeBolt(-11, 15, -4.5, 2.5, 0.6),
      makeBolt(10.5, 15, 4.2, 3.0, 0.6),
      makeBolt(-2.5, 16, 1.2, 4.5, 0.8),
    );
  }

  // ───────────────────────── Fractured Planet + Orbital Telemetry Rings ─────────────────────────
  const planet = new THREE.Group();
  planet.position.set(11, -3, -24);
  scene.add(planet);
  {
    const g = track(new THREE.SphereGeometry(PLANET_RADIUS, mobile ? 64 : 128, mobile ? 48 : 96));
    const m = track(new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */`
        varying vec3 vN; varying vec3 vP; varying vec3 vW;
        void main(){
          vP = normalize(position);
          vN = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position,1.);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform float uTime, uCorruption; uniform vec3 uEmerald, uPhosphor, uEmber, uCam;
        varying vec3 vN; varying vec3 vP; varying vec3 vW;
        ${NOISE}
        void main(){
          vec3 V = normalize(uCam - vW);
          vec3 L = normalize(vec3(-0.8, 0.5, 0.45));
          float diff = clamp(dot(vN, L), 0.0, 1.0);
          float n = fbm(vP*1.8);
          float land = smoothstep(-0.02, 0.08, n);
          vec3 ocean = vec3(0.004, 0.022, 0.018);
          vec3 ground = mix(vec3(0.012,0.05,0.035), vec3(0.03,0.09,0.06), smoothstep(0.1,0.5,n));
          vec3 col = mix(ocean, ground, land) * (0.28 + diff*1.1);
          // fracture lines — the doomsday wound
          float r = 1.0 - abs(snoise(vP*3.2 + vec3(0.0, uTime*0.018, 0.0)));
          float r2 = 1.0 - abs(snoise(vP*7.2 + 11.0));
          float crack = pow(r, 30.0) + pow(r2, 42.0)*0.6;
          float pulse = 0.72 + 0.28*sin(uTime*2.2 + vP.y*8.0);
          vec3 crackCol = mix(uEmerald, uEmber, smoothstep(0.5, 1.0, r2) * 0.65);
          col += crackCol * crack * (0.18 + uCorruption*1.3) * pulse;
          // city lights return as the world heals
          float lights = step(0.85, hash13(floor(vP*140.0))) * land * (1.0 - diff);
          col += uPhosphor * lights * (1.0 - uCorruption) * 1.0;
          // atmosphere rim
          float fr = pow(1.0 - max(dot(vN, V), 0.0), 2.8);
          col += uEmerald * fr * (0.4 + diff*0.5);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
    planet.add(new THREE.Mesh(g, m));

    const ag = track(new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 64, 48));
    const am = track(new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        varying vec3 vN; varying vec3 vW;
        void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uCam; uniform float uCorruption; varying vec3 vN; varying vec3 vW;
        void main(){
          vec3 V = normalize(uCam - vW);
          float i = pow(clamp(0.74 + dot(vN, V), 0.0, 1.0), 3.8);
          gl_FragColor = vec4(uEmerald * i * (0.62 + 0.25*uCorruption), 1.0);
        }`,
    }));
    planet.add(new THREE.Mesh(ag, am));

    // Dual inclined holographic orbital rings around the doomed world
    const orbitRingMat = track(new THREE.MeshBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
    const orbitRing1 = new THREE.Mesh(track(new THREE.TorusGeometry(PLANET_RADIUS * 1.55, 0.018, 6, 180)), orbitRingMat);
    orbitRing1.rotation.set(Math.PI / 2.4, 0.2, 0.35);
    const orbitRing2 = new THREE.Mesh(track(new THREE.TorusGeometry(PLANET_RADIUS * 1.92, 0.014, 6, 180)), orbitRingMat);
    orbitRing2.rotation.set(Math.PI / 1.85, -0.3, -0.25);
    planet.add(orbitRing1, orbitRing2);

    // Debris belt
    const n = mobile ? 260 : 750;
    const dg = track(new THREE.TetrahedronGeometry(0.065, 0));
    const dm = track(new THREE.MeshBasicMaterial({ color: COLORS.verdigris }));
    const debris = new THREE.InstancedMesh(dg, dm, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, r = PLANET_RADIUS * (1.7 + rand() * 0.65);
      o.position.set(Math.cos(a) * r, (rand() - 0.5) * 0.55, Math.sin(a) * r);
      o.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      o.scale.setScalar(0.5 + rand() * 2.5);
      o.updateMatrix();
      debris.setMatrixAt(i, o.matrix);
    }
    const belt = new THREE.Group();
    belt.add(debris);
    belt.rotation.set(0.38, 0, -0.22);
    planet.add(belt);
    planet.userData = { belt, orbitRing1, orbitRing2 };
  }

  const targetAccent = new THREE.Color(COLORS.emerald);
  const targetAccent2 = new THREE.Color(COLORS.ember);
  const baseEmerald = C(COLORS.emerald);
  const basePhosphor = C(COLORS.phosphor);

  // ───────────────────────── Holographic Cyber-Warden (Initiation Chapter) ─────────────────────────
  const wardenGroup = new THREE.Group();
  wardenGroup.position.copy(WARDEN_POS);
  scene.add(wardenGroup);
  {
    const wardenTex = loadTex('/art/warden.jpg');
    const wardenMat = track(createHologramMaterial(wardenTex, uniforms, { opacity: 0.0, scanDensity: 180.0, tintStrength: 0.14 }));
    const wardenPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(8.6, 11.4)), wardenMat);
    wardenPlane.position.y = 0.4;
    wardenGroup.add(wardenPlane);

    // Rotating 3D Arcane Hexagram Rune Circle (inspired by Doom throne seal)
    const hexGroup = new THREE.Group();
    const triPts = (offset) => {
      const pts = [];
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + offset;
        pts.push(new THREE.Vector3(Math.cos(a) * 3.8, Math.sin(a) * 3.8, 0));
      }
      return track(new THREE.BufferGeometry().setFromPoints(pts));
    };
    const hexMat = track(new THREE.LineBasicMaterial({ color: COLORS.phosphor, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }));
    hexGroup.add(new THREE.Line(triPts(Math.PI / 2), hexMat), new THREE.Line(triPts(-Math.PI / 2), hexMat));
    hexGroup.position.set(0, 0.9, -0.6);
    wardenGroup.add(hexGroup);

    // 3D concentric holographic rings orbiting behind the Warden
    const wRingMat = track(new THREE.MeshBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    const wRing1 = new THREE.Mesh(track(new THREE.TorusGeometry(4.4, 0.025, 6, 140)), wRingMat);
    wRing1.position.set(0, 0.8, -0.8);
    const wRing2 = new THREE.Mesh(track(new THREE.TorusGeometry(5.3, 0.018, 6, 140)), wRingMat);
    wRing2.position.set(0, 0.8, -1.2);
    wRing2.rotation.x = 0.35;
    wardenGroup.add(wRing1, wRing2);

    // Pedestal ground emitter ring
    const ped = new THREE.Mesh(
      track(new THREE.RingGeometry(2.6, 3.2, 64)),
      track(new THREE.MeshBasicMaterial({ color: COLORS.phosphor, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })),
    );
    ped.rotation.x = -Math.PI / 2;
    ped.position.y = GROUND_Y - WARDEN_POS.y + 0.06;
    wardenGroup.add(ped);

    wardenGroup.userData = { mat: wardenMat, wRing1, wRing2, hexGroup, plane: wardenPlane };
  }

  // ───────────────────────── Ground grid ─────────────────────────
  {
    const g = track(new THREE.PlaneGeometry(520, 640, 1, 1));
    g.rotateX(-Math.PI / 2);
    g.translate(0, GROUND_Y, -330);
    const m = track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      extensions: { derivatives: true },
      vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uVerdigris, uCam, uEmber; uniform float uTime, uDawn, uCorruption, uCity; varying vec3 vW;
        float line(float c, float w){ float d = abs(fract(c-0.5)-0.5)/fwidth(c); return 1.0 - min(d/w, 1.0); }
        void main(){
          vec2 c = vW.xz / 4.0;
          float g = max(line(c.x,1.0), line(c.y,1.0));
          float major = max(line(vW.x/20.0,1.2), line(vW.z/20.0,1.2));
          float dist = length(vW.xz - uCam.xz);
          float fade = exp(-dist*0.017);
          float scan = smoothstep(3.2, 0.0, abs(mod(vW.z + uTime*18.0, 80.0) - 40.0));
          vec3 col = uVerdigris*g*0.75 + uEmerald*major*0.4 + uEmerald*scan*g*1.1;
          col = mix(col, col + uEmber*0.28*g, uCorruption*0.35);
          float a = (g*0.42 + major*0.38 + scan*g*0.85) * fade;
          a += uDawn * 0.18 * exp(-abs(vW.z+460.0)*0.02);
          gl_FragColor = vec4(col, clamp(a,0.0,1.0) * uCity);
        }`,
    }));
    const ground = new THREE.Mesh(g, m);
    ground.renderOrder = -1;
    scene.add(ground);
  }

  // ───────────────────────── Doomsday Citadel Backdrop Diorama ─────────────────────────
  const citadelMesh = (() => {
    const tex = loadTex('/art/citadel.jpg');
    const g = track(new THREE.PlaneGeometry(175, 96));
    const m = track(new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: uniforms.uTime,
        uCity: uniforms.uCity,
        uDawn: uniforms.uDawn,
        uEmerald: uniforms.uEmerald,
        uOpacity: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap;
        uniform float uTime, uCity, uDawn, uOpacity;
        uniform vec3 uEmerald;
        varying vec2 vUv;
        void main() {
          vec3 col = texture2D(uMap, vUv).rgb;
          float ex = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float ey = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.76, vUv.y);
          float pulse = 0.88 + 0.12 * sin(uTime * 1.4 + vUv.x * 6.0);
          float a = ex * ey * uCity * uOpacity * (1.0 - uDawn * 0.85) * 0.52;
          gl_FragColor = vec4(col * pulse * a, a);
        }`,
    }));
    const mesh = new THREE.Mesh(g, m);
    mesh.position.copy(CITADEL_POS);
    scene.add(mesh);
    return mesh;
  })();

  // ───────────────────────── Ruined Megacity + Volumetric Plasma Pillars ─────────────────────────
  let cityMesh = null;
  const plasmaPillars = new THREE.Group();
  scene.add(plasmaPillars);
  {
    const n = mobile ? 400 : 960;
    const g = track(new THREE.BoxGeometry(1, 1, 1));
    g.translate(0, 0.5, 0);
    const seeds = new Float32Array(n);
    const heights = new Float32Array(n);
    const mesh = new THREE.InstancedMesh(g, null, n);
    const o = new THREE.Object3D();
    let placed = 0, guard = 0;
    while (placed < n && guard++ < n * 20) {
      const x = (rand() - 0.5) * 155;
      const z = -18 - rand() * 300;
      if (Math.abs(x) < 7.8) continue; // flight corridor
      if (Math.hypot(x - MONOLITH_CENTER.x, z - MONOLITH_CENTER.z) < 20) continue;
      if (Math.hypot(x - CORE_POS.x, z - CORE_POS.z) < 20) continue;
      if (Math.hypot(x - WARDEN_POS.x, z - WARDEN_POS.z) < 10) continue;
      const near = Math.abs(x) < 32;
      const h = (near ? 3.5 + rand() * 15 : 7 + Math.pow(rand(), 2) * 44) * (z < -300 ? 0.5 : 1);
      const w = 1.4 + rand() * 3.4;
      o.position.set(x, GROUND_Y, z);
      o.scale.set(w, h, 1.4 + rand() * 3.4);
      // subtle apocalyptic ruin tilt on ~18% of towers
      const tilt = rand() < 0.18 ? (rand() - 0.5) * 0.11 : 0;
      o.rotation.set(tilt, 0, tilt * 0.6);
      o.updateMatrix();
      mesh.setMatrixAt(placed, o.matrix);
      seeds[placed] = rand();
      heights[placed] = h;
      placed++;
    }
    mesh.count = placed;
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    g.setAttribute('aTop', new THREE.InstancedBufferAttribute(heights, 1));
    mesh.material = track(new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */`
        attribute float aSeed; attribute float aTop;
        varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vTop; varying vec3 vL;
        void main(){
          vec4 w = modelMatrix * instanceMatrix * vec4(position,1.);
          vW = w.xyz; vSeed = aSeed; vTop = aTop; vN = normal; vL = position;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uPhosphor, uEmber, uVoid, uCam; uniform float uTime, uCorruption, uCity;
        varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vTop; varying vec3 vL;
        ${NOISE}
        void main(){
          vec3 col = vec3(0.006, 0.02, 0.016);
          float y = vW.y - ${GROUND_Y.toFixed(1)};
          float side = 1.0 - abs(vN.y);
          float h = abs(vN.x) > 0.5 ? vW.z : vW.x;
          vec2 cell = vec2(floor(h*1.6), floor(y*1.4));
          float win = step(0.35, fract(h*1.6)) * step(0.45, fract(y*1.4));
          float on = step(0.85 - vSeed*0.1, hash13(vec3(cell, vSeed*91.0)));
          float flick = step(0.5, fract(sin(dot(cell, vec2(12.9,78.2)) + floor(uTime*3.0))*43758.5));
          vec3 wc = mix(uEmerald*0.36, uEmber*0.55, step(0.91, hash13(vec3(cell.yx, vSeed*7.0))) * uCorruption);
          col += wc * win * on * side * mix(1.0, flick, step(0.88, vSeed)*uCorruption);
          // glowing emerald energy fissures along ruined facades
          float crown = smoothstep(vTop - 0.3, vTop, y) * side;
          col += uPhosphor * crown * 0.5;
          col += uEmerald * (1.0 - side) * 0.08;
          float d = length(vW - uCam);
          float fog = 1.0 - exp(-d * 0.026);
          gl_FragColor = vec4(mix(col, uVoid, max(fog, 1.0 - uCity)), 1.0);
        }`,
    }));
    scene.add(mesh);
    cityMesh = mesh;

    // 6 volumetric emerald plasma beams erupting from the ruined skyline
    const pillarPositions = [
      [-28, -52], [32, -68], [-38, -112], [26, -118], [-22, -165], [34, -180],
    ];
    const pGeo = track(new THREE.CylinderGeometry(0.45, 2.2, 85, 16, 1, true));
    pGeo.translate(0, 42.5, 0);
    const pMat = track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uPhosphor; uniform float uTime, uCity, uCorruption; varying vec2 vUv;
        void main(){
          float fadeY = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float core = 0.65 + 0.35 * sin(vUv.y * 28.0 - uTime * 4.5 + vUv.x * 12.0);
          float a = fadeY * core * uCity * (0.14 + uCorruption * 0.12);
          gl_FragColor = vec4(mix(uEmerald, uPhosphor, 0.35) * a, a);
        }`,
    }));
    pillarPositions.forEach(([px, pz]) => {
      const m = new THREE.Mesh(pGeo, pMat);
      m.position.set(px, GROUND_Y, pz);
      plasmaPillars.add(m);
    });
  }

  // ───────────────────────── SENTINEL — the AI Sovereign ─────────────────────────
  const sentinel = new THREE.Group();
  sentinel.position.copy(SENTINEL_POS);
  scene.add(sentinel);
  {
    const sentinelTex = loadTex('/art/sentinel.jpg');
    const sentinelHoloMat = track(createHologramMaterial(sentinelTex, uniforms, { opacity: 0.92, scanDensity: 140.0, tintStrength: 0.12 }));
    const holoBust = new THREE.Mesh(track(new THREE.PlaneGeometry(8.8, 8.8)), sentinelHoloMat);
    sentinel.add(holoBust);

    const shell = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(track(new THREE.IcosahedronGeometry(4.4, 1)))),
      track(new THREE.LineBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.42 })),
    );
    sentinel.add(shell);

    const ringMat = track(new THREE.MeshBasicMaterial({ color: COLORS.phosphor, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }));
    const rings = [5.2, 6.4, 7.8].map((r, i) => {
      const m = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.025 + i * 0.01, 6, 160)), ringMat);
      m.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0);
      sentinel.add(m);
      return m;
    });

    const beam = new THREE.Mesh(
      track(new THREE.ConeGeometry(10, 22, 48, 1, true)),
      track(new THREE.ShaderMaterial({
        uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */`
          uniform vec3 uEmerald; uniform float uTime; varying vec2 vUv;
          void main(){
            float a = vUv.y * 0.14 * (0.6 + 0.4*sin(vUv.x*40.0 + uTime*2.0));
            gl_FragColor = vec4(uEmerald*a, a);
          }`,
      })),
    );
    beam.position.y = -11;
    sentinel.add(beam);
    sentinel.userData = { holoBust, shell, rings, beam };
  }

  // ───────────────────────── Monolith Ring (the six themes) ─────────────────────────
  const monoliths = [];
  {
    const g = track(new THREE.BoxGeometry(2.6, 11.5, 0.55));
    g.translate(0, 5.75, 0);
    const edges = track(new THREE.EdgesGeometry(g));
    const strip = track(new THREE.PlaneGeometry(0.16, 9.4));
    strip.translate(0, 5.75, 0.29);
    const spireGeo = track(new THREE.CylinderGeometry(0.04, 0.45, 22, 12, 1, true));
    spireGeo.translate(0, 22.5, 0);

    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const grp = new THREE.Group();
      grp.position.set(MONOLITH_CENTER.x + Math.sin(a) * MONOLITH_RADIUS, GROUND_Y, MONOLITH_CENTER.z - Math.cos(a) * MONOLITH_RADIUS);
      grp.lookAt(MONOLITH_CENTER.x, GROUND_Y, MONOLITH_CENTER.z);
      const body = new THREE.Mesh(g, track(new THREE.MeshBasicMaterial({ color: 0x031510 })));
      const lineMat = track(new THREE.LineBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.5 }));
      const stripMat = track(new THREE.MeshBasicMaterial({ color: COLORS.phosphor, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
      const spireMat = track(new THREE.MeshBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      const spire = new THREE.Mesh(spireGeo, spireMat);
      grp.add(body, new THREE.LineSegments(edges, lineMat), new THREE.Mesh(strip, stripMat), spire);
      grp.userData = { lineMat, stripMat, spireMat, glow: 0 };
      scene.add(grp);
      monoliths.push(grp);
    }

    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(MONOLITH_RADIUS - 0.1, MONOLITH_RADIUS + 0.1, 128)),
      track(new THREE.MeshBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.65, side: THREE.DoubleSide })),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(MONOLITH_CENTER.x, GROUND_Y + 0.03, MONOLITH_CENTER.z);
    scene.add(ring);
  }

  // ───────────────────────── Light Tunnel (the timeline) ─────────────────────────
  const tunnel = new THREE.Group();
  scene.add(tunnel);
  {
    const ringCount = 52;
    const hex = [];
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; hex.push(new THREE.Vector3(Math.cos(a) * 5.3, Math.sin(a) * 5.3, 0)); }
    const hg = track(new THREE.BufferGeometry().setFromPoints(hex));
    for (let i = 0; i < ringCount; i++) {
      const z = TUNNEL_START + ((TUNNEL_END - TUNNEL_START) * i) / (ringCount - 1);
      const mat = track(new THREE.LineBasicMaterial({ color: i % 6 === 0 ? COLORS.phosphor : COLORS.emerald, transparent: true, opacity: i % 6 === 0 ? 0.95 : 0.42 }));
      const l = new THREE.Line(hg, mat);
      l.position.set(0, 2, z);
      l.rotation.z = i * 0.06;
      tunnel.add(l);
    }
    const n = mobile ? 240 : 560;
    const pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, r = 3.2 + rand() * 1.9, z = TUNNEL_START - rand() * (TUNNEL_START - TUNNEL_END);
      const x = Math.cos(a) * r, y = 2 + Math.sin(a) * r, len = 0.7 + rand() * 2.6;
      pos.set([x, y, z, x, y, z - len], i * 6);
    }
    const sg = track(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sm = track(new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uFlow: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uFlow; varying float vA;
        void main(){
          vec3 p = position;
          float span = ${(TUNNEL_START - TUNNEL_END).toFixed(1)};
          p.z = ${TUNNEL_START.toFixed(1)} - mod(${TUNNEL_START.toFixed(1)} - p.z + uFlow, span);
          vA = smoothstep(0.0, 6.0, ${TUNNEL_START.toFixed(1)} - p.z) * smoothstep(0.0, 6.0, p.z - ${TUNNEL_END.toFixed(1)});
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: /* glsl */`uniform vec3 uPhosphor; varying float vA; void main(){ gl_FragColor = vec4(uPhosphor*vA*0.95, vA); }`,
    }));
    const streaks = new THREE.LineSegments(sg, sm);
    streaks.frustumCulled = false;
    tunnel.add(streaks);
    tunnel.userData = { streaks };
  }

  // ───────────────────────── Prize Reactor Core ─────────────────────────
  const core = new THREE.Group();
  core.position.copy(CORE_POS);
  scene.add(core);
  {
    const cg = track(new THREE.OctahedronGeometry(3.1, 0));
    cg.scale(1, 1.58, 1);
    const crystal = new THREE.Mesh(cg, track(new THREE.ShaderMaterial({
      uniforms, transparent: true,
      vertexShader: /* glsl */`varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uPhosphor, uCam; uniform float uTime; varying vec3 vN; varying vec3 vW;
        void main(){
          vec3 V = normalize(uCam - vW);
          float fr = pow(1.0 - abs(dot(vN, V)), 1.5);
          float bands = 0.5 + 0.5*sin(vW.y*6.0 - uTime*3.2);
          vec3 col = uEmerald*(0.2 + fr*1.35) + uPhosphor*bands*0.2;
          gl_FragColor = vec4(col, 0.9);
        }`,
    })));
    const wire = new THREE.LineSegments(track(new THREE.EdgesGeometry(cg)), track(new THREE.LineBasicMaterial({ color: COLORS.phosphor })));
    const inner = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.95, 2)), track(new THREE.MeshBasicMaterial({ color: COLORS.phosphor })));
    core.add(crystal, wire, inner);
    const ringMat = track(new THREE.MeshBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }));
    const rings = [6.2, 7.6, 9.2].map((r, i) => {
      const m = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.032, 6, 180)), ringMat);
      m.rotation.set(Math.PI / 2 + (i - 1) * 0.35, 0, i * 0.4);
      core.add(m);
      return m;
    });
    const n = mobile ? 320 : 750;
    const pp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1, th = rand() * Math.PI * 2, r = 8 + rand() * 6.5, s = Math.sqrt(1 - u * u);
      pp.set([r * s * Math.cos(th), r * u * 0.52, r * s * Math.sin(th)], i * 3);
    }
    const hg = track(new THREE.BufferGeometry());
    hg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const halo = new THREE.Points(hg, track(new THREE.PointsMaterial({ color: COLORS.phosphor, size: 0.095, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })));
    core.add(halo);
    core.userData = { crystal, wire, inner, rings, halo };
  }

  // ───────────────────────── Constellation (the people) ─────────────────────────
  const constellation = new THREE.Group();
  constellation.position.copy(CONSTELLATION_POS);
  scene.add(constellation);
  {
    const n = 72;
    const nodes = [];
    for (let i = 0; i < n; i++) nodes.push(new THREE.Vector3((rand() - 0.5) * 46, (rand() - 0.5) * 16, (rand() - 0.5) * 22));
    const segs = [];
    nodes.forEach((a, i) => {
      const near = nodes.map((b, j) => [a.distanceTo(b), j]).filter(([d, j]) => j !== i && d < 9.5).sort((x, y) => x[0] - y[0]).slice(0, 3);
      near.forEach(([, j]) => { if (j > i) segs.push(a, nodes[j]); });
    });
    const lg = track(new THREE.BufferGeometry().setFromPoints(segs));
    constellation.add(new THREE.LineSegments(lg, track(new THREE.LineBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.3 }))));
    const pg = track(new THREE.BufferGeometry().setFromPoints(nodes));
    const sizes = new Float32Array(n).map(() => 2 + rand() * 4.2);
    pg.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    constellation.add(new THREE.Points(pg, track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`attribute float aSize; uniform float uTime; varying float vP;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vP = 0.6+0.4*sin(uTime*2.0+position.x); gl_PointSize = aSize*vP*${dpr.toFixed(2)}*(60.0/-mv.z); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform vec3 uPhosphor; varying float vP; void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard; float a = smoothstep(0.5,0.0,d); gl_FragColor = vec4(uPhosphor*a*vP, a); }`,
    }))));
  }

  // ───────────────────────── Dawn Horizon (Emerald-to-Gold Reboot) ─────────────────────────
  {
    const g = track(new THREE.PlaneGeometry(1400, 520));
    const m = track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, fog: false,
      vertexShader: /* glsl */`varying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xy; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uPhosphor, uEmber; uniform float uDawn, uTime; varying vec2 vW;
        void main(){
          float y = vW.y - ${GROUND_Y.toFixed(1)};
          float band = exp(-abs(y)*0.065) * (0.18 + uDawn*0.42);
          vec2 sc = vec2(0.0, -38.0 + uDawn*54.0);
          float d = length(vW - sc);
          float sun = smoothstep(26.0, 24.0, d) * step(0.0, y);
          float cut = step(0.42, fract(y*0.16 - uTime*0.08));
          sun *= mix(1.0, cut, step(vW.y, sc.y) * 0.9);
          float glow = exp(-max(d - 22.0, 0.0)*0.045) * uDawn * step(0.0, y);
          vec3 dawnTone = mix(vec3(0.85, 0.55, 0.14), vec3(0.2, 0.72, 0.48), 0.22);
          vec3 sunCol = vec3(0.95, 0.74, 0.34);
          vec3 col = dawnTone*band + sunCol*sun*uDawn*0.58 + dawnTone*glow*0.36;
          float a = clamp(band + sun*uDawn*0.75 + glow*0.65, 0.0, 0.85) * step(0.0, y + 1.0);
          gl_FragColor = vec4(col, a);
        }`,
    }));
    const plane = new THREE.Mesh(g, m);
    plane.position.set(0, 0, HORIZON_Z);
    scene.add(plane);
  }

  // ───────────────────────── Drifting Embers (wrap around camera) ─────────────────────────
  {
    const n = mobile ? 360 : 950;
    const pos = new Float32Array(n * 3).map(() => (rand() - 0.5) * 60);
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = track(new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uTime; uniform vec3 uCam; varying float vA;
        void main(){
          vec3 p = position; p.y += uTime*0.95; p.x += sin(uTime*0.3 + position.z)*1.6;
          p = mod(p - uCam + 30.0, 60.0) - 30.0 + uCam;
          vec4 mv = viewMatrix*vec4(p,1.);
          vA = smoothstep(30.0, 4.0, length(p - uCam));
          gl_PointSize = ${(2.3 * dpr).toFixed(2)} * (14.0/-mv.z);
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uEmerald, uEmber; uniform float uCorruption; varying float vA;
        void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard; float a = smoothstep(0.5,0.0,d)*vA*0.82;
          gl_FragColor = vec4(mix(uEmerald, uEmber, uCorruption*0.48)*a, a); }`,
    }));
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    scene.add(pts);
  }

  // ───────────────────────── Post-processing ─────────────────────────
  let composer = null;
  let bloom = null;
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.62, 0.4, 0.3);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // ───────────────────────── Camera Direction ─────────────────────────
  const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();
  const prevPos = new THREE.Vector3(), prevLook = new THREE.Vector3();
  const targetPos = new THREE.Vector3().copy(camera.position), targetLook = new THREE.Vector3(-4.8, 0.1, 0);
  const curLook = targetLook.clone();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const shotOut = { activeTheme: 0 };
  let fov = 55;
  let time = 0;
  const right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  function resolveShot(chapters, index, p) {
    const ch = chapters[index];
    SHOTS[ch.shot](p, tmpPos, tmpLook, shotOut);
    if (index > 0) {
      const blend = Math.min(1, p / 0.35);
      if (blend < 1) {
        SHOTS[chapters[index - 1].shot](1, prevPos, prevLook, {});
        const b = blend * blend * (3 - 2 * blend);
        tmpPos.lerpVectors(prevPos, tmpPos, b);
        tmpLook.lerpVectors(prevLook, tmpLook, b);
      }
    }
  }

  function setSize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) {
      composer.setSize(w, h);
      bloom.resolution.set(w / 2, h / 2);
    }
  }

  return {
    get activeTheme() { return shotOut.activeTheme; },
    setPointer(x, y) { pointer.x = x; pointer.y = y; },
    resize: setSize,
    update(story, dt) {
      time += dt;
      uniforms.uTime.value = time;
      resolveShot(story.chapters, story.index, story.progress);
      targetPos.copy(tmpPos);
      targetLook.copy(tmpLook);

      // Pointer parallax
      const pk = reducedMotion ? 0 : 1;
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3.2);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3.2);
      right.subVectors(targetLook, targetPos).cross(up).normalize();
      targetPos.addScaledVector(right, pointer.sx * 0.95 * pk).addScaledVector(up, -pointer.sy * 0.55 * pk);

      const k = 1 - Math.exp(-dt * (reducedMotion ? 12 : 6.2));
      camera.position.lerp(targetPos, k);
      curLook.lerp(targetLook, k);
      camera.lookAt(curLook);

      const speed = Math.min(Math.abs(story.velocity), 4200);
      const targetFov = (camera.aspect < 0.8 ? 66 : 54) + (reducedMotion ? 0 : speed / 380);
      fov += (targetFov - fov) * Math.min(1, dt * 3.2);
      camera.fov = fov;
      camera.updateProjectionMatrix();

      // Story-wide state: smooth per-chapter palette morphing (NOT green everywhere!)
      const ch = story.chapters[story.index];
      if (ch && ch.accent) targetAccent.set(ch.accent);
      if (ch && ch.accent2) targetAccent2.set(ch.accent2);
      // Dynamic per-theme accent shift inside the Monoliths chapter
      const THEME_COLORS = ['#10e08a', '#22c55e', '#e63946', '#f4c430', '#38bdf8', '#f59e0b'];
      if (ch.shot === 'monoliths') {
        targetAccent.set(THEME_COLORS[shotOut.activeTheme] || '#f4c430');
      }
      // Climax chapter shifts from Electric Blue -> Crimson -> Supernova Gold
      if (ch.shot === 'climax') {
        if (story.progress < 0.35) { targetAccent.set('#38bdf8'); targetAccent2.set('#e63946'); }
        else if (story.progress < 0.65) { targetAccent.set('#e63946'); targetAccent2.set('#f4c430'); }
        else { targetAccent.set('#fde047'); targetAccent2.set('#f97316'); }
      }
      const colorK = Math.min(1, dt * 3.2);
      uniforms.uEmerald.value.lerp(targetAccent, colorK);
      uniforms.uEmber.value.lerp(targetAccent2, colorK);
      uniforms.uPhosphor.value.lerp(basePhosphor.clone().lerp(targetAccent, 0.65), colorK);
      // Subtle atmospheric fog tint so each chapter genuinely has its own color atmosphere
      scene.fog.color.setRGB(
        0.025 + uniforms.uEmerald.value.r * 0.04,
        0.025 + uniforms.uEmerald.value.g * 0.04,
        0.03 + uniforms.uEmerald.value.b * 0.045,
      );

      // Gothic Doomsday Castle + Live Storm Lightning (peaks in Hero, dissolves into Descent)
      const castleTarget = ch.shot === 'orbit' ? Math.max(0.2, 1 - story.progress * 0.55) : ch.shot === 'descent' ? Math.max(0, 1 - story.progress * 2.4) : 0;
      castleHeroMat.uniforms.uOpacity.value += (castleTarget - castleHeroMat.uniforms.uOpacity.value) * Math.min(1, dt * 4);
      castleGroup.visible = castleHeroMat.uniforms.uOpacity.value > 0.01;
      if (castleGroup.visible) {
        // periodic realistic storm flash pulse
        const s1 = Math.pow(Math.max(0, Math.sin(time * 0.95) * Math.sin(time * 3.7)), 14);
        const s2 = Math.pow(Math.max(0, Math.sin(time * 0.62 + 2.1) * Math.sin(time * 5.3)), 18);
        const flash = reducedMotion ? 0 : Math.min(1, (s1 + s2) * 1.6);
        castleHeroMat.uniforms.uFlash.value = flash;
        bolts.forEach((b, i) => {
          const bf = reducedMotion ? 0 : Math.pow(Math.max(0, Math.sin(time * (0.8 + i * 0.25) + b.phase) * Math.sin(time * (4.3 + i))), 18);
          b.mat.opacity = Math.min(0.95, bf * 2.2 * castleHeroMat.uniforms.uOpacity.value);
        });
      }

      const g = story.global;
      uniforms.uCorruption.value = 1 - Math.min(1, Math.max(0, (g - 0.08) / 0.82));
      const shot = ch.shot;
      const cityTarget = shot === 'orbit' ? 0 : shot === 'descent' ? Math.max(0, (story.progress - 0.15) / 0.85) : 1;
      uniforms.uCity.value += (cityTarget - uniforms.uCity.value) * Math.min(1, dt * 3);
      cityMesh.visible = uniforms.uCity.value > 0.01;
      plasmaPillars.visible = cityMesh.visible;
      uniforms.uDawn.value = shot === 'dawn' ? story.progress : shot === 'climax' ? Math.max(0, (story.progress - 0.58) / 0.42) * 0.85 : shot === 'horizon' ? story.progress * 0.2 : 0;

      // Holographic Cyber-Warden visibility & animation (peaks in descent/Initiation)
      const wardenTarget = shot === 'descent' ? 0.95 : shot === 'orbit' ? story.progress * 0.35 : shot === 'pole' ? Math.max(0, 1 - story.progress * 2.2) : 0;
      const wu = wardenGroup.userData;
      wu.mat.uniforms.uOpacity.value += (wardenTarget - wu.mat.uniforms.uOpacity.value) * Math.min(1, dt * 4);
      wardenGroup.visible = wu.mat.uniforms.uOpacity.value > 0.01;
      if (wardenGroup.visible) {
        wardenGroup.lookAt(camera.position.x, WARDEN_POS.y, camera.position.z);
        wu.plane.position.y = 0.4 + Math.sin(time * 1.4) * 0.22;
        wu.wRing1.rotation.z = time * 0.35;
        wu.wRing2.rotation.z = -time * 0.25;
        wu.hexGroup.rotation.z = -time * 0.18;
      }

      // Doomsday Citadel backdrop visibility (peaks in pole, monoliths, skyline)
      const citadelTarget = (shot === 'pole' || shot === 'skyline') ? 1.0 : shot === 'descent' ? story.progress * 0.7 : shot === 'monoliths' ? 0.45 : 0;
      citadelMesh.material.uniforms.uOpacity.value += (citadelTarget - citadelMesh.material.uniforms.uOpacity.value) * Math.min(1, dt * 3);
      citadelMesh.visible = citadelMesh.material.uniforms.uOpacity.value > 0.01;

      // Planet & orbital rings
      stars.position.copy(camera.position);
      planet.rotation.y = time * 0.032 + g * 2.2;
      planet.userData.belt.rotation.y = time * 0.05;
      planet.userData.orbitRing1.rotation.z = time * 0.08;
      planet.userData.orbitRing2.rotation.z = -time * 0.06;

      // SENTINEL AI Sovereign
      const s = sentinel.userData;
      s.holoBust.lookAt(camera.position);
      s.shell.rotation.y = time * 0.16;
      s.shell.rotation.x = time * 0.07;
      s.rings.forEach((r, i) => { r.rotation.z = time * (0.28 + i * 0.12) * (i % 2 ? -1 : 1); });
      s.beam.rotation.z = Math.sin(time * 0.4) * 0.25;

      // Six Theme Monoliths
      const active = shot === 'monoliths' ? shotOut.activeTheme : -1;
      monoliths.forEach((m, i) => {
        const target = i === active ? 1 : 0;
        m.userData.glow += (target - m.userData.glow) * Math.min(1, dt * 4);
        m.userData.lineMat.opacity = 0.35 + m.userData.glow * 0.65;
        m.userData.stripMat.opacity = 0.25 + m.userData.glow * 0.75;
        m.userData.spireMat.opacity = m.userData.glow * 0.32;
        m.position.y = GROUND_Y + m.userData.glow * 0.9 + Math.sin(time + i) * 0.08;
      });

      // Warp Light Tunnel
      tunnel.children.forEach((c, i) => { if (c.isLine) c.rotation.z = i * 0.06 + time * 0.12 * (i % 2 ? 1 : -1); });
      tunnel.userData.streaks.material.uniforms.uFlow.value = time * 6.5 + (shot === 'tunnel' ? story.progress * 230 : 0);

      // Prize Reactor Core
      const cd = core.userData;
      const coreEnergy = shot === 'core' ? story.progress : shot === 'coreOrbit' ? 1 : 0.2;
      core.rotation.y = time * (0.22 + coreEnergy * 0.55);
      cd.inner.scale.setScalar(0.85 + coreEnergy * 0.6 + Math.sin(time * 4) * 0.06);
      cd.rings.forEach((r, i) => { r.rotation.z += dt * (0.32 + i * 0.2) * (i % 2 ? -1 : 1); });
      cd.halo.rotation.y = -time * 0.06;

      constellation.rotation.y = Math.sin(time * 0.1) * 0.12;

      if (composer) composer.render(dt);
      else renderer.render(scene, camera);
    },
    dispose() {
      disposables.forEach((d) => d.dispose && d.dispose());
      composer && composer.dispose();
      renderer.dispose();
    },
  };
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}
