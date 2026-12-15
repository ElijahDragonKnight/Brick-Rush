const courses = [
  {
    name: 'Stud Valley', mode: 'run', label: 'ON FOOT', length: 570, color: '#ffcf40',
    trim: 0xf5b837, rock: [0x13677c, 0x198897, 0x20a481, 0x65c36d],
    sky: [0x43a8ce, 0xa4e3e8, 0xffe1ab], water: 0x34a7be, theme: 'valley',
    surfaces: [[0, 'asphalt'], [0.31, 'brick'], [0.52, 'asphalt'], [0.76, 'cobble'], [0.93, 'asphalt']],
    layouts: ['dodge jump duck dodge gap jump duck', 'dodge jump duck dodge gap jump slider duck split gap',
      'dodge jump duck gap split slider jump duck dodge gap slider split']
  },
  {
    name: 'Switchback Circuit', mode: 'bike', label: 'MOTORBIKE', length: 890, color: '#ff865b',
    trim: 0xff7b44, rock: [0xa84f45, 0xc76e43, 0xe69c55, 0xf5bd6e],
    sky: [0x65a7d1, 0xf5b690, 0xffd79b], water: 0xe9a576, theme: 'canyon',
    surfaces: [[0, 'dirt'], [0.38, 'gravel'], [0.60, 'dirt'], [0.88, 'asphalt']],
    layouts: ['dodge ramp dodge ramp', 'dodge ramp split ramp slider dodge ramp', 'split ramp dodge slider ramp split ramp slider']
  },
  {
    name: 'Canopy Crossing', mode: 'run', label: 'ON FOOT', length: 650, color: '#a2f181',
    trim: 0xadd45d, rock: [0x263c35, 0x506052, 0x548e50, 0xa0bc63],
    sky: [0x367772, 0x8caf8e, 0xffe7ac], water: 0x267e6e, theme: 'jungle',
    surfaces: [[0, 'planks'], [0.25, 'cobble'], [0.49, 'planks'], [0.76, 'dirt'], [0.92, 'planks']],
    layouts: ['duck gap dodge duck jump gap dodge', 'duck gap slider jump dodge duck gap split jump',
      'duck gap slider jump split duck gap dodge jump slider split gap']
  },
  {
    name: 'Timber Bog', mode: 'truck', label: 'MONSTER TRUCK', length: 890, color: '#a8d570',
    trim: 0xe4aa50, rock: [0x344634, 0x52563b, 0x557342, 0x9ba85b],
    sky: [0x6b9e96, 0xbbcfa9, 0xffd994], water: 0x52796e, theme: 'bog',
    surfaces: [[0, 'mud'], [0.24, 'dirt'], [0.34, 'mud'], [0.65, 'planks'], [0.71, 'mud'], [0.94, 'dirt']],
    layouts: ['crates dodge ramp mud split ramp', 'crates split ramp mud dodge crates ramp slider',
      'crates split ramp mud slider ramp split mud crates ramp']
  },
  {
    name: 'Frostline Sprint', mode: 'run', label: 'ON FOOT', length: 720, color: '#9eeaef',
    trim: 0x71d8df, rock: [0x5588ad, 0x83b4cb, 0xb4dbe3, 0xe4f6ee],
    sky: [0x5599cf, 0xafdbe9, 0xe0f3e0], water: 0x8fc4d9, theme: 'ice',
    surfaces: [[0, 'snow'], [0.20, 'ice'], [0.34, 'snow'], [0.51, 'ice'], [0.67, 'cobble'], [0.82, 'snow']],
    layouts: ['jump ice dodge gap duck ice jump', 'jump ice dodge gap duck slider jump ice split gap',
      'jump ice split gap duck slider jump dodge ice gap split duck']
  },
  {
    name: 'Skyline Runway', mode: 'plane', label: 'AEROPLANE', length: 1280, color: '#b4c6ff',
    trim: 0x80bbff, rock: [0x879dc5, 0xa7b8db, 0xc7d5ea, 0xf4ecdf],
    sky: [0x557fca, 0xb2d7f3, 0xffe7cb], water: 0x9bbee1, theme: 'sky',
    surfaces: [[0, 'concrete']], layouts: []
  },
  {
    name: 'Crown Causeway', mode: 'run', label: 'ON FOOT', length: 860, color: '#ffab66',
    trim: 0xffac42, rock: [0x292530, 0x3a3441, 0x51434a, 0x765058],
    sky: [0x241c30, 0x7f423e, 0xffb273], water: 0xff6a23, theme: 'foundry',
    surfaces: [[0, 'brick'], [0.22, 'dirt'], [0.41, 'cobble'], [0.59, 'brick'], [0.76, 'asphalt'], [0.89, 'brick']],
    layouts: ['dodge duck gap jump dodge duck gap', 'dodge duck gap slider jump split duck dodge gap jump',
      'dodge duck gap slider split jump duck dodge gap jump split slider']
  },
  {
    name: 'Breakwater Bay', mode: 'boat', label: 'SPEEDBOAT', length: 980, color: '#68e5eb',
    trim: 0x6fe5df, rock: [0x187886, 0x25929c, 0x66b59b, 0xe2c78a],
    sky: [0x4b9cce, 0xaee4df, 0xffe4ad], water: 0x208fac, theme: 'harbor',
    surfaces: [[0, 'water']],
    layouts: ['dodge wake split dodge wake', 'dodge split wake slider dodge split wake',
      'dodge wake split slider split dodge wake slider']
  },
  {
    name: 'Moonlit Ramparts', mode: 'run', label: 'ON FOOT', length: 980, color: '#ffe198',
    trim: 0xc5a568, rock: [0x29334e, 0x495775, 0x65748e, 0x8f9ab1],
    sky: [0x141d40, 0x4a537b, 0xe0ebff], water: 0x28395c, theme: 'castle',
    surfaces: [[0, 'brick'], [0.17, 'planks'], [0.36, 'cobble'], [0.55, 'dirt'], [0.73, 'asphalt'], [0.89, 'brick']],
    layouts: ['jump slider doubleGap duck split jump dodge gap', 'jump slider doubleGap duck dodge slider gap split jump doubleGap duck',
      'jump slider doubleGap duck split slider doubleGap dodge jump duck slider gap']
  },
  {
    name: 'Coral Deep', mode: 'swim', label: 'UNDERWATER SWIM', length: 940, color: '#6ff9e4',
    trim: 0x69ecce, rock: [0x244e58, 0x3b7170, 0x54938a, 0x88c1a5],
    sky: [0x42adba, 0x176276, 0x102c49], water: 0x418f9e, theme: 'reef',
    surfaces: [[0, 'ocean']], layouts: []
  },
  {
    name: 'Victory Rush', mode: 'run', label: 'ON FOOT', length: 1080, color: '#ffdb88',
    trim: 0xc89e58, rock: [0x79635a, 0xaf805d, 0xd6a77e, 0xf0d8ac],
    sky: [0x5790c0, 0xe4b899, 0xffe3ab], water: 0xd1ac84, theme: 'roman',
    surfaces: [[0, 'cobble'], [0.16, 'brick'], [0.36, 'planks'], [0.52, 'gravel'], [0.71, 'cobble'], [0.87, 'brick']],
    layouts: ['jump duck slider doubleGap dodge jump gap split', 'jump duck slider doubleGap split jump dodge gap slider duck',
      'jump duck slider doubleGap split jump dodge slider duck gap doubleGap split']
  }
];

