import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { useStory } from './Chrome.jsx';
import { scrollToTarget, scrollToY, reducedMotion, getLiveStory } from '../engine.js';
import {
  EVENT, ABOUT, THEMES, MERCH, TIMELINE, PRIZES, SPONSORS, PROGRAM_CHAIR, CONVENERS,
  MENTORS, JUDGES, CREW, FAQ, CONTACTS, QUICK_LINKS, SOCIALS,
  REGISTER_URL, MAP_URL, SPONSOR_FORM_URL, MERCH_FORM_URL,
} from '../data.js';

const Ext = (props) => <a target="_blank" rel="noopener noreferrer" {...props} />;

function ChapterTag({ num, label }) {
  return (
    <p className="chapter-tag">
      <span className="chapter-tag__num">{num}</span>
      <span className="chapter-tag__sep" aria-hidden="true">//</span>
      <span>{label}</span>
    </p>
  );
}

/* ───────────────────────── 01 · Hero (Centered Doomsday Castle) ───────────────────────── */
export function Hero() {
  return (
    <section id="top" className="chapter hero" aria-labelledby="hero-title">
      <div className="container hero__inner hero__inner--center">
        <ChapterTag num="01" label="1–2 MAY 2026 · JAGANNATH UNIVERSITY, JAIPUR" />
        <h1 id="hero-title" className="wordmark wordmark--center">
          <span className="wordmark__name" data-text="DevSummit">DevSummit</span>
          <span className="wordmark__year">2026</span>
        </h1>
        <p className="hero__tagline">{EVENT.tagline}</p>

        <dl className="hero__facts hero__facts--center">
          <div className="hero__fact">
            <dt><Icon name="calendar" size={14} /> Date</dt>
            <dd>{EVENT.date}</dd>
          </div>
          <div className="hero__fact">
            <dt><Icon name="pin" size={14} /> Venue</dt>
            <dd><Ext href={MAP_URL}>{EVENT.venue}</Ext></dd>
          </div>
          <div className="hero__fact">
            <dt><span className="status__dot" aria-hidden="true" /> Status</dt>
            <dd className="hero__status-val">{EVENT.registrationStatus} · {EVENT.registrationDate}</dd>
          </div>
        </dl>

        <div className="hero__cta hero__cta--center">
          <Ext className="btn btn--primary btn--lg btn--pill" href={REGISTER_URL}>Register now</Ext>
          <button
            type="button"
            className="btn btn--ghost btn--lg btn--pill"
            onClick={() => scrollToTarget('#about')}
          >
            Enter the storm
          </button>
        </div>
      </div>
      <p className="scroll-cue scroll-cue--center" aria-hidden="true"><span />Scroll to enter</p>
    </section>
  );
}

