// The single storyline that runs through the page.
// Each chapter binds to a DOM section (by id), a 3D camera shot, a SENTINEL
// narrator line, and its own distinct cinematic color palette (accent + secondary)
// so every chapter has its own visual identity within one cohesive Doomsday film.

export const CHAPTERS = [
  {
    id: 'top', shot: 'orbit', title: 'Signal',
    accent: '#72e8a8', accent2: '#d4af37',
    line: 'May 2026. My models give this world twenty-four hours. I am looking for builders.',
  },
  {
    id: 'about', shot: 'descent', title: 'The Initiation',
    accent: '#5cd899', accent2: '#e8c56b',
    line: 'Two hundred of you answered. Twenty mentors. One campus in Jaipur.',
  },
  {
    id: 'countdown', shot: 'pole', title: 'Convergence',
    accent: '#ff6b4a', accent2: '#f4c430',
    line: 'The clock is not a metaphor. Every second here is a second spent building.',
  },
  {
    id: 'themes', shot: 'monoliths', title: 'Six Fronts',
    accent: '#72e8a8', accent2: '#d4af37',
    line: 'Six fronts are failing at once. Choose the one your squad can save.',
  },
  {
    id: 'merch', shot: 'skyline', title: 'The Armory',
    accent: '#d4af37', accent2: '#cbd5e1',
    line: 'Every expedition needs armor built to survive the void.',
  },
  {
    id: 'timeline', shot: 'tunnel', title: 'The Storm',
    accent: '#4cc9f0', accent2: '#a5f3fc',
    line: 'This is how the final twenty-four hours unfold, hour by hour.',
  },
  {
    id: 'prizes', shot: 'core', title: 'The Core',
    accent: '#f4c430', accent2: '#ff8c42',
    line: 'Ship something that survives the night, and the reward is real.',
  },
  {
    id: 'sponsors', shot: 'coreOrbit', title: 'Benefactors',
    accent: '#d4af37', accent2: '#72e8a8',
    line: 'Some believed in your mission before the first commit.',
  },
  {
    id: 'people', shot: 'constellation', title: 'The Vanguard',
    accent: '#7dd3fc', accent2: '#d4af37',
    line: 'These are the architects holding the line — and your place among them.',
  },
  {
    id: 'faq', shot: 'horizon', title: 'Briefing',
    accent: '#ff8c42', accent2: '#e64833',
    line: 'Ask now. Once the clock starts, there is no time for hesitation.',
  },
  {
    id: 'contact', shot: 'dawn', title: 'Dawn',
    accent: '#72e8a8', accent2: '#ffd166',
    line: 'Signal restored. The world rebooted. We will meet at the summit.',
  },
];

export const NAV_LINKS = [
  { href: '#about', label: 'Story' },
  { href: '#themes', label: 'Themes' },
  { href: '#timeline', label: 'Schedule' },
  { href: '#prizes', label: 'Prizes' },
  { href: '#sponsors', label: 'Partners' },
  { href: '#people', label: 'Vanguard' },
  { href: '#faq', label: 'FAQ' },
];
