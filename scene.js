import * as THREE from 'three';
import { centerAt, slopeAt, roadParts, obstacleBoxes, gateBounds, sliderOffset, surfaceKindAt, heightAt, roadHeightAt, roadGradeAt, mudEdgesAt, TRUCK_RAMP_SHOULDER, SWIM_DEPTH, animalPose, ANIMALS, SURFACES, clamp, mix } from './course.js';

const C = {
  ink: 0x13202e, rubber: 0x18222e, orange: 0xf14d23, gold: 0xffbd35,
  yellow: 0xffca47, white: 0xfff3d8, blue: 0x1773c1, cyan: 0x68eced, steel: 0xb5ced4
};
const ROMAN = { marble: 0xffedca, limestone: 0xe1b98c, shadow: 0xb48b69, clay: 0xb44f35, wine: 0x8f2d37, gold: 0xdba949 };
const runLighting = {
  jungle: { sky: 0xd0f8e2, ground: 0x637656, sun: 0xffe7ad, ambient: 2.02, direct: 2.75, fog: 138 },
  foundry: { sky: 0xffc7a8, ground: 0xbf634b, sun: 0xffcf96, ambient: 1.72, direct: 2.55, fog: 152 },
  castle: { sky: 0xd2dbff, ground: 0x6d728d, sun: 0xb5ceff, ambient: 1.86, direct: 2.18, fog: 184 },
  reef: { sky: 0xb3ffef, ground: 0x447d95, sun: 0x9afbf4, ambient: 2.28, direct: 2.10, fog: 100 },
  roman: { sky: 0xf1f6ff, ground: 0xbf9775, sun: 0xffe4b6, ambient: 2.0, direct: 2.86, fog: 185 },
  mars: { sky: 0xffb890, ground: 0x4a2a3a, sun: 0xff9a58, ambient: 1.85, direct: 2.7 }
};

function applySkin(root, skin) {
  if (!skin || skin.id === 'classic') return;
  const hsl = {};
  root.traverse(object => {
    const mat = object.isMesh && object.material;
    if (!mat?.color) return;
    mat.color.getHSL(hsl);
    if (hsl.s < 0.3) return;
    if (skin.chrome) {
      mat.color.setHSL(0.6, 0.06, Math.min(0.9, hsl.l + 0.14));
      mat.metalness = 0.85;
      mat.roughness = 0.26;
      return;
    }
    mat.color.setHSL(skin.hue / 360, Math.min(1, hsl.s * skin.sat), clamp(hsl.l + skin.light, 0, 0.95));
    if (skin.metal) {
      mat.metalness = skin.metal;
      mat.roughness = 0.3;
    }
  });
}

function addMarsProps(blocks, stage) {
  const random = randomSource(9100 + stage.index * 37);
  if (stage.mode === 'plane') return;
  for (let s = 38; s < stage.length + 40; s += 52 + random() * 42) {
    const side = random() > 0.5 ? 1 : -1;
    const x = centerAt(stage, s) + side * (stage.width / 2 + 9 + random() * 15);
    const y = heightAt(stage, Math.min(s, stage.length)) - 0.45;
    if (random() > 0.45) {
      blocks.add('cube', 0x2a2328, x, y + 0.5, -s, 7, 1, 7, 0, 0, false);
      blocks.add('round', 0x5a2f6e, x, y + 2.2, -s, 5.6, 3.0, 5.6, 0, 0, false);
      blocks.add('round', 0xff7a2e, x, y + 4.1, -s, 3.0, 1.2, 3.0, 0, 0, false);
    } else {
      const tall = 9 + random() * 8;
      blocks.add('round', 0x2a2328, x, y + tall / 2, -s, 0.55, tall, 0.55, 0, 0, false);
      blocks.add('stud', 0xff3a1f, x, y + tall + 0.2, -s, 1.1, 0.4, 1.1, 0, 0, false);
    }
  }
}
const barrierStyles = {
  jungle: { body: 0x765740, beam: 0x574432, frame: 0x513f32, trim: 0xc8a564, cue: 0xe6c981 },
  foundry: { body: 0x555663, beam: 0x573e45, frame: 0x31333e, trim: 0xe67b3b, cue: 0xffc75e },
  castle: { body: 0x68758c, beam: 0x39465d, frame: 0x8796ae, trim: 0x9d694b, cue: 0xf0c375 },
  roman: { body: 0xb68662, beam: ROMAN.wine, frame: ROMAN.limestone, trim: ROMAN.marble, cue: 0xffd46a },
  ice: { body: 0x7bb9d2, beam: 0x578cab, frame: 0xc9edf7, trim: 0x9fe2f2, cue: 0xeaf9ff }
};
const geometry = {
  cube: new THREE.BoxGeometry(),
  stud: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  prism: new THREE.CylinderGeometry(0.36, 0.5, 1, 5),
  tire: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  clockRim: new THREE.TorusGeometry(0.432, 0.053, 8, 20)
};

function roundedCube() {
  const mesh = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
  const points = mesh.getAttribute('position');
  const p = new THREE.Vector3();
  const core = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i);
    for (const axis of ['x', 'y', 'z']) {
      if (Math.abs(p[axis]) < 0.49) p[axis] = Math.sign(p[axis]) * 0.414;
    }
    core.copy(p).clampScalar(-0.414, 0.414);
    p.sub(core).normalize().multiplyScalar(0.086).add(core);
    points.setXYZ(i, p.x, p.y, p.z);
  }
  mesh.computeVertexNormals();
  return mesh;
}
geometry.round = roundedCube();

function material(color, roughness = 0.34, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

class Blocks {
  constructor(parent) {
    this.parent = parent;
    this.groups = new Map();
    this.dummy = new THREE.Object3D();
    this.tempColor = new THREE.Color();
  }

  add(type, color, x, y, z, sx, sy, sz, yaw = 0, pitch = 0, shadow = true, roll = 0) {
    const key = type + (shadow ? ' solid ' : ' background ') + Math.floor(z / 32);
    if (!this.groups.has(key)) this.groups.set(key, { type, shadow, entries: [] });
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(pitch, yaw, roll, 'YXZ');
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    this.groups.get(key).entries.push([this.dummy.matrix.clone(), color]);
  }

  commit() {
    for (const { type, shadow, entries } of this.groups.values()) {
      const mesh = new THREE.InstancedMesh(geometry[type], material(0xffffff, shadow ? 0.38 : 0.68), entries.length);
      entries.forEach(([matrix, color], index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, this.tempColor.setHex(color));
      });
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.parent.add(mesh);
    }
  }
}

function piece(parent, type, color, x, y, z, w, h, d) {
  const shape = new THREE.Mesh(geometry[type], material(color));
  shape.position.set(x, y, z);
  shape.scale.set(w, h, d);
  shape.castShadow = true;
  shape.receiveShadow = true;
  parent.add(shape);
  return shape;
}

function stud(parent, color, x, y, z, size = 0.22) {
  return piece(parent, 'stud', color, x, y, z, size, size * 0.29, size);
}

function placard(parent, text, x, y, z, w, h, background = '#182637', color = '#ffda56') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = color;
  ctx.font = '900 60px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 68, 454);
  const textures = parent.userData.placards ||= new Map();
  const key = [text, background, color].join('|');
  const texture = textures.get(key) ?? new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textures.set(key, texture);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  face.position.set(x, y, z);
  parent.add(face);
}

function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeSky(parent, stage) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(440, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      high: { value: new THREE.Color(stage.sky[0]) },
      low: { value: new THREE.Color(stage.sky[1]) },
      glow: { value: new THREE.Color(stage.sky[2]) },
      night: { value: stage.theme === 'castle' }, submerged: { value: stage.mode === 'swim' }
    },
    vertexShader: 'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: [
      'varying vec3 vDir; uniform vec3 high; uniform vec3 low; uniform vec3 glow; uniform bool night; uniform bool submerged;',
      'void main(){vec3 n=normalize(vDir);float g=smoothstep(-.10,.72,n.y);',
      'vec3 disc=night?vec3(.34,.30,-.90):vec3(-.52,.44,-.74); float s=dot(n,normalize(disc));',
      'vec3 color=mix(low,high,g); color=mix(color,glow,(night?.18:.49)*pow(max(s,0.0),night?23.0:9.0));',
      'if(night){',
      'vec2 grid=vec2(atan(n.z,n.x)*86.0,n.y*132.0); vec2 cell=floor(grid);',
      'float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);',
      'float star=step(.965,seed)*(1.0-smoothstep(.035,.22,length(fract(grid)-.5)));',
      'color+=glow*star*.63*smoothstep(.11,.39,n.y);',
      '}',
      'color=mix(color,glow,night?smoothstep(.9965,.9968,s):smoothstep(.996,.998,s)*.8);',
      'if(submerged) color=mix(glow,low,smoothstep(-.85,.12,n.y));',
      'gl_FragColor=vec4(color,1.0);',
      '#include <tonemapping_fragment>',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  }));
  sky.renderOrder = -10;
  parent.add(sky);
  return sky;
}

