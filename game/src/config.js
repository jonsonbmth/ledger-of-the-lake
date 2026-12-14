// Ledger of the Lake — data: species, tackle, weather, and the shape of the contest.
// Everything the simulation balances against lives here so the rules read in one place.

export const CONTEST = {
  days: 7,
  dawn: 6,          // clock hours; the day runs dawn -> dusk
  dusk: 19,
  hoursPerSecond: 1 / 26, // a full day is about five and a half minutes of fishing
  martaTotal: 2900, // Old Marta's closed ledger: the total to beat
  startCoins: 120,
};

export const WEATHERS = [
  { id: 'calm',    name: 'Golden Calm', bite: 1.0,  rare: 1.0, sky: 0x9fd4e8, sun: 0xffe3a3, fog: 0xcfe8ee, note: 'Glass water. Everything can see your lure.' },
  { id: 'sunny',   name: 'Bright Sun',  bite: 0.85, rare: 0.8, sky: 0x8ecfee, sun: 0xfff3d0, fog: 0xd8eef2, note: 'Fish sit deep and shy.' },
  { id: 'breezy',  name: 'Breezy',      bite: 1.15, rare: 1.0, sky: 0xa8d8e2, sun: 0xffe9b8, fog: 0xd2e8e6, note: 'A ripple hides the line. Biting well.' },
  { id: 'overcast',name: 'Overcast',    bite: 1.25, rare: 1.3, sky: 0xb9cdd2, sun: 0xf2ead2, fog: 0xdfe6e2, note: 'Grey light, bold fish.' },
  { id: 'rain',    name: 'Soft Rain',   bite: 1.35, rare: 1.7, sky: 0x9fb8c4, sun: 0xe8e2cc, fog: 0xd4ded8, note: 'Rain wakes the old ones in the deep.' },
];

// depth: 0 = reed shallows, 1 = open middle, 2 = the deep hole. value is coins per kilo.
export const SPECIES = [
  { id:'perch',   name:'Ember Perch',     latin:'Perca flamma',      rarity:'Common',    weight:[0.2,0.9],  value:42,  depth:0, color:0xe8873a, belly:0xf6d9a0, fight:0.35 },
  { id:'roach',   name:'Silver Roach',    latin:'Rutilus argenteus', rarity:'Common',    weight:[0.15,0.7], value:36,  depth:0, color:0xb9c9cc, belly:0xf2f4ee, fight:0.3 },
  { id:'bluegill',name:'Lantern Bluegill',latin:'Lepomis lucerna',   rarity:'Common',    weight:[0.2,0.8],  value:48,  depth:0, color:0x3a7ca5, belly:0xf0c75e, fight:0.4 },
  { id:'trout',   name:'Rainbow Trout',   latin:'Oncorhynchus iris', rarity:'Uncommon',  weight:[0.5,2.2],  value:78,  depth:1, color:0x7fb069, belly:0xf4e3c1, fight:0.65 },
  { id:'bass',    name:'Bronze Bass',     latin:'Micropterus aes',   rarity:'Uncommon',  weight:[0.6,2.8],  value:84,  depth:1, color:0x8a7a3a, belly:0xe8ddb0, fight:0.7 },
  { id:'pike',    name:'Reed Pike',       latin:'Esox harundo',      rarity:'Uncommon',  weight:[0.8,3.6],  value:92,  depth:0, color:0x5a7a4a, belly:0xdfe6c8, fight:0.8 },
  { id:'catfish', name:'Mud Catfish',     latin:'Silurus limus',     rarity:'Rare',      weight:[1.5,6.0],  value:88,  depth:2, color:0x5c5a6e, belly:0xcac4b4, fight:0.85 },
  { id:'salmon',  name:'King Salmon',     latin:'Salmo rex',         rarity:'Rare',      weight:[1.2,5.0],  value:130, depth:1, color:0xc96f5a, belly:0xf6ddc8, fight:0.9 },
  { id:'sturgeon',name:'Stone Sturgeon',  latin:'Acipenser saxum',   rarity:'Rare',      weight:[3.0,9.0],  value:118, depth:2, color:0x7a7f7a, belly:0xe2e0d2, fight:1.0 },
  { id:'koi',     name:'Gilded Koi',      latin:'Cyprinus aurum',    rarity:'Epic',      weight:[0.8,2.4],  value:260, depth:1, color:0xf2a541, belly:0xfff1d6, fight:0.75 },
  { id:'moon',    name:'Moon Eel',        latin:'Anguilla luna',     rarity:'Epic',      weight:[0.6,1.8],  value:300, depth:2, color:0x9fb6d8, belly:0xeef2ff, fight:0.95 },
  { id:'ledger',  name:'The Ledger Fish', latin:'Piscis rationis',   rarity:'Legendary', weight:[2.0,4.5],  value:520, depth:2, color:0x14535e, belly:0xffd75e, fight:1.25 },
];

export const RARITY_WEIGHT = { Common: 100, Uncommon: 42, Rare: 16, Epic: 5, Legendary: 1.1 };

export const LURES = [
  { id:'worm',    name:'Garden Worm',    price:0,   desc:'Honest bait. Shallows love it.',        shallow:1.5, deep:0.6, rare:0.8 },
  { id:'spinner', name:'Copper Spinner', price:90,  desc:'Flash for trout and bass mid-water.',   shallow:0.9, deep:1.0, rare:1.1 },
  { id:'minnow',  name:'Glass Minnow',   price:220, desc:'A ghost of a fish. Pike cannot resist.',shallow:1.1, deep:1.3, rare:1.5 },
  { id:'ledger',  name:'Marta\'s Ledger Lure', price:480, desc:'Her own pattern. The deep ones know it.', shallow:0.7, deep:1.8, rare:2.4 },
];

export const RODS = [
  { id:'willow', name:'Willow Rod',   price:0,   desc:'Bends like a promise. Line breaks at 100 tension.', strength:1.0, reel:1.0 },
  { id:'ash',    name:'Ashwood Rod',  price:260, desc:'+35% line strength, faster reel.',                 strength:1.35, reel:1.2 },
  { id:'carbon', name:'Carbon Rod',   price:640, desc:'+80% line strength. Lands the legends.',           strength:1.8, reel:1.45 },
];

export const MARTA_NOTES = [
  'Marta fished this dock for forty summers. Her book is the one to beat.',
  'Day one. The lake is listening.',
  'Rain on the ledger page never stopped her.',
  'Halfway. Her total looks smaller from here.',
  'She wrote: "the deep hole pays those who wait."',
  'Two days left. The ice is thinking about it.',
  'Last day. Write a better ending than hers.',
];
