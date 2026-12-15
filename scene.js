import * as THREE from 'three';
import { centerAt, slopeAt, roadParts, obstacleBoxes, gateBounds, sliderOffset, surfaceKindAt, heightAt, roadHeightAt, roadGradeAt, mudEdgesAt, TRUCK_RAMP_SHOULDER, SWIM_DEPTH, animalPose, ANIMALS, SURFACES, clamp, mix } from './course.js';
const C = {
ink: 0x13202e, rubber: 0x18222e, orange: 0xf14d23, gold: 0xffbd35,
yellow: 0xffca47, white: 0xfff3d8, blue: 0x1773c1, cyan: 0x68eced, steel: 0xb5ced4
};
export const SKINS = {
classic: { name: 'Classic Racer', price: 0, torso: 0x1773c1, trim: 0x229ddf, legs: 0x204c73, cap: 0xf14d23, visor: 0xff743b, face: 0xffca47, pack: 0x13202e },
crimson: { name: 'Crimson Blaze', price: 250, torso: 0xc92a2a, trim: 0xff5252, legs: 0x2b1919, cap: 0x13202e, visor: 0xf03e3e, face: 0xffca47, pack: 0xff922b },
cyber: { name: 'Cyber Neon', price: 600, torso: 0x182838, trim: 0x2ce6fd, legs: 0x111a24, cap: 0x0b131c, visor: 0x68eced, face: 0x9ef0f0, pack: 0x2ce6fd },
gold: { name: 'Golden Champion', price: 1500, torso: 0xe6a817, trim: 0xffe066, legs: 0x8c5808, cap: 0xffd43b, visor: 0xffffff, face: 0xffec99, pack: 0xffffff },
astronaut: { name: 'Mars Explorer', price: 3000, torso: 0xf8f9fa, trim: 0xf76707, legs: 0xe9ecef, cap: 0xf8f9fa, visor: 0xff922b, face: 0xffca47, pack: 0xadb5bd }
};
const ROMAN = { marble: 0xffedca, limestone: 0xe1b98c, shadow: 0xb48b69, clay: 0xb44f35, wine: 0x8f2d37, gold: 0xdba949 };
const runLighting = {
jungle: { sky: 0xd0f8e2, ground: 0x637656, sun: 0xffe7ad, ambient: 2.02, direct: 2.75, fog: 138 },
foundry: { sky: 0xffc7a8, ground: 0xbf634b, sun: 0xffcf96, ambient: 1.72, direct: 2.55, fog: 152 },
castle: { sky: 0xd2dbff, ground: 0x6d728d, sun: 0xb5ceff, ambient: 1.86, direct: 2.18, fog: 184 },
reef: { sky: 0xb3ffef, ground: 0x447d95, sun: 0x9afbf4, ambient: 2.28, direct: 2.10, fog: 100 },
roman: { sky: 0xf1f6ff, ground: 0xbf9775, sun: 0xffe4b6, ambient: 2.0, direct: 2.86, fog: 185 },
mars: { sky: 0xff9e7a, ground: 0x732c20, sun: 0xffb88c, ambient: 1.85, direct: 2.65, fog: 155 }
};
const barrierStyles = {
jungle: { body: 0x765740, beam: 0x574432, frame: 0x513f32, trim: 0xc8a564, cue: 0xe6c981 },
foundry: { body: 0x555663, beam: 0x573e45, frame: 0x31333e, trim: 0xe67b3b, cue: 0xffc75e },
castle: { body: 0x68758c, beam: 0x39465d, frame: 0x8796ae, trim: 0x9d694b, cue: 0xf0c375 },
roman: { body: 0xb68662, beam: ROMAN.wine, frame: ROMAN.limestone, trim: ROMAN.marble, cue: 0xffd46a },
ice: { body: 0x7bb9d2, beam: 0x578cab, frame: 0xc9edf7, trim: 0x9fe2f2, cue: 0xeaf9ff },
mars: { body: 0x7d3224, beam: 0x4d1d17, frame: 0xb84c35, trim: 0xff8c5a, cue: 0xffd175 }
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
night: { value: stage.theme === 'castle' || stage.theme === 'mars' },
submerged: { value: stage.mode === 'swim' }
},
vertexShader: 'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrixmodelViewMatrixvec4(position,1.0);}',
fragmentShader: [
'varying vec3 vDir; uniform vec3 high; uniform vec3 low; uniform vec3 glow; uniform bool night; uniform bool submerged;',
'void main(){vec3 n=normalize(vDir);float g=smoothstep(-.10,.72,n.y);',
'vec3 disc=night?vec3(.34,.30,-.90):vec3(-.52,.44,-.74); float s=dot(n,normalize(disc));',
'vec3 color=mix(low,high,g); color=mix(color,glow,(night?.26:.49)pow(max(s,0.0),night?16.0:9.0));',
'if(night){',
'vec2 grid=vec2(atan(n.z,n.x)86.0,n.y132.0); vec2 cell=floor(grid);',
'float seed=fract(sin(dot(cell,vec2(127.1,311.7)))43758.5453);',
'float star=step(.965,seed)(1.0-smoothstep(.035,.22,length(fract(grid)-.5)));',
'color+=glowstar*.63smoothstep(.11,.39,n.y);',
'}',
'color=mix(color,glow,night?smoothstep(.9965,.9968,s):smoothstep(.996,.998,s).8);',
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
const mars = stage.theme === 'mars';
return new THREE.ShaderMaterial({
uniforms: {
uTime: { value: 0 },
deep: { value: new THREE.Color(stage.water).multiplyScalar(0.65) },
shallow: { value: new THREE.Color(stage.water).lerp(new THREE.Color(mars ? 0xff9259 : 0x6be5dc), 0.57) },
horizon: { value: new THREE.Color(stage.sky[1]) }
},
vertexShader: varying vec3 bayPosition; void main() { vec4 world = modelMatrix * vec4(position, 1.0); bayPosition = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; },
fragmentShader: uniform float uTime; uniform vec3 deep; uniform vec3 shallow; uniform vec3 horizon; varying vec3 bayPosition; void main() { vec2 p = bayPosition.xz; float current = sin(p.x * .69 + p.y * .51 + uTime * 1.2); float swell = sin(p.x * .25 - p.y * .60 - uTime * 1.58); float ripple = sin(p.x * 2.0 + p.y * .84 + current * .63 - uTime * 1.95); float band = .5 + current * .17 + swell * .21; vec3 viewDir = normalize(cameraPosition - bayPosition); vec3 normal = normalize(vec3(current * .165 + ripple * .088, 1.0, swell * .17 - ripple * .064)); vec3 sun = normalize(vec3(-.5, .55, -.64)); float glitter = pow(max(0.0, dot(reflect(-sun, normal), viewDir)), 22.0); float crest = smoothstep(.78, .95, sin(p.y * 2.2 + p.x * .52 + current * 1.17 + uTime * 1.75)); float broken = smoothstep(.51, .94, sin(p.x * 2.05 + p.y * .32 + swell * .88)); vec3 color = mix(deep, shallow, band); color += glitter * vec3(.53, .37, .19); color = mix(color, vec3(.85, .65, .55), crest * broken * .23); float distanceToCamera = distance(cameraPosition, bayPosition); color = mix(color, horizon, smoothstep(29.0, 204.0, distanceToCamera) * .94); gl_FragColor = vec4(color, 1.0); #include <tonemapping_fragment> #include <colorspace_fragment> }
});
}
function lavaMaterial(stage) {
return new THREE.ShaderMaterial({
uniforms: { uTime: { value: 0 }, horizon: { value: new THREE.Color(stage.sky[1]) }, heat: { value: new THREE.Color(stage.water) } },
vertexShader: varying vec3 lavaPosition; void main() { vec4 world = modelMatrix * vec4(position, 1.0); lavaPosition = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; },
fragmentShader: uniform float uTime; uniform vec3 horizon; uniform vec3 heat; varying vec3 lavaPosition; void main() { vec2 p = lavaPosition.xz; float drift = p.y * .33 + uTime * .57; float a = sin(p.x * .43 + sin(drift * .64) * 1.45); float b = sin(drift + a * 1.30 + sin(p.x * .19 + uTime * .24)); float molten = smoothstep(.04, .73, abs(a * b)); float flash = smoothstep(.45, .98, b) * (.50 + .50 * sin(p.x * 1.42 - drift * 1.18)); vec3 color = mix(heat * 1.08, vec3(.16, .023, .028), molten); color = mix(color, vec3(1.0, .59, .19), flash * (1.0 - molten) * .76); float mist = smoothstep(37.0, 151.0, distance(cameraPosition, lavaPosition)); gl_FragColor = vec4(mix(color, horizon, mist * .95), 1.0); #include <tonemapping_fragment> #include <colorspace_fragment> }
});
}
function addMarsTerrain(blocks, stage) {
const random = randomSource(88421 + stage.index * 91);
const [darkRed, rust, ochre, dusty] = stage.rock;
const half = stage.width / 2;
for (let s = -24; s < stage.length + 140; s += 11 + random() * 8) {
const center = centerAt(stage, s);
for (const side of [-1, 1]) {
const x = center + side * (half + 8.5 + random() * 9.5);
const y = stage.mode === 'plane' ? -20 + random() * 6 : -5.5 + random() * 2.5;
const w = 7 + random() * 11;
const d = 8 + random() * 12;
const h = 2.5 + random() * 6;
// Stepped Martian mesas & craters
blocks.add('round', darkRed, x, y - 1, -s, w, h + 3, d, 0, 0, false);
blocks.add('round', rust, x, y + h * 0.52, -s, w * 0.85, 1.4, d * 0.85, 0, 0, false);
blocks.add('round', ochre, x, y + h * 0.52 + 1.1, -s, w * 0.65, 0.9, d * 0.65, 0, 0, false);
if (random() > 0.45) {
// Martian science dome or solar array
const dx = x - side * 2.2;
const dy = y + h * 0.52 + 1.6;
blocks.add('stud', 0xd8dee9, dx, dy + 0.5, -s, 2.4, 1.1, 2.4, 0, 0, false);
blocks.add('round', 0xff7b44, dx, dy + 1.1, -s, 1.4, 0.3, 1.4, 0, 0, false);
}
// Red boulders
for (let b = 0; b < 3; b++) {
const bx = x + (random() - 0.5) * w * 0.8;
const bz = -s + (random() - 0.5) * d * 0.8;
const bSize = 0.8 + random() * 1.6;
blocks.add('prism', b % 2 ? dusty : ochre, bx, y + h * 0.52 + 1.4 + bSize * 0.4, bz,
bSize, bSize * 1.2, bSize, random() * 3, 0, false);
}
}
}
// Towering Olympus Mons background ridges
for (let i = 0; i < Math.round(stage.length / 10) + 40; i++) {
const x = (random() > 0.5 ? 1 : -1) * (32 + random() * 130);
const s = random() * (stage.length + 220) - 10;
const w = 12 + random() * 38;
const h = 8 + random() * 34;
const y = stage.mode === 'plane' ? -28 : -10;
for (let level = 0; level < 4; level++) {
const ratio = 1 - level * 0.21;
blocks.add('prism', stage.rock[Math.min(level, 3)], x + level * w * 0.04,
y + h * (0.16 + level * 0.24), -s, w * ratio, h * 0.36, w * 0.85 * ratio, level * 0.4, 0, false);
}
}
}
function addScenery(parent, blocks, stage) {
const random = randomSource(2221 + 623 * stage.index);
const [base, face, moss, top] = stage.rock;
const harbor = stage.mode === 'boat';
const foundry = stage.theme === 'foundry';
const mars = stage.theme === 'mars';
const water = new THREE.Mesh(new THREE.PlaneGeometry(950, stage.length + 750),
harbor ? boatWaterMaterial(stage) : foundry ? lavaMaterial(stage) : material(stage.water, mars ? 0.92 : 0.68));
water.rotation.x = -Math.PI / 2;
water.position.set(0, harbor ? -0.035 : foundry ? -3.6 : stage.mode === 'plane' ? -24 : -6.9, -stage.length / 2);
water.receiveShadow = true;
parent.add(water);
const themedScenery = { jungle: addJungle, foundry: addFoundry, castle: addCastle, roman: addRomanCity, mars: addMarsTerrain }[stage.theme];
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
