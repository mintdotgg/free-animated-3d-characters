# Free animated 3D characters (GLB) with a third-person controller for three.js

[![A samurai walks, a girl dances, a robot runs, an android dances the Charleston and a soldier does jumping jacks](characters.webp)](https://mintdotgg.github.io/free-animated-3d-characters/)

Five characters with a skeleton and 20 motions each: walk, run, jump, punch, kick, wave, dance. One small file makes them walk around in three.js, without a build step. Characters, motions and code are CC0, so you can use them in anything, also in what you sell, without credit.

**[Play it in your browser](https://mintdotgg.github.io/free-animated-3d-characters/)** with a keyboard, a gamepad or a phone.

## The characters

| Character | File | Triangles | Height | Size |
| --- | --- | ---: | ---: | ---: |
| [Humanoid robot](https://mint.gg/free-3d-models/humanoid-robot?ref=github-animated-characters) | [humanoid-robot.glb](characters/humanoid-robot.glb) | 19,100 | 1.85 m | 2.5 MB |
| [Samurai](https://mint.gg/free-3d-models/samurai-warrior-character?ref=github-animated-characters) | [samurai-warrior-character.glb](characters/samurai-warrior-character.glb) | 19,434 | 1.78 m | 3.4 MB |
| [White android](https://mint.gg/free-3d-models/glossy-white-android-robot?ref=github-animated-characters) | [glossy-white-android-robot.glb](characters/glossy-white-android-robot.glb) | 19,662 | 1.75 m | 2.5 MB |
| [Gamer girl](https://mint.gg/free-3d-models/anime-gamer-girl?ref=github-animated-characters) | [anime-gamer-girl.glb](characters/anime-gamer-girl.glb) | 18,872 | 1.62 m | 2.1 MB |
| [Low-poly soldier](https://mint.gg/free-3d-models/low-poly-soldier?ref=github-animated-characters) | [low-poly-soldier.glb](characters/low-poly-soldier.glb) | 19,280 | 1.80 m | 1.8 MB |

Every file is one mesh with one material (color, normal, roughness and metal) and a skeleton of 17 bones: `Hips`, `Spine`, `Chest`, `Neck`, `Head`, and for each side `UpperArm`, `LowerArm`, `Hand`, `UpperLeg`, `LowerLeg` and `Foot`, with `Left` or `Right` in front. One unit is one meter, the feet stand at zero, and the character looks along +Z.

## The motions

| Name | Seconds | | Name | Seconds | |
| --- | ---: | --- | --- | ---: | --- |
| `idle-a` | 3.08 | repeats | `dance-charleston` | 2.25 | repeats |
| `walk` | 1.63 | repeats | `dance-reach-hip` | 2.50 | repeats |
| `jog` | 1.17 | repeats | `dance-arm-pump` | 1.96 | repeats |
| `jump-2` | 1.67 | once | `dance-body-roll` | 6.42 | repeats |
| `punch-cross` | 1.21 | once | `dance-simple` | 1.21 | repeats |
| `kick-roundhouse` | 1.33 | once | `moonwalk` | 0.96 | repeats |
| `greeting` | 4.92 | once | `dab` | 1.92 | repeats |
| `cheer-two-arms` | 1.57 | repeats | `guitar-playing` | 3.96 | repeats |
| `zombie-walk` | 1.33 | repeats | `drumming` | 4.00 | repeats |
| `backflip` | 2.50 | once | `jumping-jacks` | 1.25 | repeats |

All motions play on the spot. Your game moves the character, and the controller below does it for you.

## Put one in your three.js scene

Copy [`controller.js`](controller.js) and one GLB.

```js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Character } from "./controller.js";

const gltf = await new GLTFLoader().loadAsync("characters/humanoid-robot.glb");
const hero = new Character(gltf);
scene.add(hero.object);

// In your loop. x and z are the direction on the ground, from 0 to 1.
hero.update(seconds, { x: 0, z: 1, run: false });

// Whenever something happens:
hero.jump();
hero.play("punch-cross");
hero.play("dance-charleston", { loop: true }); // until the character is told to walk
```

It stands, walks, runs, turns the short way round, jumps on the run and blends between all of it. It has no keys, no camera and no physics of its own: [`main.js`](main.js) shows how to connect a keyboard, a gamepad, touch, a camera and simple obstacles. If you have a physics engine, set `hero.object.position` from your capsule after each step.

To run the demo on your computer, serve this folder with any static server, for example `npx serve`.

### Why the feet do not slide

A walk that plays on the spot looks wrong as soon as the ground moves at another speed than the feet. So we measured how fast the planted foot goes back in each motion:

- `walk`: 0.83 × the height of the hips, per second
- `jog`: 5.0 × the height of the hips, per second

The robot has its hips at 1.09 m. Its `jog` at normal speed therefore covers 5.4 m per second, the gamer girl's 4.1 m. The controller reads the height of the hips from the skeleton, and while a character speeds up or slows down it changes the pace of the motion with it.

## In other programs

- **Blender:** File > Import > glTF 2.0. Every motion is an action.
- **Godot 4:** copy the GLB into your project. Its scene has an `AnimationPlayer` with all 20 motions.
- **Unity:** install the package [glTFast](https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@latest), then copy the GLB into your project.

The files pass the [Khronos glTF validator](https://github.khronos.org/glTF-Validator/) without errors. We tried this demo with three.js r180.

## Mixamo motions

Mixamo names its bones differently (`mixamorigHips`, `mixamorigLeftArm`), so its motions do not play on these files as they are. In three.js, `retargetClip` from `three/addons/utils/SkeletonUtils.js` carries a clip over from one skeleton to another; in Blender, retargeting add-ons do the same.

## What they do not do

Hands move as one piece, because fingers and faces have no bones. Hair and clothes follow the body and do not swing.

## More characters

- [More than 1,600 people, robots and creatures](https://mint.gg/free-3d-models/category/characters?ref=github-animated-characters) in Mint's free CC0 library, standing still, as GLB, FBX, OBJ, STL and USDZ. A catalog of all models is in [mintdotgg/free-3d-models](https://github.com/mintdotgg/free-3d-models).
- Need one that does not exist yet? [Mint's 3D modeler](https://mint.gg/online-3d-modeler?ref=github-animated-characters) builds it from a sentence or a picture, in the browser or [from your coding agent](https://mint.gg/3d-mcp-server?ref=github-animated-characters). That costs Credits.

## Where it comes from

The characters are from [Mint's library](https://mint.gg/free-3d-models?ref=github-animated-characters) and were made with AI. The motions are from [Mesh2Motion](https://mesh2motion.org/), an open collection of CC0 motions. We fitted the skeleton to each body and transferred the motions to it.

[CC0 1.0](LICENSE). Found a fault, or a motion that looks wrong? [Open an issue](https://github.com/mintdotgg/free-animated-3d-characters/issues).
