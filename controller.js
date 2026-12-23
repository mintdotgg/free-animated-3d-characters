import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Vector3 } from "three";

/**
 * A third-person character for three.js: walks, runs, turns, jumps and plays single moves, with soft changes between them.
 *
 * It knows nothing about keys or cameras. Every frame you tell it where the player wants to go:
 *
 *   const hero = new Character(gltf);
 *   scene.add(hero.object);
 *   hero.update(seconds, { x, z, run });   // x and z are a direction on the ground, 0 to 1 long
 *   hero.play("punch-cross");              // once, then back to standing or walking
 *
 * It works with every file in ./characters and with every other character that has the same 17 bones and motion names.
 */

/** The motions the controller asks for. Change them for a file with other names. */
export const MOTIONS = { idle: "idle-a", walk: "walk", run: "jog", jump: "jump-2" };

// How far the ground passes under the feet in one second of each motion, for one meter of leg. Measured from the planted foot.
// A longer leg takes longer steps, so the speed on the ground is this number times the height of the hips.
const STRIDE = { walk: 0.83, run: 5.0 };
/** How fast each motion plays. A walk at its own pace is a stroll. */
const PACE = { walk: 1.7, run: 0.95 };

const turnTo = new Vector3();

export class Character {
  constructor(gltf, motions = {}) {
    this.object = gltf.scene;
    this.motions = { ...MOTIONS, ...motions };
    this.mixer = new AnimationMixer(this.object);
    this.actions = new Map(gltf.animations.map(clip => [clip.name, this.mixer.clipAction(clip)]));
    const hips = this.object.getObjectByName("Hips");
    this.object.updateMatrixWorld(true);
    this.leg = hips ? hips.getWorldPosition(new Vector3()).y : 0.9;
    /** Meters per second on the ground. */
    this.speeds = { walk: STRIDE.walk * PACE.walk * this.leg, run: STRIDE.run * PACE.run * this.leg };
    this.speed = 0;
    this.current = null;
    /** The name of the single move that plays now, or null. */
    this.move = null;
    this.mixer.addEventListener("finished", ({ action }) => { if (action === this.current) this.move = null; });
    this.object.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      // The box around a mesh does not move with its bones, so three.js would hide a character that has walked out of it.
      node.frustumCulled = false;
    });
    this.#fade(this.motions.idle);
  }

  /** The names of all motions in the file. */
  get names() { return [...this.actions.keys()]; }

  /** Plays one motion once. `loop: true` repeats it until the character is told to go somewhere. */
  play(name, { loop = false } = {}) {
    if (!this.actions.has(name)) return false;
    this.move = name;
    this.looping = loop;
    this.#fade(name, { once: !loop, restart: true });
    return true;
  }

  jump() { return this.move === this.motions.jump ? false : this.play(this.motions.jump); }

  update(seconds, { x = 0, z = 0, run = false } = {}) {
    const wanted = Math.min(1, Math.hypot(x, z));
    // Walking off ends a dance. A jump keeps its way through the air, a punch stands still.
    if (this.move && this.looping && wanted > 0.1) this.move = null;
    const jumping = this.move === this.motions.jump, held = this.move && !jumping;
    const top = run ? this.speeds.run : this.speeds.walk;
    this.speed = MathUtils.damp(this.speed, held ? 0 : wanted * top, 9, seconds);

    if (wanted > 0.05 && !held) {
      // The shortest way round to the new direction. The characters look along +Z.
      const goal = Math.atan2(x, z), left = MathUtils.euclideanModulo(goal - this.object.rotation.y + Math.PI, 2 * Math.PI) - Math.PI;
      this.object.rotation.y += left * (1 - Math.exp(-11 * seconds));
    }
    if (this.speed > 0.01) this.object.position.addScaledVector(turnTo.set(Math.sin(this.object.rotation.y), 0, Math.cos(this.object.rotation.y)), this.speed * seconds);

    if (!this.move) {
      const running = this.speed > (this.speeds.walk + this.speeds.run) / 2 || (run && wanted > 0.1), gait = running ? "run" : "walk";
      if (this.speed < 0.15) this.#fade(this.motions.idle);
      else {
        this.#fade(this.motions[gait]);
        // The feet keep to the ground while the character speeds up and slows down.
        this.current.timeScale = MathUtils.clamp(this.speed / (STRIDE[gait] * this.leg), 0.5, 2.2);
      }
    }
    this.mixer.update(seconds);
  }

  #fade(name, { once = false, restart = false } = {}) {
    const next = this.actions.get(name);
    if (!next || (next === this.current && !restart)) return;
    const from = this.current;
    next.reset().setLoop(once ? LoopOnce : LoopRepeat, Infinity);
    next.clampWhenFinished = once;
    next.timeScale = 1;
    next.play();
    if (from && from !== next) next.crossFadeFrom(from, 0.22, false);
    this.current = next;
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
