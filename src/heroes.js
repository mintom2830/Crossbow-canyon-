// The heroes you can play as. Each has a look, a special power and levels 1 to 10: every level makes them
// stronger (more throw speed) and their own power bigger, with a new power at Lv 5 and at Lv 10, and a new look
// at each (Lv 5: a star badge and coloured shoes; Lv 10: gold).
//
// look: the colours and headwear, plus their own gear: `num` (the number on the back of the shirt, or 'bolt'),
// `hairStyle` ('short': only a fringe shows under the hat), `gear` ('lift': a lifting belt and stubble; 'scarf';
// 'cape'; 'pads': knee and elbow pads and a chin strap), `sock`. `story` and `likes` are shown in the shop.
//
// Powers are plain numbers the game multiplies in (`heroFx`), plus perks: most switch on one of the upgrade
// perks the shop already has (code 'upgrade:level'); 'boost', 'heavy' and 'tailwind' are the heroes' own.
export const HERO_MAX = 10;

export const HEROES = [
  { id: 'sam', name: 'Sam', title: 'The Rookie', icon: '🧢', price: 0, lvBase: 150,
    power: 'All-Rounder', note: 'A bit of everything: throws farther and earns more money',
    look: { skin: 0xf1c27d, shirt: 0x2f6fdb, pants: 0x2b2f3a, shoe: 0x222222, accent: 0xd8312f, hat: 'cap', sleeves: true, tiers: true,
      num: '7', hair: 0x6b4226, hairStyle: 'short', sock: 0xffffff },
    story: 'A farm kid who once threw a rock right over the barn. Now Sam wants to throw one across the whole canyon.',
    likes: 'Pancakes, baseball and a lucky red cap',
    perks: [[5, 'Sweet Spot', 'the PERFECT zone on the power meter is twice as wide', 'arm:10'],
      [10, 'Second Wind', 'a rocket boost on every throw: tap while flying', 'boost']] },
  { id: 'bruno', name: 'Bruno', title: 'The Strongman', icon: '💪', price: 2500, lvBase: 250,
    power: 'Mighty Arm', note: 'The strongest arm: every level throws a lot harder',
    look: { skin: 0xd99a6c, shirt: 0xc8352b, pants: 0x3a2c25, shoe: 0x2a1a12, accent: 0xffffff, hat: 'band', mustache: 0x3a2418, sleeves: false, build: 0.3, shirtless: true,
      num: '99', gear: 'lift', brows: 1.6, sock: 0x2a1a12 },
    story: 'The circus strongman. He lifts a cow every morning before breakfast, just to warm up.',
    likes: 'Heavy things, push-ups and his mum\'s spaghetti',
    perks: [[5, 'Titan Throw', 'PERFECT throws get +15% power instead of +10%', 'arm:25'],
      [10, 'Heavy Hitter', 'everything you throw hits like a boulder: it smashes through crates, barrels and fences', 'heavy']] },
  { id: 'zip', name: 'Zip', title: 'The Wind Runner', icon: '🌪️', price: 6000, lvBase: 350,
    power: 'Tailwind', note: 'Slips through the air: less air drag, headwinds weaker, tailwinds stronger',
    look: { skin: 0xffd9b8, shirt: 0x1fb59c, pants: 0x1d5f73, shoe: 0xf4f4f4, accent: 0xffd23a, hat: 'goggles', hair: 0x3b2416, sleeves: true,
      num: 'bolt', gear: 'scarf', sock: 0xffd23a },
    story: 'The fastest kid in town. Zip races the wind every day, and the wind is starting to lose.',
    likes: 'Skateboards, kites and stormy days',
    perks: [[5, 'Slipstream', 'boost rings and updrafts push 25% harder', 'aero:20'],
      [10, 'Jet Stream', 'the wind is always at your back', 'tailwind']] },
  { id: 'luna', name: 'Luna', title: 'The Lucky Star', icon: '⭐', price: 12000, lvBase: 450,
    power: 'Lucky Star', note: 'More money, a bigger coin magnet and more rare finds',
    look: { skin: 0xf6d0b1, shirt: 0x8a5cd6, pants: 0x3c2a6b, shoe: 0x3c2a6b, accent: 0x5b3bb0, hat: 'wizard', hair: 0xffcf5a, sleeves: true,
      gear: 'cape', sock: 0xffffff },
    story: 'A young star wizard who found a fallen star in the garden. Ever since, gold seems to follow Luna everywhere.',
    likes: 'Shooting stars, shiny coins and cats',
    perks: [[5, 'Treasure Hunter', 'a treasure chest on every throw', 'luck:5'],
      [10, 'Golden Touch', 'jackpot chance 25% → 33%', 'luck:10']] },
  { id: 'rex', name: 'Rex', title: 'The Bouncer', icon: '🦘', price: 20000, lvBase: 550,
    power: 'Super Bounce', note: 'Bounces higher and rolls on and on',
    look: { skin: 0xc68a5a, shirt: 0xff8a1f, pants: 0x2f3e8f, shoe: 0xff8a1f, accent: 0xffffff, hat: 'helmet', sleeves: false, build: 0.1,
      num: '23', hair: 0x1e1410, hairStyle: 'short', gear: 'pads', sock: 0xffffff },
    story: 'A stunt rider who learned to bounce before learning to walk. Rex has never met a ramp too big.',
    likes: 'Trampolines, ramps and really big jumps',
    perks: [[5, 'Combo King', 'each combo bounce pays +20% instead of +15%', 'bounce:8'],
      [10, 'All-Terrain', 'mud, sand and snow slow you no more than grass', 'roll:10']] },
];
export const heroById = id => HEROES.find(h => h.id === id) || HEROES[0];

// What a hero brings at level L (1..10). speed: throw speed factor; cash: money factor; drag: air drag factor;
// head/tail: how hard head- and tailwinds push; magnet: extra coin-magnet reach (m); and extra levels of the
// Luck, Bounce and Rolling upgrades (fractions are fine: those curves are smooth).
export function heroFx(id, L) {
  const n = L - 1; // levels above the first
  const fx = { speed: 1 + 0.02 * n, cash: 1, drag: 1, head: 1, tail: 1, magnet: 0, luck: 0, bounce: 0, roll: 0 };
  if (id === 'sam') { fx.speed = 1 + 0.05 * n; fx.cash = 1 + 0.08 * n; }
  else if (id === 'bruno') fx.speed = 1.12 + 0.07 * n;
  else if (id === 'zip') { fx.drag = 0.9 - 0.04 * n; fx.head = 0.85 - 0.05 * n; fx.tail = 1.15 + 0.05 * n; }
  else if (id === 'luna') { fx.cash = 1.2 + 0.15 * n; fx.magnet = 2 + n; fx.luck = 0.3 * L; }
  else if (id === 'rex') { fx.bounce = 1 + 0.6 * n; fx.roll = 0.6 + 0.6 * n; }
  return fx;
}
// Does the hero at level L have the perk with this code?
export const heroHasPerk = (h, L, code) => h.perks.some(([at, , , c]) => c === code && L >= at);
// How their look changes with level: 0 (Lv 1-4), 1 (Lv 5-9: star badge, coloured shoes), 2 (Lv 10: gold).
export const heroStage = L => (L >= 10 ? 2 : L >= 5 ? 1 : 0);
