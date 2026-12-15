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
