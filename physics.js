import * as CANNON from 'cannon-es';
import { centerAt, slopeAt, roadParts, obstacleBoxes, gateBounds, sliderOffset, surfaceKindAt, heightAt, roadHeightAt, roadGradeAt, inDeepMud, truckRampCoverage, animalPose, ANIMALS, SURFACES, SLIDE_DEPTH, SWIM_DEPTH, clamp, mix } from './course.js';

const GROUND = 1;
const RACER = 2;
const HAZARD = 4;
const DEBRIS = 8;
const STEP = 1 / 60;
const SHAPES = {
  run: [0.72, 1.79, 0.66], bike: [0.88, 1.50, 1.72],
  truck: [2.54, 2.18, 3.28], plane: [2.88, 0.94, 2.1], boat: [1.99, 1.22, 2.75], swim: [1.20, 0.86, 2.55]
};

export function studTrail(stage) {
  if (stage.mode === 'plane' || stage.mode === 'swim') {
    return stage.gates.map(gate => ({ s: gate.s - 3, offset: gate.offset, y: gate.height + 0.4 }));
  }
  const trail = [];
  for (let s = 12, row = 0; s < stage.length - 5; s += 8.1, row++) {
    if (stage.gaps.some(gap => s > gap.start - 2.5 && s < gap.end + 2.5)) continue;
    if (stage.ramps.some(ramp => s > ramp.start - 1 && s < ramp.end)) continue;
    if (stage.clocks.some(item => Math.abs(item.s - s) < 2.5)) continue;
    const nearby = stage.obstacles.find(item => Math.abs(item.s - s) < 2.8);
    if (nearby && ['duck', 'slider', 'dodge', 'split'].includes(nearby.type)) continue;
    const offset = Math.round(Math.sin(row * 0.77 + stage.index) * 1.2) * 1.75;
    trail.push({ s, offset, y: heightAt(stage, s) + 0.72 });
  }
  return trail;
}