const marsCourses = [
  {
    name: 'Ares Landing', mode: 'run', label: 'ON FOOT · LOW-G', length: 650, color: '#ff784f',
    trim: 0xf46036, rock: [0x6d291f, 0x8f3726, 0xb84a32, 0xd96846],
    sky: [0x2b1216, 0x8e3b2e, 0xff9b6a], water: 0x521d18, theme: 'mars', world: 2,
    surfaces: [[0, 'regolith'], [0.35, 'basalt'], [0.65, 'regolith'], [0.90, 'concrete']],
    layouts: ['dodge jump duck dodge gap jump duck', 'dodge jump duck dodge gap jump slider duck split gap',
      'dodge jump duck gap split slider jump duck dodge gap slider split']
  },
  {
    name: 'Olympus Ridge', mode: 'bike', label: 'MARS ROVER BIKE', length: 960, color: '#ff9466',
    trim: 0xff7b44, rock: [0x59211b, 0x7c2e22, 0xa8432d, 0xd4603e],
    sky: [0x1f0d14, 0x783226, 0xf78c5c], water: 0x451714, theme: 'mars', world: 2,
    surfaces: [[0, 'regolith'], [0.40, 'gravel'], [0.70, 'regolith'], [0.90, 'basalt']],
    layouts: ['dodge ramp dodge ramp', 'dodge ramp split ramp slider dodge ramp', 'split ramp dodge slider ramp split ramp slider']
  },
  {
    name: 'Valles Marineris', mode: 'run', label: 'ON FOOT · LOW-G', length: 740, color: '#ffaa70',
    trim: 0xe67e45, rock: [0x5e231c, 0x803224, 0xad4932, 0xd96e4b],
    sky: [0x33151a, 0x9c4533, 0xffad7a], water: 0x4d1a16, theme: 'mars', world: 2,
    surfaces: [[0, 'basalt'], [0.30, 'regolith'], [0.60, 'basalt'], [0.85, 'regolith']],
    layouts: ['duck gap dodge duck jump gap dodge', 'duck gap slider jump dodge duck gap split jump',
      'duck gap slider jump split duck gap dodge jump slider split gap']
  },
  {
    name: 'Crater Crawler', mode: 'truck', label: 'HEAVY ROVER', length: 960, color: '#f2855e',
    trim: 0xd95f36, rock: [0x4a1c18, 0x6b2820, 0x913929, 0xbd533a],
    sky: [0x261015, 0x7a3327, 0xf28759], water: 0x3d1512, theme: 'mars', world: 2,
    surfaces: [[0, 'regolith'], [0.25, 'basalt'], [0.55, 'regolith'], [0.85, 'basalt']],
    layouts: ['crates dodge ramp mud split ramp', 'crates split ramp mud dodge crates ramp slider',
      'crates split ramp mud slider ramp split mud crates ramp']
  },
  {
    name: 'Polar Ice Cap', mode: 'run', label: 'ON FOOT · LOW-G', length: 800, color: '#ffb8a8',
    trim: 0xe88d7d, rock: [0x6b2f2c, 0x8f423c, 0xb85c52, 0xe89c90],
    sky: [0x381920, 0xa8524a, 0xffc7ba], water: 0x5c2522, theme: 'mars', world: 2,
    surfaces: [[0, 'snow'], [0.25, 'ice'], [0.50, 'regolith'], [0.75, 'ice'], [0.90, 'snow']],
    layouts: ['jump ice dodge gap duck ice jump', 'jump ice dodge gap duck slider jump ice split gap',
      'jump ice split gap duck slider jump dodge ice gap split duck']
  },
  {
    name: 'Phobos Orbit', mode: 'plane', label: 'STARFIGHTER', length: 1380, color: '#ff8577',
    trim: 0xff5e4d, rock: [0x3d181a, 0x5e2424, 0x873532, 0xb84c44],
    sky: [0x0d0814, 0x4f2026, 0xe86b58], water: 0x2b1014, theme: 'mars', world: 2,
    surfaces: [[0, 'basalt']], layouts: []
  },
  {
    name: 'Dust Storm Alley', mode: 'run', label: 'ON FOOT · LOW-G', length: 920, color: '#ff9659',
    trim: 0xe86b2c, rock: [0x66271b, 0x8c3723, 0xb54b2f, 0xe06a43],
    sky: [0x3d1814, 0xa8472c, 0xffa066], water: 0x541e15, theme: 'mars', world: 2,
    surfaces: [[0, 'regolith'], [0.30, 'gravel'], [0.65, 'regolith'], [0.88, 'basalt']],
    layouts: ['dodge duck gap jump dodge duck gap', 'dodge duck gap slider jump split duck dodge gap jump',
      'dodge duck gap slider split jump duck dodge gap jump split slider']
  },
  {
    name: 'Methane Sea', mode: 'boat', label: 'HOVERCRAFT', length: 1050, color: '#ffaa66',
    trim: 0xf58236, rock: [0x4f1e1a, 0x732c24, 0x9c3f30, 0xc95b42],
    sky: [0x241016, 0x7d352a, 0xf7945e], water: 0x9e3b24, theme: 'mars', world: 2,
    surfaces: [[0, 'methane']],
    layouts: ['dodge wake split dodge wake', 'dodge split wake slider dodge split wake',
      'dodge wake split slider split dodge wake slider']
  },
  {
    name: 'Cydonia Ruins', mode: 'run', label: 'ON FOOT · LOW-G', length: 1040, color: '#ffc285',
    trim: 0xd98a45, rock: [0x54221d, 0x783228, 0xa14737, 0xcf664e],
    sky: [0x1c0c14, 0x6b2c28, 0xf28c68], water: 0x421816, theme: 'mars', world: 2,
    surfaces: [[0, 'basalt'], [0.25, 'cobble'], [0.55, 'regolith'], [0.80, 'basalt']],
    layouts: ['jump slider doubleGap duck split jump dodge gap', 'jump slider doubleGap duck dodge slider gap split jump doubleGap duck',
      'jump slider doubleGap duck split slider doubleGap dodge jump duck slider gap']
  },
  {
    name: 'Subsurface Aquifer', mode: 'swim', label: 'CRYO-SUB DIVE', length: 1000, color: '#ff9e8a',
    trim: 0xf06e56, rock: [0x3b181c, 0x592528, 0x7d3538, 0xa84c4c],
    sky: [0x4a1d24, 0x260e14, 0x12060a], water: 0x5e2428, theme: 'mars', world: 2,
Use code with caution.
surfaces: [[0, 'aquifer']], layouts: []
},
{
name: 'Red Planet Finale', mode: 'run', label: 'ON FOOT · LOW-G', length: 1160, color: '#ffd175',
trim: 0xf59e3d, rock: [0x63251d, 0x8a3527, 0xb54b34, 0xe36b49],
sky: [0x291017, 0x8f382b, 0xffa66b], water: 0x4a1915, theme: 'mars', world: 2,
surfaces: [[0, 'basalt'], [0.20, 'regolith'], [0.45, 'concrete'], [0.70, 'basalt'], [0.90, 'regolith']],
layouts: ['jump duck slider doubleGap dodge jump gap split', 'jump duck slider doubleGap split jump dodge gap slider duck',
'jump duck slider doubleGap split jump dodge slider duck gap doubleGap split']
}
];
export const DIFFICULTIES = {
easy: { label: 'Easy', detail: 'More time and wider openings', level: 0, spacing:, slider: 1.57, gateCount: 10 },
medium: { label: 'Medium', detail: 'Tighter timing and more obstacles', level: 1, spacing:, slider: 2.18, gateCount: 14 },
hard: { label: 'Hard', detail: 'Aim for every blue clock', level: 2, spacing: [18.7, 32.5, 33, 34.5], slider: 2.72, gateCount: 18 }
};
const CLOCK_BUDGETS = {
easy: [[21, 8], [25, 9], [21, 8], [22, 8], [23, 7], [23, 7], [21, 7], [23, 9], [23, 7], [24, 7], [25, 7]],
medium: [[16, 6], [16, 7], [17, 6], [18, 6], [17, 6], [16, 6], [16, 6], [15, 8], [20, 6], [17, 6], [23, 6]]
};
const HARD_CLOCK_BUDGETS = [
[5, 10, 3, 9, 6, 8, 9, null],
,
[5, 7, 7, 8, 7, 4, 9, 10, null],
[7, 17, null, 7, 6, 6, 7, 11, null],
,
,
[5, 8, 6, 5, 9, 6, 9, 4, 5, 10, 8, null],
[7, 8, 9, 9, 9, 10, null],
[5, 6, 8, 7, 6, 7, 7, 8, 7, 5, 9, 9, null],
[6, 6, 7, 6, 10, 7, 7, 8, null],
[5, 9, 5, 8, 6, 14, null, 10, null, 11, 8, 12, 5]
];
export const SURFACES = {
water: { name: 'Bay Water', color: '#308eab', mark: 0xa1eff4, grip: 0.76, pace: 1, roughness: 0.46 },
ocean: { name: 'Open Ocean', color: '#176276', mark: 0x91efdb, grip: 1, pace: 1, roughness: 0.54 },
methane: { name: 'Liquid Methane', color: '#9e3b24', mark: 0xffb380, grip: 0.78, pace: 1, roughness: 0.46 },
aquifer: { name: 'Sub-Ice Aquifer', color: '#4a1d24', mark: 0xff9e8a, grip: 1, pace: 1, roughness: 0.54 },
regolith: { name: 'Martian Regolith', color: '#a8432d', mark: 0xff9d76, grip: 0.80, pace: 0.98, roughness: 0.90 },
basalt: { name: 'Volcanic Basalt', color: '#3d282c', mark: 0xd9735b, grip: 1.06, pace: 1, roughness: 0.78 },
asphalt: { name: 'Asphalt', color: '#465265', mark: 0xb0bac8, grip: 1.12, pace: 1, roughness: 0.75 },
mud: { name: 'Damp Track', color: '#755033', mark: 0xb78c58, grip: 0.73, pace: 0.95, roughness: 0.83 },
deepMud: { name: 'Deep Mud', color: '#36261e', mark: 0xac7b50, grip: 0.43, pace: 0.39, roughness: 0.29 },
dirt: { name: 'Packed Dirt', color: '#ac7148', mark: 0xeabd8a, grip: 0.72, pace: 0.96, roughness: 0.92 },
gravel: { name: 'Loose Gravel', color: '#7d7681', mark: 0xcfbda8, grip: 0.66, pace: 0.95, roughness: 0.95 },
cobble: { name: 'Cobblestone', color: '#697687', mark: 0xb4bfcb, grip: 0.89, pace: 0.97, roughness: 0.84 },
planks: { name: 'Timber Deck', color: '#975a3d', mark: 0xd89d63, grip: 0.93, pace: 1, roughness: 0.82 },
snow: { name: 'Packed Snow', color: '#b8d7e1', mark: 0xe4f5fb, grip: 0.73, pace: 0.96, roughness: 0.89 },
ice: { name: 'Glacial Ice', color: '#69b5d4', mark: 0xd0f5ff, grip: 0.33, pace: 1, roughness: 0.27 },
concrete: { name: 'Runway Concrete', color: '#7a829b', mark: 0xeae8df, grip: 1.04, pace: 1, roughness: 0.80 },
brick: { name: 'Fired Brick', color: '#a25e53', mark: 0xf1b997, grip: 0.93, pace: 0.99, roughness: 0.85 }
};
export const SLIDE_DEPTH = 1.64;
export const SWIM_DEPTH = { start: -6.8, shallow: -2.45, deep: -12.8, seabed: -15.6 };
export const HINTS = {
jump: ['JUMP', 'Space'], duck: ['SLIDE', 'Hold S / ↓'],
dodge: ['STEER AROUND', 'A D / ← →'], split: ['THREAD THE MIDDLE', 'A D / ← →'],
animal: ['ANIMAL CROSSING', 'Steer around'], wake: ['CHOPPY WATER', 'Steer early'],
gap: ['JUMP THE GAP', 'Space'], doubleGap: ['DOUBLE GAP', 'Jump, land, jump again'], slider: ['TIME YOUR LINE', 'A D / ← →'],
ramp: ['KEEP YOUR SPEED', 'W / ↑'], crates: ['SMASH THROUGH', 'W / ↑'],
mud: ['DEEP MUD', 'Steer onto the dry side'], bogged: ['BOGGED DOWN', 'Steer out of the mud'],
rampLeft: ['RAMP LEFT', 'Line up and accelerate'], rampRight: ['RAMP RIGHT', 'Line up and accelerate'],
ice: ['ICE AHEAD', 'Steer early'], gate: ['FLY THROUGH THE GATE', 'W S / ↑ ↓'], land: ['DESCEND TO LAND', 'S / ↓'],
swimGate: ['SWIM THROUGH THE GATE', 'W / ↑ Rise · S / ↓ Dive']
};
export const PACE_BENCHMARK = { run: 11.85, bike: 23.4, truck: 17.4, plane: 23.8, boat: 24.7, swim: 17.4 };
export const TRUCK_RAMP_SHOULDER = 0.8;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const mix = (from, to, blend) => from + (to - from) * blend;
function makeObstacles(base, index, difficulty) {
if (base.mode === 'plane' || base.mode === 'swim') return [];
const { level, spacing } = difficulty;
const pattern = base.layouts[level].split(' ');
const distance = spacing[{ run: 0, bike: 1, truck: 2, boat: 3 }[base.mode]];
const obstacles = [];
let s = base.mode === 'run' ? 24 : 33;
let ordinal = 0;
let side = index % 2 ? 1 : -1;
const end = base.length - (base.mode === 'run' ? 16 : 26);
while (s < end) {
const type = pattern[ordinal % pattern.length];
const sway = Math.sin(ordinal * 2.11 + index) * (level === 0 ? 3.8 : 2.7);
if (type === 'doubleGap') {
const separation = [15.6, 14.0, 12.6][level];
const width = [3.35, 4.25, 4.9][level];
if (s + separation < end) {
obstacles.push({ s, type: 'gap', value: width, pair: 1 }, { s: s + separation, type: 'gap', value: width, pair: 2 });
} else {
obstacles.push({ s, type: 'gap', value: width });
}
s += distance + sway + [0, 4, 9][level];
ordinal++;
continue;
}
let value = 0;
if (type === 'dodge') {
value = side * (base.mode === 'boat' ? 3.35 : base.mode === 'truck' ? 2.32 : 2.13);
side *= -1;
}
if (type === 'crates') value = Math.sin(ordinal * 1.78) * 1.2;
if (type === 'gap') value = [3.55, 4.75, 5.75][level] + Math.sin(ordinal * 1.5) * 0.25;
if (type === 'mud') {
value = side * 1.9;
side *= -1;
}
if (type === 'ramp') value = (base.mode === 'truck' ? [8.5, 9.5, 10.5] : [4.8, 6.35, 7.7])[level];
obstacles.push({ s, type, value });
s += distance + sway;
ordinal++;
}
return obstacles;
}
function makeGates(base, difficulty) {
const { level, gateCount } = difficulty;
if (base.mode === 'swim') {
const count = [10, 13, 16][level];
const heights = [-6.8, -9.5, -5.1, -7.7, -4.4, -10.8, -6.8, -10.2, -4.7];
const offsets = [0, -3.8, 2.9, 4.0, -2.6, 0.8, 3.2, -4.0, -1.2];
return Array.from({ length: count }, (, i) => ({
s: 49 + i * ((base.length - 72) / (count - 1)),
offset: offsets[i % offsets.length] * [0.54, 0.81, 1][level],
height: mix(SWIM_DEPTH.start, heights[i % heights.length], [0.66, 0.87, 1][level]),
width: [9.0, 7.2, 5.8][level], opening: [5.3, 4.35, 3.6][level]
}));
}
if (base.mode !== 'plane') return [];
const heights = level === 0 ? [4.6, 6.5, 6.9, 5.0, 7.7] : level === 1
? [5.2, 8.4, 10.5, 6.8, 9.7, 5.8, 10.9] : [5.8, 10.9, 7.4, 11.8, 4.4, 9.4, 6.0, 10.5, 4.9];
const offsets = level === 0 ? [0, -1.9, 2.2, 1.4, -1.1] : level === 1
? [0, -3.3, 3.0, 2.2, -2.9, -1.5, 1.8] : [-0.6, 3.9, -4.1, 1.8, -3.6, 4.2, -1.7, 2.4];
return Array.from({ length: gateCount }, (, index) => ({
s: 64 + index * ((base.length - 166) / (gateCount - 1)),
offset: index === gateCount - 1 ? 0.5 : offsets[index % offsets.length],
height: index === gateCount - 1 ? 4.4 : heights[index % heights.length],
width: [9.8, 8.4, 7.14][level],
opening: [5.65, 4.7, 3.95][level]
}));
}
const INCLINES = [
[[0.018, 82, 4.3], [0.23, 80, -1.5], [0.42, 112, 5.0], [0.69, 92, 4.8], [0.87, 58, 2.2]],
[[0.025, 120, 5.2], [0.22, 95, -2.1], [0.39, 128, 6.5], [0.56, 104, 4.4], [0.72, 118, 6.0], [0.88, 81, 3.0]],
[[0.028, 94, 5.3], [0.23, 89, 3.5], [0.41, 104, -1.6], [0.61, 122, 6.2], [0.85, 83, 3.5]],
[[0.014, 80, 6.9], [0.12, 82, 5.1], [0.23, 94, 8.4], [0.36, 85, -3.1], [0.47, 97, 8.1],
[0.60, 85, 7.4], [0.71, 99, 9.1], [0.84, 89, 8.0], [0.94, 43, 2.7]],
[[0.022, 96, 4.0], [0.21, 112, 5.5], [0.42, 90, -1.8], [0.58, 118, 5.5], [0.81, 119, 4.4]],
[],
[[0.020, 112, 4.8], [0.20, 96, -1.4], [0.35, 118, 6.3], [0.53, 110, 4.0], [0.69, 124, 6.2], [0.87, 89, 4.4]],
[],
[[0.017, 108, 4.8], [0.16, 124, 6.0], [0.32, 107, -1.8], [0.48, 140, 7.1], [0.69, 119, 6.6], [0.86, 112, 5.4]],
[],
[[0.015, 125, 4.7], [0.15, 134, 6.5], [0.32, 119, -2.8], [0.47, 163, 7.3], [0.65, 152, 5.1], [0.81, 159, 7.6]]
];
export const ANIMALS = {
chicken: { width: 0.89, height: 0.98, depth: 0.63, pace: 3.6, main: 0xf7efe3, shade: 0xffd369 },
pig: { width: 1.32, height: 0.86, depth: 0.76, pace: 3.0, main: 0xf498a9, shade: 0xc9617e },
sheep: { width: 1.41, height: 1.10, depth: 0.80, pace: 2.8, main: 0xebebdf, shade: 0x414655 },
cow: { width: 1.73, height: 1.27, depth: 0.88, pace: 2.6, main: 0xe6e1d0, shade: 0x59463b },
monkey: { width: 1.41, height: 1.10, depth: 0.80, pace: 2.8, main: 0x99583e, shade: 0xe9b078 },
toucan: { width: 0.89, height: 0.98, depth: 0.63, pace: 3.6, main: 0x23364a, shade: 0xffaa30 },
salamander: { width: 1.32, height: 0.86, depth: 0.76, pace: 3.0, main: 0xe04b38, shade: 0xffb653 },
emberBeetle: { width: 0.89, height: 0.98, depth: 0.63, pace: 3.6, main: 0x472f46, shade: 0xff9742 },
hound: { width: 1.73, height: 1.27, depth: 0.88, pace: 2.6, main: 0xa96d47, shade: 0x5e3b33 },
cat: { width: 1.41, height: 1.10, depth: 0.80, pace: 2.8, main: 0x9dabc7, shade: 0x535e83 }
};
function makeCrossings(stage) {
if (stage.mode === 'plane' || stage.mode === 'boat' || stage.mode === 'swim') return [];
const kinds = stage.world === 2
? [
['emberBeetle', 'salamander'], ['emberBeetle', 'salamander'], ['salamander', 'emberBeetle'],
['emberBeetle', 'salamander'], ['emberBeetle'], [], ['salamander', 'emberBeetle'], [],
['emberBeetle', 'salamander'], [], ['salamander', 'emberBeetle']
][stage.index]
: [
['chicken', 'pig', 'sheep'], ['chicken', 'cow', 'pig'], ['monkey', 'pig', 'toucan'],
['cow', 'sheep', 'pig'], ['sheep', 'cow'], [], ['salamander', 'emberBeetle', 'sheep', 'cow'], [], ['hound', 'chicken', 'cat', 'pig'],
[], ['sheep', 'cat', 'chicken']
][stage.index];
const run = stage.mode === 'run';
const interval = (run ? 72 : 118) - stage.level * (run ? 13 : 21);
const crossings = [];
let previous = run ? -12 : -28;
for (let i = 0; i < stage.obstacles.length - 1; i++) {
const a = stage.obstacles[i];
const b = stage.obstacles[i + 1];
const s = (a.s + b.s) / 2;
if (s < (run ? 35 : 53) || s - previous < interval || b.s - a.s < (run ? 15 : 25)) continue;
if (a.type === 'gap' && s < a.s + a.value + 5.5) continue;
if (a.type === 'ramp' && s - a.s < (run ? 15 : 22)) continue;
if (b.type === 'ramp' && b.s - s < (stage.mode === 'truck' && stage.level === 2 ? 24 : 13.8)) continue;
const ordinal = crossings.length;
crossings.push({ s, kind: kinds[ordinal % kinds.length], side: ordinal % 2 ? -1 : 1,
phase: ordinal * 1.17 + stage.index * 0.50 + stage.level * 0.63 });
previous = s;
}
return crossings;
}
export function animalPose(stage, entry, elapsed) {
const animal = ANIMALS[entry.kind];
const verge = stage.width / 2 + 0.62;
const crossingTime = verge * 2 / animal.pace;
const waiting = [2.35, 1.58, 1.05][stage.level];
const halfCycle = waiting + crossingTime;
const phase = (elapsed + entry.phase) % (halfCycle * 2);
const direction = phase < halfCycle ? entry.side : -entry.side;
const legTime = phase % halfCycle;
const amount = clamp((legTime - waiting) / crossingTime, 0, 1);
const offset = direction * (amount * 2 - 1) * verge;
const walking = legTime > waiting && amount < 1;
return { x: centerAt(stage, entry.s) + offset, direction, walking, speed: walking ? direction * animal.pace : 0 };
}
function makeClocks(stage, expected, budget) {
const medium = stage.key === 'medium';
const hard = stage.key === 'hard';
const truck = stage.mode === 'truck';
const roman = medium && stage.theme === 'roman';
const canopy = medium && stage.theme === 'jungle';
const count = Math.max(6, Math.round(expected / 7.5) + 1) + (medium ? 1 : 0);
const secondsFor = index => hard ? budget[index + 1] : index === count - 1 ? null : budget[1];
if (stage.mode === 'plane' || stage.mode === 'swim') {
return Array.from({ length: count }, (_, index) => {
const gate = stage.gates[Math.round(index * (stage.gates.length - 1) / (count - 1))];
return { s: gate.s, offset: gate.offset, lift: gate.height + 0.46, seconds: secondsFor(index) };
});
}
const run = stage.mode === 'run';
const first = run ? 33 : 55;
const last = stage.length - (run ? 26 : 44);
const lanes = [[0, -1.0, 1.15, 0], [0, 1.55, -1.65, 0, 1.70], [0, 2.04, -2.05, 1.92, -1.91]][stage.level];
const obstacleClearance = hard ? (run ? 6.7 : 10.5) : (run ? 4.4 : 7.0);
const crossingClearance = hard ? (run ? 7.3 : 11.5) : (run ? 5.0 : 8.0);
const rampClearance = truck ? (hard ? 15 : 16)
: stage.mode === 'bike' && !medium ? (hard ? 23 : 22) : hard ? 16 : 13;
const landingClearance = { ramp: rampClearance, gap: hard ? 7.5 : 4.9 };
const obstacleTails = hard || roman || canopy ? { slider: run ? 11.5 : 16, jump: 9.5 }
: stage.mode === 'boat' ? { slider: 18 } : stage.mode === 'truck' ? { slider: 15 } : {};
const safe = [];
for (let s = 12; s < stage.length - 12; s += 0.5) {
if (stage.obstacles.some(item => {
const span = item.type === 'ramp' ? (truck ? (hard ? 15 : 21) : 13) : item.type === 'gap' ? 6.4 : obstacleClearance;
const landing = landingClearance[item.type];
const tail = item.pair === 1 ? 16 : item.type === 'mud' ? 12
: landing === undefined ? (obstacleTails[item.type] ?? span) : item.value + landing;
return s >= item.s - span && s <= item.s + tail;
})) continue;
if (stage.crossings.some(item => Math.abs(item.s - s) < crossingClearance)) continue;
safe.push(s);
}
const clocks = [];
for (let i = 0; i < count; i++) {
const highlighted = stage.index === 0 && i === 1 && stage.world !== 2;
const romanOpening = stage.theme === 'roman' && !hard && i === 0;
const target = highlighted ? [114, 89, 146][stage.level]
: romanOpening ? 37 : mix(first, last, i / (count - 1));
let best;
for (const s of safe) {
if (clocks.length && s < clocks.at(-1).s + 15) continue;
if (best === undefined || Math.abs(s - target) < Math.abs(best - target)) best = s;
}
if (best === undefined) continue;
let offset = highlighted ? 0 : lanes[i % lanes.length];
if (!highlighted) {
const dodge = stage.obstacles.find(item => item.type === 'dodge' && Math.abs(item.s - best) < (run ? 13 : 19));
const onBlockedSide = dodge && Math.sign(dodge.value) === Math.sign(offset) && Math.abs(dodge.s - best) < (run ? 8 : 11);
if (dodge && (hard || roman || onBlockedSide)) offset = -Math.sign(dodge.value) * 1.92;
if (canopy && stage.obstacles.some(item => item.type === 'jump' && best - item.s > 0 && best - item.s < 16)) offset = 0;
}
if (truck && hard) {
const ramp = stage.ramps.find(item => best < item.start && item.start - best < 12);
const patch = stage.mudPatches.find(item => item.width < stage.width && best > item.start - 7 && best < item.end + 9);
if (patch) offset = -Math.sign(patch.offset) * 2.5;
if (ramp) offset = ramp.offset;
}
const clock = { s: best, offset, lift: 0.84, seconds: secondsFor(clocks.length) };
if (highlighted || romanOpening) clock.highlighted = true;
clocks.push(clock);
}
return clocks;
}
function makeStage(base, index, difficulty, key) {
const { level } = difficulty;
const width = { run: 8.6, bike: 9.3, truck: 10.2, plane: 10.4, boat: 13.2, swim: 19.6 }[base.mode];
const truck = base.mode === 'truck';
const rampLength = truck ? 11 : 6;
const rampHeight = (truck ? [2.10, 2.45, 2.75] : [1.58, 1.75, 1.95])[level];
const obstacles = makeObstacles(base, index, difficulty);
const gaps = obstacles.filter(item => item.type === 'gap' || (!truck && item.type === 'ramp'))
.map(item => ({ start: item.s, end: item.s + item.value }));
const ramps = obstacles.filter(item => item.type === 'ramp')
.map((item, i) => ({ start: item.s - rampLength, end: item.s, height: rampHeight,
...(truck && { width: [4.8, 4.55, 4.30][level], offset: i % 2 ? -1.68 : 1.68 }) }));
const mudPatches = truck ? [
{ start: 18, end: 27, width: 3.75, offset: -2.55 },
...obstacles.filter(item => item.type === 'ramp').map(item => ({
start: item.s + 0.22, end: item.s + item.value, width, offset: 0
})),
...obstacles.filter(item => item.type === 'mud').map(item => ({
start: item.s - 5, end: item.s + [8, 9, 10][level], width: [5.2, 5.8, 6.35][level], offset: item.value
}))
] : [];
const gates = makeGates(base, difficulty);
const sections = base.surfaces.map(([start, kind]) => ({ s: start * base.length, kind }));
const expected = base.length / PACE_BENCHMARK[base.mode];
const budget = key === 'hard' ? HARD_CLOCK_BUDGETS[index] : CLOCK_BUDGETS[key][index];
const time = budget[0] + (base.world === 2 ? 2 : 0);
const hills = INCLINES[index].map(([ratio, span, rise]) => ({ start: ratio * base.length,
end: Math.min(ratio * base.length + span, base.length - 10), rise }));
const stage = { world: 1, ...base, index, key, level, time, width, obstacles, gaps, ramps, mudPatches, gates, sections, hills,
landingStart: base.length - [84, 72, 66][level], sliderSpeed: difficulty.slider };
stage.crossings = makeCrossings(stage);
stage.clocks = makeClocks(stage, expected, budget).filter(clock => clock.seconds !== null);
return stage;
}
export const CIRCUITS = Object.fromEntries(Object.entries(DIFFICULTIES).map(([key, difficulty]) =>
[key, courses.map((base, index) => makeStage(base, index, difficulty, key))]));
export const MARS_CIRCUITS = Object.fromEntries(Object.entries(DIFFICULTIES).map(([key, difficulty]) =>
[key, marsCourses.map((base, index) => makeStage(base, index, difficulty, key))]));
export function surfaceKindAt(stage, s) {
for (let i = stage.sections.length - 1; i > 0; i--) {
if (s >= stage.sections[i].s) return stage.sections[i].kind;
}
return stage.sections[0].kind;
}
export function mudEdgesAt(stage, patch, s) {
const taper = 1 - clamp(Math.min(s - patch.start, patch.end - s) / 2.2, 0, 1);
const half = patch.width / 2 - taper * (patch.width === stage.width ? 0.55 : 1.12);
const wiggle = Math.sin(s * 0.95) * 0.16;
return [Math.max(-stage.width / 2, patch.offset - half + wiggle),
Math.min(stage.width / 2, patch.offset + half + wiggle)];
}
export function inDeepMud(stage, s, offset) {
return stage.mudPatches.some(patch => {
if (s < patch.start || s > patch.end) return false;
const [left, right] = mudEdgesAt(stage, patch, s);
return offset >= left && offset <= right;
});
}
export function centerAt(stage, s) {
const bend = stage.mode === 'plane' ? 0.55 : stage.mode === 'boat' ? 1.37 : stage.mode === 'swim' ? 0.93 : 1;
const worldShift = stage.world === 2 ? 0.52 : 0.38;
return bend * (6.8 * Math.sin(s / 24) + 3.4 * Math.sin(s / 12.5 + stage.index * worldShift)
- 3.4 * Math.sin(stage.index * worldShift) + 4.3 * Math.sin(s / 69));
}
export function slopeAt(stage, s) {
return (centerAt(stage, s + 0.1) - centerAt(stage, s - 0.1)) * 5;
}
export function heightAt(stage, s) {
let y = 0;
for (const { start, end, rise } of stage.hills) {
if (s <= start || s >= end) continue;
const t = (s - start) / (end - start);
y += rise * Math.sin(Math.PI * t) ** 2;
}
return y;
}
export function gradeAt(stage, s) {
return (heightAt(stage, s + 0.15) - heightAt(stage, s - 0.15)) / 0.30;
}
function rampRise(ramp, s) {
return ramp ? ramp.height * ((s - ramp.start) / (ramp.end - ramp.start)) : 0;
}
function fullWidthRampAt(stage, s) {
return stage.ramps.find(item => item.width === undefined && s >= item.start && s <= item.end);
}
export function truckRampCoverage(ramp, offset) {
if (!ramp) return 0;
const outsideDeck = Math.abs(offset - ramp.offset) - ramp.width / 2;
return 1 - clamp(outsideDeck / TRUCK_RAMP_SHOULDER, 0, 1);
}
export function roadHeightAt(stage, s, ramp = fullWidthRampAt(stage, s), coverage = 1) {
return heightAt(stage, s) + rampRise(ramp, s) * coverage;
}
export function roadGradeAt(stage, s, ramp = fullWidthRampAt(stage, s), coverage = 1) {
return gradeAt(stage, s) + (ramp ? coverage * ramp.height / (ramp.end - ramp.start) : 0);
}
export function runwayAt(stage, s) {
return stage.mode !== 'plane' || s <= 26 || s >= stage.landingStart;
}
export function roadParts(stage) {
if (stage.mode === 'boat' || stage.mode === 'swim') return [];
const edges = new Set([-27, stage.length + 18, 0]);
for (let s = -26; s < stage.length + 18; s += 2.2) edges.add(s);
for (const gap of stage.gaps) {
edges.add(gap.start);
edges.add(gap.end);
}
for (const ramp of stage.ramps) {
if (ramp.width === undefined) edges.add(ramp.start);
}
for (const section of stage.sections) edges.add(section.s);
if (stage.mode === 'plane') {
edges.add(26);
edges.add(stage.landingStart);
}
const points = [...edges].sort((a, b) => a - b);
return points.slice(1).flatMap((end, index) => {
const start = points[index];
const s = (start + end) * 0.5;
if (!runwayAt(stage, s) || stage.gaps.some(gap => s > gap.start && s < gap.end)) return [];
const ramp = fullWidthRampAt(stage, s);
const y0 = heightAt(stage, start) + rampRise(ramp, start);
const y1 = heightAt(stage, end) + rampRise(ramp, end);
return [{ start, end, s, y0, y1, ramp, kind: surfaceKindAt(stage, s) }];
});
}
export function obstacleBoxes(stage, obstacle) {
const { type, value } = obstacle;
if (type === 'jump') {
const h = [0.59, 0.72, 0.86][stage.level];
return [{ x: 0, y: h / 2, w: stage.width - 0.02, h, d: 0.72 }];
}
if (type === 'duck') {
const h = 1.24;
const d = [0.96, 1.28, 1.72][stage.level];
const edge = d / 2 + SLIDE_DEPTH;
const middle = heightAt(stage, obstacle.s);
const rise = Math.max(0, heightAt(stage, obstacle.s - edge) - middle, heightAt(stage, obstacle.s + edge) - middle);
return [{ x: 0, y: [1.26, 1.06, 0.92][stage.level] + h / 2 + rise, w: stage.width, h, d }];
}
if (type === 'dodge') {
const w = (stage.mode === 'boat' ? 6.25 : stage.mode === 'truck' ? 4.8 : 4.45) + (stage.level - 1) * 0.40;
if (stage.mode === 'boat') return [{ x: value, y: 0.41, w, h: 1.12, d: 1.9 }];
return [{ x: value, y: 1.12, w, h: 2.24, d: 1.75 }];
}
if (type === 'split') {
const marine = stage.mode === 'boat';
const openings = marine ? [5.4, 4.4, 3.62] : stage.mode === 'truck' ? [5, 4.4, 3.95] : [4.3, 3.45, 2.75];
const opening = openings[stage.level];
const w = (stage.width - opening) * 0.5;
return [-1, 1].map(side => ({ x: side * (opening / 2 + w / 2), y: marine ? 0.44 : 0.99, w,
h: marine ? 1.05 : 1.98, d: 1.55 }));
}
if (type === 'slider') return stage.mode === 'boat' ? [{ x: 0, y: 0.51, w: 2.6, h: 1.20, d: 1.28 }]
: [{ x: 0, y: 0.94, w: 2.22, h: 1.88, d: 1.12 }];
if (type === 'crates') {
return [-1, 0, 1].map(index => ({ x: value + index * 0.83, y: 0.4, w: 0.77, h: 0.78, d: 0.75 }));
}
return [];
}
export function gateBounds(gate) {
const postWidth = 0.58;
const beamHeight = 0.54;
const boxes = [];
for (const side of [-1, 1]) {
boxes.push({ x: side * (gate.width + postWidth) / 2, y: 0, w: postWidth, h: gate.opening, d: 0.72 });
boxes.push({ x: 0, y: side * (gate.opening + beamHeight) / 2, w: gate.width + postWidth * 2, h: beamHeight, d: 0.72 });
}
return boxes;
}
export function sliderOffset(stage, s, elapsed) {
return Math.sin(elapsed * stage.sliderSpeed + s * 0.04) * (stage.mode === 'boat' ? 3.82 : 2.58);
}
export function sectorName(stage) {
return stage.mode === 'run' ? 'Run' : { bike: 'Bike', truck: 'Truck', plane: 'Flight', boat: 'Boat', swim: 'Swim' }[stage.mode];
}
