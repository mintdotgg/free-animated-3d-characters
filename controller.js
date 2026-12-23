import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Vector3 } from "three";

/**
 * A third-person character for three.js: walks, runs, turns, jumps and plays single moves, with soft changes between them.
 *
 * It knows nothing about keys or cameras. In every frame you tell it where the player wants to go:
 *
 *   const hero = new Character(gltf);
 *   scene.add(hero.object);
 *   hero.update(seconds, { x, z, run });   // x and z are a direction on the ground, each from -1 to 1
 *   hero.play("punch-cross");              // once, then back to standing or walking
 *
 * It works with every file in ./characters and with every other character that has the same bones and motion names. For
 * other names, and for feet that take other steps, pass your own values:
 *
 *   new Character(gltf, { motions: { run: "sprint" }, stride: { run: 6.2 }, hips: "Pelvis" });
 */

/** The motions the controller asks for. */
export const MOTIONS = { idle: "idle-a", walk: "walk", run: "jog", jump: "jump-2" };

/**
 * How far the ground passes under the feet in one second of each motion, for one meter of leg. Measured from the planted
 * foot; an average over five characters, within 4%. A longer leg takes longer steps, so the speed on the ground is this
 * number times the height of the hips.
 */
export const STRIDE = { walk: 0.81, run: 4.7 };

/** How fast each motion plays. A walk at its own pace is a stroll. */
const PACE = { walk: 1.7, run: 1 };
/** Seconds until the feet are back on the ground in jump-2. */
const LANDING = 0.95;
/** Seconds one motion takes to give way to the next. */
const FADE = 0.22;

const ahead = new Vector3();

export class Character {
  constructor(gltf, { motions = {}, stride = {}, landing = LANDING, hips = "Hips" } = {}) {
    this.object = gltf.scene;
    this.motions = { ...MOTIONS, ...motions };
    this.stride = { ...STRIDE, ...stride };
    this.landing = landing;
    this.mixer = new AnimationMixer(this.object);
    this.actions = new Map(gltf.animations.map(clip => [clip.name, this.mixer.clipAction(clip)]));
    const missing = Object.values(this.motions).filter(name => !this.actions.has(name));
    if (missing.length) throw new Error(`This file has no motion called ${missing.join(", ")}. It has ${this.names.join(", ") || "none"}.`);
    /** The bone the body hangs on. A camera can follow it. */
    this.hips = this.object.getObjectByName(hips);
    if (!this.hips) throw new Error(`This file has no bone called ${hips}.`);
    this.object.updateMatrixWorld(true);
    this.leg = this.hips.getWorldPosition(new Vector3()).y - this.object.position.y;
    /** Meters per second on the ground. */
    this.speeds = { walk: this.stride.walk * PACE.walk * this.leg, run: this.stride.run * PACE.run * this.leg };
    this.speed = 0;
    /** The name of the single move that plays now, or null. */
    this.move = null;
    /** Every motion that can be seen at the moment, with its share. The shares add up to 1. */
    this.playing = new Map();
    this.mixer.addEventListener("finished", ({ action }) => { if (action === this.current) this.move = null; });
    this.object.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      // three.js measures a mesh with bones once, in its first pose. A high jump or a fall can leave that bounding sphere,
      // and the character would vanish at the edge of the screen.
      node.frustumCulled = false;
    });
    this.#start(this.motions.idle);
    this.mixer.update(0);
  }

  /** The names of all motions in the file. */
  get names() { return [...this.actions.keys()]; }

  /** Plays one motion once. `loop: true` repeats it until the character is told to go somewhere. False when it cannot start now. */
  play(name, { loop = false } = {}) {
    const action = this.actions.get(name);
    // A move that can still be seen would jump back to its beginning, and nobody starts to dance while walking.
    if (!action || this.playing.has(action) || (loop && this.going)) return false;
    this.move = name;
    this.looping = loop;
    this.#start(name, !loop);
    return true;
  }

  jump() { return this.play(this.motions.jump); }

  update(seconds, { x = 0, z = 0, run = false } = {}) {
    const wanted = Math.min(1, Math.hypot(x, z));
    this.going = wanted > 0.1;
    // Walking off ends a dance, and landing ends a jump.
    if (this.move && this.looping && this.going) this.move = null;
    if (this.move === this.motions.jump && this.current.time > this.landing) this.move = null;

    // In the air nothing changes the way, and a punch or a wave stands still.
    if (this.move !== this.motions.jump) {
      const goal = this.move ? 0 : wanted * (run ? this.speeds.run : this.speeds.walk);
      this.speed = MathUtils.damp(this.speed, goal, 9, seconds);
      if (this.going && !this.move) {
        // The short way round to the new direction. The characters look along +Z.
        const left = MathUtils.euclideanModulo(Math.atan2(x, z) - this.object.rotation.y + Math.PI, 2 * Math.PI) - Math.PI;
        this.object.rotation.y += left * (1 - Math.exp(-11 * seconds));
      }
    }
    if (this.speed > 0.01) this.object.position.addScaledVector(ahead.set(Math.sin(this.object.rotation.y), 0, Math.cos(this.object.rotation.y)), this.speed * seconds);

    if (!this.move) {
      const gait = (run && this.going) || this.speed > (this.speeds.walk + this.speeds.run) / 2 ? "run" : "walk";
      if (this.speed < 0.15) this.#start(this.motions.idle);
      else {
        this.#start(this.motions[gait]);
        // The feet keep to the ground while the character speeds up and slows down.
        this.current.timeScale = MathUtils.clamp(this.speed / (this.stride[gait] * this.leg), 0.5, 2.2);
      }
    }
    this.#blend(seconds);
    this.mixer.update(seconds);
  }

  /** Makes a motion the current one. One that is still going out comes back from where it is. */
  #start(name, once = false) {
    const action = this.actions.get(name);
    if (action === this.current) return;
    this.current = action;
    if (this.playing.has(action)) return;
    action.reset().setLoop(once ? LoopOnce : LoopRepeat, Infinity);
    // Holds the last pose until the next motion has taken over.
    action.clampWhenFinished = once;
    action.timeScale = 1;
    action.play();
    this.playing.set(action, this.playing.size ? 0 : 1);
  }

  /** The current motion takes its share step by step, and the others keep theirs in proportion. */
  #blend(seconds) {
    const own = Math.min(1, this.playing.get(this.current) + seconds / FADE);
    let others = 0;
    for (const [action, share] of this.playing) if (action !== this.current) others += share;
    for (const [action, share] of this.playing) {
      const next = action === this.current ? own : share * (1 - own) / others;
      if (next > 0) {
        action.setEffectiveWeight(next);
        this.playing.set(action, next);
      } else {
        action.stop();
        this.playing.delete(action);
      }
    }
  }

  /** Takes the character out of memory. Call it before you load another one. */
  dispose() {
    this.mixer.stopAllAction();
    this.object.removeFromParent();
    this.object.traverse(node => {
      if (!node.isMesh) return;
      node.geometry.dispose();
      for (const material of [node.material].flat()) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
      node.skeleton?.dispose();
    });
  }
}