function boatWaterMaterial(stage) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      deep: { value: new THREE.Color(stage.water).multiplyScalar(0.65) },
      shallow: { value: new THREE.Color(stage.water).lerp(new THREE.Color(0x6be5dc), 0.57) },
      horizon: { value: new THREE.Color(stage.sky[1]) }
    },
    vertexShader: `
      varying vec3 bayPosition;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        bayPosition = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec3 horizon;
      varying vec3 bayPosition;
      void main() {
        vec2 p = bayPosition.xz;
        float current = sin(p.x * .69 + p.y * .51 + uTime * 1.2);
        float swell = sin(p.x * .25 - p.y * .60 - uTime * 1.58);
        float ripple = sin(p.x * 2.0 + p.y * .84 + current * .63 - uTime * 1.95);
        float band = .5 + current * .17 + swell * .21;
        vec3 viewDir = normalize(cameraPosition - bayPosition);
        vec3 normal = normalize(vec3(current * .165 + ripple * .088, 1.0, swell * .17 - ripple * .064));
        vec3 sun = normalize(vec3(-.5, .55, -.64));
        float glitter = pow(max(0.0, dot(reflect(-sun, normal), viewDir)), 22.0);
        float crest = smoothstep(.78, .95, sin(p.y * 2.2 + p.x * .52 + current * 1.17 + uTime * 1.75));
        float broken = smoothstep(.51, .94, sin(p.x * 2.05 + p.y * .32 + swell * .88));
        vec3 color = mix(deep, shallow, band);
        color += glitter * vec3(.53, .37, .19);
        color = mix(color, vec3(.51, .93, .96), crest * broken * .23);
        float distanceToCamera = distance(cameraPosition, bayPosition);
        color = mix(color, horizon, smoothstep(29.0, 204.0, distanceToCamera) * .94);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function lavaMaterial(stage) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, horizon: { value: new THREE.Color(stage.sky[1]) }, heat: { value: new THREE.Color(stage.water) } },
    vertexShader: `
      varying vec3 lavaPosition;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        lavaPosition = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 horizon;
      uniform vec3 heat;
      varying vec3 lavaPosition;
      void main() {
        vec2 p = lavaPosition.xz;
        float drift = p.y * .33 + uTime * .57;
        float a = sin(p.x * .43 + sin(drift * .64) * 1.45);
        float b = sin(drift + a * 1.30 + sin(p.x * .19 + uTime * .24));
        float molten = smoothstep(.04, .73, abs(a * b));
        float flash = smoothstep(.45, .98, b) * (.50 + .50 * sin(p.x * 1.42 - drift * 1.18));
        vec3 color = mix(heat * 1.08, vec3(.16, .023, .028), molten);
        color = mix(color, vec3(1.0, .59, .19), flash * (1.0 - molten) * .76);
        float mist = smoothstep(37.0, 151.0, distance(cameraPosition, lavaPosition));
        gl_FragColor = vec4(mix(color, horizon, mist * .95), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function addScenery(parent, blocks, stage) {
  const random = randomSource(2221 + 623 * stage.index);
  const [base, face, moss, top] = stage.rock;
  const harbor = stage.mode === 'boat';
  const foundry = stage.theme === 'foundry';
  const water = new THREE.Mesh(new THREE.PlaneGeometry(950, stage.length + 750),
    harbor ? boatWaterMaterial(stage) : foundry ? lavaMaterial(stage) : material(stage.water, 0.68));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, harbor ? -0.035 : foundry ? -3.6 : stage.mode === 'plane' ? -24 : -6.9, -stage.length / 2);
  water.receiveShadow = true;
  parent.add(water);
  const themedScenery = { jungle: addJungle, foundry: addFoundry, castle: addCastle, roman: addRomanCity }[stage.theme];
  if (themedScenery) {
    themedScenery(blocks, stage);
    return water;
  }

  for (let s = -34; s < stage.length + 190; s += 9 + random() * 12) {
    for (const sign of [-1, 1]) {
      const x = centerAt(stage, s) + sign * ((harbor ? 17.2 : 12.5) + random() * 10.5);
      const y = stage.mode === 'plane' ? -17 + random() * 7 : (harbor ? -2.5 : -5.65) + random() * 2.8;
      const w = 5.2 + random() * 9.5;
      const d = 6 + random() * 11;
      const level = 2 + random() * 5;
      blocks.add('round', base, x, y - 1.25, -s, w, level + 2.8, d, 0, 0, false);
      blocks.add('round', face, x, y + level * 0.52, -s, w * 0.98, 1.1, d * 0.97, 0, 0, false);
      blocks.add('round', moss, x, y + level * 0.52 + 0.66, -s, w * 0.95, 0.58, d * 0.94, 0, 0, false);
      for (let i = 0; i < 4; i++) {
        const tx = x + (random() - 0.5) * w * 0.77;
        const tz = -s + (random() - 0.5) * d * 0.74;
        const ty = y + level * 0.52 + 0.98;
        const size = 0.6 + random() * 1.22;
        if (['valley', 'ice', 'harbor'].includes(stage.theme)) {
          const trunk = stage.theme === 'ice' ? 0x7193a2 : 0x795645;
          blocks.add('round', trunk, tx, ty + 0.52 * size, tz, size * 0.30, size * 1.18, size * 0.32, 0, 0, false);
          for (let layer = 0; layer < 3; layer++) {
            const spread = size * (1.48 - layer * 0.31);
            blocks.add('round', layer === 2 ? top : layer === 1 ? moss : face,
              tx, ty + size * (0.94 + layer * 0.42), tz, spread, size * 0.50, spread, (i % 2) * 0.25, 0, false);
          }
          blocks.add('stud', top, tx, ty + 2.05 * size, tz, size * 0.31, size * 0.16, size * 0.31, 0, 0, false);
        } else {
          const height = size * (0.75 + random() * 1.9);
          blocks.add('round', i % 2 ? face : top, tx, ty + height * 0.5, tz, size, height, size, i * 0.33);
          blocks.add('stud', top, tx, ty + height, tz, size * 0.54, size * 0.18, size * 0.54);
        }
      }
    }
  }

  for (let i = 0; i < Math.round(stage.length / 10) + 37; i++) {
    const x = (random() > 0.5 ? 1 : -1) * (31 + random() * 126);
    const s = random() * (stage.length + 220) - 10;
    const w = 9 + random() * 36;
    const h = 5 + random() * 28;
    const y = stage.mode === 'plane' ? -28 : -10;
    for (let level = 0; level < 4; level++) {
      const ratio = 1 - level * 0.185;
      blocks.add('cube', stage.rock[Math.min(level, 3)], x + level * w * 0.06,
        y + h * (0.155 + level * 0.24), -s, w * ratio, h * 0.35, w * 0.79 * ratio, 0, 0, false);
    }
  }

  for (let i = 0; i < Math.round(stage.length / 10) + 37; i++) {
    const x = (random() - 0.5) * 275;
    const s = random() * (stage.length + 330) - 8;
    const y = stage.mode === 'plane' && i % 3 === 0 ? -4 + random() * 5 : 15 + random() * 39;
    const width = 2.6 + random() * 8.5;
    for (let p = 0; p < 4; p++) {
      const color = stage.world === 2 ? (p === 0 ? 0x8a5a8e : 0xe8905e) : p === 0 ? 0xe3eaf0 : 0xfff5e7;
      blocks.add('round', color, x + (p - 1.5) * width * 0.46, y + Math.sin(p) * 0.8 - (p === 0 ? 0.65 : 0),
        -s + (p % 2) * 2, width * (0.72 + random() * 0.39), 1.15 + random() * 1.65, 4 + random() * 4, 0, 0, false);
    }
  }

  if (stage.world === 2) addMarsProps(blocks, stage);

  if (stage.theme === 'valley') {
    const x = centerAt(stage, 40) + 14;
    blocks.add('cube', face, x + 5, 0.85, -44, 14, 11, 7, 0, 0, false);
    blocks.add('cube', moss, x + 5, 6.55, -44, 14.6, 0.78, 7.5, 0, 0, false);
    blocks.add('cube', top, x + 5, 7, -45.1, 12.6, 0.26, 5.5, 0, 0, false);
    for (let i = 0; i < 7; i++) {
      blocks.add('cube', i % 2 ? 0x70dbe2 : 0x9deddd, x + 1.85 + i * 0.57,
        0, -40.32 - (i % 3) * 0.07, 0.56, 12.2, 0.26, 0, 0, false);
      blocks.add('round', 0xcdfff1, x + 1.6 + i * 0.65, -5.55 + (i % 4) * 0.23,
        -38.8 - (i % 2) * 0.5, 1.25, 0.52, 1.55, 0, 0, false);
    }
  }
  return water;
}

function romanColumn(blocks, x, y, z, height, width) {
  const { marble, limestone, shadow } = ROMAN;
  blocks.add('round', shadow, x, y + 0.12, z, width * 1.55, 0.24, width * 1.55);
  blocks.add('stud', limestone, x, y + 0.34, z, width * 1.28, 0.24, width * 1.28);
  blocks.add('stud', marble, x, y + height * 0.53, z, width, height - 0.70, width);
  for (const ledge of [height - 0.34, height - 0.12]) {
    blocks.add('round', ledge < height - 0.2 ? limestone : marble, x, y + ledge, z, width * 1.51, 0.23, width * 1.47);
  }
}

function romanArch(blocks, x, y, z, radius, pier, depth, shadow = true) {
  const { marble, limestone, shadow: stone } = ROMAN;
  const ring = radius + 0.36;
  const pierWidth = 0.80;
  for (const side of [-1, 1]) {
    const base = x + side * ring;
    blocks.add('round', limestone, base, y + pier * 0.50, z, pierWidth, pier, depth, 0, 0, shadow);
    blocks.add('round', stone, base, y + 0.19, z, pierWidth * 1.40, 0.38, depth * 1.27, 0, 0, shadow);
    blocks.add('round', marble, base, y + pier - 0.15, z, pierWidth * 1.17, 0.27, depth * 1.13, 0, 0, shadow);
  }
  const stones = 11;
  const arc = Math.PI / stones;
  for (let i = 0; i < stones; i++) {
    const angle = (i + 0.5) * arc;
    blocks.add('round', i === 5 ? marble : limestone, x + Math.cos(angle) * ring, y + pier + Math.sin(angle) * ring, z,
      ring * arc + 0.036, i === 5 ? 0.88 : 0.72, depth, 0, 0, shadow, angle - Math.PI / 2);
  }
}

function romanStatue(blocks, x, y, z, scale, side, standard) {
  const { marble, limestone, shadow, wine, gold } = ROMAN;
  const add = (type, color, dx, dy, dz, w, h, d, roll = 0) => blocks.add(type, color,
    x + dx * side * scale, y + dy * scale, z + dz * scale, w * scale, h * scale, d * scale, 0, 0, true, roll * side);
  add('round', shadow, 0, 0.14, 0, 1.78, 0.29, 1.65);
  add('round', limestone, 0, 0.59, 0, 1.34, 0.72, 1.20);
  add('round', marble, 0, 1.02, 0, 1.64, 0.22, 1.44);
  add('cube', shadow, 0, 0.60, 0.615, 0.58, 0.24, 0.047);
  for (const leg of [-1, 1]) {
    add('round', marble, 0.21 * leg, 1.48, 0.02 + leg * 0.10, 0.39, 0.78, 0.51);
    add('round', limestone, 0.21 * leg, 1.18, 0.14 + leg * 0.10, 0.43, 0.19, 0.69);
  }
  add('round', marble, 0, 2.17, 0, 0.94, 0.87, 0.59);
  add('round', limestone, -0.085, 2.14, 0.35, 0.22, 0.91, 0.10, -0.54);
  add('round', shadow, 0, 1.91, 0.32, 0.93, 0.12, 0.12);
  add('round', marble, 0.53, 2.12, 0.04, 0.31, 0.75, 0.38, 0.18);
  add('round', marble, -0.56, 2.32, 0.10, 0.32, 0.65, 0.37, standard ? 0.59 : -0.21);
  add('round', limestone, -0.78, standard ? 2.47 : 2.06, 0.28, 0.29, 0.26, 0.34);
  add('stud', marble, 0, 2.67, 0.01, 0.44, 0.30, 0.42);
  add('round', marble, 0, 2.92, 0.03, 0.68, 0.63, 0.57);
  add('round', limestone, 0, 2.88, 0.32, 0.16, 0.22, 0.11);
  add('stud', shadow, 0, 3.16, 0.007, 0.72, 0.17, 0.63);
  add('stud', limestone, 0, 3.28, -0.025, 0.64, 0.14, 0.55);
  if (standard) {
    add('stud', shadow, -0.83, 2.42, 0.40, 0.078, 2.36, 0.078);
    add('round', wine, -0.83, 3.28, 0.40, 0.46, 0.45, 0.075);
    add('stud', gold, -0.83, 3.65, 0.40, 0.19, 0.15, 0.18);
  } else {
    add('round', limestone, -0.72, 2.09, 0.49, 0.68, 0.82, 0.16, 0.13);
    add('round', marble, -0.72, 2.09, 0.60, 0.18, 0.26, 0.08, 0.13);
  }
}

function addRomanCity(blocks, stage) {
  const { marble, limestone, shadow, clay, wine, gold } = ROMAN;
  const random = randomSource(92463);
  const half = stage.width / 2;
  for (let s = -8, row = 0; s < stage.length + 41; s += 13.8, row++) {
    const y = heightAt(stage, s);
    const track = centerAt(stage, s);
    for (const side of [-1, 1]) {
      const pavement = track + side * (half + 2.0);
      blocks.add('round', row % 2 ? limestone : marble, pavement, y - 0.66, -s, 3.10, 0.46, 10.0, 0, 0, false);
      blocks.add('cube', shadow, pavement + side * 3.0, y - 2.80, -s, 8.4, 4.95, 13.8, 0, 0, false);
      if (row % 2 === 0) {
        const x = pavement + side * 2.2;
        blocks.add('stud', shadow, x, y + 0.58, -s, 0.34, 1.64, 0.32, 0, 0, false);
        blocks.add('prism', 0x325c43, x, y + 2.10, -s, 1.34, 3.43, 1.29, 0, 0, false);
        blocks.add('prism', 0x587450, x, y + 3.29, -s, 0.88, 2.23, 0.87, 0, 0, false);
      }
      const district = row % 7;
      const x = track + side * (15.3 + random() * 3.0);
      const z = -s - 4.0;
      if (district === 1 || district === 4) {
        for (const bay of [-1, 0, 1]) {
          const front = x + bay * 3.12;
          romanArch(blocks, front, y - 0.20, z + 0.42, 1.15, 2.03, 1.55, false);
          romanArch(blocks, front, y + 3.58, z + 0.12, 1.10, 1.63, 1.2, false);
        }
        for (const floor of [y + 3.42, y + 7.08]) {
          blocks.add('round', marble, x, floor, z, 10.6, 0.39, 2.33, 0, 0, false);
        }
        blocks.add('round', shadow, x, y + 2.96, z - 2.62, 10.52, 6.85, 2.79, 0, 0, false);
      } else if (district === 3 || district === 6) {
        const stairs = y - 0.37;
        const facade = z + 1.6;
        for (let step = 0; step < 3; step++) {
          blocks.add('round', step === 2 ? marble : limestone, x, stairs + step * 0.27, z - step * 0.19,
            11.8 - step * 0.55, 0.33, 7.35 - step * 0.57, 0, 0, false);
        }
        for (const col of [-2, -1, 0, 1, 2]) romanColumn(blocks, x + col * 2.19, y + 0.30, facade, 4.7, 0.76);
        blocks.add('round', limestone, x, y + 2.53, z - 1.50, 9.7, 4.52, 4.6, 0, 0, false);
        blocks.add('round', marble, x, y + 5.11, z - 0.06, 11.33, 0.54, 6.68, 0, 0, false);
        for (const gable of [-1, 1]) {
          blocks.add('cube', clay, x + gable * 2.72, y + 6.07, z - 0.17, 5.97, 0.30, 6.89, 0, 0, false, -gable * 0.29);
          blocks.add('round', marble, x + gable * 2.72, y + 6.03, z + 3.27, 5.82, 0.24, 0.32, 0, 0, false, -gable * 0.29);
        }
      } else {
        const wall = district % 2 ? 0xc67f62 : limestone;
        const height = 3.4 + (row % 3) * 0.47;
        blocks.add('round', wall, x, y + height / 2, z, 7.7, height, 6.7, 0, 0, false);
        blocks.add('round', clay, x, y + height + 0.15, z, 8.55, 0.39, 7.24, 0, 0, false);
        for (const sideOfRoof of [-1, 1]) {
          blocks.add('cube', clay, x + sideOfRoof * 1.99, y + height + 1.01, z, 4.42, 0.31, 7.30, 0, 0, false, -sideOfRoof * 0.30);
        }
        for (const bay of [-1, 0, 1]) {
          blocks.add('round', shadow, x + bay * 2.08, y + height * 0.59, z + 3.35, 0.73, 1.06, 0.13, 0, 0, false);
        }
      }
    }
  }

  for (let s = 14, row = 0; s < stage.length - 12; s += row % 2 ? 58 : 71, row++) {
    for (const side of [-1, 1]) {
      const x = centerAt(stage, s) + side * (half + 2.25);
      const y = heightAt(stage, s);
      romanStatue(blocks, x, y - 0.12, -s, 1.18, side, (row % 2 === 0) === (side < 0));
      const tower = centerAt(stage, s + 9) + side * (half + 3.15);
      romanColumn(blocks, tower, heightAt(stage, s + 9) - 0.3, -s - 9, 5.2, 1.13);
      blocks.add('round', wine, tower, y + 3.34, -s - 8.3, 0.96, 1.72, 0.12);
      blocks.add('round', gold, tower, y + 3.83, -s - 8.22, 0.62, 0.24, 0.08);
    }
  }

  for (let s = 93, section = 0; s < stage.length; s += 149, section++) {
    const x = centerAt(stage, s) + (section % 2 ? -1 : 1) * 26;
    const y = heightAt(stage, s) - 1.7;
    for (let span = -2; span <= 2; span++) romanArch(blocks, x + span * 5.09, y, -s - 7, 2.18, 4.14, 1.97, false);
    blocks.add('round', limestone, x, y + 7.67, -s - 7, 26.1, 0.63, 2.27, 0, 0, false);
  }
}

function addReef(parent, blocks, stage) {
  const sea = boatWaterMaterial(stage);
  sea.side = THREE.DoubleSide;
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(260, stage.length + 280), sea);
  surface.rotation.x = -Math.PI / 2;
  surface.position.z = -stage.length / 2;
  parent.add(surface);

  const texture = surfaceTexture('gravel', 'reef');
  texture.repeat.set(29, (stage.length + 200) / 7);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(232, stage.length + 200),
    new THREE.MeshStandardMaterial({ color: 0xb8ad80, map: texture, roughness: 0.94 }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(0, SWIM_DEPTH.seabed, -stage.length / 2);
  sand.receiveShadow = true;
  parent.add(sand);

  const random = randomSource(45679);
  const corals = [0xef9d75, 0xe36979, 0xf3b264, 0xaf83d5, 0x61c6b6];
  for (let s = -12, row = 0; s < stage.length + 37; s += 8.9, row++) {
    const bed = SWIM_DEPTH.seabed;
    for (const side of [-1, 1]) {
      const x = centerAt(stage, s) + side * (12.8 + random() * 5.2);
      const spread = 2 + random() * 4;
      const stone = stage.rock[(row + Number(side > 0)) % stage.rock.length];
      blocks.add('round', stone, x, bed + 0.76, -s, 5.5 + spread, 1.9, 4.7 + spread, random(), 0, false);
      blocks.add('round', stone, x + side * 4.9, bed + 1.6, -s - 2.1, 5.2, 3.9, 7.6, random(), 0, false);
      const color = corals[(row + Number(side > 0) * 2) % corals.length];
      for (let branch = -2; branch <= 2; branch++) {
        const h = 1.65 + random() * 4.25;
        blocks.add('round', color, x + branch * 0.68, bed + 1.2 + h / 2, -s + random() * 2.3, 0.47, h, 0.54,
          0, (random() - 0.5) * 0.37, false, -branch * 0.17);
        blocks.add('stud', color, x + branch * 0.75, bed + 1.42 + h, -s + 1.05, 0.64, 0.24, 0.56, 0, 0, false);
      }
      if (row % 3 === 0) {
        for (let stem = 0; stem < 4; stem++) {
          const h = 4.5 + random() * 4.0;
          blocks.add('round', stem % 2 ? 0x3a936c : 0x376b60, x + side * (2.4 + stem * 0.63), bed + h / 2,
            -s - 1.7, 0.37, h, 0.5, 0, (stem - 2) * 0.20, false, (stem - 2) * 0.11);
        }
      }
    }
  }
  return surface;
}

function addJungle(blocks, stage) {
  const random = randomSource(48737);
  const [stone, weathered, moss, lime] = stage.rock;
  const half = stage.width / 2;
  const leaves = [0x266342, 0x368b4d, 0x51a24f, 0x80bc50];
  for (let s = -13; s < stage.length + 48; s += 11 + random() * 4) {
    const ground = heightAt(stage, s) - 1.05;
    const center = centerAt(stage, s);
    for (const side of [-1, 1]) {
      const bank = center + side * (half + 8.1);
      blocks.add('cube', stone, bank, ground - 4.0, -s, 12.9, 7.8, 15.3, 0, 0, false);
      blocks.add('round', moss, bank, ground - 0.15, -s, 13.2, 0.62, 14.8, 0, 0, false);
      for (let row = 0; row < 2; row++) {
        const x = center + side * (half + 4.2 + row * 9.4 + random() * 3.7);
        const z = -s - random() * 6;
        const height = 8.4 + random() * 7.0 + row;
        const turn = random() * Math.PI;
        const crown = ground + height;
        blocks.add('round', 0x6e5139, x, ground + height * 0.49, z, 0.95, height, 1.06, turn, 0.055 * side, row === 0);
        blocks.add('round', 0x473b2d, x, ground + 0.63, z, 1.65, 1.25, 1.58, turn);
        blocks.add('round', leaves[0], x, crown - 0.13, z, 3.35, 1.42, 3.2, turn, 0, row === 0);
        blocks.add('round', leaves[2], x - 0.38, crown + 0.88, z - 0.19, 3.66, 1.35, 3.6, turn + 0.55, 0, row === 0);
        for (let i = 0; i < 6; i++) {
          const angle = turn + i * Math.PI / 3;
          const stretch = 2.3 + random() * 1.5;
          const dx = Math.sin(angle);
          const dz = Math.cos(angle);
          blocks.add('round', leaves[i % leaves.length], x + dx * 2.0, crown + 0.29, z + dz * 2.0,
            stretch * 0.76, 0.36, stretch + 1.35, angle, 0.24, false);
          blocks.add('cube', leaves[(i + 1) % leaves.length], x + dx * 3.8, crown - 0.45, z + dz * 3.8,
            0.95, 0.18, 1.44, angle, 0.51, false);
          if (row === 0 && i % 3 === 0) {
            const drop = 1.9 + random() * 2.6;
            const vineX = x + dx * 2.62;
            const vineZ = z + dz * 2.62;
            blocks.add('cube', leaves[0], vineX, crown - drop * 0.52, vineZ, 0.15, drop, 0.18, 0, 0.04, false);
            blocks.add('round', leaves[1], vineX + 0.18, crown - drop * 0.71, vineZ, 0.48, 0.29, 0.35, angle, 0, false);
          }
        }
      }
      const verge = center + side * (half + 1.55);
      for (let n = 0; n < 3; n++) {
        const leafS = s + n * 3.2;
        const leafY = heightAt(stage, leafS) - 0.60;
        const x = centerAt(stage, leafS) + side * (half + 1.55 + n * 0.49);
        for (const turn of [-0.75, 0, 0.75]) {
          blocks.add('cube', turn ? 0x73ac47 : 0x2f8d52, x, leafY + 0.30, -leafS, 0.26, 0.09, 1.78,
            turn + side * 0.70, -0.50, false);
        }
      }
      blocks.add('stud', side < 0 ? 0xfc7956 : 0xf4bc63, verge, ground + 0.30, -s - 1.4, 0.38, 0.39, 0.38, 0, 0, false);
    }
  }

  for (let s = 27, ruin = 0; s < stage.length + 32; s += 87, ruin++) {
    const side = ruin % 2 ? -1 : 1;
    const x = centerAt(stage, s) + side * (half + 9.1);
    const y = heightAt(stage, s) - 1.1;
    for (let tier = 0; tier < 5; tier++) {
      const width = 12 - tier * 1.80;
      blocks.add('cube', tier % 2 ? weathered : stone, x, y + tier * 1.17, -s, width, 1.26, width * 0.79);
      blocks.add('cube', moss, x, y + tier * 1.17 + 0.63, -s, width + 0.06, 0.14, width * 0.80, 0, 0, false);
    }
    blocks.add('cube', weathered, x, y + 6.16, -s, 3.4, 2.4, 3.2);
    blocks.add('cube', stone, x, y + 6.06, -s + 1.65, 1.32, 1.91, 0.18);
    blocks.add('cube', lime, x, y + 7.50, -s, 4.0, 0.35, 3.8);
    for (let tread = 0; tread < 8; tread++) {
      blocks.add('cube', tread % 2 ? weathered : 0x69766a, x, y - 0.72 + tread * 0.61, -s + 5.6 - tread * 0.50,
        2.46, 0.70, 1.30);
    }
    if (ruin % 2 === 0) {
      const fallX = centerAt(stage, s + 10) - side * (half + 7.1);
      blocks.add('cube', stone, fallX, -1.52, -s - 11.3, 4.6, 11.9, 4.5);
      for (let stream = -2; stream <= 2; stream++) {
        blocks.add('cube', stream % 2 ? 0x63bcaa : 0x92ddc5, fallX + stream * 0.47, -1.28, -s - 8.97,
          0.49, 10.7 - Math.abs(stream) * 0.28, 0.25, 0, 0, false);
        blocks.add('round', 0xb0e8d1, fallX + stream * 0.69, -6.45, -s - 8.1, 1.09, 0.50, 1.69, 0, 0, false);
      }
    }
  }
}

function addFoundry(blocks, stage) {
  const random = randomSource(18031);
  const [charcoal, castIron, slate, rust] = stage.rock;
  const half = stage.width / 2;
  for (let s = -9, row = 0; s < stage.length + 64; s += 11.6, row++) {
    for (const side of [-1, 1]) {
      const center = centerAt(stage, s);
      const x = center + side * (half + 4.7 + random() * 3.0);
      const z = -s + (random() - 0.5) * 5.8;
      const size = 3.6 + random() * 3.4;
      const height = 2.3 + random() * 6.5;
      blocks.add('prism', charcoal, x, -3.8 + height * 0.46, z, size, height, size * 0.88, random(), 0, false);
      blocks.add('prism', slate, x - side * 1.2, -3.7 + height * 0.66, z - 2.0,
        size * 0.49, height * 1.30, size * 0.61, random(), 0, false);
      const edge = center + side * (half + 1.24);
      blocks.add('cube', charcoal, edge, heightAt(stage, s) - 1.0, -s, 0.58, 3.2, 0.53, 0, 0, false);
      blocks.add('round', stage.trim, edge, heightAt(stage, s) + 0.60, -s, 0.46, 0.18, 0.46);
      if ((row + (side > 0 ? 1 : 0)) % 3 !== 0) continue;

      const tower = center + side * (half + 9.6 + random() * 4.2);
      const towerZ = -s - 3.9;
      const deck = 5.4 + random() * 6.3;
      blocks.add('cube', castIron, tower, -2.33, towerZ, 6.6, 2.8, 5.6, 0, 0, false);
      for (const leg of [-1, 1]) {
        blocks.add('cube', charcoal, tower + leg * 2.29, deck * 0.50 - 1.57, towerZ, 0.68, deck + 3.1, 1.28);
        blocks.add('cube', rust, tower + leg * 1.30, deck * 0.55, towerZ + 0.64, 0.30, deck * 0.78, 0.43, 0, 0, false, leg * 0.36);
      }
      blocks.add('round', castIron, tower, deck - 0.24, towerZ, 5.8, 0.78, 4.16);
      blocks.add('round', rust, tower, deck + 0.93, towerZ, 3.46, 1.94, 2.72);
      blocks.add('round', 0xff9952, tower, deck + 0.92, towerZ + 1.39, 2.56, 0.38, 0.10);
      blocks.add('stud', charcoal, tower + side * 1.01, deck + 2.58, towerZ, 0.82, 2.49, 0.82);
      blocks.add('stud', slate, tower + side * 1.01, deck + 3.86, towerZ, 1.15, 0.32, 1.15);
      const spill = tower - side * 1.46;
      blocks.add('cube', 0xe9682a, spill, (deck - 3.6) / 2, towerZ + 1.61, 0.82, deck + 3.6, 0.24, 0, 0, false);
      blocks.add('cube', 0xffb05e, spill - side * 0.19, (deck - 3.6) / 2, towerZ + 1.77, 0.19, deck + 3.6, 0.12, 0, 0, false);
      blocks.add('round', 0xff8e43, spill, -3.52, towerZ + 2.0, 1.95, 0.29, 1.45, 0, 0, false);
    }
  }
  for (let s = -22; s < stage.length + 150; s += 34) {
    for (const side of [-1, 1]) {
      const x = side * (24 + random() * 24);
      const width = 8 + random() * 14;
      const height = 9 + random() * 13;
      for (let layer = 0; layer < 4; layer++) {
        const scale = 1 - layer * 0.155;
        blocks.add('prism', layer % 2 ? charcoal : castIron, x + layer * 1.15, -4 + height * (0.13 + layer * 0.24), -s,
          width * scale, height * 0.35, width * scale, 0.39, 0, false);
      }
    }
  }
}

function royalBanner(blocks, x, y, z) {
  blocks.add('cube', 0x773650, x, y, z, 1.52, 2.10, 0.14);
  blocks.add('cube', 0xb65366, x, y + 0.83, z + 0.09, 1.33, 0.22, 0.08);
  blocks.add('cube', 0xe3bd6c, x, y + 0.23, z + 0.10, 0.72, 0.26, 0.09);
  for (const tip of [-1, 0, 1]) {
    blocks.add('cube', 0xf3d480, x + tip * 0.265, y + 0.43 - Math.abs(tip) * 0.05, z + 0.12, 0.13, 0.31, 0.08);
  }
  blocks.add('cube', 0xe3bd6c, x, y - 0.78, z + 0.08, 1.30, 0.14, 0.07);
  blocks.add('stud', 0xf4cc78, x, y + 1.18, z, 0.48, 0.17, 0.36);
}

function addCastle(blocks, stage) {
  const random = randomSource(7473);
  const [foundation, wall, stone, cap] = stage.rock;
  const half = stage.width / 2;
  for (let s = -14, tile = 0; s < stage.length + 29; s += 4.4, tile++) {
    const center = centerAt(stage, s);
    const y = heightAt(stage, s) - 0.05;
    const yaw = -Math.atan(slopeAt(stage, s));
    const pitch = Math.atan(roadGradeAt(stage, s));
    for (const side of [-1, 1]) {
      const x = center + side * (half + 0.74);
      blocks.add('cube', wall, x, y - 0.37, -s, 0.78, 1.26, 4.54, yaw, pitch, false);
      blocks.add('cube', stone, x, y + 0.33, -s, 0.94, 0.24, 4.54, yaw, pitch, false);
      for (const inset of [-1.14, 1.14]) {
        blocks.add('round', cap, x - inset * Math.sin(yaw), y + 0.56 + inset * Math.sin(pitch), -s - inset * Math.cos(yaw),
          0.89, 0.50, 0.68, yaw, pitch, false);
      }
      if (tile % 5 !== (side < 0 ? 1 : 3)) continue;
      blocks.add('round', foundation, x, y + 0.93, -s, 0.36, 1.52, 0.39);
      blocks.add('round', 0xf4b968, x, y + 1.69, -s, 0.43, 0.54, 0.43);
      blocks.add('prism', wall, x, y + 2.06, -s, 0.64, 0.25, 0.64, 0.30);
    }
  }

  for (let s = 12, row = 0; s < stage.length + 110; s += 26 + random() * 9, row++) {
    for (const side of [-1, 1]) {
      const x = centerAt(stage, s) + side * (half + 7.1 + random() * 5.0);
      const z = -s - (side < 0 ? 0 : 7.0);
      const height = 9.1 + random() * 8.3;
      const base = -6.55;
      const w = 4.7 + random() * 2.35;
      blocks.add('cube', foundation, x + side * 2.1, base + 1.7, z, 10.3, 4.4, 11.9, 0, 0, false);
      blocks.add('cube', wall, x, base + height * 0.49, z, w, height, w * 0.78);
      for (let level = 1; level <= 3; level++) {
        const floor = base + height * (0.18 + level * 0.20);
        blocks.add('cube', stone, x, floor, z, w + 0.20, 0.21, w * 0.79 + 0.18, 0, 0, false);
        for (const slot of [-1, 1]) {
          const windowX = x + slot * w * 0.22;
          blocks.add('cube', foundation, windowX, floor + 0.72, z + w * 0.393, 0.58, 1.19, 0.11);
          blocks.add('cube', 0xf1b66e, windowX, floor + 0.72, z + w * 0.41, 0.32, 0.83, 0.08);
        }
      }
      const roof = base + height;
      blocks.add('cube', cap, x, roof - 0.08, z, w + 0.62, 0.56, w * 0.80 + 0.66);
      for (let turret = -2; turret <= 2; turret++) {
        blocks.add('cube', stone, x + turret * w * 0.215, roof + 0.52, z + w * 0.40, w * 0.132, 0.80, 0.75);
        blocks.add('cube', stone, x + turret * w * 0.215, roof + 0.52, z - w * 0.40, w * 0.132, 0.80, 0.75, 0, 0, false);
      }
      if ((row + (side < 0 ? 0 : 1)) % 2 === 0) royalBanner(blocks, x, roof - 1.68, z + w * 0.40);
      const keep = x + side * (12 + random() * 10);
      blocks.add('cube', foundation, keep, 1.1, z - 7.1, 14.6, 15.3, 10.4, 0, 0, false);
      blocks.add('cube', wall, keep, 9.6, z - 7.1, 12.1, 2.3, 8.8, 0, 0, false);
      for (let slot = -2; slot <= 2; slot++) {
        blocks.add('cube', stone, keep + slot * 2.44, 11.51, z - 2.92, 1.21, 2.15, 0.82, 0, 0, false);
      }
    }
  }
}

function addBogForest(blocks, stage) {
  const random = randomSource(47307);
  const banks = [0x424d31, 0x4a5434, 0x57613b];
  const canopy = [0x365437, 0x466a3c, 0x587948, 0x748e46];
  const half = stage.width / 2;

  for (let s = -22; s < stage.length + 34; s += 7.6) {
    for (const side of [-1, 1]) {
      const x = centerAt(stage, s);
      const y = heightAt(stage, s);
      const yaw = -Math.atan(slopeAt(stage, s));
      const pitch = Math.atan(roadGradeAt(stage, s));
      blocks.add('cube', banks[Math.floor(random() * banks.length)], x + side * (half + 7.0), y - 0.52,
        -s, 14.0, 0.78, 9.1, yaw, pitch, false);
      blocks.add('cube', 0x353e2e, x + side * (half + 7.7), y - 1.67, -s, 15.1, 1.72, 9.8, yaw, pitch, false);
      for (let row = 0; row < 3; row++) {
        const treeS = s + (random() - 0.5) * 6.9;
        const treeX = centerAt(stage, treeS) + side * (half + 2.15 + row * 3.25 + random() * 1.8);
        const ground = heightAt(stage, treeS) - 0.14;
        const height = 4.4 + random() * 5.0;
        const turn = random() * 1.6;
        const pine = (row + Math.floor(s / 7.6) + (side > 0 ? 1 : 0)) % 3 !== 0;
        blocks.add('round', 0x654a32, treeX, ground + height * 0.43, -treeS,
          height * 0.115, height * 0.88, height * 0.124, turn, 0, row === 0);
        for (let level = 0; level < 4; level++) {
          const width = height * (pine ? 0.64 - level * 0.107 : 0.47 + Math.sin(level * 1.25) * 0.11);
          blocks.add(pine ? 'prism' : 'round', canopy[(level + row) % canopy.length],
            treeX + Math.sin(level) * (pine ? 0.12 : 0.33), ground + height * (0.55 + level * 0.145),
            -treeS, width, height * (pine ? 0.24 : 0.18), width * 0.87, turn, 0, row === 0);
        }
        blocks.add('stud', canopy[2], treeX, ground + height * 1.08, -treeS, 0.39, 0.19, 0.39, 0, 0, false);
      }
      for (let i = 0; i < 3; i++) {
        const vergeS = s + (i - 1) * 2.2;
        const vergeX = centerAt(stage, vergeS) + side * (half + 0.65 + random() * 1.2);
        const ground = heightAt(stage, vergeS) - 0.10;
        const size = 0.30 + random() * 0.75;
        const turn = random() * Math.PI;
        const spread = 0.6 + random() * 0.25;
        for (const angle of [-spread, 0, spread]) {
          blocks.add('cube', angle ? 0x506b32 : 0x698344, vergeX, ground + size * 0.26,
            -vergeS, size * 0.18, 0.075, size * 0.88, turn + angle, -0.48, false);
        }
      }
    }
  }
}

function surfaceTexture(kind, theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const style = SURFACES[kind];
  const random = randomSource(2718 + kind.length * 127);
  const size = canvas.width;
  const themedBrick = {
    foundry: { mortar: '#26262f', tiles: ['#474552', '#514750', '#554952', '#68504f'], glint: '#e0a48d25' },
    castle: { mortar: '#3c4057', tiles: ['#626e84', '#788197', '#535d79', '#6b7991'], glint: '#e7edff2b' },
    jungle: { mortar: '#3e4f44', tiles: ['#6c7666', '#77866b', '#8b8d74', '#667864'], glint: '#d7e3b72b' },
    roman: { mortar: '#785e50', tiles: ['#b99d83', '#c2a58b', '#d5b89c', '#ac8e78'], glint: '#fff2d257' }
  }[theme];
  ctx.fillStyle = kind === 'dirt' && theme === 'foundry' ? '#654943' : style.color;
  ctx.fillRect(0, 0, size, size);

  const grain = (count, color, maxSize) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = color[i % color.length];
      const diameter = 1 + random() * maxSize;
      ctx.fillRect(random() * size, random() * size, diameter, diameter * (0.35 + random() * 0.64));
    }
  };

  if (kind === 'brick' || kind === 'cobble') {
    const mortar = themedBrick?.mortar ?? (kind === 'brick' ? '#694a4d' : '#414d63');
    const tiles = themedBrick?.tiles ?? (kind === 'brick' ? ['#ab6657', '#9d5d52', '#b5715a', '#96574b']
      : ['#66778b', '#75869a', '#536679', '#8892a4', '#657083']);
    const height = theme === 'castle' ? 32 : kind === 'brick' ? 16 : 26;
    const width = theme === 'castle' ? 64 : 32;
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < Math.ceil(size / height); row++) {
      for (let col = -1; col < size / width; col++) {
        const x = col * width + (row % 2) * width / 2;
        const y = row * height;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 2, width - 2, height - 3, kind === 'brick' ? 1.5 : 4.5);
        ctx.fillStyle = tiles[Math.floor(random() * tiles.length)];
        ctx.fill();
        ctx.fillStyle = themedBrick?.glint ?? '#ffffff24';
        ctx.fillRect(x + 4, y + 3, width - 8, 1.5);
      }
    }
    grain(270, ['#ffffff20', '#0c172228'], 2.3);
  } else if (kind === 'planks') {
    const boards = theme === 'jungle' ? ['#957254', '#84634b', '#ab855a', '#785b43', '#92704d']
      : theme === 'castle' ? ['#676174', '#71697a', '#847481', '#726371', '#625e70']
      : ['#a36545', '#995e43', '#b37a51', '#a66d4a', '#8d593f'];
    for (let y = 0; y < size; y += 16) {
      ctx.fillStyle = boards[Math.floor(random() * boards.length)];
      ctx.fillRect(0, y, size, 16);
      ctx.fillStyle = '#513a32';
      ctx.fillRect(0, y, size, 2);
      ctx.fillStyle = theme === 'castle' ? '#a094a5' : '#e5ac73';
      ctx.fillRect(0, y + 2, size, 1);
      ctx.fillStyle = '#342f2e';
      for (const x of [10, size / 2, size - 12]) ctx.fillRect(x, y + 6, 2, 2);
    }
    for (let i = 0; i < 330; i++) {
      ctx.fillStyle = i % 2 ? '#502e2924' : '#ffcd9b37';
      ctx.fillRect(random() * size, random() * size, 3 + random() * 36, 1);
    }
  } else if (kind === 'gravel') {
    const colors = ['#a1999b', '#666173', '#c4ada0', '#8e8186', '#b2a7ab'];
    for (let i = 0; i < 1150; i++) {
      const x = random() * size;
      const y = random() * size;
      const edge = 0.4 + random() * 4.7;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(x - edge, y);
      ctx.lineTo(x, y - edge * 0.68);
      ctx.lineTo(x + edge, y - edge * 0.23);
      ctx.lineTo(x + edge * 0.46, y + edge * 0.73);
      ctx.fill();
    }
  } else if (kind === 'ice') {
    const colors = ['#b4e8f796', '#3f9acf7a', '#d0eff447', '#67cced88'];
    for (let i = 0; i < 27; i++) {
      const x = random() * size;
      const y = random() * size;
      const edge = 15 + random() * 45;
      ctx.beginPath();
      ctx.moveTo(x - edge, y);
      ctx.lineTo(x - edge * 0.1, y - edge * 0.83);
      ctx.lineTo(x + edge * 0.75, y - edge * 0.32);
      ctx.lineTo(x + edge * 0.62, y + edge * 0.59);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.lineWidth = 1.35;
      ctx.strokeStyle = '#e6ffff77';
      ctx.stroke();
    }
  } else if (kind === 'mud') {
    grain(1100, ['#34241c67', '#d3a77964', '#402a21a1', '#876141a0'], 5.6);
    for (const x of [49, 108, 177, 236]) {
      const rut = ctx.createLinearGradient(x - 17, 0, x + 18, 0);
      rut.addColorStop(0, '#80553910');
      rut.addColorStop(0.23, '#ae795f80');
      rut.addColorStop(0.44, '#36281ece');
      rut.addColorStop(0.74, '#49372ad0');
      rut.addColorStop(1, '#d4a27528');
      ctx.fillStyle = rut;
      ctx.fillRect(x - 17, 0, 35, size);
      ctx.fillStyle = '#38271f60';
      for (let y = 1; y < size; y += 9) {
        ctx.save();
        ctx.translate(x - 2, y);
        ctx.rotate(0.42);
        ctx.fillRect(-9, -1.5, 17, 3);
        ctx.restore();
      }
    }
  } else if (kind === 'deepMud') {
    grain(420, ['#211b1b75', '#86573065', '#5a392b7a', '#a8764535'], 7.2);
    for (let i = 0; i < 45; i++) {
      const x = random() * size;
      const y = random() * size;
      const length = 12 + random() * 53;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + length * 0.45, y + 2 + random() * 5, x + length, y + random() * 3);
      ctx.strokeStyle = i % 3 ? '#af80523d' : '#e7c39473';
      ctx.lineWidth = 0.7 + random() * 2.5;
      ctx.stroke();
    }
  } else if (kind === 'dirt') {
    for (const x of [48, 101, 155, 207]) {
      ctx.fillStyle = '#633c2c39';
      ctx.fillRect(x - 8, 0, 15, size);
      ctx.fillStyle = '#dac08a36';
      ctx.fillRect(x + 5, 0, 5, size);
    }
    grain(1050, ['#633f2d65', '#eac68a6e', '#81492a6d', '#d0976a95'], 3.8);
  } else if (kind === 'snow') {
    grain(550, ['#e0f6fcbb', '#92c5da80', '#f6fdffb5'], 9.2);
  } else if (kind === 'asphalt' && theme === 'foundry') {
    for (let y = 0; y < size; y += 64) {
      ctx.fillStyle = y % 128 ? '#545361' : '#464550';
      ctx.fillRect(0, y, size, 64);
      ctx.fillStyle = '#30303a';
      ctx.fillRect(0, y, size, 4);
      ctx.fillStyle = '#929098';
      ctx.fillRect(0, y + 5, size, 1);
      for (let x = 7; x < size; x += 16) {
        ctx.fillStyle = '#282833';
        ctx.fillRect(x, y + 24, 8, 2);
        ctx.fillStyle = '#797680';
        ctx.fillRect(x, y + 26, 8, 1);
      }
    }
    grain(300, ['#c8b8b522', '#25263246'], 3.0);
  } else {
    grain(1250, ['#ffffff42', '#15294a5c', '#c5bfa864'], kind === 'asphalt' ? 2.1 : 1.5);
    ctx.fillStyle = kind === 'asphalt' ? '#0b1d3025' : '#33466394';
    ctx.fillRect(0, 0, size, kind === 'asphalt' ? 1 : 2);
    if (kind === 'concrete') ctx.fillRect(size / 2, 0, 2, size);
  }

  if (theme === 'mars') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#e0764a';
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function roadMesh(parent, stage, parts) {
  const batches = new Map();
  const half = stage.width / 2;
  for (const { start, end, y0, y1, kind, ramp, bounds0 = [-half, half], bounds1 = bounds0,
    elevations0 = [y0, y0], elevations1 = [y1, y1] } of parts) {
    const key = ramp ? 'ramp' : kind;
    if (!batches.has(key)) batches.set(key, { vertices: [], uv: [] });
    const { vertices, uv } = batches.get(key);
    const x0 = centerAt(stage, start);
    const x1 = centerAt(stage, end);
    const [left0, right0] = bounds0;
    const [left1, right1] = bounds1;
    const a = [x0 + left0, elevations0[0], -start, (left0 + half) / 7.2, start / 7.2];
    const b = [x0 + right0, elevations0[1], -start, (right0 + half) / 7.2, start / 7.2];
    const c = [x1 + right1, elevations1[1], -end, (right1 + half) / 7.2, end / 7.2];
    const d = [x1 + left1, elevations1[0], -end, (left1 + half) / 7.2, end / 7.2];
    for (const [x, y, z, u, v] of [a, b, c, a, c, d]) {
      vertices.push(x, y, z);
      uv.push(u, v);
    }
  }

  for (const [kind, { vertices, uv }] of batches) {
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    surface.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    surface.computeVertexNormals();
    const style = kind === 'ramp' ? { color: stage.trim, roughness: 0.68 }
      : { map: surfaceTexture(kind, stage.world === 2 ? 'mars' : stage.theme), roughness: SURFACES[kind].roughness };
    const road = new THREE.Mesh(surface, new THREE.MeshStandardMaterial(style));
    road.receiveShadow = true;
    parent.add(road);
  }
}

