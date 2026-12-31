// The ladder. stats: 1 = par. style feeds js/ai.js
export const LOOKS = {
  ace:    { name: 'Orthodox', skin: 'skin_ace.jpg', eye: 'eye_brown.jpg', brow: 'eyebrow001.png', hair: 'hair_short02.webp', hairColor: 0x9a8672 },
  voss:   { skin: 'skin_voss.jpg', eye: 'eye_blue.jpg', brow: 'eyebrow010.png', hair: 'hair_short01.webp', hairColor: 0xb08a62 },
  cruz:   { skin: 'skin_cruz.jpg', eye: 'eye_brown.jpg', brow: 'eyebrow009.png', hair: 'hair_short04.webp', hairColor: 0xffffff },
  mensah: { skin: 'skin_mensah.jpg', eye: 'eye_brown.jpg', brow: 'eyebrow004.png' },
  dragan: { skin: 'skin_dragan.jpg', eye: 'eye_blue.jpg', brow: 'eyebrow012.png' },
  cole:   { skin: 'skin_cole.jpg', eye: 'eye_brown.jpg', brow: 'eyebrow008.png' },
};
export const OPPONENTS = [
  { id: 'voss', name: 'Danny Voss', nick: 'Quick Start', home: 'Leeds', record: '6–1', rounds: 3, trunks: ['#f1f1ee', '#1d4fa8'], glove: '#1d4fa8', boot: '#f3f3f3',
    note: 'Keen, tidy, and open after every jab.', tip: 'Block, then answer. He rarely covers up after he throws.',
    stats: { power: .78, speed: .92, chin: .84, stamina: .95, reach: 1 }, style: { aggression: .42, block: .22, evade: .05, counter: .15, react: .21, body: .08, close: .3, circle: .5, read: .05, tempo: .9, kick: .10 } },
  { id: 'cruz', name: 'Mateo Cruz', nick: 'The Anvil', home: 'Hermosillo', record: '14–2', rounds: 3, trunks: ['#0f6b45', '#f4efe2'], glove: '#0f6b45', boot: '#e9e4d6',
    note: 'Walks forward and digs to the ribs all night.', tip: 'Hold low guard when he crouches, or circle away from the hooks.',
    stats: { power: .92, speed: .94, chin: 1.0, stamina: 1.12, reach: .96 }, style: { aggression: .72, range: 1.12, block: .32, evade: .08, counter: .25, react: .19, body: .62, close: .8, circle: .25, read: .15, tempo: 1.05, kick: .16 } },
  { id: 'mensah', name: 'Kofi Mensah', nick: 'Longshore', home: 'Accra', record: '21–1', rounds: 4, trunks: ['#e2a400', '#14161a'], glove: '#e2a400', boot: '#15171b',
    note: 'Six foot four. Lives behind the jab and never stands still.', tip: 'Slip the jab and step in. Up close his reach means nothing.',
    stats: { power: .90, speed: 1.10, chin: .95, stamina: 1.15, reach: 1.09 }, style: { aggression: .56, range: 1.58, block: .30, evade: .22, counter: .45, react: .165, body: .15, close: .12, circle: .95, read: .3, tempo: 1.1, kick: .28 } },
  { id: 'dragan', name: 'Viktor Dragan', nick: 'Cold Iron', home: 'Novi Sad', record: '27–0, 25 KOs', rounds: 4, trunks: ['#5b0d14', '#c9ccd1'], glove: '#5b0d14', boot: '#1a1a1c',
    note: 'Slow hands. You will only need to be wrong once.', tip: 'Duck his hooks and counter. Never trade with him.',
    stats: { power: 1.24, speed: .88, chin: 1.18, stamina: .92, reach: 1.03 }, style: { aggression: .60, range: 1.3, block: .42, evade: .05, counter: .35, react: .19, body: .3, close: .7, circle: .2, read: .3, tempo: .9, kick: .12 } },
  { id: 'cole', name: 'Isaiah Cole', nick: 'Midnight', home: 'Baltimore', record: '33–0, 29 KOs', rounds: 5, trunks: ['#0c0d10', '#cfa349'], glove: '#0c0d10', boot: '#0c0d10', champ: true,
    note: 'Unbeaten champion. Reads habits and punishes them.', tip: 'Mix your punches. Anything you repeat, he will time.',
    stats: { power: 1.17, speed: 1.14, chin: 1.14, stamina: 1.15, reach: 1.03 }, style: { aggression: .66, range: 1.36, block: .40, evade: .26, counter: .75, react: .145, body: .28, close: .5, circle: .7, read: .75, tempo: 1.15, kick: .24 } },
];
export const PLAYER_BASE = { power: 1, speed: 1, chin: 1, stamina: 1, reach: 1 };
export const UPGRADES = { power: ['Power', 'Every punch hurts more', .07], speed: ['Hand speed', 'Faster punches and footwork', .05], chin: ['Chin', 'You take less damage', .07], stamina: ['Engine', 'Recover wind faster', .10] };