/* ───────────────────────── Kinetic Marquee (Short #1 inspired) ───────────────────────── */
export function Marquee() {
  const items = ['DEVSUMMIT 2026', 'HACK BEFORE DOOMSDAY', '24 HOURS', 'JAIPUR', '6 FAILING FRONTS', '₹11,00,000 POOL'];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {[0, 1].map((dup) => (
          <div key={dup} className="marquee__group">
            {items.map((text, idx) => (
              <span key={`${dup}-${text}`} className={idx % 2 === 1 ? 'is-outline' : ''}>
                {text} <i>◆</i>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── 02 · About (The Initiation) ───────────────────────── */
export function About() {
  return (
    <section id="about" className="chapter about" aria-labelledby="about-title">
      <div className="container about__layout">
        <div className="about__spacer" aria-hidden="true" />
        <div className="panel about__panel" data-reveal>
          <ChapterTag num="02" label="THE INITIATION" />
          <h2 id="about-title" className="headline">The last 24 hours</h2>
          {ABOUT.paragraphs.map((p) => <p key={p.slice(0, 20)} className="lede">{p}</p>)}
          <ul className="stats" data-stagger>
            {ABOUT.stats.map((s) => (
              <li key={s.label} data-stagger-item>
                <span className="stats__icon"><Icon name={s.icon} size={20} /></span>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 03 · Countdown (SENTINEL Awakening) ───────────────────────── */
function diff(target) {
  const d = Math.max(0, target - Date.now());
  return {
    days: Math.floor(d / 864e5),
    hours: Math.floor((d % 864e5) / 36e5),
    mins: Math.floor((d % 36e5) / 6e4),
    secs: Math.floor((d % 6e4) / 1e3),
    done: d === 0,
  };
}

export function Countdown() {
  const target = new Date(EVENT.startsAt).getTime();
  const [t, setT] = useState(() => diff(target));
  useEffect(() => {
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [target]);
  const pad = (n) => String(n).padStart(2, '0');
  const units = [['Days', t.days], ['Hours', t.hours], ['Minutes', t.mins], ['Seconds', t.secs]];
  return (
    <section id="countdown" className="chapter countdown" aria-labelledby="countdown-title">
      <div className="container countdown__inner" data-reveal>
        <ChapterTag num="03" label="SENTINEL CHRONOMETER" />
        <h2 id="countdown-title" className="headline headline--center">The countdown begins</h2>
        <div className="clock" role="timer" aria-live="off">
          {units.map(([label, v], i) => (
            <div key={label} className="clock__unit">
              <div className="clock__cell">
                <span className="clock__num">{pad(v)}</span>
              </div>
              <span className="clock__label">{label}</span>
              {i < 3 && <span className="clock__sep" aria-hidden="true">:</span>}
            </div>
          ))}
        </div>
        <p className="countdown__note">
          {t.done ? 'The clock reached zero when DevSummit 2026 opened on 1 May 2026.' : 'Until DevSummit 2026 opens its doors on 1 May.'}
        </p>
      </div>
    </section>
  );
}

/* ───────────────────────── 04 · Themes (Circular 6-Theme Orbital Scroll Composition) ───────────────────────── */
export function Themes() {
  const { activeTheme: active } = useStory();
  const ref = useRef(null);
  const wheelRef = useRef(null);
  const ringsRef = useRef(null);
  const jump = (i) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const p = (i + 0.35) / THEMES.length;
    scrollToY(top + p * el.offsetHeight - window.innerHeight * 0.45);
  };

  // Drive orbital rotation & formation directly via CSS vars in rAF (zero React re-renders!)
  useEffect(() => {
    if (reducedMotion) return undefined;
    let raf = 0;
    let smoothP = 0;
    let last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = getLiveStory();
      const targetP = s.index < 3 ? 0 : s.index > 3 ? 1 : s.progress;
      smoothP += (targetP - smoothP) * (1 - Math.exp(-dt * 9));
      const form = Math.min(1, smoothP / 0.14);
      const rot = -(smoothP * 300);
      if (wheelRef.current) {
        wheelRef.current.style.setProperty('--wheel-rot', `${rot.toFixed(2)}deg`);
        wheelRef.current.style.setProperty('--neg-rot', `${(-rot).toFixed(2)}deg`);
        wheelRef.current.style.setProperty('--radius-scale', (0.36 + form * 0.64).toFixed(3));
      }
      if (ringsRef.current) {
        ringsRef.current.style.opacity = (0.35 + form * 0.65).toFixed(3);
        ringsRef.current.style.transform = `scale(${(0.76 + form * 0.24).toFixed(3)})`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const theme = THEMES[active] || THEMES[0];

  return (
    <section
      id="themes"
      ref={ref}
      className="chapter themes"
      aria-labelledby="themes-title"
      style={{ '--theme-accent': theme.accent }}
    >
      <div className="container themes__sticky">
        <div className="themes__header">
          <ChapterTag num="04" label="SIX FAILING FRONTS · ORBITAL WHEEL" />
          <h2 id="themes-title" className="headline headline--center">Six realms, one convergence</h2>
        </div>

        <div className="themes__layout">
          {/* Circular 6-Theme Orbital Composition (all 6 themes visible together) */}
          <div className="orbit-stage" aria-label="Interactive six-theme orbital wheel">
            <div className="orbit-rings" ref={ringsRef} aria-hidden="true">
              <span className="orbit-ring orbit-ring--outer" />
              <span className="orbit-ring orbit-ring--inner" />
            </div>

            {/* Central Core: all 6 guardians preloaded & crossfaded smoothly (zero flicker / alt-text flash) */}
            <div className="orbit-core">
              <div className="orbit-core__aura" aria-hidden="true" />
              {THEMES.map((t, i) => (
                <img
                  key={t.art}
                  src={t.art}
                  alt={i === active ? `${t.guardian} — ${t.title}` : ''}
                  aria-hidden={i !== active}
                  className={`orbit-core__img${i === active ? ' is-active' : ''}`}
                  decoding="async"
                />
              ))}
              <span className="orbit-core__num">0{active + 1} / 06</span>
            </div>

            {/* 6 Evenly Spaced Orbital Nodes (60° apart) */}
            <div className="orbit-wheel" ref={wheelRef}>
              {THEMES.map((t, i) => {
                const angle = i * 60 - 90;
                return (
                  <div
                    key={t.title}
                    className={`orbit-slot${i === active ? ' is-active' : ''}`}
                    style={{ '--angle': `${angle}deg`, '--node-accent': t.accent }}
                  >
                    <button
                      type="button"
                      className="orbit-node"
                      aria-current={i === active ? 'true' : undefined}
                      onClick={() => jump(i)}
                      data-cursor="FOCUS"
                    >
                      <span className="orbit-node__avatar">
                        <img src={t.art} alt="" aria-hidden="true" decoding="async" />
                      </span>
                      <span className="orbit-node__meta">
                        <span className="orbit-node__idx">0{i + 1}</span>
                        <span className="orbit-node__title">{t.shortTitle || t.title}</span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Focused Theme Dossier Card (no unmount key — smooth transitions) */}
          <article className="panel themes__dossier" aria-live="polite">
            <div className="themes__info-top">
              <p className="themes__guardian">{theme.guardian} <span>· {theme.archetype}</span></p>
              <span className="themes__icon"><Icon name={theme.icon} size={28} stroke={1.35} /></span>
            </div>
            <h3>{theme.title}</h3>
            <p className="themes__desc">{theme.desc}</p>
            <div className="themes__pills" role="tablist" aria-label="Jump to theme">
              {THEMES.map((t, i) => (
                <button
                  key={t.title}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  className={i === active ? 'is-active' : ''}
                  style={{ '--pill-accent': t.accent }}
                  onClick={() => jump(i)}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 05 · Merch (High-Contrast Armory Showcase) ───────────────────────── */
const MERCH_LABELS = ['Front View', 'Back View', 'Full Set'];

export function Merch() {
  const [i, setI] = useState(0);
  const card = useRef(null);
  useEffect(() => {
    if (reducedMotion) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % MERCH.images.length), 4200);
    return () => clearInterval(id);
  }, []);
  const tilt = (e) => {
    if (reducedMotion || !card.current) return;
    const r = card.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.current.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
    card.current.style.setProperty('--ry', `${(x * 11).toFixed(2)}deg`);
  };
  const reset = () => {
    card.current?.style.setProperty('--rx', '0deg');
    card.current?.style.setProperty('--ry', '0deg');
  };
  return (
    <section id="merch" className="chapter merch" aria-labelledby="merch-title">
      <div className="container" data-reveal>
        <div className="panel merch__shell">
          <div className="merch__grid">
            <div className="merch__info">
              <ChapterTag num="05" label="THE ARMORY · OFFICIAL GEAR" />
              <h2 id="merch-title" className="headline">Our merch</h2>
              <p className="lede">{MERCH.intro}</p>

              <ul className="merch__specs">
                <li><strong>Edition</strong><span>Limited DevSummit 2026 Drop</span></li>
                <li><strong>Fabric</strong><span>Heavyweight Premium Cotton</span></li>
                <li><strong>Finish</strong><span>Front &amp; Back Doomsday Graphic</span></li>
              </ul>

              <div className="merch__tabs" role="tablist" aria-label="Merch views">
                {MERCH.images.map((img, n) => (
                  <button
                    key={img.src}
                    type="button"
                    role="tab"
                    aria-selected={n === i}
                    className={`merch__tab${n === i ? ' is-active' : ''}`}
                    onClick={() => setI(n)}
                  >
                    <img src={img.src} alt="" aria-hidden="true" loading="lazy" />
                    <span>{MERCH_LABELS[n] || `View ${n + 1}`}</span>
                  </button>
                ))}
              </div>

              <div className="merch__cta">
                <Ext className="btn btn--primary btn--pill" href={MERCH_FORM_URL}>How’s the merch?</Ext>
              </div>
            </div>

            <div className="merch__stage" onPointerMove={tilt} onPointerLeave={reset} data-cursor="LOOK">
              <div className="merch__card" ref={card}>
                <span className="merch__meta" aria-hidden="true">UNIT // DS-26 · {MERCH_LABELS[i]?.toUpperCase()}</span>
                <div className="merch__spotlight" aria-hidden="true" />
                {MERCH.images.map((img, n) => (
                  <img
                    key={img.src}
                    src={img.src}
                    alt={n === i ? img.alt : ''}
                    aria-hidden={n !== i}
                    className={n === i ? 'is-active' : ''}
                    loading="lazy"
                  />
                ))}
                <span className="merch__scan" key={i} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 06 · Timeline (Warp Light Tunnel) ───────────────────────── */
export function Timeline() {
  return (
    <section id="timeline" className="chapter timeline" aria-labelledby="timeline-title">
      <div className="container">
        <div className="timeline__col" data-reveal>
          <ChapterTag num="06" label="MISSION LOG" />
          <h2 id="timeline-title" className="headline">Timeline</h2>
          <p className="muted">From the first registration to the final pitch.</p>
          <div className="timeline__spine" aria-hidden="true"><span /></div>
          {TIMELINE.map((g) => (
            <div key={g.day} className="tl-group">
              <h3 className="tl-group__head">
                <span>{g.day}</span>
                <small>{g.date}</small>
              </h3>
              <ol className="tl-list" data-stagger>
                {g.events.map((e) => (
                  <li key={g.day + e.title} className="tl-item" data-stagger-item>
                    {e.time && <time className="tl-item__time">{e.time}</time>}
                    <div className="tl-item__body">
                      <p className="tl-item__title">{e.title}</p>
                      {e.description && <p className="tl-item__desc">{e.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 07 · Prizes (Emerald Reactor Core) ───────────────────────── */
export function Prizes() {
  return (
    <section id="prizes" className="chapter prizes" aria-labelledby="prizes-title">
      <div className="container prizes__inner" data-reveal>
        <ChapterTag num="07" label="THE REWARD CORE" />
        <h2 id="prizes-title" className="headline headline--center">Prizes & rewards</h2>
        <div className="prizes__hero">
          <p className="prizes__label">{PRIZES.totalLabel}</p>
          <p className="prizes__total">{PRIZES.total}</p>
        </div>
        <p className="lede lede--center">{PRIZES.intro}</p>
        <ul className="prizes__list" data-stagger>
          {PRIZES.items.map((p, idx) => (
            <li key={p.title} className={`panel prize-card${idx === 0 ? ' prize-card--lead' : ''}`} data-stagger-item>
              <div className="prize-card__top">
                <span className="prize-card__icon"><Icon name={p.icon} size={24} /></span>
                <span className="prize-card__tier">TIER 0{idx + 1}</span>
              </div>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
              {p.amount && <strong className="prizes__amount">{p.amount}</strong>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── 08 · Sponsors (The Benefactors) ───────────────────────── */
export function Sponsors() {
  return (
    <section id="sponsors" className="chapter sponsors" aria-labelledby="sponsors-title">
      <div className="container">
        <div className="panel sponsors__panel" data-reveal>
          <ChapterTag num="08" label="THE BENEFACTORS" />
          <h2 id="sponsors-title" className="headline">Sponsors & partners</h2>
          <p className="muted">{SPONSORS.intro}</p>

          <ul className="sponsors__featured" data-stagger>
            {SPONSORS.featured.map((s) => (
              <li key={s.name} className="sponsor-card sponsor-card--featured" data-stagger-item>
                <p className="sponsors__tier">{s.tier}</p>
                <div className="logo-plate logo-plate--lg">
                  <img src={s.logo} alt={s.name} loading="lazy" />
                </div>
                <p className="sponsors__name">{s.name}</p>
                {s.note && <p className="sponsors__note">{s.note}</p>}
              </li>
            ))}
          </ul>

          <h3 className="subhead">Ecosystem partners</h3>
          <ul className="sponsors__grid" data-stagger>
            {SPONSORS.others.map((s) => (
              <li key={s.name} className="sponsor-card" data-stagger-item>
                <div className="logo-plate">
                  <img src={s.logo} alt={s.name} loading="lazy" />
                </div>
                <p className="sponsors__role">{s.role}</p>
              </li>
            ))}
          </ul>

          <div className="sponsors__cta">
            <Ext className="btn btn--ghost" href={SPONSOR_FORM_URL}>
              <Icon name="mail" size={18} /> Join as a sponsor
            </Ext>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 09 · People (Organizers, Mentors, Judges, Crew) ───────────────────────── */
function Portrait({ src, name }) {
  return (
    <div className="portrait">
      {src ? <img src={src} alt={name} loading="lazy" /> : <span className="portrait__empty" aria-hidden="true" />}
    </div>
  );
}

function Roster({ id, title, subtitle, people }) {
  const pending = people.every((p) => !p.imageUrl && p.name === 'Coming Soon');
  return (
    <div id={id} className="roster">
      <div className="roster__head">
        <div>
          <h3 className="subhead subhead--lg">{title}</h3>
          <p className="muted">{subtitle}</p>
        </div>
        {pending && <span className="roster__status">TRANSMISSION ENCRYPTED</span>}
      </div>

      {pending ? (
        <ul className="roster__pending" aria-label={`${title}: coming soon`} data-stagger>
          {people.map((p, idx) => (
            <li key={p.id} data-stagger-item>
              <span className="roster__slot-num">0{idx + 1}</span>
              <div>
                <p className="roster__slot-title">Classified</p>
                <p className="roster__slot-sub">Revealing soon</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="roster__grid" data-stagger>
          {people.map((p) => (
            <li key={p.name} className="person-card" data-stagger-item>
              <Portrait src={p.imageUrl} name={p.name} />
              <div className="person-card__meta">
                <p className="roster__name">{p.name}</p>
                <p className="roster__role">{p.role}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SQUAD_ARCHETYPES = [
  { role: 'Arc Architect', power: 'Compiles zero-bug systems under orbital pressure', faction: 'VANGUARD' },
  { role: 'Chrono Debugger', power: 'Spots race conditions before the first commit', faction: 'VANGUARD' },
  { role: 'Runic Promptsmith', power: 'Bends synthetic intelligence to human will', faction: 'SOVEREIGN' },
  { role: 'Storm Deployer', power: 'Ships production builds at 03:00 AM without flinching', faction: 'VANGUARD' },
  { role: 'Void Cryptographer', power: 'Forwards encrypted payloads through collapsing relays', faction: 'SOVEREIGN' },
  { role: 'Citadel Designer', power: 'Turns raw chaos into razor-sharp interfaces', faction: 'VANGUARD' },
];

function SquadCardGenerator() {
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState('');
  const handle = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitted(name.trim());
  };
  let card = null;
  if (submitted) {
    let hash = 0;
    for (let i = 0; i < submitted.length; i++) hash = (hash * 31 + submitted.charCodeAt(i)) >>> 0;
    const arch = SQUAD_ARCHETYPES[hash % SQUAD_ARCHETYPES.length];
    const survival = 62 + (hash % 36);
    card = { name: submitted, ...arch, survival };
  }
  return (
    <div className="dossier-gen">
      <div className="dossier-gen__head">
        <div>
          <p className="chapter-tag"><span className="chapter-tag__num">ID</span><span className="chapter-tag__sep">//</span><span>DOOMSDAY CALLSIGN</span></p>
          <h3 className="subhead subhead--lg">Claim your survivor card</h3>
          <p className="muted">Enter your name to scan your role, faction, and 24-hour survival odds.</p>
        </div>
      </div>
      <form className="dossier-gen__form" onSubmit={handle}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Type your name or handle..."
          maxLength={36}
          aria-label="Your name"
        />
        <button type="submit" className="btn btn--primary btn--pill" data-cursor="SCAN">
          Generate card
        </button>
      </form>
      {card && (
        <div className="dossier-card" aria-live="polite">
          <div className="dossier-card__top">
            <span className="dossier-card__faction">{card.faction} DIVISION</span>
            <span className="dossier-card__id">DS26 // VERIFIED</span>
          </div>
          <p className="dossier-card__name">{card.name}</p>
          <p className="dossier-card__role">{card.role}</p>
          <p className="dossier-card__power">{card.power}</p>
          <div className="dossier-card__meter">
            <div className="dossier-card__meter-head">
              <span>SURVIVAL CHANCE</span>
              <strong>{card.survival}%</strong>
            </div>
            <div className="dossier-card__bar"><span style={{ width: `${card.survival}%` }} /></div>
          </div>
        </div>
      )}
    </div>
  );
}

export function People() {
  return (
    <section id="people" className="chapter people" aria-labelledby="people-title">
      <div className="container">
        <div className="panel people__panel" data-reveal>
          <ChapterTag num="09" label="COMMAND & ARCHITECTS" />
          <h2 id="people-title" className="headline">The organizers</h2>

          <div id="faculty" className="chair">
            <Portrait src={PROGRAM_CHAIR.imageUrl} name={PROGRAM_CHAIR.name} />
            <div className="chair__info">
              <p className="chair__role">Program Chair</p>
              <p className="chair__name">{PROGRAM_CHAIR.name}</p>
              <p className="chair__desc">{PROGRAM_CHAIR.description}</p>
            </div>
          </div>

          <h3 className="subhead">Conveners</h3>
          <ul className="conveners" data-stagger>
            {CONVENERS.map((c) => (
              <li key={c.name} className="convener-card" data-stagger-item>
                <Portrait src={c.imageUrl} name={c.name} />
                <div>
                  <p className="roster__name">{c.name}</p>
                  <p className="roster__role">{c.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <Roster id="mentors" title="The masters" subtitle="Gurus who have survived the void" people={MENTORS} />
          <Roster id="judges" title="The jury" subtitle="The ones who decide your fate" people={JUDGES} />
          <Roster id="members" title="The crew" subtitle="The architects behind the madness" people={CREW} />
          <SquadCardGenerator />
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 10 · FAQ ───────────────────────── */
export function Faq() {
  return (
    <section id="faq" className="chapter faq" aria-labelledby="faq-title">
      <div className="container">
        <div className="panel faq__panel" data-reveal>
          <ChapterTag num="10" label="MISSION BRIEFING" />
          <h2 id="faq-title" className="headline">Questions</h2>
          <div className="faq__list">
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>
                  <span className="faq__q">
                    <span className="faq__num">{String(i + 1).padStart(2, '0')}</span>
                    <span>{f.q}</span>
                  </span>
                  <Icon name="chevron" size={18} />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ───────────────────────── 11 · Final Battle (Silky 60fps Zero-Re-Render Canvas Climax) ───────────────────────── */
export function FinalBattle() {
  const canvasRef = useRef(null);
  const barRef = useRef(null);
  const phaseRef = useRef(null);
  const resRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#38bdf8', '#e0f2fe', '#f4c430', '#e63946', '#10e08a', '#fb923c', '#fef08a'];
    const particles = Array.from({ length: 480 }, (_, i) => {
      const a = (i / 480) * Math.PI * 2 + Math.sin(i * 19.7) * 0.35;
      const speed = 0.14 + (((i * 73) % 100) / 100) * 1.08;
      return {
        angle: a,
        cosA: Math.cos(a),
        sinA: Math.sin(a),
        speed,
        size: 1.0 + ((i * 31) % 11) * 0.28,
        color: palette[i % palette.length],
        phase: (i * 1.73) % 6.28,
        streak: i % 3 === 0,
      };
    });

    const beamParticles = Array.from({ length: 150 }, (_, i) => ({
      beam: i % 3,
      offset: ((i * 37) % 100) / 100,
      speed: 0.55 + (((i * 29) % 100) / 100) * 0.9,
      spread: (((i * 53) % 100) / 100 - 0.5) * 34,
      size: 1.1 + ((i * 17) % 8) * 0.28,
      phase: (i * 2.13) % 6.28,
    }));

    const coreSparks = Array.from({ length: 56 }, (_, i) => ({
      angle: (i / 56) * Math.PI * 2,
      speed: 1.8 + ((i * 41) % 10) * 0.28,
      radius: 26 + ((i * 61) % 90),
      color: palette[i % palette.length],
      size: 1.2 + (i % 3) * 0.55,
    }));

    // Fast GPU-friendly layered glow lightning (zero slow CPU shadowBlur!)
    const drawLightning = (x0, y0, x1, y1, outerCol, coreCol, width, jitter, t, freq = 34) => {
      const steps = 15;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i < steps; i++) {
        const k = i / steps;
        const bx = x0 + (x1 - x0) * k;
        const by = y0 + (y1 - y0) * k;
        const wave = Math.sin(t * freq + i * 4.7) + 0.45 * Math.cos(t * (freq * 1.35) - i * 3.1);
        const off = wave * jitter * Math.sin(k * Math.PI);
        ctx.lineTo(bx, by + off);
      }
      ctx.lineTo(x1, y1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Wide soft aura stroke
      ctx.strokeStyle = outerCol;
      ctx.lineWidth = width * 2.8;
      ctx.globalAlpha *= 0.22;
      ctx.stroke();
      // Main vibrant laser stroke
      ctx.globalAlpha /= 0.22;
      ctx.lineWidth = width;
      ctx.stroke();
      // Hot bright inner core
      ctx.strokeStyle = coreCol;
      ctx.lineWidth = Math.max(1.4, width * 0.34);
      ctx.stroke();
    };

    let raf = 0;
    let smoothP = 0;
    let last = performance.now();
    let lastPhase = '';

    const render = (now) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      const s = getLiveStory();
      const targetP = s.index < 10 ? 0 : s.index > 10 ? 1 : s.progress;
      // Exponential smoothing makes scroll-driven motion silky smooth even on coarse mouse wheels
      smoothP += (targetP - smoothP) * (1 - Math.exp(-dt * 8.5));
      const cur = smoothP;

      // Update lightweight HUD refs directly (zero React re-renders!)
      if (barRef.current) barRef.current.style.transform = `scaleX(${cur.toFixed(4)})`;
      const phaseText = cur < 0.36
        ? 'PHASE 01 // ENERGY CONVERGENCE'
        : cur < 0.62
          ? 'PHASE 02 // SINGULARITY IMPACT'
          : cur < 0.78
            ? 'PHASE 03 // SHOCKWAVE & PARTICLES'
            : 'PHASE 04 // SIGNAL RESTORED';
      if (phaseRef.current && phaseText !== lastPhase) {
        phaseRef.current.textContent = phaseText;
        lastPhase = phaseText;
      }

      const resolve = smoothstep(0.70, 0.92, cur);
      if (resRef.current) {
        resRef.current.style.opacity = resolve.toFixed(3);
        resRef.current.style.transform = `translate3d(0, ${((1 - resolve) * 24).toFixed(1)}px, 0) scale(${(0.97 + resolve * 0.03).toFixed(3)})`;
        resRef.current.style.pointerEvents = resolve > 0.3 ? 'auto' : 'none';
      }

      // Skip canvas work when completely outside the climax neighborhood
      if (s.index < 9) {
        ctx.clearRect(0, 0, w, h);
        return;
      }

      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.58;

      const beamP = smoothstep(0.04, 0.44, cur);
      const impactP = smoothstep(0.36, 0.62, cur);
      const flashIn = smoothstep(0.54, 0.68, cur);
      const flashOut = smoothstep(0.68, 0.86, cur);
      const burstP = smoothstep(0.56, 0.96, cur);
      const fadeBeams = 1 - smoothstep(0.62, 0.76, cur);

      ctx.globalCompositeOperation = 'lighter';

      // 1. Multi-strand crackling lasers + 150 racing beam particles
      if (beamP > 0.01 && fadeBeams > 0.01) {
        const bAlpha = beamP * fadeBeams;
        const leftX = 0;
        const rightX = w;
        const tipL = leftX + (cx - leftX) * beamP;
        const tipR = rightX - (rightX - cx) * beamP;
        const pulseW = 1 + 0.22 * Math.sin(t * 22);

        ctx.globalAlpha = bAlpha;
        drawLightning(leftX, cy - h * 0.06, tipL, cy, '#38bdf8', '#e0f2fe', 5.5 * pulseW, 24, t, 34);
        drawLightning(leftX, cy - h * 0.06, tipL, cy, '#7dd3fc', '#ffffff', 2.4, 32, t + 0.7, 42);
        drawLightning(leftX + w * 0.02, cy + h * 0.1, tipL, cy + 4, '#f4c430', '#10e08a', 4.2 * pulseW, 26, t * 0.9 + 1.3, 28);
        drawLightning(rightX, cy - h * 0.02, tipR, cy, '#dc2626', '#fef08a', 6.4 * pulseW, 22, t * 1.1 + 3.4, 36);
        drawLightning(rightX, cy - h * 0.02, tipR, cy, '#fb923c', '#ffffff', 2.6, 30, t * 1.3 + 1.8, 44);

        for (let i = 0; i < beamParticles.length; i++) {
          const bp = beamParticles[i];
          const prog = (bp.offset + t * bp.speed) % 1;
          const k = prog * beamP;
          let sx, sy, ex, ey, col;
          if (bp.beam === 0) {
            sx = leftX; sy = cy - h * 0.06; ex = cx; ey = cy;
            col = i % 2 === 0 ? '#38bdf8' : '#e0f2fe';
          } else if (bp.beam === 1) {
            sx = leftX + w * 0.02; sy = cy + h * 0.1; ex = cx; ey = cy + 4;
            col = i % 2 === 0 ? '#f4c430' : '#10e08a';
          } else {
            sx = rightX; sy = cy - h * 0.02; ex = cx; ey = cy;
            col = i % 2 === 0 ? '#e63946' : '#fef08a';
          }
          const px = sx + (ex - sx) * k;
          const py = sy + (ey - sy) * k + Math.sin(t * 14 + bp.phase + prog * 8) * bp.spread * Math.sin(prog * Math.PI);
          const dir = bp.beam === 2 ? -1 : 1;
          ctx.globalAlpha = bAlpha * (0.45 + 0.55 * Math.sin(prog * Math.PI));
          ctx.strokeStyle = col;
          ctx.lineWidth = bp.size;
          ctx.beginPath();
          ctx.moveTo(px - dir * (10 + bp.speed * 10), py);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, bp.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 2. Central Singularity Impact Core + 56 Swirling Collision Sparks
      if (impactP > 0.01) {
        const coreR = (20 + impactP * 72 + flashIn * 145) * (1 - flashOut * 0.65);
        const coreAlpha = impactP * (1 - flashOut * 0.88);
        if (coreAlpha > 0.01 && coreR > 1) {
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
          grad.addColorStop(0, `rgba(255, 252, 230, ${coreAlpha})`);
          grad.addColorStop(0.28, `rgba(244, 196, 48, ${coreAlpha * 0.85})`);
          grad.addColorStop(0.62, `rgba(230, 57, 70, ${coreAlpha * 0.45})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
          ctx.fill();

          for (let i = 0; i < coreSparks.length; i++) {
            const sp = coreSparks[i];
            const a = sp.angle + t * sp.speed;
            const r = (sp.radius * (0.4 + impactP * 0.9)) * (0.85 + 0.25 * Math.sin(t * 9 + i));
            ctx.fillStyle = sp.color;
            ctx.globalAlpha = coreAlpha * 0.9;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, sp.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Shockwave rings
      if (burstP > 0.01 && burstP < 0.98) {
        const ringAlpha = (1 - burstP) * 0.72;
        [
          { r: burstP * maxR * 1.12, col: '#f4c430', lw: 3 },
          { r: burstP * maxR * 0.84, col: '#38bdf8', lw: 2.2 },
          { r: burstP * maxR * 0.58, col: '#e63946', lw: 1.6 },
        ].forEach(({ r, col, lw }) => {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.globalAlpha = ringAlpha;
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }

      // 3. 480 Exploding Energy Particles & Velocity Streaks
      if (impactP > 0.04) {
        const streakLen = (1 - burstP) * 24 * impactP;
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          const dist = (impactP * 0.12 + burstP * pt.speed) * maxR;
          const driftX = Math.cos(t * 0.75 + pt.phase) * 16 * burstP;
          const driftY = Math.sin(t * 0.65 + pt.phase) * 16 * burstP - burstP * 32;
          const px = cx + pt.cosA * dist + driftX;
          const py = cy + pt.sinA * dist + driftY;
          const alpha = Math.min(1, impactP * 1.4) * (0.38 + 0.58 * (1 - burstP * 0.45));
          ctx.globalAlpha = alpha;
          if (pt.streak && streakLen > 2) {
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = pt.size * 0.85;
            ctx.beginPath();
            ctx.moveTo(px - pt.cosA * streakLen, py - pt.sinA * streakLen);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (1 + (1 - burstP) * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 4. Controlled golden-crimson flash peak
      const flashAlpha = flashIn * (1 - flashOut) * 0.58;
      if (flashAlpha > 0.01) {
        ctx.globalCompositeOperation = 'source-over';
        const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
        fg.addColorStop(0, `rgba(255, 245, 200, ${flashAlpha})`);
        fg.addColorStop(0.45, `rgba(244, 170, 50, ${flashAlpha * 0.52})`);
        fg.addColorStop(1, `rgba(120, 20, 28, ${flashAlpha * 0.22})`);
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section id="climax" className="chapter climax" aria-labelledby="climax-title">
      <div className="climax__sticky">
        <canvas ref={canvasRef} className="climax__canvas" aria-hidden="true" />

        <div className="climax__hud">
          <p className="chapter-tag"><span className="chapter-tag__num">11</span><span className="chapter-tag__sep">//</span><span ref={phaseRef}>PHASE 01 // ENERGY CONVERGENCE</span></p>
          <h2 id="climax-title" className="sr-only">The Final Convergence</h2>
          <div className="climax__progress" aria-hidden="true"><span ref={barRef} /></div>
        </div>

        <div className="climax__resolution" ref={resRef} style={{ opacity: 0, pointerEvents: 'none' }}>
          <p className="chapter-tag"><span className="chapter-tag__num">11</span><span className="chapter-tag__sep">//</span><span>THE STORM BREAKS · NEW DAWN</span></p>
          <h3 className="headline headline--center">The world survived.<br />Now build the future.</h3>
          <p className="lede lede--center">24 hours. 6 realms. ₹11,00,000 in prizes at Jagannath University, Jaipur.</p>
          <div className="footer__actions">
            <Ext className="btn btn--primary btn--lg btn--pill" href={REGISTER_URL}>Register now</Ext>
            <button type="button" className="btn btn--ghost btn--lg btn--pill" onClick={() => scrollToTarget('#contact')}>
              Contacts &amp; Resources
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 12 · Footer / Contact (Dawn Reboot) ───────────────────────── */
function Contact({ name, phone }) {
  return (
    <li>
      <span>{name}</span>
      <a href={`tel:${phone.replace(/\s/g, '')}`}><Icon name="phone" size={14} /> {phone}</a>
    </li>
  );
}

export function Footer() {
  return (
    <footer id="contact" className="chapter footer" aria-labelledby="footer-title">
      <div className="container">
        <div className="footer__hero" data-reveal>
          <ChapterTag num="12" label="SIGNAL RESTORED · DAWN REBOOT" />
          <h2 id="footer-title" className="headline headline--center">See you at the summit</h2>
          <p className="lede lede--center">1–2 May 2026 · Jagannath University (Sitapura Campus), Jaipur</p>
          <div className="footer__actions">
            <Ext className="btn btn--primary btn--lg btn--pill" href={REGISTER_URL}>Register now</Ext>
            <button type="button" className="btn btn--ghost btn--lg btn--pill" onClick={() => scrollToTarget('#top')}>
              Watch again
            </button>
          </div>
        </div>

        <div className="footer__grid panel" data-reveal>
          <div>
            <h3 className="subhead">Faculty contacts</h3>
            <ul className="contacts">{CONTACTS.faculties.map((c) => <Contact key={c.name} {...c} />)}</ul>
          </div>
          <div>
            <h3 className="subhead">Student contacts</h3>
            <ul className="contacts">{CONTACTS.students.map((c) => <Contact key={c.name} {...c} />)}</ul>
          </div>
          <div>
            <h3 className="subhead">Quick links</h3>
            <ul className="quick">
              {QUICK_LINKS.map((l) => <li key={l.href}><Ext href={l.href}><Icon name="doc" size={16} /> {l.label}</Ext></li>)}
              <li><Ext href={MAP_URL}><Icon name="pin" size={16} /> Venue on Google Maps</Ext></li>
            </ul>
            <ul className="socials" aria-label="DevSummit on social media">
              {SOCIALS.map((s) => (
                <li key={s.href}><Ext href={s.href} aria-label={s.label}><Icon name={s.icon} size={20} /></Ext></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer__base">
          <p>© 2026 DevSummit. All rights reserved.</p>
          <p>Made with ❤️ by DevSummit 2026 Team</p>
        </div>
      </div>
    </footer>
  );
}