function addBogFeatures(parent, blocks, stage) {
  const overlays = [];
  for (const patch of stage.mudPatches) {
    for (let start = patch.start; start < patch.end; start += 0.9) {
      const end = Math.min(start + 0.9, patch.end);
      overlays.push({ start, end, y0: heightAt(stage, start) + 0.037, y1: heightAt(stage, end) + 0.037,
        kind: 'deepMud', bounds0: mudEdgesAt(stage, patch, start), bounds1: mudEdgesAt(stage, patch, end) });
    }
    if (patch.width < stage.width) {
      const s = patch.start - 1.6;
      const side = Math.sign(patch.offset);
      const x = centerAt(stage, s) + side * (stage.width / 2 + 0.42);
      const y = heightAt(stage, s);
      blocks.add('cube', 0x624732, x, y + 0.69, -s, 0.14, 1.38, 0.16);
      placard(parent, 'DEEP MUD', x - side * 0.36, y + 1.36, -s + 0.08, 1.74, 0.48);
    }
  }

  for (const ramp of stage.ramps) {
    const { width, offset, start, end } = ramp;
    const bounds0 = [offset - width / 2, offset + width / 2];
    for (let s = start; s < end; s += 1) {
      const next = Math.min(s + 1, end);
      const y0 = roadHeightAt(stage, s, ramp);
      const y1 = roadHeightAt(stage, next, ramp);
      const deck0 = y0 + 0.024;
      const deck1 = y1 + 0.024;
      const base0 = heightAt(stage, s) + 0.024;
      const base1 = heightAt(stage, next) + 0.024;
      overlays.push({ start: s, end: next, y0: deck0, y1: deck1, kind: 'planks', bounds0 });
      overlays.push({ start: s, end: next, kind: 'mud', bounds0: [bounds0[0] - TRUCK_RAMP_SHOULDER, bounds0[0]],
        elevations0: [base0, deck0], elevations1: [base1, deck1] });
      overlays.push({ start: s, end: next, kind: 'mud', bounds0: [bounds0[1], bounds0[1] + TRUCK_RAMP_SHOULDER],
        elevations0: [deck0, base0], elevations1: [deck1, base1] });
      const mid = (s + next) / 2;
      const ground = heightAt(stage, mid);
      const y = (y0 + y1) / 2;
      const x = centerAt(stage, mid) + offset;
      const pitch = Math.atan2(y1 - y0, next - s);
      const yaw = -Math.atan(slopeAt(stage, mid));
      const length = Math.hypot(next - s, centerAt(stage, next) - centerAt(stage, s), y1 - y0);
      for (const side of [-1, 1]) {
        const edge = x + side * (width / 2 - 0.10);
        blocks.add('cube', 0xa87943, edge, y, -mid, 0.20, 0.21, length * 1.04, yaw, pitch);
        if (Math.round(s - start) % 2 === 1) {
          blocks.add('cube', 0x68482f, edge - side * 0.16, (ground + y) / 2, -mid, 0.30, y - ground + 0.08, 0.36, yaw);
          blocks.add('stud', stage.trim, edge, y + 0.17, -mid, 0.23, 0.12, 0.23);
        }
      }
    }
    const lip = end - 0.24;
    for (let i = 0; i < 8; i++) {
      blocks.add('cube', i % 2 ? C.ink : C.gold, centerAt(stage, lip) + offset + (i - 3.5) * width / 8,
        roadHeightAt(stage, lip, ramp) + 0.052, -lip, width / 8, 0.06, 0.37, 0, Math.atan(roadGradeAt(stage, lip, ramp)));
    }
  }
  roadMesh(parent, stage, overlays);
}

