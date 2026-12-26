// What the people of Clover Town do for you: what they swap, what they say, and what they would like brought.
import { RECIPES, ITEMS } from './items.js';
import { G } from './g.js';

const h = () => G.env.hour, late = () => h() < 5.6 || h() > 21.4, wet = () => G.env.rain > 0.2;
const pick = (l) => l[Math.floor(G.env.day * 7 + h()) % l.length];
// id: the button over their head, the page it opens, its title
export const PAGE = { baker: ['Buy bread', 'bakery', 'Bakery'], keeper: ['Adopt a pet', 'pets', 'Pet shop'], smith: ['Better tools', 'smithy', 'Smithy'], farmer: ['Strawberries', 'farm', 'Strawberry Farm'], guard: ['Ask the way', 'guard', 'Village guard'], mayor: ['Town news', 'mayor', 'Town Hall'], merchant: ['Shop', 'store', 'General Store'], doctor: ['See the doctor', 'clinic', 'Medical Clinic'], fisher: ['Go fishing', 'fishing', 'Fishing House'] };
export const HELLO = {
  baker: ['Good morning! It\u2019s all warm from the oven', 'Come in, come in! Mind the flour', 'Smell that? Cinnamon'],
  keeper: ['Hello! Somebody in here would love a friend', 'Come in, they don\u2019t bite', 'Shh, the little ones just woke up'],
  smith: ['Mind the sparks!', 'Good iron, good day', 'Come in, it\u2019s warm by the forge'],
  farmer: ['Fresh strawberries! Picked this morning', 'Hello! Pick as many as you can carry', 'They\u2019re sweetest after the rain'],
  guard: ['All quiet in Clover Town', 'Halt! Oh, it\u2019s you. Welcome', 'I keep the beetles out so you don\u2019t have to'],
  mayor: ['Welcome to Clover Town!', 'Ah, our explorer! Do come in', 'Splendid, splendid. How are you?'],
  merchant: ['Welcome, welcome! Everything has a price', 'My friend! Come and see what\u2019s new', 'Buttons, cloth, sweets! All first class'],
  doctor: ['Hello, dear. Let me have a look at you', 'Come in and sit down, no hurry', 'Any bumps or stings today?'],
  fisher: ['Ahoy! They\u2019re biting today', 'Shh, you\u2019ll scare the minnows', 'Mind the wet planks, young one'],
};
export const SAYS = {
  smith: () => (late() ? '*yawn* The fire never sleeps, and I hardly do.' : pick(['Bring me the bits and I\u2019ll hit them until they\u2019re useful.', 'A blunt axe is just a heavy stick. Let me see yours.', 'Tin, crystal, stone: they all sing if you hit them right.'])),
  farmer: () => (late() ? 'The berries are asleep. I was too!' : wet() ? 'Rain! The berries will be fat tomorrow.' : pick(['The field\u2019s just past the fence. Pick what you like.', 'Jam is only strawberries with patience.', 'One berry feeds you and two friends.'])),
  guard: () => (late() ? 'You\u2019re out late. Stay by the lamps.' : wet() ? 'Mind the bridge, it\u2019s slippery.' : pick(['Lost? Everybody is, the first day.', 'I know every stone of this town. Where to?', 'Two times round the square, every hour.'])),
  mayor: () => (late() ? 'The town sleeps, but a mayor never quite does.' : pick(['There is always something to be done in Clover Town.', 'A town is only as good as its neighbours. You\u2019re a fine one.', 'I had a speech ready. It\u2019s rather long. Shall we skip it?'])),
  merchant: () => (late() ? 'For you, the shop is always open. *yawn*' : pick(['You bring it, I buy it. You want it, I sell it.', 'Gold coins, the only thing I never give away.', 'Fish from the river fetch a fine price today.'])),
  doctor: () => (G.pl.hp < 60 ? 'Oh dear, look at you. Sit down, this won\u2019t hurt.' : late() ? 'Sleep is the best medicine, you know.' : wet() ? 'Dry feet, warm soup. Doctor\u2019s orders.' : pick(['Lavender for sleep, mint for the belly, sage for the rest.', 'You look well! Eat a berry and keep it so.', 'Bring me honey and petals and I\u2019ll make you something.'])),
  fisher: () => (late() ? 'The big ones come up at night, you know.' : wet() ? 'Rain! Best fishing there is.' : pick(['Sit still, watch the float. That\u2019s all there is to it.', 'There\u2019s a golden one in this river. I\u2019ve seen it twice.', 'A rod, a stool and no hurry. What more is there?'])),
};
export const recipe = (id) => RECIPES.find((r) => r.id === id);
// the smith makes the next better one of each tool for what it is made of, with no workbench or kiln of your own
const FAM = ['hammer', 'axe', 'shovel'];
export const upgrades = () => FAM.map((f) => { let t = 0; for (const id in G.inv.n) if (ITEMS[id]?.fam === f) t = Math.max(t, ITEMS[id].tier); const id = f + ({ 1: '1', 2: '', 3: '3', 4: '4' }[t + 1] ?? '4'); return t > 3 ? { id: f + '4', max: 1 } : { id, cost: recipe(id).cost, n: 1 }; });
export const FORGE = ['staff', 'cstaff', 'bow', 'arrow', 'shield', 'helm', 'vest'].map((id) => { const r = recipe(id); return [r.cost, id, r.n]; });
export const FARM = [[{ fiber: 5 }, 'straw', 2], [{ dew: 1 }, 'straw', 3], [{ straw: 3 }, 'jam', 1], [{ straw: 1 }, 'seed', 4], [{ straw: 2, honey: 1 }, 'jam', 2]];
// the merchant: what a thing is worth in clover coins, and what coins will buy
export const BUYS = [['goldfin', 1, 15], ['pearl', 1, 6], ['crystal', 1, 3], ['bream', 1, 3], ['honey', 1, 3], ['silk', 1, 2], ['chitin', 1, 2], ['minnow', 1, 1], ['nectar', 1, 1], ['spore', 1, 1], ['scrap', 2, 1], ['petal', 4, 1], ['straw', 3, 1], ['berry', 3, 1], ['shroom', 3, 1], ['sap', 2, 1], ['clay', 8, 1], ['stone', 10, 1], ['wood', 10, 1], ['fiber', 14, 1]];
export const SELLS = [[4, 'rope', 1], [3, 'arrow', 8], [6, 'boom', 2], [3, 'puffseed', 2], [4, 'silk', 2], [3, 'sap', 3], [2, 'dew', 2], [6, 'lantern', 1], [6, 'cap', 1], [10, 'glider', 1], [12, 'helm', 1], [14, 'pack', 1], [14, 'mask', 1], [22, 'boots', 1]].map(([c, k, n]) => [{ coin: c }, k, n]);
export const bargain = () => { const [c, k, n] = SELLS[G.env.day * 3 % SELLS.length]; return [{ coin: Math.ceil(c.coin / 2) }, k, n]; };
export const CURES = [[{ petal: 3, dew: 1 }, 'salve', 1], [{ honey: 1 }, 'salve', 2], [{ leaf: 4 }, 'tonic', 1], [{ straw: 2 }, 'tonic', 1], [{ coin: 5 }, 'salve', 1]];
export const FISHERY = [[{ minnow: 2 }, 'fry', 1], [{ bream: 1 }, 'fry', 2], [{ goldfin: 1 }, 'pearl', 3], [{ crumb: 1 }, 'minnow', 2], [{ minnow: 4 }, 'rope', 1]];
export const WHO = { bakery: 'baker', pets: 'keeper', smith: 'smith', farm: 'farmer', quest: 'mayor', store: 'merchant', clinic: 'doctor', fish: 'fisher' }; // where to find somebody whose shop could not be built
export const PLACES = [['Bakery', 'bakery', 'Fresh bread, by the square', 'loaf'], ['Pet shop', 'pets', 'Small friends to adopt', 'dot'], ['Smithy', 'smith', 'Tools and armour', 'hammer3'], ['Strawberry Farm', 'farm', 'Berries and jam, north of the river', 'straw'], ['Town Hall', 'quest', 'The mayor, and jobs for the town', 'honey'], ['General Store', 'store', 'Sell what you find, buy what you need', 'coin'], ['Medical Clinic', 'clinic', 'The doctor makes you better', 'salve'], ['Fishing House', 'fish', 'A rod for you, and a jetty to fish from', 'bream']];
// jobs for the town: goals like any other, handed in to somebody. to: who it is for
export const JOBS = {
  t_meet: { to: null }, t_berries: { to: 'mayor', need: { straw: 9 }, say: 'Nine for the feast at the fountain!' }, t_bread: { to: 'guard', need: { bun: 2 }, say: 'You brought me breakfast?' }, t_iron: { to: 'smith', need: { scrap: 6 }, say: 'Just what the fire was hungry for.' },
  t_seeds: { to: 'farmer', need: { seed: 8 }, say: 'A whole new row!' }, t_bridge: { to: 'mayor', need: { wood: 12, rope: 1 }, say: 'The bridge will thank you, creak by creak.' },
  t_shelf: { to: 'merchant', need: { pearl: 1, silk: 2 }, say: 'Look at that shine! Straight in the window.' }, t_herbs: { to: 'doctor', need: { petal: 6, leaf: 4 }, say: 'Fresh ones! That will fill a whole row of jars.' }, t_bait: { to: 'fisher', need: { crumb: 3 }, say: 'Best bait there is. Don\u2019t tell the ducks.' },
};
export const TOWNGOALS = [
  ['t_meet', 'Meet the town', 'Say hello to 6 people in Clover Town', 'met', 6, { honey: 2, straw: 3 }], ['t_berries', 'Feast at the fountain', 'Bring the mayor 9 strawberries', 'gave:t_berries', 1, { loaf: 2, crystal: 2 }], ['t_bread', 'Breakfast on duty', 'Bring the village guard 2 buns', 'gave:t_bread', 1, { arrow: 12, honey: 1 }],
  ['t_iron', 'Iron for the forge', 'Bring the blacksmith 6 scrap', 'gave:t_iron', 1, { boom: 4, crystal: 3 }], ['t_seeds', 'A new row', 'Bring the farmer 8 seeds', 'gave:t_seeds', 1, { jam: 2, straw: 4 }], ['t_bridge', 'Mend the bridge', 'Bring the mayor 12 wood and a rope', 'gave:t_bridge', 1, { pearl: 2, silk: 3 }],
  ['t_shelf', 'Something for the window', 'Bring the merchant a pearl and 2 spider silk', 'gave:t_shelf', 1, { coin: 16 }], ['t_herbs', 'Herbs for the clinic', 'Bring the doctor 6 petals and 4 leaf panels', 'gave:t_herbs', 1, { salve: 3, tonic: 2 }], ['t_bait', 'Bait for the big one', 'Bring the fisherman 3 crumbs', 'gave:t_bait', 1, { bream: 2, coin: 4 }],
];
// something different is wanted every day once you ask
const WANT = [[{ berry: 4 }, { bun: 3 }], [{ stone: 10 }, { crystal: 2 }], [{ leaf: 8 }, { honey: 1, silk: 2 }], [{ clay: 8 }, { scrap: 4 }], [{ petal: 6 }, { nectar: 3 }], [{ sap: 3 }, { jam: 1 }], [{ fiber: 14 }, { rope: 2 }], [{ straw: 6 }, { croissant: 2, pearl: 1 }], [{ shroom: 3 }, { soup: 2 }], [{ bream: 1 }, { coin: 6 }], [{ minnow: 2 }, { salve: 1 }]];
export const today = () => { const i = (G.env.day * 5 + 2) % WANT.length; return { need: WANT[i][0], give: WANT[i][1], done: (G.act.used['town day'] || 0) > G.env.day * 24 + h() }; };
export const daydone = () => { G.act.used['town day'] = (G.env.day + 1) * 24; };
