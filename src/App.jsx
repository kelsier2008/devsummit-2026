import { useEffect, useMemo, useRef, useState } from 'react';
import { Intro, Nav, StoryRail, Subtitles } from './components/Chrome.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import { Hero, Marquee, About, Countdown, Themes, Merch, Timeline, Prizes, Sponsors, People, Faq, FinalBattle, Footer } from './components/Sections.jsx';
import { startEngine, reducedMotion } from './engine.js';
import { createAudio } from './audio.js';

const isMobile = () => window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;

export default function App() {
  const canvasRef = useRef(null);
  const audio = useMemo(() => createAudio(), []);
  const [entered, setEntered] = useState(() => {
    try { return sessionStorage.getItem('devsummit-entered') === '1'; } catch { return false; }
  });
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    let world = null;
    let stop = () => {};
    let cancelled = false;
    const canvas = canvasRef.current;

    (async () => {
      const { createWorld, webglAvailable } = await import('./scene/world.js');
      if (cancelled) return;
      if (webglAvailable()) {
        try {
          world = createWorld(canvas, { mobile: isMobile(), reducedMotion });
        } catch (err) {
          console.warn('3D scene disabled:', err);
          world = null;
        }
      }
      if (!world) setWebgl(false);
      const resize = () => world && world.resize(window.innerWidth, window.innerHeight);
      resize();
      window.addEventListener('resize', resize);
      const onPointer = (e) => world && world.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      window.addEventListener('pointermove', onPointer, { passive: true });
      const stopEngine = startEngine({ world, audio });
      document.documentElement.classList.add('is-ready');
      stop = () => {
        stopEngine();
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onPointer);
        world && world.dispose();
      };
    })();
    return () => { cancelled = true; stop(); };
  }, [audio]);

  const onEnter = () => {
    setEntered(true);
    try { sessionStorage.setItem('devsummit-entered', '1'); } catch { /* storage unavailable */ }
  };

  return (
    <>
      <canvas ref={canvasRef} className={`stage${webgl ? '' : ' is-hidden'}`} aria-hidden="true" />
      <div className="atmos" aria-hidden="true" />
      <CustomCursor />
      {!entered && <Intro audio={audio} onEnter={onEnter} />}
      <a className="skip" href="#about">Skip to event details</a>
      <Nav audio={audio} />
      <StoryRail audio={audio} />
      <main>
        <Hero />
        <Marquee />
        <About />
        <Countdown />
        <Themes />
        <Merch />
        <Timeline />
        <Prizes />
        <Sponsors />
        <People />
        <Faq />
        <FinalBattle />
      </main>
      <Footer />
      <Subtitles />
    </>
  );
}