function addRoad(parent, blocks, stage) {
  const parts = roadParts(stage);
  const half = stage.width / 2;
  const runway = stage.mode === 'plane';
  const bog = stage.theme === 'bog';
  roadMesh(parent, stage, parts);
  for (const [i, { start, end, s, y0, y1, ramp, kind }] of parts.entries()) {
    const x = centerAt(stage, s);
    const y = (y0 + y1) / 2;
    const d = end - start;
    const yaw = -Math.atan(slopeAt(stage, s));
    const pitch = Math.atan2(y1 - y0, d);
    const length = Math.hypot(d, centerAt(stage, end) - centerAt(stage, start), y1 - y0);
    const paved = !ramp && (kind === 'asphalt' || kind === 'concrete');
    const support = Math.max(1.4, y + 4.3);
    for (const sign of [-1, 1]) {
      const edge = x + sign * (half - 0.13);
      if (bog) {
        if (i % 4 === 1) blocks.add('stud', stage.trim, edge, y + 0.09, -s, 0.25, 0.16, 0.25);
        continue;
      }
      blocks.add('round', i % 4 === 1 ? C.white : stage.trim, edge, y - 0.11, -s, 0.46, 0.31, length * 1.02, yaw, pitch);
      blocks.add('cube', stage.rock[0], edge - sign * 0.13, y - 0.59, -s, 0.68, 0.78, length * 1.05, yaw, pitch, false);
      for (const ds of [-0.27, 0.27]) {
        const trackS = s + ds * d;
        blocks.add('stud', i % 4 === 1 ? C.white : stage.trim, centerAt(stage, trackS) + sign * (half - 0.12),
          mix(y0, y1, 0.5 + ds) + 0.082, -trackS, 0.22, 0.12, 0.22);
      }
      if (!runway && i % 5 === 0 && d > 1) {
        blocks.add('cube', stage.rock[1], edge - sign * 0.16, y - 0.78 - support * 0.5, -s, 0.70, support, 0.83, 0, 0, false);
        blocks.add('cube', stage.rock[2], edge - sign * 0.16, y - 1.08, -s, 0.82, 0.24, 0.95, 0, 0, false);
      }
      if (!runway) {
        blocks.add('cube', i % 5 === 0 ? stage.trim : SURFACES[kind].mark,
          x + sign * (half - 0.65), y + 0.017, -s, 0.077, 0.028, length * 0.95, yaw, pitch);
      }
    }
    if ((runway || paved && stage.mode !== 'run') && i % 3 === 0) {
      blocks.add('cube', C.white, x, y + 0.018, -s, runway ? 0.31 : 0.13, 0.028, length * 0.78, yaw, pitch);
    } else if (paved && i % 2 === 0 && d > 1.1) {
      for (const lane of [-1, 1]) {
        blocks.add('cube', SURFACES[kind].mark, x + lane * (half / 3), y + 0.009, -s, 0.065, 0.022, length * 0.28, yaw, pitch);
      }
    }
  }

  for (const gap of stage.gaps) {
    const from = Math.abs(stage.ramps.find(item => item.end === gap.start)?.height ?? 0);
    for (const [s, y] of [[gap.start - 0.12, from], [gap.end + 0.13, 0]]) {
      for (let stripe = -4; stripe <= 4; stripe++) {
        blocks.add('cube', stripe % 2 ? C.ink : C.gold, centerAt(stage, s) + stripe * (stage.width / 9.3),
          heightAt(stage, s) + y + 0.026, -s, stage.width / 9.3, 0.04, 0.37, 0, Math.atan(roadGradeAt(stage, s)));
      }
    }
  }

  if (bog) addBogFeatures(parent, blocks, stage);

  for (const { start, end, height } of stage.ramps) {
    if (bog) continue;
    const s = (start + end) / 2;
    const angle = Math.atan2(heightAt(stage, end) + height - heightAt(stage, start), end - start);
    const x = centerAt(stage, s);
    const y = (heightAt(stage, start) + heightAt(stage, end) + height) / 2;
    const yaw = -0.68 * Math.atan(slopeAt(stage, s));
    for (let i = -3; i <= 3; i++) {
      blocks.add('round', i % 2 ? 0xdd5d25 : C.ink, x + i * (stage.width / 8.2), y + 0.065,
        -s, 0.47, 0.06, Math.hypot(end - start, height) * 0.89, yaw, angle);
    }
  }

  for (const line of [0.75, stage.length]) {
    for (let row = 0; row < 2; row++) {
      const tile = stage.width / 12;
      for (let col = 0; col < 12; col++) {
        blocks.add('cube', (col + row) % 2 ? C.white : C.ink, centerAt(stage, line) + (col - 5.5) * tile,
          heightAt(stage, line - row * 0.34) + 0.027, -line + row * 0.34, tile, 0.025, 0.34);
      }
    }
  }
}

function arch(parent, blocks, stage, s, finish) {
  const x = centerAt(stage, s);
  if (stage.theme === 'roman') {
    const y = heightAt(stage, s);
    romanArch(blocks, x, y, -s, 4.64, 2.73, 1.20);
    blocks.add('round', ROMAN.wine, x, y + 7.61, -s, 4.17, 0.63, 1.36);
    blocks.add('round', ROMAN.marble, x, y + 8.01, -s, 4.54, 0.28, 1.58);
    placard(parent, finish ? 'FINISH' : 'VICTORY RUSH', x, y + 7.60, -s + 0.70, 3.71, 0.49, '#652e36', '#ffe6a6');
    return;
  }
  const w = stage.width / 2 + 0.52;
  const outdoor = runLighting[stage.theme];
  const themedGate = { jungle: 0x626b51, foundry: 0x783f38, castle: 0x4b5775, bog: 0x8c6a3c }[stage.theme];
  const main = finish ? 0xf2a226 : themedGate ?? C.blue;
  for (const side of [-1, 1]) {
    for (let brick = 0; brick < 7; brick++) {
      blocks.add('round', brick % 3 ? main : outdoor ? stage.rock[2] : C.white,
        x + side * w, 0.36 + brick * 0.65, -s, 0.85, 0.68, 1.02);
    }
    blocks.add('round', C.ink, x + side * w, 0.22, -s, 1.23, 0.45, 1.52);
    blocks.add('stud', C.gold, x + side * w, 4.99, -s, 0.56, 0.22, 0.56);
    if (stage.theme === 'castle') royalBanner(blocks, x + side * (w + 0.37), 3.07, -s + 0.58);
  }
  blocks.add('round', main, x, 4.42, -s, stage.width + 1.8, 0.91, 0.89);
  for (let i = -5; i <= 5; i++) {
    blocks.add('stud', finish ? C.gold : outdoor ? stage.trim : 0x4999da,
      x + i * stage.width / 11, 4.92, -s, 0.36, 0.15, 0.36);
  }
  placard(parent, finish ? 'FINISH' : outdoor ? stage.name.toUpperCase() : 'BRICK RUSH', x, 4.42, -s + 0.47, 4.20, 0.74);
}

function bogObstacle(group, type, bounds) {
  const { w, h, d } = bounds;
  if (type === 'crates') {
    const diameter = w * 0.46;
    for (const [x, y] of [[-w * 0.24, -h * 0.22], [w * 0.24, -h * 0.22], [0, h * 0.23]]) {
      piece(group, 'tire', 0x73513a, x, y, 0, diameter, d, diameter).rotation.x = Math.PI / 2;
      piece(group, 'tire', 0xaa8056, x, y, d * 0.497, diameter * 0.78, 0.023, diameter * 0.78).rotation.x = Math.PI / 2;
      piece(group, 'tire', 0x956742, x, y, d * 0.511, diameter * 0.42, 0.021, diameter * 0.42).rotation.x = Math.PI / 2;
    }
    return;
  }
  if (type === 'slider') {
    piece(group, 'round', 0x493829, 0, -h * 0.22, 0, w, h * 0.55, d);
    piece(group, 'tire', 0x65462d, 0, h * 0.09, 0, d * 0.93, w, h * 0.74).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      piece(group, 'tire', 0xc29157, side * w * 0.49, h * 0.09, 0, d * 0.74, 0.045, h * 0.61).rotation.z = Math.PI / 2;
      stud(group, C.gold, side * w * 0.32, h * 0.51, d * 0.32, 0.28);
    }
    return;
  }
  piece(group, 'cube', 0x543825, 0, -h * 0.40, 0, w, h * 0.2, d);
  for (let row = 0; row < 3; row++) {
    piece(group, 'cube', row % 2 ? 0x926035 : 0xa16c3d, 0, (row - 0.7) * h * 0.28, 0,
      w * (row === 2 ? 0.98 : 1), h * 0.24, d * 0.96);
  }
  for (const side of [-1, 1]) {
    const x = side * w * 0.35;
    piece(group, 'cube', 0x5c412b, x, 0, 0, Math.min(w * 0.17, 0.27), h, d);
    piece(group, 'cube', 0xf7b947, x, h * 0.23, d * 0.502, Math.min(w * 0.17, 0.27), h * 0.22, 0.048);
    stud(group, C.gold, x, h * 0.51, d * 0.30, 0.26);
  }
}

