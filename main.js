import {
  ACESFilmicToneMapping, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Fog, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, Timer, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Character } from "./controller.js";

const CAST = [
  { file: "humanoid-robot", name: "Robot" },
  { file: "samurai-warrior-character", name: "Samurai" },
  { file: "glossy-white-android-robot", name: "Android" },
  { file: "anime-gamer-girl", name: "Gamer girl" },
  { file: "low-poly-soldier", name: "Soldier" },
];
/** What the keys and the buttons do. A dance goes on until you walk. */
const MOVES = { punch: "punch-cross", kick: "kick-roundhouse", wave: "greeting", backflip: "backflip" };
const DANCES = ["dance-charleston", "dance-reach-hip", "moonwalk", "dance-arm-pump", "dance-body-roll"];

const $ = id => document.getElementById(id), canvas = $("view"), said = $("said");
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
renderer.toneMapping = ACESFilmicToneMapping;

const scene = new Scene();
scene.background = new Color("#cfdce8");
scene.fog = new Fog("#cfdce8", 16, 46);
// Shiny parts mirror their surroundings. Without any, metal would be black.
const room = new PMREMGenerator(renderer);
scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new HemisphereLight("#ffffff", "#8d9a86", 0.55));
const sun = new DirectionalLight("#fff3df", 3), SUN = new Vector3(4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

// Tiles of one meter: on a ground without any pattern nobody can see how fast they run.
const tiles = document.createElement("canvas"), pen = tiles.getContext("2d");
tiles.width = tiles.height = 128;
for (let i = 0; i < 4; i++) {
  pen.fillStyle = (i + (i >> 1)) % 2 ? "#9fb09a" : "#94a68f";
  pen.fillRect((i % 2) * 64, (i >> 1) * 64, 64, 64);
}
const pattern = new CanvasTexture(tiles);
pattern.colorSpace = SRGBColorSpace;
pattern.wrapS = pattern.wrapT = RepeatWrapping;
pattern.repeat.set(60, 60);
pattern.anisotropy = renderer.capabilities.getMaxAnisotropy();
const ground = new Mesh(new CircleGeometry(60, 64).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: pattern, roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);

// A ring of columns to run around. The character is pushed out of each one like a circle out of a circle.
const COLUMNS = Array.from({ length: 10 }, (_, i) => ({ x: 9 * Math.sin(i * Math.PI / 5), z: 9 * Math.cos(i * Math.PI / 5), r: 0.45 }));
for (const { x, z, r } of COLUMNS) {
  const column = new Mesh(new CylinderGeometry(r, r, 3.2, 32), new MeshStandardMaterial({ color: "#e2d5bf", roughness: 0.8 }));
  column.position.set(x, 1.6, z);
  column.castShadow = column.receiveShadow = true;
  scene.add(column);
}
const BODY = 0.35, EDGE = 26;
function keepOut(position) {
  for (const { x, z, r } of COLUMNS) {
    const dx = position.x - x, dz = position.z - z, away = Math.hypot(dx, dz), least = r + BODY;
    if (away > 0 && away < least) { position.x = x + dx / away * least; position.z = z + dz / away * least; }
  }
  const out = Math.hypot(position.x, position.z);
  if (out > EDGE) { position.x *= EDGE / out; position.z *= EDGE / out; }
}

// The camera goes round the character on a ball: `yaw` around it, `pitch` above it.
const camera = new PerspectiveCamera(42, 1, 0.1, 120), look = new Vector3(0, 1.1, 0), aim = new Vector3();
// It starts in front, so that the first thing you see is a face. W walks away from it.
let yaw = 0.45, pitch = 0.16, away = 4.4, hero, dance = 0;

const loader = new GLTFLoader(), buttons = CAST.map((entry, i) => {
  // The keys belong to the character again after a press, and the keyboard's place is not lost.
  const button = Object.assign(document.createElement("button"), { textContent: entry.name, onclick: () => { canvas.focus(); void show(i); } });
  $("cast").append(button);
  return button;
});
let asked = 0;
async function show(i, source = `characters/${CAST[i]?.file}.glb`) {
  const mine = ++asked;
  said.textContent = "Loading";
  try {
    const gltf = await loader.loadAsync(source);
    // Somebody pressed another one meanwhile.
    if (mine !== asked) return;
    const next = new Character(gltf);
    if (hero) { next.object.position.copy(hero.object.position); next.object.rotation.y = hero.object.rotation.y; hero.dispose(); }
    hero = next;
    scene.add(hero.object);
    buttons.forEach((button, at) => button.setAttribute("aria-pressed", String(at === i)));
    said.textContent = "";
    $("who").textContent = `${CAST[i]?.name ?? "Your character"} is ready`;
  } catch (error) {
    console.error(error);
    if (mine === asked) said.textContent = `This file did not load. ${error.message}`;
  }
}

const doing = {
  jump: () => hero?.jump(),
  dance: () => hero?.play(DANCES[dance++ % DANCES.length], { loop: true }),
  ...Object.fromEntries(Object.entries(MOVES).map(([key, motion]) => [key, () => hero?.play(motion)])),
};
const KEYS = { Space: "jump", KeyF: "punch", KeyG: "kick", KeyE: "wave", KeyB: "backflip", KeyC: "dance" }, down = new Set();
addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // A focused button takes the space bar for itself.
  if (event.target instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter")) return;
  if (event.code in KEYS || /^(Key[WASD]|Arrow|Shift)/.test(event.code)) event.preventDefault();
  if (!event.repeat && KEYS[event.code]) doing[KEYS[event.code]]();
  down.add(event.code);
});
addEventListener("keyup", event => down.delete(event.code));
// A key let go of in another window would otherwise stay down.
addEventListener("blur", () => down.clear());
document.querySelectorAll("[data-do]").forEach(button => button.addEventListener("click", () => { doing[button.dataset.do](); canvas.focus(); }));

