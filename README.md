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

Every file is one mesh with one material (color, normal, roughness and metal) and a skeleton of 17 bones: `Hips`, `Spine`, `Chest`, `Neck`, `Head`, and for each side `UpperArm`, `LowerArm`, `Hand`, `UpperLeg`, `LowerLeg` and `Foot`, with `Left` or `Right` in front. One unit is one meter, the soles stand at zero, and the character looks along +Z.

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

No motion travels: each comes back to where it began, and your game moves the character. The controller below does that for you. In the Charleston and the kick the body steps up to a meter to the front or the side on the way.

## Put one in your three.js scene

Copy [`controller.js`](controller.js) and one GLB.

```js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Character } from "./controller.js";

const gltf = await new GLTFLoader().loadAsync("characters/humanoid-robot.glb");
const hero = new Character(gltf);
scene.add(hero.object);

// In your loop. x and z are a direction in the world, each from -1 to 1. Length 1 is full speed.
hero.update(seconds, { x: 0, z: 1, run: false });

// Whenever something happens:
hero.jump();
hero.play("punch-cross");
hero.play("dance-charleston", { loop: true }); // until the character is told to walk
```

It stands, walks, runs, turns the short way round, jumps on the run and blends between all of it. It has no keys, no camera and no physics of its own: [`main.js`](main.js) shows how to connect a keyboard, a gamepad, touch, a camera and simple obstacles. With a physics engine, hand the change of `hero.object.position` in each frame to your capsule, and put the character where the capsule ends up. The controller never changes the height.

For a file with other names or other steps, pass them along: `new Character(gltf, { motions: { run: "sprint" }, stride: { run: 6.2 }, hips: "Pelvis" })`. If a motion or the bone is missing, it says which ones the file has.

The shortest complete page is [`one-file.html`](one-file.html), about 50 lines: save it, open it in a browser, and walk with W, A, S and D.

To run the demo on your computer, serve this folder with any static server, for example `npx serve`.

### Why the feet do not slide

A walk that plays on the spot looks wrong as soon as the ground moves at another speed than the feet. So we measured how fast the planted foot goes back in each motion:

- `walk`: 0.81 × the height of the hips, per second
- `jog`: 4.7 × the height of the hips, per second

Both are averages over the five characters, within 4%. The robot has its hips at 1.09 m, so its `jog` covers about 5.1 m per second. The gamer girl's hips are at 0.80 m, and hers covers 3.8 m. The controller reads the height of the hips from the skeleton, and while a character speeds up or slows down it changes the pace of the motion with it.

## In other programs

- **Blender:** File > Import > glTF 2.0. Every motion is an action.
- **Godot 4:** copy the GLB into your project. Its scene has an `AnimationPlayer` with all 20 motions.
- **Unity:** install the package [glTFast](https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@latest), then copy the GLB into your project.

A GLB cannot say which motions repeat. In Godot, set the loop mode of those marked "repeats" above to Linear. In Unity, glTFast lets every clip repeat, so switch that off for the jump, the punch and the others marked "once".

The files pass the [Khronos glTF validator](https://github.khronos.org/glTF-Validator/) without errors. We tried them with three.js r180. We have not opened them in Unity ourselves.

## Mixamo motions

They do not play on these files as they are. Mixamo names its bones differently (`mixamorig:Hips`, `mixamorig:LeftArm`), and it rests with the arms stretched out, while these characters rest with their arms down. In three.js, `retargetClip` from `three/addons/utils/SkeletonUtils.js` can carry a clip over, but only with a table of bone names, the name of the hips and a rotation per bone (`localOffsets`). Then rename its tracks from `.bones[Hips].quaternion` to `Hips.quaternion`. In Blender, retargeting add-ons do this for you.

## What they do not do

Hands move as one piece, because fingers and faces have no bones. So do feet: the toes do not bend. Hair and clothes follow the body and do not swing.

## More characters

- [317 people, robots and creatures with a skeleton and 171 motions each](https://mint.gg/animated-3d-characters?ref=github-animated-characters), as GLB and FBX, also CC0. You can watch every one move on the page. These are paid: $5 for one, $19 for all.
- [About 1,600 people, robots and creatures](https://mint.gg/free-3d-models/category/characters?ref=github-animated-characters) in Mint's free CC0 library, without a skeleton, as GLB and most of them also as FBX, OBJ, STL and USDZ. A catalog of all models is in [mintdotgg/free-3d-models](https://github.com/mintdotgg/free-3d-models).
- Need one that does not exist yet? [Mint's 3D modeler](https://mint.gg/online-3d-modeler?ref=github-animated-characters) builds it from a sentence or a picture, in the browser or [from your coding agent](https://mint.gg/3d-mcp-server?ref=github-animated-characters). That is paid.
- **Quick MCP setup & commercial options** (in Claude choose **Continue**, then **Connect** if shown): [Add Mint to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp) · [Add Mint to Cursor](https://cursor.com/link/mcp/install?name=mint&config=eyJ1cmwiOiJodHRwczovL21jcC5taW50LmdnL21jcCJ9) · [Add Free Library to Cursor](https://cursor.com/link/mcp/install?name=mint-library&config=eyJ1cmwiOiJodHRwczovL21jcC5taW50LmdnL21jcC9saWJyYXJ5In0%3D) · [Credit Packs from $5](https://mint.gg/packs?ref=github-animated-characters) (5,000 non-expiring Credits, no subscription) · [Plans ($20/mo or less, save 25% yearly)](https://mint.gg/pricing?ref=github-animated-characters) · [Ready-made 3D Bundles ($19–$49)](https://mint.gg/bundles?ref=github-animated-characters) · [Custom 3D Modeling from $79](https://mint.gg/3d-modeling-service?ref=github-animated-characters).

## Find free CC0 props and environments from your assistant

These five files give you animated characters; to populate a Three.js scene with static CC0 props and scenery (trees, barrels, furniture, street props — static meshes, no skeleton), [connect Mint’s free library](https://mcp.mint.gg/?utm_source=github.com&utm_medium=readme&utm_campaign=animated_characters#free-library) with no Mint account or Credits.

> Find three free CC0 barrels in Mint's free library. Show a preview and the GLB link for the one with the fewest triangles. Use existing models only.

For direct MCP setup, use Streamable HTTP (`POST`) at `https://mcp.mint.gg/mcp/library` (covers a subset of the web catalog). Call `search_free_3d_models` with `{"query":"barrel","limit":3}` and pass a returned `slug` to `show_free_3d_model` (`related` results are alternatives). You can also [add Mint Free 3D Models to Claude in 1 click](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint+Free+3D+Models&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp%2Flibrary) (no account). On `https://mcp.mint.gg/mcp`, `search_free_3d_models`, `show_free_3d_model`, and `make_simple_3d_model` (parametric GLB/STL parts) cost 0 Credits; custom AI generation requires a Mint account and paid Credits.

## Where it comes from

The characters are from [Mint's library](https://mint.gg/free-3d-models?ref=github-animated-characters) and were made with AI. The motions are from [Mesh2Motion](https://mesh2motion.org/), an open collection of CC0 motions. We fitted the skeleton to each body and transferred the motions to it.

[CC0 1.0](LICENSE). If this saves you time, a star helps others to find it. Found a fault, or a motion that looks wrong? [Open an issue](https://github.com/mintdotgg/free-animated-3d-characters/issues).
