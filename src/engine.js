import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTERS } from './story.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * One requestAnimationFrame loop for the whole site.
 * Reads scroll position → derives story state → drives the 3D world,
 * GSAP ScrollTrigger choreography, CSS custom properties, HUD store, and sound.
 */

const listeners = new Set();
let snapshot = { index: 0, activeTheme: 0, global: 0 };
// Zero-re-render live scroll state read directly by rAF loops (canvas, orbital wheel, HUD bars)
const liveStory = { index: 0, progress: 0, global: 0, activeTheme: 0 };
export const getLiveStory = () => liveStory;

export const storyStore = {
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get() { return snapshot; },
};

function publish(next) {
  if (
    next.index === snapshot.index
    && next.activeTheme === snapshot.activeTheme
    && Math.abs(next.global - snapshot.global) < 0.008
  ) return;
  snapshot = next;
  listeners.forEach((fn) => fn());
}

let lenis = null;

export const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function scrollToTarget(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.5 });
  else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

export function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.15 });
  else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}

export function lockScroll(locked) {
  if (lenis) (locked ? lenis.stop() : lenis.start());
  document.documentElement.classList.toggle('is-locked', locked);
}

/**
 * Sets up GSAP ScrollTrigger choreography for section reveals, staggered grids,
 * and telemetry elements without interfering with the continuous 3D camera.
 */
function setupScrollChoreography() {
  if (reducedMotion) return () => {};

  const ctx = gsap.context(() => {
    // Choreographed chapter panel & heading reveals
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      gsap.fromTo(
        el,
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        },
      );
    });

    // Staggered cards / grid items
    gsap.utils.toArray('[data-stagger]').forEach((group) => {
      const items = group.querySelectorAll('[data-stagger-item]');
      if (!items.length) return;
      gsap.fromTo(
        items,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: group,
            start: 'top 84%',
            once: true,
          },
        },
      );
    });
  });

  ScrollTrigger.refresh();
  return () => ctx.revert();
}

export function startEngine({ world, audio }) {
  if (!reducedMotion) {
    lenis = new Lenis({ autoRaf: false, smoothWheel: true, lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.2 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    if (document.documentElement.classList.contains('is-locked')) lenis.stop();
  }

  const cleanupGsap = setupScrollChoreography();
  const sections = CHAPTERS.map((c) => document.getElementById(c.id));
  const root = document.documentElement;
  let lastY = window.scrollY;
  let velocity = 0;
  let last = performance.now();
  let raf = 0;
  let running = true;
  const story = { chapters: CHAPTERS, index: 0, progress: 0, global: 0, velocity: 0 };

  function measure() {
    const vh = window.innerHeight;
    const center = vh * 0.5;
    let idx = 0, p = 0;
    for (let i = 0; i < sections.length; i++) {
      const el = sections[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) {
        const enter = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.75)));
        el.style.setProperty('--enter', enter.toFixed(3));
        el.style.setProperty('--p', Math.min(1, Math.max(0, (center - r.top) / Math.max(1, r.height))).toFixed(4));
      }
      if (r.top <= center) { idx = i; p = Math.min(1, Math.max(0, (center - r.top) / Math.max(1, r.height))); }
    }
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    story.index = idx;
    story.progress = p;
    story.global = Math.min(1, window.scrollY / max);
    root.style.setProperty('--story', story.global.toFixed(4));
    const ch = CHAPTERS[idx];
    if (ch) {
      root.style.setProperty('--accent', ch.accent);
      root.style.setProperty('--accent-2', ch.accent2);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (lenis) lenis.raf(now);
    const y = window.scrollY;
    const inst = (y - lastY) / Math.max(dt, 0.001);
    lastY = y;
    velocity += (inst - velocity) * Math.min(1, dt * 6);
    story.velocity = velocity;
    measure();
    if (world) world.update(story, dt);
    if (audio) audio.update(story);
    const activeTheme = world ? world.activeTheme : themeFromProgress(story);
    liveStory.index = story.index;
    liveStory.progress = story.progress;
    liveStory.global = story.global;
    liveStory.activeTheme = activeTheme;
    publish({ index: story.index, activeTheme, global: story.global });
  }

  function themeFromProgress(s) {
    if (CHAPTERS[s.index].shot !== 'monoliths') return snapshot.activeTheme;
    return Math.min(5, Math.round(Math.max(0, s.progress * 6 - 0.5)));
  }

  const onVis = () => {
    if (document.hidden && running) { cancelAnimationFrame(raf); running = false; }
    else if (!document.hidden && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    cleanupGsap();
    lenis && lenis.destroy();
    lenis = null;
  };
}