function obstacleModel(group, type, bounds, color) {
  const { w, h, d } = bounds;
  if (type === 'jump' || type === 'duck') {
    const jump = type === 'jump';
    piece(group, 'round', jump ? 0xc94d27 : 0x46609a, 0, 0, 0, w, h, d);
    for (let i = -5; i <= 5; i++) {
      piece(group, 'round', i % 2 ? (jump ? 0xffce42 : 0xb4ddf4) : C.ink,
        i * w / 11, 0.03, d * 0.51, w / 11.7, h * 0.83, 0.074);
      stud(group, jump ? 0xffa32d : 0x6a8ac0, i * w / 11, h / 2 + 0.039, 0.04, 0.30);
    }
    return;
  }

  const crate = type === 'crates';
  piece(group, 'round', C.ink, 0, -h * 0.4, 0, w, h * 0.17, d);
  piece(group, 'round', crate ? 0xa76539 : color, 0, 0.03, 0, w * 0.98, h * 0.91, d * 0.97);
  piece(group, 'round', crate ? 0xffb060 : C.ink, 0, h * 0.29, d * 0.495, w * 0.92, h * 0.14, 0.08);
  if (crate) {
    piece(group, 'round', 0xd8894f, 0, 0, d * 0.505, w * 0.14, h * 0.79, 0.052).rotation.z = -0.70;
    stud(group, 0xc88547, 0, h * 0.51, 0, 0.35);
    return;
  }
  const columns = type === 'dodge' ? 6 : type === 'split' ? 4 : 3;
  for (let i = 0; i < columns; i++) {
    const x = (i - (columns - 1) / 2) * w / columns;
    piece(group, 'round', i % 2 ? C.gold : C.ink, x, 0, d * 0.499, w / columns * 0.92, h * 0.23, 0.061);
    for (const z of [-d * 0.25, d * 0.25]) {
      stud(group, color, x, h * 0.51, z, 0.36);
    }
  }
  piece(group, 'round', C.white, -w * 0.33, h * 0.30, d * 0.505, 0.38, 0.20, 0.11);
  piece(group, 'round', C.white, w * 0.33, h * 0.30, d * 0.505, 0.38, 0.20, 0.11);
}

function themedRunningBarrier(group, type, bounds, theme) {
  const { w, h, d } = bounds;
  const { body, beam, frame, trim, cue } = barrierStyles[theme];
  const duck = type === 'duck';
  const low = type === 'jump';
  const face = d * 0.50;
  piece(group, 'round', duck ? beam : body, 0, 0, 0, w, h, d);

  if (theme === 'jungle') {
    const ribs = duck || low ? 2 : 3;
    for (let i = 0; i < ribs; i++) {
      const y = ((i + 0.5) / ribs - 0.5) * h;
      const log = piece(group, 'tire', i % 2 ? 0x946844 : 0xa47c50, 0, y, face - 0.02,
        h / ribs * 0.91, w * 0.975, d * 0.25);
      log.rotation.z = Math.PI / 2;
    }
    for (const x of [-w * 0.36, 0, w * 0.36]) {
      piece(group, 'cube', frame, x, 0, face + 0.073, w * 0.038, h * 0.91, 0.089);
      for (const y of [-h * 0.22, 0, h * 0.22]) {
        piece(group, 'round', trim, x, y, face + 0.123, w * 0.071, h * 0.084, 0.044);
      }
    }
  } else if (theme === 'foundry') {
    piece(group, 'cube', frame, 0, 0, face + 0.028, w * 0.98, h * 0.85, 0.059);
    const panels = duck || low ? 7 : 4;
    for (let i = 0; i < panels; i++) {
      const x = (i - (panels - 1) / 2) * w / panels;
      piece(group, 'cube', i % 2 ? body : beam, x, 0, face + 0.064, w / panels * 0.93, h * 0.72, 0.026);
      const stripe = piece(group, 'cube', i % 2 ? cue : trim, x, -h * 0.03, face + 0.083, w / panels * 0.55, h * 0.13, 0.025);
      stripe.rotation.z = 0.19;
      for (const y of [-h * 0.30, h * 0.30]) {
        piece(group, 'round', 0xdca68b, x - w / panels * 0.30, y, face + 0.091, 0.09, 0.09, 0.04);
      }
    }
  } else if (theme === 'castle') {
    if (duck) {
      const bars = Math.max(5, Math.round(w / 0.61));
      for (let i = 0; i < bars; i++) {
        const x = (i - (bars - 1) / 2) * w / bars;
        piece(group, 'round', frame, x, 0, face + 0.046, 0.17, h * 0.87, 0.10);
      }
      for (const y of [-h * 0.33, h * 0.32]) {
        piece(group, 'cube', trim, 0, y, face + 0.107, w * 0.97, h * 0.16, 0.099);
      }
    } else {
      const tiers = low ? 2 : 3;
      for (let tier = 0; tier < tiers; tier++) {
        const stones = tier % 2 ? 4 : 3;
        for (let i = 0; i < stones; i++) {
          const x = (i - (stones - 1) / 2) * w / stones;
          const y = ((tier + 0.5) / tiers - 0.5) * h;
          piece(group, 'round', (i + tier) % 3 ? frame : 0x9daabd, x, y, face + 0.023,
            w / stones * 0.96, h / tiers * 0.88, 0.11);
        }
      }
      piece(group, 'cube', 0x813d57, 0, 0, face + 0.086, w * 0.53, h * 0.23, 0.052);
    }
  } else if (theme === 'roman') {
    for (const y of [-h * 0.34, h * 0.33]) {
      piece(group, 'round', trim, 0, y, face + 0.025, w * 0.97, h * 0.16, 0.10);
    }
    const panels = Math.max(2, Math.round(w / 1.2));
    for (let i = 0; i < panels; i++) {
      const x = w * ((i + 0.5) / panels - 0.5);
      piece(group, 'round', duck ? ROMAN.wine : frame, x, 0, face + 0.038, w * 0.82 / panels, h * 0.47, 0.09);
      piece(group, 'round', duck ? ROMAN.gold : trim, x, 0, face + 0.092, w * 0.33 / panels, h * 0.19, 0.067);
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const x = i * w / 5;
      piece(group, 'round', i % 2 ? trim : frame, x, h * 0.04, face + 0.021, w * 0.177, h * 0.73, 0.11);
      const glint = piece(group, 'cube', cue, x + w * 0.024, -h * 0.09, face + 0.08, w * 0.094, h * 0.075, 0.026);
      glint.rotation.z = 0.27;
    }
  }

  // The lower edge of a duck beam and the top edge of a hurdle mark the playable clearance.
  piece(group, 'cube', cue, 0, (duck ? -0.44 : 0.43) * h, face + 0.058, w * 0.94, h * 0.10, 0.057);
  for (const side of [-1, 1]) {
    stud(group, trim, side * w * 0.39, h * 0.50, 0, Math.min(0.27, d * 0.40));
  }
}

function figure(parent) {
  const rig = new THREE.Group();
  parent.add(rig);
  const torso = new THREE.Group();
  torso.position.y = 0.84;
  rig.add(torso);
  piece(torso, 'round', C.blue, 0, 0.25, 0, 0.75, 0.56, 0.40);
  piece(torso, 'round', 0x229ddf, 0, 0.40, 0.02, 0.69, 0.22, 0.43);
  piece(torso, 'round', C.ink, 0, 0.015, 0, 0.73, 0.13, 0.43);
  piece(torso, 'round', C.ink, 0, 0.24, -0.235, 0.50, 0.35, 0.13);
  piece(torso, 'round', C.orange, 0, 0.25, -0.292, 0.30, 0.21, 0.08);
  piece(torso, 'round', C.gold, 0.20, 0.36, 0.213, 0.17, 0.09, 0.023);
  piece(torso, 'round', C.white, 0, 0.22, 0.218, 0.046, 0.40, 0.023);
  const legs = [];
  const feet = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.19, 0.8, 0);
    piece(leg, 'round', 0x204c73, 0, -0.28, 0, 0.33, 0.58, 0.37);
    piece(leg, 'round', 0x3975a1, 0, -0.36, 0.183, 0.29, 0.19, 0.045);
    const foot = new THREE.Group();
    foot.position.y = -0.69;
    piece(foot, 'round', C.ink, 0, 0, 0.083, 0.36, 0.21, 0.54);
    piece(foot, 'round', 0xf28e3c, 0, 0.06, 0.322, 0.33, 0.073, 0.06);
    leg.add(foot);
    feet.push(foot);
    rig.add(leg);
    legs.push(leg);

    const arm = new THREE.Group();
    arm.position.set(side * 0.425, 0.435, 0);
    arm.rotation.z = side * 0.13;
    piece(arm, 'round', 0x278fd9, 0, -0.18, 0, 0.21, 0.38, 0.27);
    piece(arm, 'round', C.orange, 0, -0.32, 0.02, 0.20, 0.097, 0.22);
    piece(arm, 'round', C.yellow, 0, -0.425, 0.038, 0.21, 0.18, 0.23);
    torso.add(arm);
    arms.push(arm);
  }

  const head = new THREE.Group();
  head.position.y = 0.76;
  torso.add(head);
  piece(head, 'round', C.yellow, 0, 0.005, 0.014, 0.60, 0.48, 0.49);
  piece(head, 'round', C.orange, 0, 0.218, -0.013, 0.68, 0.24, 0.56);
  piece(head, 'round', C.orange, 0, 0.045, -0.18, 0.67, 0.28, 0.25);
  piece(head, 'round', 0xff743b, 0, 0.138, 0.26, 0.67, 0.095, 0.30);
  piece(head, 'round', C.white, 0.02, 0.239, 0.26, 0.14, 0.09, 0.034);
  stud(head, 0xff723d, 0, 0.352, -0.022, 0.25);
  for (const side of [-1, 1]) {
    piece(head, 'round', C.ink, side * 0.133, 0.046, 0.262, 0.073, 0.088, 0.026);
    piece(head, 'round', C.white, side * 0.133 + 0.014, 0.069, 0.276, 0.020, 0.022, 0.013);
    piece(head, 'round', 0xea972b, side * 0.217, -0.064, 0.254, 0.066, 0.035, 0.014);
  }
  piece(head, 'round', 0x633626, 0.04, -0.102, 0.265, 0.135, 0.038, 0.018).rotation.z = 0.09;
  return { rig, torso, head, arms, legs, feet };
}

function makeRunnerDust(parent, player, stage) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  for (const [x, y, r] of [[31, 33, 28], [22, 36, 17], [43, 28, 14], [32, 19, 15]]) {
    const fade = ctx.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, 'rgba(255,255,255,0.68)');
    fade.addColorStop(0.53, 'rgba(255,255,255,0.29)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  const color = stage.theme === 'ice' ? 0xe8faff : stage.theme === 'castle' ? 0x9aabc2 : 0xbda282;
  const trail = new THREE.Group();
  const burst = new THREE.Group();
  player.add(trail);
  parent.add(burst);
  for (const group of [trail, burst]) {
    group.visible = false;
    const tint = group === burst ? new THREE.Color(color).lerp(new THREE.Color(0xfff3dd), 0.74) : color;
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: tint, transparent: true, depthWrite: false, opacity: 0 }));
      puff.material.rotation = i * 0.83;
      group.add(puff);
    }
  }
  return { trail, burst, jumpedAt: -Infinity };
}

function diverFigure(parent) {
  const diver = figure(parent);
  diver.rig.position.set(0, 0.39, -0.88);
  diver.rig.rotation.x = Math.PI / 2 - 0.10;
  piece(diver.head, 'round', C.ink, 0, 0.047, 0.278, 0.58, 0.21, 0.095);
  piece(diver.head, 'round', 0x79efe8, 0, 0.054, 0.333, 0.48, 0.145, 0.034);
  piece(diver.head, 'round', 0x18665c, 0, -0.105, 0.291, 0.21, 0.10, 0.072);
  for (const side of [-1, 1]) {
    const x = side * 0.20;
    piece(diver.torso, 'tire', 0xfcb84f, x, 0.25, -0.33, 0.27, 0.58, 0.28);
    piece(diver.torso, 'stud', C.ink, x, 0.56, -0.33, 0.20, 0.080, 0.20);
    piece(diver.torso, 'round', 0x68a8b4, x, 0.13, -0.47, 0.25, 0.090, 0.04);
  }
  for (const foot of diver.feet) piece(foot, 'round', 0x3dc8c8, 0, -0.060, 0.31, 0.37, 0.09, 0.65);

  const bubbles = new THREE.Group();
  parent.add(bubbles);
  const shell = new THREE.SphereGeometry(1, 8, 5);
  const bubbleMaterial = new THREE.MeshBasicMaterial({ color: 0x9cf8ed, transparent: true, opacity: 0.38, depthWrite: false });
  for (let i = 0; i < 12; i++) bubbles.add(new THREE.Mesh(shell, bubbleMaterial));
  return { ...diver, bubbles };
}

function reefFish(parent, stage) {
  const schools = [];
  const random = randomSource(87861);
  const colors = [0xf09258, 0xfed26c, 0x8cdddc, 0xc691df];
  for (let s = 21, row = 0; s < stage.length; s += 34 + random() * 10, row++) {
    const school = new THREE.Group();
    const side = row % 2 ? 1 : -1;
    const x = centerAt(stage, s) + side * (11.7 + random() * 5.0);
    const height = -5 - random() * 6.4;
    parent.add(school);
    for (let i = 0; i < 5; i++) {
      const at = new THREE.Group();
      at.position.set(i * -0.79, random() * 1.6, random() * 2.9 - 1.45);
      school.add(at);
      piece(at, 'round', colors[(row + (i % 2)) % colors.length], 0, 0, 0, 1.05, 0.57, 0.32);
      piece(at, 'cube', 0xfcf0ce, -0.12, 0.005, 0, 0.19, 0.49, 0.33);
      piece(at, 'prism', colors[row % colors.length], -0.68, 0, 0, 0.43, 0.54, 0.27).rotation.z = Math.PI / 2;
      piece(at, 'round', C.ink, 0.31, 0.111, 0.163, 0.081, 0.081, 0.025);
    }
    schools.push({ school, s, x, side, height });
  }
  return schools;
}

function wheel(parent, x, y, z, size, width, rim, truck = false) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  const tire = piece(group, 'tire', C.rubber, 0, 0, 0, size, width, size);
  tire.rotation.z = Math.PI / 2;
  const hub = piece(group, 'tire', rim, 0, 0, 0, size * 0.60, width * 1.04, size * 0.60);
  hub.rotation.z = Math.PI / 2;
  const axle = piece(group, 'tire', C.steel, 0, 0, 0, size * 0.25, width * 1.16, size * 0.25);
  axle.rotation.z = Math.PI / 2;
  const treads = truck ? 15 : 9;
  for (let i = 0; i < treads; i++) {
    const angle = i * Math.PI * 2 / treads;
    if (truck) {
      for (const side of [-1, 1]) {
        const turn = angle + 0.075 * side;
        const lug = piece(group, 'round', i % 2 ? 0x28323e : 0x303944, side * width * 0.24,
          Math.cos(turn) * size * 0.485, Math.sin(turn) * size * 0.485, width * 0.54, size * 0.11, size * 0.15);
        lug.rotation.set(turn, side * 0.40, 0);
      }
      continue;
    }
    const tread = piece(group, 'round', 0x263341, 0, Math.cos(angle) * size * 0.49,
      Math.sin(angle) * size * 0.49, width * 0.97, size * 0.105, size * 0.21);
    tread.rotation.x = angle;
  }
  return group;
}

function addBoatCourse(blocks, stage) {
  const bank = stage.width / 2 + 0.59;
  for (let s = -12; s < stage.length + 18; s += 8.8) {
    for (const side of [-1, 1]) {
      const x = centerAt(stage, s) + side * bank;
      const marker = side < 0 ? 0x91ce43 : 0xf45e42;
      blocks.add('stud', marker, x, 0.12, -s, 0.88, 0.31, 0.87);
      blocks.add('stud', C.white, x, 0.36, -s, 0.49, 0.21, 0.49);
      blocks.add('stud', marker, x, 0.63, -s, 0.33, 0.38, 0.33);
    }
  }
  for (const s of [0.75, stage.length]) {
    for (let span = -5; span <= 5; span++) {
      blocks.add('round', span % 2 ? C.white : 0x15536f, centerAt(stage, s) + span * 1.18,
        0.035, -s, 1.09, 0.075, 0.34);
    }
  }

  const towerS = 41;
  const towerX = centerAt(stage, towerS) + 19.8;
  blocks.add('round', 0xc5b28b, towerX, 0.31, -towerS, 5.5, 1.4, 4.5);
  blocks.add('round', C.ink, towerX, 1.2, -towerS, 3.1, 0.6, 3.1);
  for (let level = 0; level < 9; level++) {
    const size = 2.63 - level * 0.11;
    blocks.add('stud', level % 4 < 2 ? 0xe95c42 : C.white,
      towerX, 1.82 + level * 0.68, -towerS, size, 0.72, size);
  }
  blocks.add('stud', 0x436b82, towerX, 7.88, -towerS, 2.02, 0.29, 2.02);
  blocks.add('stud', 0xffd969, towerX, 8.28, -towerS, 1.41, 0.67, 1.41);
  blocks.add('prism', 0xe6533e, towerX, 8.93, -towerS, 2.11, 0.70, 2.11);
  for (const side of [-1, 1]) {
    for (const s of [8.2, stage.length + 0.55]) {
      blocks.add('round', 0x936951, centerAt(stage, s) + side * (bank + 0.06), 0.07, -s,
        1.85, 0.16, 2.1);
    }
  }
}

