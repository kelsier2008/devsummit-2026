import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { useStory } from './Chrome.jsx';
import { scrollToTarget, scrollToY, reducedMotion } from '../engine.js';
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

/* ───────────────────────── 04 · Themes (Pinned 6-Character Guardian Showcase) ───────────────────────── */
export function Themes() {
  const { activeTheme: active } = useStory();
  const ref = useRef(null);
  const jump = (i) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const p = (i + 0.25) / THEMES.length;
    scrollToY(top + p * el.offsetHeight - window.innerHeight * 0.45);
  };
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
        <div className="panel themes__panel">
          <ChapterTag num="04" label="SIX FAILING FRONTS" />
          <h2 id="themes-title" className="headline">Themes</h2>
          <p className="muted">Six realms under siege. Choose your guardian and defend the front.</p>
          <ol className="themes__list">
            {THEMES.map((t, i) => (
              <li key={t.title}>
                <button
                  type="button"
                  className={i === active ? 'is-active' : ''}
                  aria-current={i === active ? 'true' : undefined}
                  style={{ '--item-accent': t.accent }}
                  onClick={() => jump(i)}
                >
                  <span className="themes__idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="themes__item-text">
                    <span className="themes__name">{t.title}</span>
                    <span className="themes__guardian-mini">{t.guardian}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <article className="themes__stage" key={theme.title} aria-live="polite">
          <div className="themes__visual">
            <div className="themes__aura" aria-hidden="true" />
            <img src={theme.art} alt={`${theme.guardian} — ${theme.title}`} />
            <span className="themes__badge">FRONT {String(active + 1).padStart(2, '0')} / 06</span>
          </div>
          <div className="themes__info">
            <div className="themes__info-top">
              <p className="themes__guardian">{theme.guardian} <span>· {theme.archetype}</span></p>
              <span className="themes__icon"><Icon name={theme.icon} size={28} stroke={1.35} /></span>
            </div>
            <h3>{theme.title}</h3>
            <p>{theme.desc}</p>
          </div>
        </article>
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

/* ───────────────────────── 11 · Footer / Contact (Dawn Reboot) ───────────────────────── */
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
          <ChapterTag num="11" label="SIGNAL RESTORED · DAWN REBOOT" />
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
