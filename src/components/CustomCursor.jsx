import { useEffect, useRef, useState } from 'react';
import { CHAPTERS } from '../story.js';
import { useStory } from './Chrome.jsx';
import { reducedMotion } from '../engine.js';

/**
 * Custom interactive cursor inspired by NGbu54GZmZw:
 * - Luminous circular reticle that morphs with contextual action labels on hover
 * - Smooth curved dotted comet trail rendered on a lightweight full-viewport canvas
 * - Magnetic pull on .btn elements
 * Automatically disabled on coarse-pointer (touch) devices and reduced-motion.
 */
export default function CustomCursor() {
  const { index } = useStory();
  const accent = CHAPTERS[index]?.accent || '#72e8a8';
  const accentRef = useRef(accent);
  accentRef.current = accent;

  const canvasRef = useRef(null);
  const reticleRef = useRef(null);
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(false);
  const [enabled] = useState(() => (
    !reducedMotion
    && typeof window !== 'undefined'
    && window.matchMedia('(pointer: fine) and (hover: hover)').matches
  ));

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    document.documentElement.classList.add('has-custom-cursor');

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const reticle = reticleRef.current;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const target = { x: w * 0.5, y: h * 0.5 };
    const pos = { x: w * 0.5, y: h * 0.5 };
    const trail = [];
    let visible = false;
    let magTarget = null;

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) {
        pos.x = target.x;
        pos.y = target.y;
        visible = true;
      }

      // Dotted comet trail points
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > 9) {
        trail.push({ x: e.clientX, y: e.clientY, life: 1.0, r: 2.3 });
        if (trail.length > 26) trail.shift();
      }

      // Contextual cursor state + magnetic button pull
      const interactive = e.target.closest('a, button, summary, [data-cursor]');
      if (interactive) {
        setActive(true);
        const custom = interactive.getAttribute('data-cursor');
        if (custom) setLabel(custom);
        else if (interactive.classList.contains('btn--primary')) setLabel('GO');
        else if (interactive.tagName === 'SUMMARY') setLabel('READ');
        else setLabel('CLICK');

        if (interactive.classList.contains('btn')) {
          if (magTarget && magTarget !== interactive) {
            magTarget.style.removeProperty('--mx');
            magTarget.style.removeProperty('--my');
          }
          magTarget = interactive;
          const r = interactive.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
          interactive.style.setProperty('--mx', `${dx.toFixed(1)}px`);
          interactive.style.setProperty('--my', `${dy.toFixed(1)}px`);
        }
      } else {
        setActive(false);
        setLabel('');
        if (magTarget) {
          magTarget.style.removeProperty('--mx');
          magTarget.style.removeProperty('--my');
          magTarget = null;
        }
      }
    };

    const onLeave = () => {
      visible = false;
      setActive(false);
      setLabel('');
      if (magTarget) {
        magTarget.style.removeProperty('--mx');
        magTarget.style.removeProperty('--my');
        magTarget = null;
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      pos.x += (target.x - pos.x) * 0.22;
      pos.y += (target.y - pos.y) * 0.22;

      if (reticle) {
        reticle.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        reticle.style.opacity = visible ? '1' : '0';
      }

      ctx.clearRect(0, 0, w, h);
      const col = accentRef.current;
      for (let i = trail.length - 1; i >= 0; i--) {
        const pt = trail[i];
        pt.life -= 0.045;
        if (pt.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = pt.life * 0.62;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <canvas ref={canvasRef} className="cursor-trail" aria-hidden="true" />
      <div
        ref={reticleRef}
        className={`cursor-reticle${active ? ' is-active' : ''}`}
        aria-hidden="true"
      >
        {label && <span>{label}</span>}
      </div>
    </>
  );
}