function harborObstacle(group, type, bounds) {
  const { w, h, d } = bounds;
  const lumber = type === 'slider';
  const floats = type === 'split';
  const hull = lumber ? 0x9a5535 : floats ? 0xff7c45 : 0x17677b;
  piece(group, 'round', hull, 0, -0.07, 0, w, h * 0.87, d);
  piece(group, 'round', lumber ? 0xc48c58 : C.ink, 0, h * 0.29, 0.021, w * 0.97, h * 0.20, d * 0.94);
  const sections = floats ? 4 : Math.ceil(w);
  for (let i = 0; i < sections; i++) {
    const x = (i - (sections - 1) / 2) * w / sections;
    if (lumber) {
      piece(group, 'round', 0x644033, x, h * 0.11, 0, w / sections * 0.11, h * 0.76, d * 1.018);
    } else {
      piece(group, 'round', i % 2 ? C.gold : C.ink, x, 0.13, d * 0.493, w / sections * 0.91, h * 0.43, 0.075);
      stud(group, i % 2 ? 0xff996f : C.white, x, h * 0.45, d * 0.21, 0.37);
    }
  }
  if (!lumber && !floats) {
    piece(group, 'round', 0xff8052, 0, h * 0.63, -d * 0.17, w * 0.48, h * 0.48, d * 0.56);
  }
}

function speedboatFigure(group) {
  piece(group, 'round', 0x193e60, 0, -0.18, 0.03, 1.51, 0.39, 2.79);
  piece(group, 'round', 0xe6faf3, 0, 0.04, -0.19, 1.99, 0.50, 2.73);
  piece(group, 'round', 0x14b9c3, 0, 0.29, -0.07, 1.87, 0.23, 2.68);
  piece(group, 'round', 0xe6faf3, 0, 0.15, 1.18, 1.42, 0.37, 0.88);
  piece(group, 'round', 0x21c7ca, 0, 0.26, 1.57, 0.80, 0.25, 0.46);
  piece(group, 'round', 0xf7d267, 0, 0.17, 1.81, 0.37, 0.18, 0.26);
  piece(group, 'round', C.ink, 0, 0.42, -0.47, 1.20, 0.18, 1.36);
  piece(group, 'round', 0xffb235, 0, 0.52, -0.65, 0.75, 0.18, 0.54);
  piece(group, 'round', 0x95eaf0, 0, 0.64, 0.61, 1.21, 0.34, 0.12).rotation.x = -0.41;
  piece(group, 'round', 0x1c627a, 0, 0.44, 0.56, 1.17, 0.13, 0.29);
  piece(group, 'round', C.ink, 0, 0.24, -1.59, 0.64, 0.64, 0.40);
  piece(group, 'round', 0xffa52f, 0, 0.49, -1.58, 0.62, 0.13, 0.37);
  for (const side of [-1, 1]) {
    piece(group, 'round', 0xff924b, side * 0.994, 0.12, -0.14, 0.064, 0.13, 1.86);
    stud(group, side < 0 ? 0x96e96d : 0xff745f, side * 0.67, 0.41, 0.79, 0.23);
    stud(group, 0xffffec, side * 0.68, 0.42, -1.03, 0.25);
  }

  const pilot = figure(group);
  pilot.rig.scale.setScalar(0.49);
  pilot.rig.position.set(0, 0.24, -0.42);
  for (const leg of pilot.legs) leg.rotation.x = -1.08;
  for (const arm of pilot.arms) arm.rotation.x = -0.88;
  return { wheels: [] };
}

function speedboatWake(parent) {
  const group = new THREE.Group();
  parent.add(group);
  const streaks = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const material = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xb8f9ff : 0xecffff,
        transparent: true, opacity: 0.5, depthWrite: false });
      const streak = new THREE.Mesh(geometry.round, material);
      streak.rotation.y = side * -0.21;
      group.add(streak);
      streaks.push({ streak, side, phase: i / 7 });
    }
  }
  return { group, streaks };
}

function truckMudSpray(parent) {
  const spray = new THREE.Group();
  parent.add(spray);
  const droplets = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const blob = piece(spray, 'round', i % 2 ? 0x8b6246 : 0x5b3d29, 0, 0, 0, 1, 1, 1);
      blob.castShadow = false;
      droplets.push({ blob, side, phase: i / 6 });
    }
  }
  return { spray, droplets };
}

function makeVehicle(group, mode) {
  if (mode === 'boat') return speedboatFigure(group);
  const wheels = [];
  if (mode === 'bike') {
    wheels.push(wheel(group, 0, 0.44, 0.80, 0.82, 0.22, C.gold), wheel(group, 0, 0.44, -0.80, 0.82, 0.25, C.gold));
    piece(group, 'round', 0xc9382b, 0, 0.80, 0, 0.55, 0.36, 1.33);
    piece(group, 'round', C.orange, 0, 1.04, 0.26, 0.59, 0.33, 0.69);
    piece(group, 'round', C.gold, 0, 0.82, 0.91, 0.48, 0.13, 0.64);
    piece(group, 'round', C.ink, 0, 1.03, -0.39, 0.47, 0.13, 0.72);
    piece(group, 'round', C.steel, 0.24, 0.56, -0.62, 0.12, 0.15, 0.91);
    piece(group, 'round', C.steel, 0, 1.27, 0.62, 0.74, 0.077, 0.10);
    piece(group, 'round', C.white, 0, 1.12, 0.74, 0.36, 0.19, 0.11);
    const rider = figure(group);
    rider.rig.scale.setScalar(0.63);
    rider.rig.position.set(0, 0.53, -0.23);
    rider.torso.rotation.x = 0.35;
    for (const arm of rider.arms) arm.rotation.x = -0.93;
    for (const leg of rider.legs) leg.rotation.x = -0.75;
  } else if (mode === 'truck') {
    const body = 0xe75b28;
    const fire = 0xff973c;
    const frame = 0x2d353b;
    piece(group, 'round', frame, 0, 1.24, 0, 1.31, 0.29, 2.85);
    piece(group, 'round', body, 0, 1.62, 0, 1.66, 0.40, 3.04);
    piece(group, 'round', fire, 0, 1.85, 1.00, 1.59, 0.23, 0.94);
    piece(group, 'round', 0x416878, 0, 2.09, 0.23, 1.44, 0.55, 0.92);
    piece(group, 'round', 0xf17432, 0, 2.38, 0.23, 1.56, 0.19, 1.04);
    piece(group, 'round', frame, 0, 1.81, -0.98, 1.39, 0.13, 0.81);
    piece(group, 'round', frame, 0, 1.58, 1.55, 1.78, 0.17, 0.19);
    piece(group, 'round', frame, 0, 1.48, -1.55, 1.78, 0.15, 0.17);
    piece(group, 'round', 0x34343b, 0, 1.75, 1.486, 0.77, 0.23, 0.065);
    for (let bar = -2; bar <= 2; bar++) {
      piece(group, 'cube', C.steel, bar * 0.123, 1.75, 1.525, 0.035, 0.16, 0.045);
    }
    for (const z of [-1.06, 1.06]) {
      piece(group, 'round', frame, 0, 0.76, z, 2.09, 0.18, 0.24);
      piece(group, 'round', 0x4b5258, 0, 0.76, z, 0.42, 0.31, 0.34);
    }
    for (const side of [-1, 1]) {
      piece(group, 'round', C.white, side * 0.61, 1.76, 1.487, 0.28, 0.17, 0.087);
      piece(group, 'round', 0xa8261c, side * 0.67, 1.65, -1.49, 0.24, 0.14, 0.085);
      piece(group, 'round', fire, side * 0.72, 1.93, -0.96, 0.22, 0.20, 0.94);
      piece(group, 'cube', 0xffd48a, side * 0.838, 1.69, 0.13, 0.044, 0.185, 0.83).rotation.x = -0.15;
      piece(group, 'cube', 0xde9a58, side * 0.64, 2.17, -0.47, 0.082, 0.59, 0.09).rotation.x = -0.39;
      stud(group, C.gold, side * 0.51, 2.51, 0.25, 0.23);
      for (const z of [-1.06, 1.06]) {
        wheels.push(wheel(group, side * 1.02, 0.79, z, 1.52, 0.61, 0xd6a83d, true));
        piece(group, 'round', frame, side * 0.96, 1.61, z, 0.54, 0.16, 1.36);
        const shock = new THREE.Group();
        shock.position.set(side * 0.74, 1.04, z > 0 ? z - 0.37 : z + 0.37);
        shock.rotation.z = side * 0.22;
        group.add(shock);
        piece(shock, 'stud', C.steel, 0, 0, 0, 0.13, 0.61, 0.13);
        for (let coil = -2; coil <= 2; coil++) {
          piece(shock, 'stud', 0xeaad37, 0, coil * 0.077, 0, 0.25, 0.037, 0.25);
        }
      }
    }
    return { wheels, mud: truckMudSpray(group) };
  } else {
    piece(group, 'round', 0xecebdc, 0, 0.35, 0, 0.63, 0.52, 2.15);
    piece(group, 'round', 0xf0572c, 0, 0.38, 0.78, 0.67, 0.54, 0.71);
    piece(group, 'round', 0x2b86c0, 0, 0.64, 0.10, 0.53, 0.32, 0.70);
    piece(group, 'round', C.white, 0, 0.31, -0.97, 1.36, 0.13, 0.45);
    piece(group, 'round', 0xf9522d, 0, 0.65, -0.96, 0.14, 0.64, 0.56).rotation.x = 0.46;
    for (const side of [-1, 1]) {
      piece(group, 'round', C.white, side * 0.89, 0.30, 0.18, 1.47, 0.16, 0.72).rotation.y = side * 0.16;
      piece(group, 'round', 0xffa827, side * 1.53, 0.29, 0.07, 0.33, 0.18, 0.58);
      stud(group, C.gold, side * 1.18, 0.42, 0.15, 0.23);
      wheels.push(wheel(group, side * 0.34, 0.13, 0.25, 0.23, 0.12, C.steel));
    }
    const propeller = new THREE.Group();
    propeller.position.set(0, 0.40, 1.18);
    group.add(propeller);
    piece(propeller, 'round', C.ink, 0, 0, 0, 0.10, 1.03, 0.083);
    piece(propeller, 'round', C.gold, 0, 0.46, 0, 0.112, 0.18, 0.090);
    piece(propeller, 'round', C.gold, 0, -0.46, 0, 0.112, 0.18, 0.090);
    piece(propeller, 'round', C.steel, 0, 0, 0.055, 0.20, 0.20, 0.11);
    return { wheels, propeller };
  }
  return { wheels };
}

function timeBonus(parent, entry, stage) {
  const group = new THREE.Group();
  group.position.set(centerAt(stage, entry.s) + entry.offset, entry.y, -entry.s);
  if (entry.highlighted) group.scale.setScalar(1.25);
  parent.add(group);
  const shell = piece(group, 'tire', 0x137cb5, 0, 0, 0, 0.94, 0.22, 0.94);
  shell.rotation.x = Math.PI / 2;
  const face = piece(group, 'tire', 0x9df8f4, 0, 0, 0.127, 0.78, 0.060, 0.78);
  face.rotation.x = Math.PI / 2;
  face.material.emissive.setHex(0x2ce6fd);
  face.material.emissiveIntensity = 0.46;
  const rim = piece(group, 'clockRim', 0x65eafa, 0, 0, 0.159, 1.0, 1.0, 0.8);
  rim.material.emissive.setHex(0x44e7fc);
  rim.material.emissiveIntensity = 0.65;
  const hour = piece(group, 'round', 0x133f65, 0.080, 0.015, 0.176, 0.070, 0.25, 0.026);
  hour.rotation.z = -1.16;
  piece(group, 'round', 0x133f65, 0, 0.117, 0.181, 0.057, 0.27, 0.024);
  stud(group, 0x73e4f1, 0, 0.482, 0.029, 0.23);
  const truck = stage.mode === 'truck';
  if (truck) piece(group, 'round', 0x73e4f1, 0, 1.55, 0.03, 0.075, 2.20, 0.075);
  placard(group, '+' + entry.seconds + ' SEC', 0, truck ? 2.65 : 0.68, 0.12,
    truck ? 1.60 : 0.98, truck ? 0.39 : 0.26, '#153a55', '#b5faff');
  return { group, entry };
}

function crossingLegs(rig, width, legSize, positions, color, feet) {
  const legs = [];
  for (const z of positions) {
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * width * 0.28, legSize, z);
      rig.add(leg);
      piece(leg, 'round', color, 0, -legSize * 0.44, 0, width * 0.22, legSize * 0.84, width * 0.23);
      piece(leg, 'round', feet, 0, -legSize + 0.06, 0.028, width * 0.27, 0.12, width * 0.30);
      legs.push(leg);
    }
  }
  return legs;
}

function themedAnimalModel(rig, kind, info) {
  const { main, shade, height, depth: width, width: length } = info;
  const eyes = (x, y, z) => {
    for (const side of [-1, 1]) {
      piece(rig, 'round', C.ink, side * x, y, z, 0.07, 0.09, 0.07);
      piece(rig, 'round', C.white, side * x, y + 0.021, z + 0.034, 0.025, 0.032, 0.017);
    }
  };
  if (kind === 'monkey') {
    piece(rig, 'round', main, 0, height * 0.42, -0.11, 0.53, 0.45, 0.49);
    piece(rig, 'round', shade, 0, height * 0.45, 0.145, 0.36, 0.27, 0.10);
    piece(rig, 'round', main, 0, height * 0.80, 0.09, 0.58, 0.38, 0.39);
    piece(rig, 'round', shade, 0, height * 0.80, 0.27, 0.42, 0.26, 0.12);
    eyes(0.102, height * 0.85, 0.337);
    for (const side of [-1, 1]) {
      piece(rig, 'round', shade, side * 0.29, height * 0.81, 0.08, 0.17, 0.19, 0.13);
      piece(rig, 'round', main, side * 0.31, height * 0.39, 0.06, 0.15, 0.47, 0.18).rotation.x = -0.25;
      piece(rig, 'round', shade, side * 0.31, height * 0.20, 0.13, 0.17, 0.14, 0.19);
    }
    piece(rig, 'round', main, 0, 0.34, -0.45, 0.12, 0.16, 0.38);
    piece(rig, 'round', main, 0, 0.52, -0.57, 0.12, 0.32, 0.14);
    piece(rig, 'round', shade, 0, 0.66, -0.50, 0.13, 0.14, 0.21);
    return crossingLegs(rig, width, 0.28, [-0.06], main, shade);
  }
  if (kind === 'toucan') {
    piece(rig, 'round', main, 0, 0.42, -0.12, 0.51, 0.43, 0.50);
    piece(rig, 'round', C.white, 0, 0.55, 0.121, 0.41, 0.39, 0.11);
    piece(rig, 'round', main, 0, 0.75, 0.075, 0.41, 0.35, 0.36);
    piece(rig, 'round', shade, 0, 0.70, 0.323, 0.30, 0.23, 0.37);
    piece(rig, 'round', 0xaa5738, 0, 0.68, 0.485, 0.27, 0.18, 0.09);
    eyes(0.175, 0.81, 0.232);
    for (const side of [-1, 1]) {
      piece(rig, 'round', 0x4f806f, side * 0.238, 0.44, -0.16, 0.12, 0.19, 0.38);
    }
    piece(rig, 'round', main, 0, 0.43, -0.398, 0.30, 0.12, 0.23).rotation.x = 0.35;
    return crossingLegs(rig, width, 0.23, [0.014], shade, shade);
  }
  if (kind === 'salamander') {
    piece(rig, 'round', main, 0, 0.36, -0.06, 0.63, 0.34, 0.75);
    piece(rig, 'round', 0xba3637, 0, 0.37, 0.377, 0.52, 0.29, 0.45);
    piece(rig, 'round', shade, 0, 0.29, 0.51, 0.40, 0.14, 0.24);
    for (const side of [-1, 1]) {
      piece(rig, 'round', 0xffbe60, side * 0.209, 0.51, 0.388, 0.14, 0.13, 0.17);
    }
    eyes(0.216, 0.54, 0.465);
    for (let plate = 0; plate < 4; plate++) {
      piece(rig, 'round', plate % 2 ? 0xffcf6a : shade, 0, 0.55 + 0.08 * Math.sin(plate), -0.35 + plate * 0.136,
        0.17, 0.19, 0.15);
    }
    piece(rig, 'round', main, 0.07, 0.26, -0.50, 0.26, 0.20, 0.36).rotation.y = -0.31;
    piece(rig, 'round', shade, 0.175, 0.22, -0.66, 0.12, 0.13, 0.24).rotation.y = -0.65;
    return crossingLegs(rig, width * 1.18, 0.22, [-0.245, 0.20], main, 0xb84b36);
  }
  if (kind === 'emberBeetle') {
    piece(rig, 'round', main, 0, 0.43, -0.05, 0.55, 0.46, 0.73);
    piece(rig, 'round', main, 0, 0.49, 0.282, 0.38, 0.28, 0.28);
    for (const side of [-1, 1]) {
      piece(rig, 'round', shade, side * 0.129, 0.56, -0.12, 0.236, 0.35, 0.61).rotation.z = side * 0.20;
      for (const z of [-0.24, 0.05]) stud(rig, 0xffd285, side * 0.134, 0.714, z, 0.13);
      piece(rig, 'cube', main, side * 0.14, 0.66, 0.365, 0.042, 0.30, 0.042).rotation.z = -side * 0.52;
      piece(rig, 'round', shade, side * 0.209, 0.81, 0.369, 0.092, 0.10, 0.09);
    }
    eyes(0.12, 0.54, 0.42);
    return crossingLegs(rig, width * 1.18, 0.23, [-0.25, -0.028, 0.203], main, main);
  }

  const hound = kind === 'hound';
  const torsoY = height * 0.49;
  const headY = height * (hound ? 0.73 : 0.72);
  const headZ = length * 0.27;
  piece(rig, 'round', main, 0, torsoY, -length * 0.09, width * 0.74, height * 0.37, length * 0.67);
  piece(rig, 'round', hound ? main : shade, 0, headY, headZ, width * 0.62, height * 0.36, length * 0.30);
  piece(rig, 'round', C.white, 0, headY - 0.099, headZ + length * 0.155, width * 0.44, height * 0.17, length * 0.19);
  piece(rig, 'round', C.ink, 0, headY - 0.081, headZ + length * 0.25, 0.15, 0.094, 0.07);
  eyes(width * 0.178, headY + 0.052, headZ + length * 0.145);
  for (const side of [-1, 1]) {
    const ear = piece(rig, 'round', shade, side * width * 0.302, headY + (hound ? 0.025 : height * 0.20), headZ - 0.05,
      width * 0.20, height * (hound ? 0.32 : 0.17), length * 0.13);
    ear.rotation.z = side * (hound ? 0.22 : -0.31);
    if (!hound) {
      for (let stripe = 0; stripe < 3; stripe++) {
        piece(rig, 'round', shade, side * width * 0.359, torsoY + 0.055, -0.34 + stripe * 0.166, 0.080, 0.18, 0.077);
      }
    }
  }
  piece(rig, 'round', hound ? 0xab3d53 : 0x657d9b, 0, torsoY + 0.13, length * 0.15,
    width * 0.70, height * 0.39, 0.135);
  piece(rig, 'round', C.gold, 0, torsoY + 0.012, length * 0.222, 0.15, 0.135, 0.068);
  piece(rig, 'round', shade, 0, torsoY + 0.11, -length * 0.46, 0.14, 0.33, 0.16).rotation.x = -0.69;
  piece(rig, 'round', hound ? main : shade, 0, torsoY + 0.27, -length * 0.53, 0.12, 0.27, 0.13).rotation.x = 0.25;
  return crossingLegs(rig, width, torsoY - height * 0.11, [-length * 0.29, length * 0.13], main, shade);
}