// One finger or the mouse turns the camera. A second finger is left alone, or the view would jump between the two.
let drag = null;
canvas.addEventListener("pointerdown", event => { if (!drag) { canvas.setPointerCapture(event.pointerId); drag = { id: event.pointerId, x: event.clientX, y: event.clientY }; } });
canvas.addEventListener("pointermove", event => {
  if (event.pointerId !== drag?.id) return;
  yaw -= (event.clientX - drag.x) * 0.006;
  pitch = MathUtils.clamp(pitch + (event.clientY - drag.y) * 0.005, -0.05, 1.3);
  Object.assign(drag, { x: event.clientX, y: event.clientY });
});
for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, event => { if (event.pointerId === drag?.id) drag = null; });
canvas.addEventListener("wheel", event => { event.preventDefault(); away = MathUtils.clamp(away * Math.exp(event.deltaY * 0.001), 2, 12); }, { passive: false });

const stick = $("stick"), knob = stick.firstElementChild, push = { x: 0, y: 0 };
function moveStick(event) {
  const box = stick.getBoundingClientRect(), x = (event.clientX - box.left - box.width / 2) / 45, y = (event.clientY - box.top - box.height / 2) / 45, far = Math.max(1, Math.hypot(x, y));
  Object.assign(push, { x: x / far, y: y / far });
  knob.style.transform = `translate(${push.x * 45}px, ${push.y * 45}px)`;
}
stick.addEventListener("pointerdown", event => { stick.setPointerCapture(event.pointerId); moveStick(event); });
stick.addEventListener("pointermove", event => { if (stick.hasPointerCapture(event.pointerId)) moveStick(event); });
for (const end of ["pointerup", "pointercancel"]) stick.addEventListener(end, () => { Object.assign(push, { x: 0, y: 0 }); knob.style.transform = ""; });

const PAD = ["jump", "backflip", "punch", "kick"], held = [];
/** Where the player wants to go, seen from the camera: x to the right, y towards the viewer. `seconds` since the last frame. */
function wish(seconds) {
  const on = (...codes) => codes.some(code => down.has(code)) ? 1 : 0;
  let x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft") + push.x, y = on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp") + push.y;
  // The stick pushed all the way runs, like Shift.
  let run = on("ShiftLeft", "ShiftRight") > 0 || Math.hypot(push.x, push.y) > 0.9;
  const pad = navigator.getGamepads?.().find(item => item?.mapping === "standard");
  if (pad) {
    const [px, py, cx, cy] = pad.axes, live = value => Math.abs(value) > 0.15 ? value : 0;
    x += live(px); y += live(py);
    yaw -= live(cx) * 2.4 * seconds;
    pitch = MathUtils.clamp(pitch + live(cy) * 1.8 * seconds, -0.05, 1.3);
    run ||= pad.buttons[7]?.pressed || pad.buttons[10]?.pressed || Math.hypot(live(px), live(py)) > 0.95;
    PAD.forEach((name, i) => { if (pad.buttons[i]?.pressed && !held[i]) doing[name](); held[i] = pad.buttons[i]?.pressed; });
  }
  const far = Math.max(1, Math.hypot(x, y));
  return { x: x / far, y: y / far, run };
}

const timer = new Timer();
timer.connect(document);
renderer.setAnimationLoop(now => {
  timer.update(now);
  const seconds = Math.min(timer.getDelta(), 0.1), { clientWidth: width, clientHeight: height } = canvas;
  if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // An upright phone sees the character from further away, or its arms leave the picture.
    camera.fov = width < height ? 58 : 42;
    camera.updateProjectionMatrix();
  }
  if (hero) {
    const { x, y, run } = wish(seconds), sin = Math.sin(yaw), cos = Math.cos(yaw);
    hero.update(seconds, { x: x * cos + y * sin, z: y * cos - x * sin, run });
    keepOut(hero.object.position);
    // The camera looks at the chest, and goes up with the hips in a backflip.
    aim.copy(hero.object.position).setY(Math.max(1.1, hero.hips.getWorldPosition(new Vector3()).y));
    look.lerp(aim, 1 - Math.exp(-10 * seconds));
    sun.position.copy(hero.object.position).add(SUN);
    sun.target.position.copy(hero.object.position);
  }
  camera.position.set(look.x + away * Math.cos(pitch) * Math.sin(yaw), Math.max(0.2, look.y + away * Math.sin(pitch)), look.z + away * Math.cos(pitch) * Math.cos(yaw));
  camera.lookAt(look);
  renderer.render(scene, camera);
});

// Any GLB with these bones and motion names can be dropped on the page.
addEventListener("dragover", event => event.preventDefault());
addEventListener("drop", async event => {
  event.preventDefault();
  const file = event.dataTransfer?.files[0];
  if (!file) return;
  const address = URL.createObjectURL(file);
  await show(-1, address);
  URL.revokeObjectURL(address);
});
void show(0);
// For tests and for trying things in the console.
globalThis.demo = { get hero() { return hero; }, doing, view: values => { ({ yaw = yaw, pitch = pitch, away = away } = values); } };
