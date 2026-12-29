// Camera shots, one per chapter. Each takes the chapter's local scroll
// progress p (0 → 1) and writes a camera position and look-at target.
// World layout (units): planet at origin, Warden hologram at z -16,
// data city + plasma pillars from z -18 to -318, SENTINEL AI Sovereign at z -62,
// monolith ring at z -80, light tunnel z -124 → -232, prize core z -255,
// constellation at z -312, dawn horizon at z -470.
import { MONOLITH_CENTER, MONOLITH_RADIUS, CORE_POS, WARDEN_POS, SENTINEL_POS } from './layout.js';

const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export const SHOTS = {
  // Hero: centered dramatic approach toward the Gothic Doomsday Castle under storm lightning.
  orbit(p, pos, look) {
    const t = ease(p);
    pos.set(lerp(0, 0.8, t), lerp(1.6, 2.5, t), lerp(20.5, 11.5, t));
    look.set(0, lerp(1.4, 2.0, t), -14);
  },
  // Dive past the storm castle toward the towering holographic Warden & ruined city edge.
  descent(p, pos, look) {
    const t = ease(p);
    pos.set(lerp(-0.6, 4.2, t), lerp(2.6, 4.8, t), lerp(10.5, -2.5, t));
    look.set(lerp(-2.0, -2.6, t), lerp(1.5, 2.5, t), lerp(-10, WARDEN_POS.z, t));
  },
  // Sweep over the ruined megacity straight toward the hovering SENTINEL AI Sovereign.
  pole(p, pos, look) {
    const t = ease(p);
    pos.set(lerp(2.2, 0, t), lerp(8.5, 11.2, t), lerp(-16, -34, t));
    look.set(0, lerp(11.5, SENTINEL_POS.y - 0.8, t), SENTINEL_POS.z);
  },
  // Stand inside the monolith ring and turn smoothly to face each of the six themes.
  monoliths(p, pos, look, out) {
    const f = Math.min(p * 6, 5.999);
    const i = Math.floor(f);
    const turn = Math.min(5, i + ease(Math.min(1, Math.max(0, (f - i - 0.42) / 0.58))));
    const a = (turn * Math.PI) / 3;
    out.activeTheme = Math.round(turn);
    const dx = Math.sin(a);
    const dz = -Math.cos(a);
    pos.set(MONOLITH_CENTER.x - dx * 3.8, 1.5, MONOLITH_CENTER.z - dz * 3.8);
    look.set(MONOLITH_CENTER.x + dx * MONOLITH_RADIUS, 3.8, MONOLITH_CENTER.z + dz * MONOLITH_RADIUS);
  },
  // Rise above the shattered skyline with emerald plasma pillars glowing in the haze.
  skyline(p, pos, look) {
    const t = ease(p);
    pos.set(lerp(-14.5, -7.5, t), lerp(7.5, 10.5, t), lerp(-92, -108, t));
    look.set(lerp(2.5, 0, t), lerp(2.0, 1.4, t), lerp(-114, -128, t));
  },
  // Warp through the volumetric light tunnel — one ring per scheduled hour.
  tunnel(p, pos, look) {
    const z = lerp(-116, -224, p);
    pos.set(Math.sin(p * 8.5) * 0.55, 2 + Math.cos(p * 6.5) * 0.35, z);
    look.set(0, 2, z - 15);
  },
  // Exit the tunnel and approach the rotating emerald Prize Reactor Core.
  core(p, pos, look) {
    const t = ease(p);
    pos.set(0, lerp(2.2, 3.2, t), lerp(-228, -239.5, t));
    look.set(CORE_POS.x, CORE_POS.y, CORE_POS.z);
  },
  // Orbit the glowing reactor core for the Benefactors / Sponsors chapter.
  coreOrbit(p, pos, look) {
    const a = ease(p) * Math.PI * 0.6;
    const r = lerp(16, 13.8, p);
    pos.set(Math.sin(a) * r, 3.2 + p * 3.2, CORE_POS.z + Math.cos(a) * r);
    look.set(CORE_POS.x, CORE_POS.y + p * 1.1, CORE_POS.z);
  },
  // Ascend into the illuminated constellation for the Organizers, Mentors, Judges & Crew.
  constellation(p, pos, look) {
    const t = ease(p);
    pos.set(lerp(11, -3.5, t), lerp(9.5, 18.5, t), lerp(-264, -288, t));
    look.set(lerp(0, 0, t), lerp(14.5, 19.2, t), lerp(-292, -318, t));
  },
  // Glide toward the dark horizon as the atmosphere clears for FAQ.
  horizon(p, pos, look) {
    const t = ease(p);
    pos.set(0, lerp(10.5, 5.8, t), lerp(-300, -330, t));
    look.set(0, lerp(10, 4.5, t), -460);
  },
  // Climax: dramatic battlefield push-in, banking orbit, and supernova shockwave camera shake.
  climax(p, pos, look) {
    const t = ease(p);
    const shake = p > 0.35 && p < 0.78 ? Math.sin(p * 110) * 0.45 * (1 - Math.abs(p - 0.62) * 3) : 0;
    const bank = Math.sin(t * Math.PI) * 6.5;
    pos.set(bank + shake, lerp(5.8, 3.2, t) + shake * 0.5, lerp(-330, -365, t));
    look.set(0, lerp(4.5, 6.0, t), -460);
  },
  // Dawn: the warm gold & emerald new sun rises over the rebooted world.
  dawn(p, pos, look) {
    const t = ease(p);
    pos.set(0, lerp(3.4, 3.0, t), lerp(-365, -385, t));
    look.set(0, lerp(5.2, 9.5, t), -470);
  },
};