function animalFigure(parent, kind) {
  const info = ANIMALS[kind];
  const { main, shade } = info;
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  parent.add(group);
  const chicken = kind === 'chicken';
  const pig = kind === 'pig';
  const sheep = kind === 'sheep';
  const cow = kind === 'cow';
  if (!chicken && !pig && !sheep && !cow) return { group, rig, legs: themedAnimalModel(rig, kind, info) };
  const height = info.height;
  const width = info.depth;
  const length = info.width;
  const torsoY = height * (chicken ? 0.49 : 0.52);
  const torso = piece(rig, 'round', main, 0, torsoY, -length * 0.10, width * 0.91, height * 0.43, length * 0.72);
  torso.rotation.x = chicken ? -0.09 : 0;

  for (const side of [-1, 1]) {
    stud(rig, main, side * width * 0.21, torsoY + height * 0.237, -length * 0.19, width * 0.30);
    if (chicken) {
      piece(rig, 'round', 0xedddc7, side * width * 0.44, torsoY, -length * 0.11, 0.13, 0.25, 0.38);
    } else if (sheep) {
      for (const z of [-0.37, -0.14, 0.10]) {
        piece(rig, 'round', 0xf9f2df, side * width * 0.365, torsoY + 0.092, length * z, 0.24, 0.31, 0.34);
      }
    } else if (cow) {
      piece(rig, 'round', shade, side * width * 0.448, torsoY + 0.015, side > 0 ? -length * 0.22 : -length * 0.03,
        0.047, height * 0.32, length * 0.38);
    }
  }

  const headZ = length * (chicken ? 0.28 : 0.33);
  const headY = height * (chicken || cow ? 0.78 : 0.67);
  const headCol = sheep ? shade : main;
  piece(rig, 'round', headCol, 0, headY, headZ, width * (chicken ? 0.63 : 0.74), height * 0.34, length * 0.32);
  const faceZ = headZ + length * 0.16;
  for (const side of [-1, 1]) {
    const eyeZ = chicken ? headZ + length * 0.075 : faceZ - 0.031;
    piece(rig, 'round', C.ink, side * width * (chicken ? 0.32 : 0.34), headY + height * 0.045,
      eyeZ, 0.052, 0.070, 0.086);
    if (pig || sheep || cow) {
      piece(rig, 'round', sheep ? shade : pig ? 0xe886a7 : shade, side * width * 0.37,
        headY + height * 0.15, headZ - length * 0.033, width * 0.26, height * 0.16, length * 0.16).rotation.z = side * -0.43;
    }
    if (cow) {
      piece(rig, 'round', C.white, side * width * 0.29, headY + height * 0.22, headZ, 0.12, 0.19, 0.13).rotation.z = side * -0.32;
    }
  }
  if (chicken) {
    piece(rig, 'round', shade, 0, headY - 0.057, faceZ + 0.079, width * 0.39, 0.14, 0.20);
    piece(rig, 'round', 0xe54945, 0, headY + 0.19, headZ - 0.04, width * 0.26, 0.14, 0.25);
    piece(rig, 'round', main, 0, torsoY + 0.12, -length * 0.51, width * 0.51, 0.20, 0.18).rotation.x = 0.38;
  } else {
    const nose = pig ? 0xf9b2be : cow ? 0xcb9b81 : 0x626677;
    piece(rig, 'round', nose, 0, headY - height * 0.074, faceZ + 0.023, width * 0.61, height * 0.19, length * 0.14);
    for (const side of [-1, 1]) {
      piece(rig, 'round', pig ? shade : 0x42394a, side * width * 0.123, headY - height * 0.061,
        faceZ + length * 0.079, 0.046, 0.047, 0.026);
    }
    if (pig || cow) {
      piece(rig, 'round', pig ? shade : main, 0, torsoY + height * 0.08, -length * 0.49, 0.10, 0.21, 0.14).rotation.x = 0.6;
    }
  }

  const positions = chicken ? [0] : [-length * 0.29, length * 0.13];
  const legs = crossingLegs(rig, width, torsoY - height * 0.11, positions, chicken || sheep ? shade : main, chicken || pig ? shade : C.ink);
  return { group, rig, legs };
}

function gateModel(parent, stage, gate) {
  const model = new THREE.Group();
  model.position.set(centerAt(stage, gate.s) + gate.offset, gate.height + 0.43, -gate.s);
  parent.add(model);
  const lamps = [];
  for (const { x, y, w, h, d } of gateBounds(gate)) {
    piece(model, 'round', stage.mode === 'swim' ? 0xe3a34f : 0x4077c3, x, y, 0, w, h, d);
    const vertical = x !== 0;
    lamps.push(piece(model, 'round', C.cyan, x, y, d / 2 + 0.03,
      vertical ? w * 0.35 : w * 0.92, vertical ? h * 0.91 : h * 0.35, 0.075));
    if (vertical) {
      for (const side of [-1, 1]) {
        piece(model, 'round', C.gold, x, side * (gate.opening + 0.50) / 2, 0.40, 0.66, 0.63, 0.23);
      }
    }
  }
  return { model, lamps };
}

function disposeStage(stage) {
  stage.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry && !object.isSprite && !Object.values(geometry).includes(object.geometry)) object.geometry.dispose();
    if (object.material) {
      object.material.map?.dispose();
      object.material.dispose();
    }
  });
}