export class Race {
  constructor(stage, upgrades = {}) {
    this.stage = stage;
    this.upgrades = upgrades;
    this.sprinting = false;
    const swim = stage.mode === 'swim';
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, swim ? 0 : -21, 0) });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.broadphase.axisIndex = 2;
    this.world.solver.iterations = 9;
    this.world.defaultContactMaterial.friction = 0;
    this.world.defaultContactMaterial.restitution = 0;
    this.sliderBodies = [];
    this.slideBeams = [];
    this.crateBodies = [];
    this.events = [];
    this.elapsed = 0;
    this.penalty = 0;
    this.timeEarned = 0;
    this.clocksCollected = 0;
    this.clocksMissed = 0;
    this.clockList = stage.clocks.map(entry => ({ ...entry, y: heightAt(stage, entry.s) + entry.lift }));
    this.studs = 0;
    this.studList = studTrail(stage);
    this.gateIndex = 0;
    this.gateHit = false;
    this.checkpoint = 0;
    this.surface = surfaceKindAt(stage, 0);
    this.hitTime = -10;
    this.lastHit = null;
    this.lastRamp = null;
    this.truckAirborne = false;
    this.truckRamp = null;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.speed = 0;
    this.sideSpeed = 0;
    this.sliding = false;
    this.result = null;
    this.ray = new CANNON.RaycastResult();
    this.rayFrom = new CANNON.Vec3();
    this.rayTo = new CANNON.Vec3();
    this.rayOptions = { collisionFilterGroup: RACER, collisionFilterMask: GROUND };

    for (const part of roadParts(stage)) this.addRoad(part);
    this.animals = stage.crossings.map(item => this.addAnimal(item));
    for (const item of stage.obstacles) this.addObstacle(item);
    for (const gate of stage.gates) this.addGate(gate);

    this.player = new CANNON.Body({
      mass: stage.mode === 'truck' ? 22 : stage.mode === 'boat' ? 12 : stage.mode === 'bike' ? 6 : 4,
      fixedRotation: true,
      collisionFilterGroup: RACER,
      // The truck follows a road probe so its nose can clear the joins between steep road pieces.
      collisionFilterMask: (stage.mode === 'truck' ? 0 : GROUND) | HAZARD | DEBRIS,
      linearDamping: 0,
      position: new CANNON.Vec3(0, swim ? SWIM_DEPTH.start : 0.035, 0)
    });
    this.setCollider(false);
    this.world.addBody(this.player);
    this.player.addEventListener('collide', event => {
      const other = event.body;
      if (other.kind === 'gate') {
        if (other.gate === stage.gates[this.gateIndex]) this.gateHit = true;
        return;
      }
      if (other.kind === 'crates' && !other.broken) {
        other.broken = true;
        other.angularVelocity.set(3.3, 2.8, -4.6);
        other.velocity.y += 2.4;
        this.events.push({ type: 'smash', body: other });
      }
      if (other.kind && other.kind !== 'crates' && other !== this.lastHit && this.elapsed - this.hitTime > 0.36) {
        this.lastHit = other;
        this.hitTime = this.elapsed;
        const wildlife = other.kind === 'animal';
        this.penalty += wildlife ? 1.6 : 1.15;
        if (wildlife) this.speed *= 0.6;
        this.events.push({ type: wildlife ? 'animal' : 'hit' });
      }
    });
  }

  box(x, y, z, width, height, depth, group, kind = null, mass = 0) {
    const body = new CANNON.Body({
      position: new CANNON.Vec3(x, y, z),
      shape: new CANNON.Box(new CANNON.Vec3(width * 0.5, height * 0.5, depth * 0.5)),
      mass,
      collisionFilterGroup: group,
      collisionFilterMask: group === DEBRIS ? GROUND | RACER | DEBRIS : RACER | (group === GROUND ? DEBRIS : 0)
    });
    body.kind = kind;
    this.world.addBody(body);
    return body;
  }

  addRoad({ start, end, s, y0, y1 }) {
    const { stage } = this;
    const x = centerAt(stage, s);
    const depth = 0.84;
    const y = (y0 + y1 - depth) / 2;
    const half = stage.width / 2;
    const nearX = centerAt(stage, start) - x;
    const farX = centerAt(stage, end) - x;
    const nearZ = s - start;
    const farZ = s - end;
    const vertices = [
      [nearX - half, y0 - y, nearZ], [nearX + half, y0 - y, nearZ],
      [farX + half, y1 - y, farZ], [farX - half, y1 - y, farZ]
    ];
    vertices.push(...vertices.map(([vx, vy, vz]) => [vx, vy - depth, vz]));
    const shape = new CANNON.ConvexPolyhedron({
      vertices: vertices.map(point => new CANNON.Vec3(...point)),
      faces: [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]
    });
    this.world.addBody(new CANNON.Body({
      shape, position: new CANNON.Vec3(x, y, -s), collisionFilterGroup: GROUND, collisionFilterMask: RACER | DEBRIS
    }));
  }

  addAnimal(item) {
    const animal = ANIMALS[item.kind];
    const pose = animalPose(this.stage, item, 0);
    const y = heightAt(this.stage, item.s);
    const body = new CANNON.Body({
      type: CANNON.Body.KINEMATIC,
      position: new CANNON.Vec3(pose.x, y + animal.height / 2, -item.s),
      shape: new CANNON.Box(new CANNON.Vec3(animal.width / 2, animal.height / 2, animal.depth / 2)),
      collisionFilterGroup: HAZARD, collisionFilterMask: RACER
    });
    body.kind = 'animal';
    this.world.addBody(body);
    return { item, body };
  }

  updateClocks(position) {
    const { stage, s } = this;
    const spatial = stage.mode === 'plane' || stage.mode === 'swim';
    const offset = position.x - centerAt(stage, s);
    const lift = spatial ? 0.46 : 0.56;
    const reach = { run: 0.89, bike: 1.03, truck: 1.50, plane: 1.43, boat: 1.45, swim: 1.42 }[stage.mode];
    for (const clock of this.clockList) {
      if (clock.collected || clock.missed) continue;
      if (s > clock.s + 2.05) {
        clock.missed = true;
        this.clocksMissed++;
        this.events.push({ type: 'clock-missed' });
        continue;
      }
      const clockBoost = (this.upgrades.clockMagnet || 0) * 0.18;
      const pickupReach = (clock.highlighted ? 1.35 : reach) + clockBoost;
      if (Math.abs(clock.s - s) > 1.34 + clockBoost || Math.abs(clock.offset - offset) > pickupReach
        || Math.abs(clock.y - position.y - lift) > (spatial ? 1.23 : 1.14) + clockBoost) continue;
      clock.collected = true;
      this.timeEarned += clock.seconds;
      this.clocksCollected++;
      this.events.push({ type: 'clock', seconds: clock.seconds });
    }
  }

  addObstacle(item) {
    const boxes = obstacleBoxes(this.stage, item);
    if (item.type === 'duck') this.slideBeams.push({ s: item.s, clearance: (SLIDE_DEPTH + boxes[0].d) / 2 + 0.12 });
    for (const bounds of boxes) {
      const crate = item.type === 'crates';
      const body = this.box(centerAt(this.stage, item.s) + bounds.x, heightAt(this.stage, item.s) + bounds.y, -item.s,
        bounds.w, bounds.h, bounds.d, crate ? DEBRIS : HAZARD, item.type, crate ? 0.65 : 0);
      if (item.type === 'slider') this.sliderBodies.push({ item, body });
      if (crate) {
        body.allowSleep = true;
        body.sleep();
        this.crateBodies.push({ item, body });
      }
    }
  }

  addGate(gate) {
    const x = centerAt(this.stage, gate.s) + gate.offset;
    for (const { x: dx, y, w, h, d } of gateBounds(gate)) {
      const body = this.box(x + dx, gate.height + 0.43 + y, -gate.s, w, h, d, HAZARD, 'gate');
      body.gate = gate;
    }
  }

  setCollider(slide) {
    const [w, standing, d] = SHAPES[this.stage.mode];
    const h = slide ? 0.76 : standing;
    const depth = slide ? SLIDE_DEPTH : d;
    if (this.collider) this.player.removeShape(this.collider);
    this.collider = new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, depth / 2));
    this.player.addShape(this.collider, new CANNON.Vec3(0, h / 2, 0));
    this.player.aabbNeedsUpdate = true;
    this.sliding = slide;
  }

  get s() { return -this.player.position.z; }
  get timeSpent() { return this.elapsed + this.penalty; }
  get remaining() { return Math.max(0, this.stage.time + (this.upgrades.time || 0) * 1.5 + this.timeEarned - this.timeSpent); }

  onGround() {
    const { x, y, z } = this.player.position;
    this.rayFrom.set(x, y + 0.12, z);
    this.rayTo.set(x, y - 0.25, z);
    return this.world.raycastClosest(this.rayFrom, this.rayTo, this.rayOptions, this.ray);
  }

  settleTruckOnTrail() {
    const { player, stage, s } = this;
    const trailHeight = heightAt(stage, s);
    const { x, z } = player.position;
    this.rayFrom.set(x, trailHeight + 0.74, z);
    this.rayTo.set(x, trailHeight - 0.58, z);
    if (!this.world.raycastClosest(this.rayFrom, this.rayTo, this.rayOptions, this.ray)) return false;

    const coverage = truckRampCoverage(this.truckRamp, x - centerAt(stage, s));
    const support = this.ray.hitPointWorld.y + roadHeightAt(stage, s, this.truckRamp, coverage) - trailHeight;
    if (this.truckAirborne && Math.abs(player.position.y - support) > 0.30) return false;

    // Follow the trail when supported and let Cannon handle the descent after a jump.
    this.truckAirborne = false;
    const grade = roadGradeAt(stage, s, this.truckRamp, coverage);
    player.position.y = support + 0.02;
    player.velocity.y = grade * Math.max(0, -player.velocity.z);
    player.quaternion.setFromEuler(Math.atan(grade), 0, 0);
    player.aabbNeedsUpdate = true;
    return true;
  }

  resetAt(s, offset = 0, height = this.stage.mode === 'swim' ? SWIM_DEPTH.start : heightAt(this.stage, s) + 0.06) {
    const { player } = this;
    if (this.sliding) this.setCollider(false);
    player.position.set(centerAt(this.stage, s) + offset, height, -s);
    player.previousPosition.copy(player.position);
    player.interpolatedPosition.copy(player.position);
    player.velocity.setZero();
    player.aabbNeedsUpdate = true;
    this.speed = 0;
    this.sideSpeed = 0;
    this.lastHit = null;
    this.gateHit = false;
    this.lastRamp = null;
    this.truckAirborne = false;
    this.truckRamp = this.stage.mode === 'truck' ? this.stage.ramps.find(ramp => s >= ramp.start && s < ramp.end
      && truckRampCoverage(ramp, offset) > 0) ?? null : null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.grounded = this.stage.mode === 'truck' && this.settleTruckOnTrail();
  }

  recover(type) {
    const { stage } = this;
    if (type === 'miss') {
      const gate = stage.gates[this.gateIndex];
      const swim = stage.mode === 'swim';
      const minHeight = swim ? Math.max(SWIM_DEPTH.deep, gate.height - 2.2) : gate.height - 2.2;
      const maxHeight = Math.min(swim ? SWIM_DEPTH.shallow : 13.4, gate.height + 2.2);
      const height = clamp(this.player.position.y, minHeight, maxHeight);
      this.resetAt(gate.s - 27, gate.offset, height);
      this.speed = swim ? 15 : 19;
    } else if (type === 'landing') {
      this.penalty += 2;
      this.resetAt(stage.length - 39, 0, 2.1);
      this.speed = 15;
    } else {
      this.penalty += 2.4;
      this.resetAt(this.checkpoint);
    }
    this.events.push({ type });
  }

  step(input = {}) {
    if (this.result) return;
    const { stage, player } = this;
    const { position, velocity } = player;
    const previousS = this.s;
    const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const plane = stage.mode === 'plane';
    const swim = stage.mode === 'swim';
    const spatial = plane || swim;
    const run = stage.mode === 'run';
    const truck = stage.mode === 'truck';
    const boat = stage.mode === 'boat';
    const offset = position.x - centerAt(stage, previousS);
    const coverage = truck ? truckRampCoverage(this.truckRamp, offset) : 1;
    const grade = roadGradeAt(stage, previousS, this.truckRamp ?? undefined, coverage);
    const grounded = !swim && (boat || (truck ? this.grounded : (this.grounded ?? this.onGround())
      && velocity.y <= Math.max(1, grade * this.speed + 1.4)));
    let lifting = false;
    this.elapsed += STEP;

    if (run) {
      const covered = this.sliding && this.slideBeams.some(beam => Math.abs(beam.s - previousS) < beam.clearance);
      const slide = (Boolean(input.down) && grounded) || covered;
      if (slide !== this.sliding) this.setCollider(slide);
      this.coyote = grounded ? 0.083 : Math.max(0, this.coyote - STEP);
      this.jumpBuffer = input.jump ? 0.135 : Math.max(0, this.jumpBuffer - STEP);
      if (this.jumpBuffer > 0 && this.coyote > 0 && !this.sliding) {
        velocity.y = 8.9 + Math.max(0, grade * this.speed);
        lifting = true;
        this.jumpBuffer = 0;
        this.coyote = 0;
        this.events.push({ type: 'jump', x: position.x, y: position.y, z: position.z });
      }
    }

    const icy = run && stage.obstacles.some(item => item.type === 'ice' && Math.abs(item.s - previousS) < 4.4);
    this.surface = icy ? 'ice' : surfaceKindAt(stage, previousS);
    if (truck && grounded) {
      if (this.truckRamp) this.surface = 'planks';
      else if (inDeepMud(stage, previousS, offset)) this.surface = 'deepMud';
    }
    const terrain = SURFACES[this.surface];
    const choppy = boat && stage.obstacles.some(item => item.type === 'wake' && Math.abs(item.s - previousS) < 4.9);
    const traction = !plane && grounded ? terrain.grip * (choppy ? 0.67 : 1) : 1;
    this.sprinting = run && !!input.up && !this.sliding;
    const sprintSpeed = 15.6 + (this.upgrades.sprint || 0) * 0.6;
    const pace = stage.world === 2 ? 1.05 : 1;
    const cruise = pace * (run ? (this.sliding ? 10.25 : this.sprinting ? sprintSpeed : 12.25) : truck ? 17.2 : plane ? 24 : boat ? 22.8 : swim ? 17.4 : 19.8);
    const throttled = cruise + (input.up && (truck || stage.mode === 'bike') ? (truck ? 3.0 : 4.6) : 0);
    const speedTarget = !swim && (input.brake || (!run && !plane && input.down))
      ? (run ? 6.8 : truck ? 10.5 : boat ? 13.5 : 11.5) * (this.surface === 'deepMud' ? terrain.pace : 1)
      : throttled * (grounded ? terrain.pace : 1) * (choppy ? 0.88 : 1);
    const vehicleBlocked = (boat || truck) && -velocity.z < this.speed - 0.1;
    const speedResponse = this.surface === 'deepMud' ? 8.5 : run ? 6.8 : 3.3;
    this.speed = mix(this.speed, speedTarget, 1 - Math.exp(-speedResponse * STEP));
    this.sideSpeed = mix(this.sideSpeed, side * (plane ? 9 : truck || swim ? 7 : boat ? 7.9 : 8.6),
      1 - Math.exp(-(spatial ? 9 : truck || boat ? 8 : 12) * traction * STEP));

    if (plane) {
      const vertical = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      const offRunway = previousS > 26 && previousS < stage.landingStart;
      const verticalTarget = previousS < 20 && position.y < 2.2 && !input.down ? 4.6 : vertical * (input.down ? 6.7 : 6.2);
      if (offRunway || position.y > 0.025 || verticalTarget > 0) {
        const constrained = (position.y >= 13.4 && verticalTarget > 0) || (offRunway && position.y < 0.9 && verticalTarget < 0);
        velocity.y = mix(velocity.y, constrained ? 0 : verticalTarget, 1 - Math.exp(-7.5 * STEP)) + 21 * STEP;
      }
    } else if (swim) {
      const vertical = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      velocity.y = mix(velocity.y, vertical * 4.85, 1 - Math.exp(-6.8 * STEP));
    } else if (boat) {
      const swell = Math.sin(this.elapsed * 3.1 + previousS * 0.24) * (choppy ? 0.15 : 0.075);
      const surface = 0.036 + swell;
      player.force.y += player.mass * (21 + (surface - position.y) * 36 - velocity.y * 8.2);
    } else if (!run && !truck) {
      const ramp = stage.ramps.find(item => previousS >= item.end - 0.75 && previousS < item.end + 0.5);
      if (ramp && ramp !== this.lastRamp && position.y > heightAt(stage, previousS) + ramp.height - 0.65 && velocity.y > -1) {
        velocity.y = Math.max(velocity.y, this.speed * 0.40);
        lifting = true;
        this.lastRamp = ramp;
        this.events.push({ type: 'launch' });
      }
    }

    const limit = stage.width * 0.5 - (truck ? SHAPES.truck[0] / 2 : boat ? 1.03 : run ? 0.39 : 0.53);
    const steer = plane ? this.sideSpeed : clamp(this.sideSpeed, (-limit - offset) / STEP, (limit - offset) / STEP);
    // A blocked vehicle has less forward travel to compensate for on a bend.
    const courseSpeed = vehicleBlocked ? Math.max(0, -velocity.z) : this.speed;
    velocity.x = slopeAt(stage, previousS) * courseSpeed + steer;
    velocity.z = -this.speed;
    if (!spatial && !boat && grounded && !lifting) velocity.y = grade * courseSpeed;
    for (const { item, body } of this.animals) {
      const { x } = animalPose(stage, item, this.elapsed);
      body.velocity.x = (x - body.position.x) / STEP;
      body.aabbNeedsUpdate = true;
    }
    for (const { body, item } of this.sliderBodies) {
      body.position.x = centerAt(stage, item.s) + sliderOffset(stage, item.s, this.elapsed);
      body.aabbNeedsUpdate = true;
    }
    this.world.step(STEP);

    const currentS = this.s;
    const currentOffset = position.x - centerAt(stage, currentS);
    if (swim) {
      const depth = clamp(position.y, SWIM_DEPTH.deep, SWIM_DEPTH.shallow);
      if (position.y !== depth) {
        position.y = depth;
        velocity.y = 0;
        player.aabbNeedsUpdate = true;
      }
      this.grounded = false;
    } else if (truck) {
      // Check the deck along its whole length so turning onto it can restore support.
      const ramp = stage.ramps.find(item => currentS >= item.start && previousS < item.end);
      const currentCoverage = truckRampCoverage(ramp, currentOffset);
      const previousRamp = this.truckRamp;
      this.truckRamp = ramp && currentCoverage > 0 && currentS < ramp.end ? ramp : null;
      if (ramp && previousRamp === ramp && currentS >= ramp.end && currentCoverage > 0 && grounded) {
        const forward = Math.max(0, -velocity.z);
        position.y = roadHeightAt(stage, ramp.end, ramp, currentCoverage) + 0.028;
        velocity.y = clamp(forward * (0.35 + Math.max(0, grade) * 0.52), 4.2, 8) * mix(0.3, 1, currentCoverage);
        player.aabbNeedsUpdate = true;
        this.truckAirborne = true;
        this.events.push({ type: 'launch' });
      } else if (previousRamp && !this.truckRamp) {
        this.truckAirborne = true;
      }
      this.grounded = this.settleTruckOnTrail();
    } else {
      this.grounded = boat || (velocity.y <= Math.max(1, roadGradeAt(stage, currentS) * this.speed + 1.4) && this.onGround());
    }
    if (spatial) {
      const gate = stage.gates[this.gateIndex];
      if (this.gateHit) {
        this.recover('miss');
      } else if (gate && previousS < gate.s && currentS >= gate.s) {
        const [width, height] = SHAPES[stage.mode];
        if (Math.abs(currentOffset - gate.offset) < (gate.width - width) / 2
          && Math.abs(position.y - gate.height + (swim ? 0 : 0.04)) < (gate.opening - height) / 2) {
          this.gateIndex++;
          this.events.push({ type: 'gate' });
        } else {
          this.recover('miss');
        }
      } else if (gate && currentS > gate.s + 1.8) {
        this.recover('miss');
      } else if (plane && (Math.abs(currentOffset) > 14 || position.y < -2) && gate) {
        this.recover('miss');
      } else if (plane && !gate && (position.y < -2 || Math.abs(currentOffset) > 14
        || (currentS >= stage.length && (!this.grounded || Math.abs(currentOffset) > 3.55)))) {
        this.recover('landing');
      }
    } else if (position.y < (truck ? heightAt(stage, currentS) - 2.5 : -3.2)) {
      this.recover('fall');
    } else if (this.grounded && currentS > this.checkpoint + 4) {
      const unsafe = stage.obstacles.some(item => currentS > item.s - (item.type === 'ramp' ? (truck ? 13 : 9) : 5)
        && currentS < item.s + ((item.type === 'gap' || item.type === 'ramp') ? item.value + 3 : 3));
      if (!unsafe) this.checkpoint = Math.max(0, currentS - 0.65);
    }

    if (this.lastHit && (Math.abs(this.lastHit.position.z - position.z) > 3.3
      || this.elapsed - this.hitTime > 2.8)) this.lastHit = null;
    const studReach = 1 + (this.upgrades.studMagnet || 0) * 0.3;
    for (const stud of this.studList) {
      if (stud.collected || Math.abs(stud.s - this.s) > 1.12 * studReach) continue;
      if (Math.abs(stud.offset - currentOffset) < (truck || boat ? 1.35 : 0.9) * studReach && Math.abs(stud.y - position.y - 0.42) < 1.18 * studReach) {
        stud.collected = true;
        this.studs++;
        this.events.push({ type: 'stud' });
      }
    }

    if (this.remaining <= 0) {
      this.result = 'timeout';
      return;
    }
    this.updateClocks(position);
    if (this.s >= stage.length) this.result = 'complete';
  }
}

export const FIXED_STEP = STEP;