export class StageView {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x80b9c8);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, 1, 0.1, 690);
    this.hemi = new THREE.HemisphereLight(0xd7f3ff, 0xc89a72, 2.22);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffdfae, 3.0);
    this.scene.add(this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -24, right: 24, top: 23, bottom: -23, near: 1, far: 105 });
    this.sun.shadow.normalBias = 0.065;
    this.sun.shadow.bias = -0.00025;
    this.look = new THREE.Vector3();
    this.cameraTarget = new THREE.Vector3();
    this.eyeTarget = new THREE.Vector3();
    this.leading = new THREE.Vector3();
    this.sunOffset = new THREE.Vector3(-27, 41, 21);
    this.lastView = '';
    this.pixelScale = 1;
    this.frameNumber = 0;
    this.slowFrames = 0;
    this.resize();
  }

  resize() {
    const canvas = this.renderer.domElement;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35) * this.pixelScale);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  load(race) {
    if (this.stage) {
      this.scene.remove(this.stage);
      disposeStage(this.stage);
    }
    this.lastView = '';
    this.race = race;
    this.course = race.stage;
    const stage = this.course;
    const swim = stage.mode === 'swim';
    this.stage = new THREE.Group();
    this.scene.add(this.stage);
    const light = runLighting[stage.world === 2 && !swim ? 'mars' : stage.theme];
    this.hemi.color.setHex(light?.sky ?? 0xd7f3ff);
    this.hemi.groundColor.setHex(light?.ground ?? 0xc89a72);
    this.hemi.intensity = light?.ambient ?? 2.22;
    this.sun.color.setHex(light?.sun ?? 0xffdfae);
    this.sun.intensity = light?.direct ?? 3.0;
    this.scene.fog = new THREE.Fog(stage.sky[1], swim ? 12 : 45, light?.fog ?? (stage.mode === 'plane' ? 255 : 170));
    this.sky = makeSky(this.stage, stage);
    const blocks = new Blocks(this.stage);
    const harbor = stage.mode === 'boat';
    const bog = stage.theme === 'bog';
    const barrierStyle = barrierStyles[stage.theme];
    this.water = swim ? addReef(this.stage, blocks, stage) : addScenery(this.stage, blocks, stage);
    this.fish = swim ? reefFish(this.stage, stage) : [];
    if (swim) {
      const finish = stage.gates.at(-1);
      const x = centerAt(stage, stage.length);
      for (const side of [-1, 1]) {
        blocks.add('round', 0xd6ad61, x + side * 4.5, finish.height + 0.62, -stage.length, 0.67, 5.8, 0.73);
      }
      placard(this.stage, 'FINISH', x, finish.height + 3.4, -stage.length + 0.42, 3.4, 0.71, '#11445a', '#fff0b4');
    } else if (harbor) addBoatCourse(blocks, stage);
    else addRoad(this.stage, blocks, stage);
    if (bog && stage.world !== 2) addBogForest(blocks, stage);
    if (!swim) {
      arch(this.stage, blocks, stage, stage.mode === 'plane' ? 8 : 8.2, false);
      arch(this.stage, blocks, stage, stage.length + 0.55, true);
    }
    for (const { s, kind } of stage.sections.slice(1)) {
      const offset = stage.width * 0.5 + 0.35;
      const x = centerAt(stage, s) + offset;
      const y = heightAt(stage, s);
      blocks.add('round', C.ink, x, y + 0.85, -s, 0.17, 1.7, 0.18);
      placard(this.stage, SURFACES[kind].name.toUpperCase(), x - 0.44, y + 1.82, -s + 0.08, 2.12, 0.43);
    }

    this.obstacles = [];
    for (const item of stage.obstacles) {
      const bounds = obstacleBoxes(stage, item);
      const root = new THREE.Group();
      root.position.set(centerAt(stage, item.s), heightAt(stage, item.s), -item.s);
      if (item.type === 'wake') {
        for (let stripe = -2; stripe <= 2; stripe++) {
          const s = item.s + stripe * 1.45;
          const x = centerAt(stage, s);
          for (const side of [-1, 1]) {
            blocks.add('round', stripe % 2 ? 0xb2f9f6 : 0x80e7ec, x + side * (1.68 + Math.abs(stripe) * 0.3),
              0.007, -s, 2.7, 0.025, 0.12, -side * 0.34, 0, false);
          }
        }
        continue;
      }
      if (item.type === 'ice') {
        if (surfaceKindAt(stage, item.s) === 'ice') continue;
        for (let row = -3; row <= 3; row++) {
          const s = item.s + row * 1.19;
          const y = heightAt(stage, s);
          for (let i = -2; i <= 2; i++) {
            blocks.add('round', i % 2 ? 0x9fdbef : 0x63acd8, centerAt(stage, s) + i * 1.58, y + 0.044,
              -s, 1.65, 0.062, 1.20, -Math.atan(slopeAt(stage, s)), Math.atan(roadGradeAt(stage, s)), false);
          }
        }
        continue;
      }
      if (item.type === 'ramp' || item.type === 'gap' || bounds.length) {
        if (item.type !== 'crates') {
          const bogRamp = bog && item.type === 'ramp' ? stage.ramps.find(ramp => ramp.end === item.s) : null;
          const s = bogRamp ? bogRamp.start - 3.4 : item.s - (item.type === 'ramp' ? 9.0 : 2.65);
          const side = bogRamp ? Math.sign(bogRamp.offset) : item.type === 'dodge' && item.value > 0 ? -1 : 1;
          const x = centerAt(stage, s) + side * (stage.width / 2 + 0.44);
          const words = { jump: 'JUMP', duck: 'SLIDE', gap: 'GAP', ramp: 'RAMP', dodge: 'DETOUR', split: 'CENTER', slider: 'MOVING' };
          const y = heightAt(stage, s);
          blocks.add('round', C.ink, x, y + 0.75, -s, 0.13, 1.52, 0.15);
          const sign = bogRamp ? (side < 0 ? 'RAMP LEFT' : 'RAMP RIGHT') : bog && item.type === 'slider' ? 'ROLLING LOG'
            : item.pair === 1 ? 'DOUBLE GAP' : item.pair === 2 ? 'JUMP AGAIN' : words[item.type];
          placard(this.stage, sign, x - side * 0.32, y + 1.60, -s + 0.08, item.pair ? 1.91 : 1.54, 0.45);
        }
      }
      if (item.type === 'duck') {
        const postHeight = bounds[0].y;
        for (const side of [-1, 1]) {
          blocks.add('round', barrierStyle?.frame ?? 0x5474a7,
            root.position.x + side * (stage.width * 0.5 + 0.14), root.position.y + postHeight / 2,
            root.position.z, 0.32, postHeight, 0.62);
        }
      }
      if (item.type === 'slider' && stage.theme === 'castle') {
        for (const rail of [-0.63, 0.63]) {
          blocks.add('cube', 0x9d7656, root.position.x, root.position.y + 0.042, root.position.z + rail,
            7.1, 0.066, 0.095, 0, Math.atan(roadGradeAt(stage, item.s)), false);
        }
      }
      for (const spec of bounds) {
        const mesh = new THREE.Group();
        mesh.position.set(spec.x, spec.y, 0);
        if (harbor) harborObstacle(mesh, item.type, spec);
        else if (bog) bogObstacle(mesh, item.type, spec);
        else if (barrierStyle) themedRunningBarrier(mesh, item.type, spec, stage.theme);
        else obstacleModel(mesh, item.type, spec, 0xf86c3b);
        root.add(mesh);
        const crate = item.type === 'crates' ? race.crateBodies.find(entry => entry.item === item
          && Math.abs(entry.body.position.x - root.position.x - spec.x) < 0.05) : null;
        this.obstacles.push({ item, root, mesh, crate });
      }
      if (bounds.length) this.stage.add(root);
    }

    this.animals = stage.crossings.map(entry => {
      const x = centerAt(stage, entry.s);
      const y = heightAt(stage, entry.s);
      for (const side of [-1, 1]) {
        const verge = x + side * (stage.width / 2 + 0.58);
        blocks.add('round', stage.rock[1], verge, y - 0.19, -entry.s, 1.90, 0.39, 2.34);
        blocks.add('round', stage.rock[2], verge, y + 0.008, -entry.s, 1.85, 0.05, 2.25);
      }
      for (let band = -3; band <= 3; band++) {
        blocks.add('cube', 0xffdb82, x + band * stage.width / 8.2, y + 0.036, -entry.s - 0.48, 0.33, 0.032, 0.80,
          0, Math.atan(roadGradeAt(stage, entry.s)));
      }
      const s = entry.s - 3.0;
      const signX = centerAt(stage, s) + stage.width / 2 + 0.47;
      const signY = heightAt(stage, s);
      blocks.add('round', C.ink, signX, signY + 0.79, -s, 0.14, 1.60, 0.15);
      placard(this.stage, 'WILDLIFE', signX - 0.32, signY + 1.68, -s + 0.09, 1.74, 0.47);
      return { entry, ...animalFigure(this.stage, entry.kind) };
    });
    this.clocks = race.clockList.map(entry => timeBonus(this.stage, entry, stage));
    this.gates = stage.gates.map(gate => gateModel(this.stage, stage, gate));
    this.studs = race.studList.map(entry => {
      const group = new THREE.Group();
      group.position.set(centerAt(stage, entry.s) + entry.offset, entry.y, -entry.s);
      this.stage.add(group);
      piece(group, 'tire', 0xffaf27, 0, 0, 0, 0.50, 0.14, 0.50).rotation.x = Math.PI / 2;
      piece(group, 'stud', 0xffe06a, 0, 0, 0.11, 0.26, 0.11, 0.26).rotation.x = Math.PI / 2;
      return { group, entry };
    });
    blocks.commit();

    this.player = new THREE.Group();
    if (stage.mode === 'truck') this.player.rotation.order = 'YXZ';
    this.stage.add(this.player);
    this.model = stage.mode === 'run' ? figure(this.player) : swim ? diverFigure(this.player) : makeVehicle(this.player, stage.mode);
    applySkin(this.player, this.skin);
    this.runnerDust = stage.mode === 'run' ? makeRunnerDust(this.stage, this.player, stage) : null;
    this.slidePose = 0;
    this.boatWake = harbor ? speedboatWake(this.stage) : null;
    this.gait = 0;
    this.victory = null;
  }

  celebrate(clock, reduceMotion) {
    this.victory = { clock, reduceMotion };
  }

  showJumpDust({ x, y, z }) {
    if (!this.runnerDust) return;
    this.runnerDust.burst.position.set(x, y + 0.09, z);
    this.runnerDust.jumpedAt = this.race.elapsed;
  }

  draw(view, clock, delta) {
    const race = this.race;
    if (!race) return;
    const { course, player, model } = this;
    const body = race.player;
    const s = race.s;
    const idle = view === 'menu';
    const victory = view === 'result' && this.victory;
    const moving = view === 'playing' && race.speed > 1;
    const yaw = -Math.atan(slopeAt(course, s));
    const blend = 1 - Math.exp(-6.8 * delta);
    const vertical = body.velocity.y;
    const motion = race.grounded ? 1 : 0;
    const gravelly = race.surface === 'gravel' || race.surface === 'cobble';
    const position = body.position;
    const truck = course.mode === 'truck';
    const swim = course.mode === 'swim';
    player.position.set(position.x, swim ? position.y : Math.max(-8, position.y), position.z);
    if (idle) {
      const previewS = course.mode === 'boat' ? 1.75 : truck ? 1.08 : -0.15;
      player.position.set(centerAt(course, previewS) + 0.78, swim ? SWIM_DEPTH.start : 0.015, -previewS);
    }
    player.rotation.y = idle ? -0.46 + Math.sin(clock * 0.65) * 0.13 : Math.PI + yaw - race.sideSpeed * 0.038;
    const boat = course.mode === 'boat';
    const tilt = boat ? clamp(-vertical * 0.17 - 0.045, -0.16, 0.16)
      : truck && motion ? -2 * Math.atan2(body.quaternion.x, body.quaternion.w)
      : motion && course.mode !== 'plane' ? -Math.atan(roadGradeAt(course, s)) : clamp(-vertical * (swim ? 0.068 : 0.032), -0.35, 0.34);
    player.rotation.x = idle ? 0 : tilt * (course.mode === 'run' ? 0.35 : 1);
    player.rotation.z = idle ? 0 : race.sideSpeed * (course.mode === 'bike' ? 0.05 : boat ? 0.048 : course.mode === 'plane' ? 0 : truck ? 0 : 0.013);

    if (course.mode === 'run') {
      if (moving && !race.sliding) this.gait += delta * Math.min(14, race.speed * 1.05);
      const gait = Math.sin(this.gait);
      this.slidePose = clamp(this.slidePose + delta * (race.sliding && !idle ? 14 : -8), 0, 1);
      const slide = this.slidePose;
      const bounce = idle ? Math.sin(clock * 2.0) * 0.026 : moving && motion ? Math.abs(gait) * 0.041 : 0;
      model.rig.position.y = bounce * (1 - slide);
      model.torso.position.y = mix(0.84, 0.27, slide);
      model.torso.rotation.x = mix(idle ? 0.01 : 0.08, -1.42, slide);
      model.head.rotation.x = 0.30 * slide;
      model.head.rotation.y = idle ? 0.19 : race.sideSpeed * -0.015;
      for (const [i, leg] of model.legs.entries()) {
        const direction = i ? 1 : -1;
        const stride = idle ? direction * 0.155 : moving ? motion ? gait * direction * 0.73 : direction * 0.36 : 0;
        const armSwing = idle ? direction * 0.17 : moving ? motion ? gait * -direction * 0.86 : -0.67 : 0;
        const slideLeg = i ? -1.35 : -1.48;
        leg.position.y = mix(0.80, i ? 0.28 : 0.235, slide);
        leg.rotation.x = mix(stride, slideLeg, slide);
        leg.rotation.z = direction * 0.095 * slide;
        model.feet[i].rotation.x = -slideLeg * 0.85 * slide;
        model.arms[i].rotation.x = mix(armSwing, -0.68, slide);
      }
      const { trail, burst, jumpedAt } = this.runnerDust;
      trail.visible = moving && motion && slide > 0.35;
      if (trail.visible) {
        for (const [i, puff] of trail.children.entries()) {
          const age = (race.elapsed * 3.8 + i / trail.children.length) % 1;
          const side = i % 2 ? 1 : -1;
          puff.position.set(side * (0.22 + age * 0.54), 0.12 + age * 0.26, -0.50 - age * 1.65);
          puff.scale.setScalar(0.25 + age * 0.66);
          puff.material.opacity = (1 - age) * 0.68 * slide;
        }
      }
      const progress = (race.elapsed - jumpedAt) / 0.48;
      burst.visible = !idle && !victory && progress >= 0 && progress < 1;
      if (burst.visible) {
        for (const [i, puff] of burst.children.entries()) {
          const angle = i * 2.4;
          const spread = 0.18 + progress * (0.66 + (i % 3) * 0.16);
          puff.position.set(Math.cos(angle) * spread, 0.15 + progress * (0.28 + (i % 3) * 0.09), Math.sin(angle) * spread);
          puff.scale.setScalar(0.38 + progress * (0.76 + (i % 4) * 0.07));
          puff.material.opacity = 0.71 * (1 - progress) ** 1.3;
        }
      }
    } else if (swim) {
      const stroke = idle ? clock * 3 : race.elapsed * 8.4;
      for (const [i, leg] of model.legs.entries()) {
        const kick = Math.sin(stroke + i * Math.PI);
        leg.rotation.x = kick * 0.28;
        model.arms[i].rotation.x = -1.79 + kick * 0.54;
        model.feet[i].rotation.x = kick * 0.19;
      }
      model.bubbles.visible = moving || idle;
      for (const [i, bubble] of model.bubbles.children.entries()) {
        const age = (stroke * 0.1 + i / model.bubbles.children.length) % 1;
        bubble.position.set(Math.sin(age * 8 + i) * (0.17 + age * 0.47), 0.36 + age * 1.52, 0.40 - age * 3.7);
        bubble.scale.setScalar(0.025 + age * 0.085);
      }
      for (const { school, s: distance, x, side, height } of this.fish) {
        school.visible = Math.abs(distance - s) < 99;
        if (!school.visible) continue;
        const travel = (idle ? clock : race.elapsed) * 1.6 + distance * 0.045;
        school.position.set(x + side * (0.8 + Math.cos(travel) * 1.52), height + Math.sin(travel * 0.72) * 0.70, -distance + Math.sin(travel) * 3.2);
        school.rotation.y = Math.atan2(-Math.cos(travel) * 3.2, -side * Math.sin(travel) * 1.52);
      }
    } else {
      if (moving && motion && gravelly) {
        player.position.y += 0.028 * (1 + Math.sin(s * 9));
        player.rotation.z += 0.016 * Math.sin(s * 5.4);
      }
      const wheelSpeed = truck ? Math.max(0, -body.velocity.z) : race.speed;
      for (const wheel of model.wheels) wheel.rotation.x += (moving ? wheelSpeed : idle ? 0.18 : 0) * delta * (truck ? 1.30 : 1.8);
      if (model.mud) {
        const { spray, droplets } = model.mud;
        spray.visible = view !== 'menu' && race.surface === 'deepMud' && wheelSpeed > 3;
        if (spray.visible) {
          for (const { blob, side, phase } of droplets) {
            const age = (race.elapsed * 4.5 + phase) % 1;
            const size = (1 - age) * 0.16 + 0.04;
            blob.position.set(side * (1.11 + age * 0.85), 0.17 + Math.sin(age * Math.PI) * 0.65,
              -1.03 - age * (0.65 + wheelSpeed * 0.07));
            blob.scale.set(size, size * 0.95, size * 1.55);
          }
        }
      }
      if (model.propeller) model.propeller.rotation.z += delta * (moving ? 35 : 10);
    }

    const surfaceTime = this.water.material.uniforms?.uTime;
    if (surfaceTime) surfaceTime.value = idle ? clock : race.elapsed;
    if (boat) {
      const { group, streaks } = this.boatWake;
      group.visible = !idle && race.speed > 5;
      group.position.set(position.x, 0.045, position.z);
      group.rotation.y = player.rotation.y;
      for (const { streak, side, phase } of streaks) {
        const age = (race.elapsed * 2.65 + phase) % 1;
        const distance = 1.62 + age * (3.8 + race.speed * 0.26);
        streak.position.set(side * (0.38 + distance * 0.155), 0, -distance);
        streak.scale.set(0.15 + age * 0.43, 0.027, 0.79 + age * 0.72);
        streak.material.opacity = (1 - age) * 0.62;
      }
    }

    for (const { root, mesh, item, crate } of this.obstacles) {
      if (item.type === 'slider') root.position.x = centerAt(course, item.s) + sliderOffset(course, item.s, race.elapsed);
      if (crate) {
        mesh.position.set(crate.body.position.x - root.position.x, crate.body.position.y - root.position.y, crate.body.position.z - root.position.z);
        mesh.quaternion.set(crate.body.quaternion.x, crate.body.quaternion.y, crate.body.quaternion.z, crate.body.quaternion.w);
        mesh.visible = crate.body.position.y > -8;
      }
      root.visible = Math.abs(item.s - (idle ? 8 : s)) < 100;
    }
    for (const [index, { model: ring, lamps }] of this.gates.entries()) {
      ring.visible = Math.abs(ring.position.z + s) < 170;
      if (!ring.visible) continue;
      const illuminate = index === race.gateIndex;
      for (const face of lamps) {
        face.material.color.setHex(index < race.gateIndex ? 0x97e066 : illuminate ? 0x72eeed : 0x92b9ef);
        face.material.emissive.setHex(illuminate ? 0x358ddb : 0x000000);
        face.material.emissiveIntensity = illuminate ? 0.62 + Math.sin(clock * 4) * 0.29 : 0;
      }
    }
    for (const { group, entry } of this.studs) {
      group.visible = !entry.collected && Math.abs(s - entry.s) < 96;
      group.rotation.y = clock * 3.0 + entry.s * 0.2;
      group.position.y = entry.y + Math.sin(clock * 4.7 + entry.s) * 0.09;
    }

    for (const { group, entry } of this.clocks) {
      group.visible = !entry.collected && !entry.missed && Math.abs(s - entry.s) < 118;
      group.rotation.y = Math.sin(clock * 1.7 + entry.s * 0.08) * 0.34;
      group.position.y = entry.y + Math.sin(clock * 3.9 + entry.s) * 0.105;
    }
    for (const { group, rig, legs, entry } of this.animals) {
      group.visible = Math.abs(s - entry.s) < 108;
      if (!group.visible) continue;
      const time = idle ? clock * 0.68 : race.elapsed;
      const pose = animalPose(course, entry, time);
      const y = heightAt(course, entry.s);
      group.position.set(pose.x, y, -entry.s);
      group.rotation.y = pose.direction * Math.PI / 2;
      const bird = entry.kind === 'chicken' || entry.kind === 'toucan';
      const stride = pose.walking ? Math.sin(time * (bird ? 19 : 13.5)) : 0;
      rig.position.y = Math.abs(stride) * 0.044;
      for (const [i, leg] of legs.entries()) leg.rotation.x = stride * (i % 2 === Math.floor(i / 2) % 2 ? 0.51 : -0.51);
    }

    if (victory) {
      const distance = course.length + 2.15;
      const x = centerAt(course, distance);
      const y = heightAt(course, distance) + 0.045;
      const z = -distance;
      const time = clock - victory.clock;
      const wide = this.renderer.domElement.clientWidth >= 680 && this.camera.aspect >= 4 / 3;
      player.position.set(x, y, z);
      player.rotation.set(0, -0.30, 0);
      if (course.mode === 'run') {
        const raise = victory.reduceMotion ? 1 : 1 - Math.exp(-7.6 * time);
        const wave = victory.reduceMotion ? 0 : Math.sin(time * 9) * (1 - clamp(time / 2.7, 0, 1));
        const hop = victory.reduceMotion ? 0 : Math.sin(Math.PI * clamp((time - 0.16) / 0.72, 0, 1)) * 0.26;
        model.rig.position.y = hop;
        model.torso.position.y = 0.84;
        model.torso.rotation.x = -0.06;
        model.head.rotation.set(-0.08, 0.063, 0);
        for (const [i, arm] of model.arms.entries()) {
          const side = i ? 1 : -1;
          arm.rotation.set(-0.14 - raise * (2.25 + side * wave * 0.20), 0, side * (0.13 + raise * 0.39));
          model.legs[i].position.y = 0.80;
          model.legs[i].rotation.set(side * 0.10, 0, side * 0.07);
          model.feet[i].rotation.x = 0;
        }
      }
      this.eyeTarget.set(x - 1.45, y + (wide ? 2.73 : 2.42), z + (wide ? 5.7 : 5.1));
      this.cameraTarget.set(x + (wide ? 2.4 : 0.0), y + (wide ? 1.56 : 0.12), z - 0.45);
    } else if (swim) {
      if (idle) {
        this.eyeTarget.set(1.95, SWIM_DEPTH.start + 2.7, 5.5);
        this.cameraTarget.set(-2.3, SWIM_DEPTH.start - 0.2, -8.2);
      } else {
        const lead = 16;
        this.eyeTarget.set(position.x - slopeAt(course, s) * 3.5, Math.min(-0.62, position.y + 2.9), position.z + 6.8);
        this.cameraTarget.set(mix(position.x, centerAt(course, s + lead), 0.57), position.y - 0.26, position.z - lead);
      }
    } else if (idle) {
      const portrait = this.camera.aspect < 0.95;
      const shift = portrait ? -0.63 : -2.65;
      this.eyeTarget.set(1.06 + Math.sin(clock * 0.35) * 0.22, portrait ? 3.45 : 3.66, portrait ? 8.95 : 7.2);
      const previewHeight = boat ? (portrait ? -0.65 : 0.46) : truck ? (portrait ? -0.35 : 0.64) : (portrait ? 0.0 : 1.46);
      this.cameraTarget.set(shift, previewHeight, portrait ? -8.8 : -10.0);
    } else {
      const travel = course.mode === 'plane' ? 12.0 : boat ? 10.2 : course.mode === 'truck' ? 10.5 : course.mode === 'bike' ? 8.1 : 7.0;
      const height = boat ? 4.55 : course.mode === 'plane' ? 4.05 : course.mode === 'truck' ? 5.20 : course.mode === 'bike' ? 4.05 : 3.85;
      const ground = heightAt(course, s);
      this.eyeTarget.set(position.x - slopeAt(course, s) * travel * 0.56, Math.max(ground - 0.35, position.y) + height, position.z + travel);
      const lead = course.mode === 'plane' || boat ? 23 : 15;
      const aerial = Math.max(0, position.y - ground) * (course.mode === 'plane' ? 0.90 : 0.48);
      this.cameraTarget.set(mix(position.x, centerAt(course, s + lead), 0.72),
        heightAt(course, s + lead) + aerial + 1.12, position.z - lead);
    }

    const switched = (this.lastView === 'menu') !== idle || !this.lastView;
    const cameraBlend = switched || victory?.reduceMotion || this.camera.position.distanceTo(this.eyeTarget) > 26 ? 1 : blend;
    this.camera.position.lerp(this.eyeTarget, cameraBlend);
    this.look.lerp(this.cameraTarget, cameraBlend);
    this.camera.lookAt(this.look);
    this.sky.position.copy(this.camera.position);
    this.leading.set(centerAt(course, s + 9), heightAt(course, s + 9), -s - 9);
    this.sun.target.position.copy(this.leading);
    this.sun.position.copy(this.leading).add(this.sunOffset);
    this.lastView = view;
    if (delta > 0.044) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 1);
    if (this.slowFrames >= 12 && this.pixelScale > 0.62) {
      this.pixelScale = Math.max(0.62, this.pixelScale * 0.83);
      this.slowFrames = 0;
      this.resize();
    }
    if (switched || this.frameNumber++ % (idle ? 5 : 2) === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
}
