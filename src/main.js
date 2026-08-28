import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import '@fontsource/inter/cyrillic-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/cyrillic-500.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/cyrillic-600.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/cyrillic-600.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles.css';

// Пути к статике строятся от BASE_URL: на GitHub Pages сайт лежит в подпапке,
// и абсолютные пути вида /models/... там ведут в корень домена.
const asset = (path) => `${import.meta.env.BASE_URL}${path}`;

const canvas = document.querySelector('.hero__canvas');
const hero = document.querySelector('.hero');
const stage = document.querySelector('.hero__stage');
const loaderOverlay = document.querySelector('.loader');
const siteHeader = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const mobileNavLinks = document.querySelectorAll('.mobile-nav a');
const flowElements = [...document.querySelectorAll(
  '.flow > .status-pill, .flow > .integration-node, .flow > .message-card, .flow > .result-card, .flow > .metric-card',
)];
const flowScatterStates = flowElements.map((element) => ({
  element,
  centerX: 0,
  centerY: 0,
  currentX: 0,
  currentY: 0,
  currentRotation: 0,
  targetX: 0,
  targetY: 0,
  targetRotation: 0,
}));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

const BODY_YAW_LIMIT = THREE.MathUtils.degToRad(8);
// Бот стоит справа от оси камеры, поэтому в перспективе виден сбоку и читается
// развёрнутым вправо. Компенсируем это и доворачиваем влево, к тексту.
const BOT_LEAN_TO_COPY = THREE.MathUtils.degToRad(9);
const BODY_PITCH_LIMIT = THREE.MathUtils.degToRad(5);
const BODY_DAMPING = 0.065;
const EYE_X_LIMIT = 0.04;
const EYE_Y_LIMIT = 0.025;
// Довольная «улыбка» глазами: сжатие по вертикали + лёгкое расширение по горизонтали.
const EYE_SQUINT_Y = 0.62;
const EYE_SQUINT_X = 0.07;
const EYE_DAMPING = 0.12;
// Фазы прыжка (секунды): присед -> взлёт -> падение -> удар -> раскачка.
const JUMP_PHASES = {
  crouch: 0.075,
  rise: 0.235,
  fall: 0.195,
  land: 0.085,
  settle: 0.215,
};
const JUMP_TOTAL = Object.values(JUMP_PHASES).reduce((total, value) => total + value, 0);
// Амплитуды задаются в долях от высоты модели, а не в абсолютных юнитах.
const JUMP_HEIGHT_RATIO = 0.22;
// Присед и удар делаются в основном сжатием (squash), а не погружением корпуса,
// иначе бот проваливается сквозь пол и плоскость контактной тени.
const JUMP_CROUCH_RATIO = 0.010;
const JUMP_LAND_RATIO = 0.012;
const JUMP_SQUASH_LATERAL = 0.62;
// Взмах рукой: подъём -> три качка -> опускание. Руки — отдельные узлы модели,
// поэтому анимируются прямо кодом, без скиннинга и AnimationMixer.
const WAVE_PHASES = { raise: 0.20, swing: 0.66, drop: 0.26 };
const WAVE_TOTAL = Object.values(WAVE_PHASES).reduce((total, value) => total + value, 0);
const WAVE_RAISE = THREE.MathUtils.degToRad(58);
const WAVE_SWING = THREE.MathUtils.degToRad(14);
const WAVE_AXIS = new THREE.Vector3(0, 0, 1);
// Кадрирование: доля высоты .hero__stage, которую занимает бот, и точка,
// в которую камера целится по вертикали сцены.
const BOT_STAGE_HEIGHT_RATIO = 0.54;
const BOT_STAGE_FOCUS_Y = 0.54;
const ORBIT_STAGE_WIDTH_RATIO = 0.94;
const ORBIT_BASE_RADIUS = 1.28;
const FLOW_SCATTER_RADIUS = 210;
const FLOW_SCATTER_DISTANCE = 8;

function closeMobileMenu() {
  siteHeader.classList.remove('is-menu-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  menuToggle.querySelector('i').className = 'fa-solid fa-bars';
}

menuToggle.addEventListener('click', () => {
  const isOpen = siteHeader.classList.toggle('is-menu-open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  menuToggle.querySelector('i').className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
});

mobileNavLinks.forEach((link) => link.addEventListener('click', closeMobileMenu));
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMobileMenu();
});

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
camera.position.set(0, 0.62, 4.25);
camera.lookAt(0, 0.52, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setClearColor(0xffffff, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

RectAreaLightUniformsLib.init();

let environmentReady = false;
let modelLoaded = false;

function revealHeroWhenReady() {
  if (environmentReady && modelLoaded) {
    requestAnimationFrame(() => loaderOverlay.classList.add('is-complete'));
  }
}

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

function useFallbackEnvironment() {
  const fallback = new RoomEnvironment();
  scene.environment = pmremGenerator.fromScene(fallback, 0.08).texture;
  scene.environmentIntensity = 0.24;
  fallback.dispose();
  pmremGenerator.dispose();
  environmentReady = true;
  revealHeroWhenReady();
}

new HDRLoader().load(
  asset('hdri/studio-small-08-1k.hdr'),
  (hdrTexture) => {
    scene.environment = pmremGenerator.fromEquirectangular(hdrTexture).texture;
    scene.environmentIntensity = 0.3;
    scene.environmentRotation.y = Math.PI * 0.38;
    hdrTexture.dispose();
    pmremGenerator.dispose();
    environmentReady = true;
    revealHeroWhenReady();
  },
  undefined,
  useFallbackEnvironment,
);

const ambientLight = new THREE.HemisphereLight(0xffffff, 0xf5f7fb, 1.08);
scene.add(ambientLight);

const keyLight = new THREE.RectAreaLight(0xfffbf6, 2.1, 5.8, 4.8);
keyLight.position.set(-2.8, 3.5, 4.4);
keyLight.lookAt(0, 0.5, 0);
scene.add(keyLight);

const fillLight = new THREE.RectAreaLight(0xf3f7ff, 0.72, 6.4, 5.4);
fillLight.position.set(3.8, 1.9, 5.2);
fillLight.lookAt(0, 0.48, 0);
scene.add(fillLight);

const topLight = new THREE.RectAreaLight(0xffffff, 0.48, 4.8, 3.6);
topLight.position.set(0, 4.8, 1.4);
topLight.lookAt(0, 0.36, 0);
scene.add(topLight);

const detailLight = new THREE.RectAreaLight(0xffffff, 0.58, 1.8, 0.9);
detailLight.position.set(-1.1, 1.45, 3.7);
detailLight.lookAt(0, 0.36, 0);
scene.add(detailLight);

const rimLight = new THREE.RectAreaLight(0xeaf2ff, 0.52, 4.6, 3.8);
rimLight.position.set(2.5, 2.6, -3.6);
rimLight.lookAt(0, 0.58, 0);
scene.add(rimLight);

const shadowLight = new THREE.DirectionalLight(0xffffff, 0.12);
shadowLight.position.set(-1.4, 5.2, 2.8);
shadowLight.target.position.set(0, 0.35, 0);
shadowLight.castShadow = true;
shadowLight.shadow.mapSize.set(2048, 2048);
shadowLight.shadow.camera.near = 0.1;
shadowLight.shadow.camera.far = 9;
shadowLight.shadow.camera.left = -1.4;
shadowLight.shadow.camera.right = 1.4;
shadowLight.shadow.camera.top = 1.4;
shadowLight.shadow.camera.bottom = -1.4;
shadowLight.shadow.bias = -0.00012;
shadowLight.shadow.normalBias = 0.02;
shadowLight.shadow.radius = 12;
scene.add(shadowLight, shadowLight.target);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.ShadowMaterial({ color: 0x667487, opacity: 0.026 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.015;
floor.receiveShadow = true;
scene.add(floor);

function createContactShadowTexture() {
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 512;
  shadowCanvas.height = 512;
  const context = shadowCanvas.getContext('2d');
  const gradient = context.createRadialGradient(256, 256, 0, 256, 256, 256);

  gradient.addColorStop(0, 'rgba(35, 43, 55, 0.82)');
  gradient.addColorStop(0.2, 'rgba(35, 43, 55, 0.62)');
  gradient.addColorStop(0.5, 'rgba(35, 43, 55, 0.22)');
  gradient.addColorStop(0.8, 'rgba(35, 43, 55, 0.045)');
  gradient.addColorStop(1, 'rgba(35, 43, 55, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(shadowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

function createContactShadow(width, depth, opacity, positionY) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = positionY;
  shadow.renderOrder = 2;
  return shadow;
}

const contactShadows = new THREE.Group();
contactShadows.name = 'ContactShadows';
const wideContactShadow = createContactShadow(1.16, 0.52, 0.11, -0.0125);
const coreContactShadow = createContactShadow(0.68, 0.27, 0.19, -0.0115);
contactShadows.add(wideContactShadow, coreContactShadow);
scene.add(contactShadows);

const animatedFlowLines = [];

function createFlowLine(points, {
  color = 0xc9d6e8,
  opacity = 0.32,
  dashed = false,
  dashSize = 0.035,
  gapSize = 0.03,
  phase = 0,
} = {}) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = dashed
    ? new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity,
        dashSize,
        gapSize,
        depthWrite: false,
      })
    : new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
  const line = new THREE.Line(geometry, material);
  if (dashed) line.computeLineDistances();
  line.userData.baseOpacity = opacity;
  line.userData.phase = phase;
  animatedFlowLines.push(line);
  return line;
}

const orbitGroup = new THREE.Group();
orbitGroup.position.set(0, 0.52, -0.66);

const orbitCurve = new THREE.EllipseCurve(0, 0, 1.28, 0.82, 0, Math.PI * 2);
const orbitPoints = orbitCurve.getPoints(240).map((point) => new THREE.Vector3(point.x, point.y, 0));
orbitGroup.add(createFlowLine(orbitPoints, {
  color: 0x9faeff,
  opacity: 0.38,
  dashed: true,
  dashSize: 0.032,
  gapSize: 0.028,
}));

const innerOrbitCurve = new THREE.EllipseCurve(0, 0, 1.12, 0.7, 0, Math.PI * 2);
const innerOrbitPoints = innerOrbitCurve.getPoints(220).map((point) => new THREE.Vector3(point.x, point.y, -0.005));
orbitGroup.add(createFlowLine(innerOrbitPoints, {
  color: 0xf5a172,
  opacity: 0.25,
  dashed: true,
  dashSize: 0.052,
  gapSize: 0.045,
  phase: 1.7,
}));

const connectorCurves = [
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(-1.56, 0.36, 0),
    new THREE.Vector3(-1.2, 0.36, 0),
    new THREE.Vector3(-1.18, 0.18, 0),
    new THREE.Vector3(-0.76, 0.16, 0),
  ),
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(-1.58, -0.08, 0),
    new THREE.Vector3(-1.2, -0.08, 0),
    new THREE.Vector3(-1.18, -0.05, 0),
    new THREE.Vector3(-0.79, -0.05, 0),
  ),
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(-1.56, -0.54, 0),
    new THREE.Vector3(-1.18, -0.52, 0),
    new THREE.Vector3(-1.2, -0.28, 0),
    new THREE.Vector3(-0.78, -0.22, 0),
  ),
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(1.56, 0.34, 0),
    new THREE.Vector3(1.18, 0.34, 0),
    new THREE.Vector3(1.18, 0.16, 0),
    new THREE.Vector3(0.76, 0.15, 0),
  ),
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(1.58, -0.1, 0),
    new THREE.Vector3(1.2, -0.1, 0),
    new THREE.Vector3(1.18, -0.05, 0),
    new THREE.Vector3(0.79, -0.05, 0),
  ),
  new THREE.CubicBezierCurve3(
    new THREE.Vector3(1.56, -0.54, 0),
    new THREE.Vector3(1.18, -0.52, 0),
    new THREE.Vector3(1.2, -0.28, 0),
    new THREE.Vector3(0.78, -0.22, 0),
  ),
];

const connectorSignals = [];
const connectorSignalGeometry = new THREE.CircleGeometry(0.019, 20);

connectorCurves.forEach((curve, index) => {
  const incoming = index < 3;
  const color = incoming ? 0xf76a1c : 0x2044f4;
  orbitGroup.add(createFlowLine(curve.getPoints(72), {
    color,
    opacity: 0.58,
    dashed: true,
    dashSize: 0.05,
    gapSize: 0.037,
    phase: index * 0.9,
  }));

  const signal = new THREE.Mesh(
    connectorSignalGeometry,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  signal.position.copy(curve.getPoint(0));
  signal.position.z = 0.018;
  orbitGroup.add(signal);
  connectorSignals.push({ curve, signal, phase: index * 1.35 });
});

const orbitDotGeometry = new THREE.CircleGeometry(0.018, 24);
const orbitDotColors = [0x2044f4, 0xf76a1c, 0x2044f4, 0x7a98ff, 0xf76a1c, 0x2044f4];
const orbitDotAngles = [0.08, 0.8, 2.26, 3.42, 4.68, 5.72];
const orbitDots = [];

orbitDotAngles.forEach((angle, index) => {
  const dot = new THREE.Mesh(
    orbitDotGeometry,
    new THREE.MeshBasicMaterial({
      color: orbitDotColors[index],
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  dot.position.set(Math.cos(angle) * 1.28, Math.sin(angle) * 0.82, 0.01);
  orbitGroup.add(dot);
  orbitDots.push({ dot, angle, phase: index * 0.72 });
});

scene.add(orbitGroup);

const modelAnchor = new THREE.Group();
scene.add(modelAnchor);

const pointer = new THREE.Vector2();
const pointerTarget = new THREE.Vector2();
const clickPointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const clock = new THREE.Clock();
let bodyPivot = null;
let eyeLeftPivot = null;
let eyeRightPivot = null;
let bodyNeutralPosition = null;
let bodyNeutralRotation = null;
let eyeLeftNeutralPosition = null;
let eyeRightNeutralPosition = null;
let pointerActive = false;
let modelReady = false;
let jumpActive = false;
let jumpQueued = false;
let jumpStartedAt = 0;
let jumpHeight = 0.22;
let jumpCrouchDepth = 0.032;
let jumpLandDip = 0.042;
let bodyFootOffset = 0;
let botHeight = 1.06;
let botCenterY = 0.53;
let bodyTrackedYaw = 0;
let botNeutralYaw = 0;
let bodyTrackedPitch = 0;
let armLeft = null;
let armRight = null;
const armRestQuaternions = new WeakMap();
let waveArm = null;
let waveSign = 1;
let waveStartedAt = 0;

const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInQuad = (t) => t * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2);

// Материалы новой модели уже чистые (без текстур), правим только отклик на окружение.
const MATERIAL_TUNING = {
  Bot_Shell:  { roughness: 0.44, envMapIntensity: 0.5 },
  Bot_Screen: { roughness: 0.15, envMapIntensity: 1.0 },
  Bot_Eye:    { roughness: 0.24, envMapIntensity: 0.35, emissive: 0xffffff, emissiveIntensity: 0.18 },
  Bot_Button: { roughness: 0.28, envMapIntensity: 0.7, emissive: 0x2044f4, emissiveIntensity: 0.12 },
};

function tuneStudioMaterial(material) {
  if (!material?.isMeshStandardMaterial) return;

  const tuning = MATERIAL_TUNING[material.name];
  if (!tuning) return;

  material.metalness = 0;
  material.roughness = tuning.roughness;
  material.envMapIntensity = tuning.envMapIntensity;
  if (tuning.emissive !== undefined) {
    material.emissive.set(tuning.emissive);
    material.emissiveIntensity = tuning.emissiveIntensity;
  }
  material.needsUpdate = true;
}

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(asset('draco/'));
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.load(
  asset('models/replyai-bot-v2.glb'),
  ({ scene: bot }) => {
    bot.traverse((object) => {
      if (!object.isMesh) return;

      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(tuneStudioMaterial);
    });

    // Глаз — обычный меш с нулевым трансформом, его геометрия лежит на своих
    // координатах. Масштабирование такого узла тянуло бы глаз к началу координат,
    // поэтому оборачиваем меш в pivot, стоящий в центре его геометрии.
    function createEyePivot(node) {
      if (!node || node.name.endsWith('_Pivot')) return node;

      node.updateMatrix();
      node.geometry.computeBoundingBox();
      const eyeCenter = node.geometry.boundingBox.getCenter(new THREE.Vector3());
      const pivot = new THREE.Group();
      pivot.name = `${node.name}_Pivot`;
      const parent = node.parent;

      pivot.position.copy(eyeCenter).applyMatrix4(node.matrix);
      node.position.sub(eyeCenter);
      parent.add(pivot);
      pivot.add(node);

      return pivot;
    }

    armLeft = bot.getObjectByName('Arm_L');
    armRight = bot.getObjectByName('Arm_R');
    for (const arm of [armLeft, armRight]) {
      if (arm) armRestQuaternions.set(arm, arm.quaternion.clone());
    }

    const preparedBodyPivot = bot.getObjectByName('ReplyAI_BodyPivot');
    eyeLeftPivot = bot.getObjectByName('Eye_L_Pivot') ?? createEyePivot(bot.getObjectByName('Eye_L'));
    eyeRightPivot = bot.getObjectByName('Eye_R_Pivot') ?? createEyePivot(bot.getObjectByName('Eye_R'));

    if (!eyeLeftPivot || !eyeRightPivot) {
      modelLoaded = true;
      revealHeroWhenReady();
      console.error('В GLB отсутствуют отдельные узлы глаз для интерактивной анимации.');
      return;
    }

    const bounds = new THREE.Box3().setFromObject(bot);
    const center = bounds.getCenter(new THREE.Vector3());

    if (preparedBodyPivot) {
      bot.position.set(-center.x, -bounds.min.y, -center.z);
      modelAnchor.add(bot);
      bodyPivot = preparedBodyPivot;
    } else {
      bodyPivot = new THREE.Group();
      bodyPivot.name = 'Runtime_BodyPivot';
      bodyPivot.position.y = center.y - bounds.min.y;
      bot.position.set(-center.x, -center.y, -center.z);
      bodyPivot.add(bot);
      modelAnchor.add(bodyPivot);
    }

    bodyNeutralPosition = bodyPivot.position.clone();
    bodyNeutralRotation = bodyPivot.rotation.clone();
    bodyTrackedYaw = botNeutralYaw;
    bodyTrackedPitch = bodyNeutralRotation.x;
    eyeLeftNeutralPosition = eyeLeftPivot.position.clone();
    eyeRightNeutralPosition = eyeRightPivot.position.clone();

    // Squash & stretch масштабирует pivot, поэтому нужно знать,
    // насколько pivot поднят над «ступнями», чтобы бот не проваливался в пол.
    modelAnchor.updateWorldMatrix(true, true);
    const pivotWorldPosition = bodyPivot.getWorldPosition(new THREE.Vector3());
    const pivotBounds = new THREE.Box3().setFromObject(bodyPivot);
    botHeight = Math.max(pivotBounds.max.y - pivotBounds.min.y, 0.001);

    bodyFootOffset = Math.max(pivotWorldPosition.y - pivotBounds.min.y, 0);
    botCenterY = (pivotBounds.min.y + pivotBounds.max.y) / 2;
    jumpHeight = botHeight * JUMP_HEIGHT_RATIO;
    jumpCrouchDepth = botHeight * JUMP_CROUCH_RATIO;
    jumpLandDip = botHeight * JUMP_LAND_RATIO;

    // Реальные размеры модели известны только сейчас — перекадрируем сцену.
    resize();

    modelReady = true;
    modelLoaded = true;
    revealHeroWhenReady();
  },
  undefined,
  (error) => {
    modelLoaded = true;
    revealHeroWhenReady();
    console.error('Не удалось загрузить 3D-модель бота.', error);
  },
);

// NDC канваса — нужны для raycast'а по модели.
function pointerToCanvasCoordinates(event, target) {
  const bounds = canvas.getBoundingClientRect();
  target.set(
    THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1),
    THREE.MathUtils.clamp(-(((event.clientY - bounds.top) / bounds.height) * 2 - 1), -1, 1),
  );
}

const waveRotation = new THREE.Quaternion();
const botScreenPosition = new THREE.Vector2();
const botWorldPosition = new THREE.Vector3();

// Экранная позиция бота в покое: камера смещена в правую колонку,
// поэтому центр канваса больше не совпадает с ботом.
function updateBotScreenPosition(bounds) {
  botWorldPosition.set(0, botCenterY, 0).project(camera);
  botScreenPosition.set(
    (botWorldPosition.x * 0.5 + 0.5) * bounds.width,
    (-botWorldPosition.y * 0.5 + 0.5) * bounds.height,
  );
}

// Взгляд считается от самого бота: 0 — курсор точно на боте, ±1 — полный поворот.
function pointerToBotSpace(event, target) {
  const bounds = canvas.getBoundingClientRect();
  updateBotScreenPosition(bounds);

  const referenceX = Math.max(bounds.width * 0.5, 1);
  const referenceY = Math.max(bounds.height * 0.5, 1);

  target.set(
    THREE.MathUtils.clamp(
      (event.clientX - bounds.left - botScreenPosition.x) / referenceX,
      -1,
      1,
    ),
    THREE.MathUtils.clamp(
      -(event.clientY - bounds.top - botScreenPosition.y) / referenceY,
      -1,
      1,
    ),
  );
}

function updateFlowScatter(event) {
  if (!finePointer.matches || reducedMotion.matches) return;

  flowScatterStates.forEach((state, index) => {
    let deltaX = state.centerX - event.clientX;
    let deltaY = state.centerY - event.clientY;
    let distance = Math.hypot(deltaX, deltaY);

    if (distance < 0.5) {
      const fallbackAngle = index * 2.399963;
      deltaX = Math.cos(fallbackAngle);
      deltaY = Math.sin(fallbackAngle);
      distance = 1;
    }

    const proximity = THREE.MathUtils.clamp(1 - distance / FLOW_SCATTER_RADIUS, 0, 1);
    const displacement = FLOW_SCATTER_DISTANCE * proximity * proximity * proximity;
    const offsetX = (deltaX / distance) * displacement;
    const offsetY = (deltaY / distance) * displacement;
    const rotation = THREE.MathUtils.clamp(offsetX * 0.055, -0.45, 0.45);

    state.targetX = offsetX;
    state.targetY = offsetY;
    state.targetRotation = rotation;
  });
}

function resetFlowScatter() {
  flowScatterStates.forEach((state) => {
    state.targetX = 0;
    state.targetY = 0;
    state.targetRotation = 0;
  });
}

function cacheFlowElementCenters() {
  flowScatterStates.forEach((state) => {
    state.currentX = 0;
    state.currentY = 0;
    state.currentRotation = 0;
    state.targetX = 0;
    state.targetY = 0;
    state.targetRotation = 0;
    state.element.style.removeProperty('--scatter-x');
    state.element.style.removeProperty('--scatter-y');
    state.element.style.removeProperty('--scatter-rotate');
  });

  requestAnimationFrame(() => {
    flowScatterStates.forEach((state) => {
      const bounds = state.element.getBoundingClientRect();
      state.centerX = bounds.left + bounds.width / 2;
      state.centerY = bounds.top + bounds.height / 2;
    });
  });
}

function animateFlowScatter() {
  const damping = reducedMotion.matches ? 1 : 0.055;

  flowScatterStates.forEach((state) => {
    state.currentX = THREE.MathUtils.lerp(state.currentX, state.targetX, damping);
    state.currentY = THREE.MathUtils.lerp(state.currentY, state.targetY, damping);
    state.currentRotation = THREE.MathUtils.lerp(
      state.currentRotation,
      state.targetRotation,
      damping,
    );

    state.element.style.setProperty('--scatter-x', `${state.currentX.toFixed(2)}px`);
    state.element.style.setProperty('--scatter-y', `${state.currentY.toFixed(2)}px`);
    state.element.style.setProperty('--scatter-rotate', `${state.currentRotation.toFixed(2)}deg`);
  });
}

function updatePointer(event) {
  if (!finePointer.matches || reducedMotion.matches) return;

  updateFlowScatter(event);
  pointerActive = true;
  pointerToBotSpace(event, pointerTarget);

  if (modelReady) {
    pointerToCanvasCoordinates(event, clickPointer);
    raycaster.setFromCamera(clickPointer, camera);
    modelAnchor.updateWorldMatrix(true, true);
    const isOverBot = raycaster.intersectObject(bodyPivot, true).length > 0;
    canvas.classList.toggle('is-bot-hovered', isOverBot);
  }
}

function resetPointer() {
  pointerActive = false;
  pointerTarget.set(0, 0);
  canvas.classList.remove('is-bot-hovered');
  resetFlowScatter();
}

// Возвращает подъём, растяжение и наклон для конкретного момента прыжка.
// Скорость максимальна на отрыве и при касании земли, нулевая в верхней точке —
// именно это читается как импульс, а не как левитация.
function sampleJump(time) {
  const { crouch, rise, fall, land, settle } = JUMP_PHASES;
  let phaseTime = time;

  if (phaseTime < crouch) {
    const progress = easeOutCubic(phaseTime / crouch);
    return {
      lift: -jumpCrouchDepth * progress,
      stretch: -0.15 * progress,
      tilt: 0,
      squint: progress,
    };
  }

  phaseTime -= crouch;

  if (phaseTime < rise) {
    const progress = phaseTime / rise;
    const stretch = progress < 0.34
      ? THREE.MathUtils.lerp(-0.15, 0.14, easeOutCubic(progress / 0.34))
      : THREE.MathUtils.lerp(0.14, 0, easeInOutCubic((progress - 0.34) / 0.66));

    return {
      lift: -jumpCrouchDepth * (1 - progress) + jumpHeight * progress * (2 - progress),
      stretch,
      tilt: -0.05 * Math.sin(Math.PI * progress),
      squint: 1,
    };
  }

  phaseTime -= rise;

  if (phaseTime < fall) {
    const progress = phaseTime / fall;
    return {
      lift: jumpHeight * (1 - progress * progress),
      stretch: 0.12 * easeInQuad(progress),
      tilt: 0.04 * easeInQuad(progress),
      squint: 1,
    };
  }

  phaseTime -= fall;

  if (phaseTime < land) {
    const progress = easeOutCubic(phaseTime / land);
    return {
      lift: -jumpLandDip * progress,
      stretch: THREE.MathUtils.lerp(0.12, -0.17, progress),
      tilt: 0.04 * (1 - progress),
      squint: 1,
    };
  }

  const progress = Math.min((phaseTime - land) / settle, 1);
  const wobble = Math.exp(-5.2 * progress) * Math.cos(progress * Math.PI * 2.4);

  return {
    lift: -jumpLandDip * wobble,
    stretch: -0.17 * wobble,
    tilt: 0,
    squint: 1 - easeOutCubic(Math.min(progress * 1.3, 1)),
  };
}

// Взмах: подъём -> три качка с затуханием -> опускание. Глаза щурятся всё это время.
function sampleWave(time) {
  const { raise, swing, drop } = WAVE_PHASES;

  if (time < raise) {
    const progress = easeOutCubic(time / raise);
    return { angle: WAVE_RAISE * progress, squint: progress };
  }

  if (time < raise + swing) {
    const progress = (time - raise) / swing;
    return {
      angle: WAVE_RAISE + WAVE_SWING * Math.sin(progress * Math.PI * 3) * (1 - progress * 0.25),
      squint: 1,
    };
  }

  const eased = easeInOutCubic(Math.min((time - raise - swing) / drop, 1));
  return { angle: WAVE_RAISE * (1 - eased), squint: 1 - eased };
}

function restArm(arm) {
  const rest = arm && armRestQuaternions.get(arm);
  if (rest) arm.quaternion.copy(rest);
}

function startWave(arm) {
  if (!modelReady || reducedMotion.matches || !arm) return;

  if (waveArm && waveArm !== arm) restArm(waveArm);
  waveArm = arm;
  waveSign = arm === armLeft ? -1 : 1;
  waveStartedAt = clock.getElapsedTime();
}

function startJump() {
  if (!modelReady || reducedMotion.matches) return;

  // Клик в воздухе не игнорируется, а ставится в очередь на следующий прыжок.
  if (jumpActive) {
    jumpQueued = true;
    return;
  }

  jumpActive = true;
  jumpQueued = false;
  jumpStartedAt = clock.getElapsedTime();
}

function handleBotPointerDown(event) {
  if (!modelReady) return;

  pointerToCanvasCoordinates(event, clickPointer);
  raycaster.setFromCamera(clickPointer, camera);
  modelAnchor.updateWorldMatrix(true, true);

  // По руке — взмах, по корпусу — прыжок.
  const arms = [armLeft, armRight].filter(Boolean);
  const armHit = arms.length ? raycaster.intersectObjects(arms, true)[0] : null;

  if (armHit) {
    let node = armHit.object;
    while (node && !arms.includes(node)) node = node.parent;
    startWave(node ?? armRight);
    return;
  }

  if (raycaster.intersectObject(bodyPivot, true).length > 0) startJump();
}

function handleBotKeyDown(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return;

  event.preventDefault();
  startJump();
}

window.addEventListener('pointermove', updatePointer, { passive: true });
canvas.addEventListener('pointerleave', resetPointer);
canvas.addEventListener('pointerdown', handleBotPointerDown);
canvas.addEventListener('keydown', handleBotKeyDown);
window.addEventListener('blur', resetPointer);
finePointer.addEventListener('change', resetPointer);
reducedMotion.addEventListener('change', resetPointer);

function resize() {
  const width = hero.clientWidth;
  const height = hero.clientHeight;
  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const heroBounds = hero.getBoundingClientRect();
  const stageBounds = stage.getBoundingClientRect();
  const halfFov = THREE.MathUtils.degToRad(camera.fov) / 2;

  // Дистанция подбирается так, чтобы бот занимал заданную долю высоты .hero__stage.
  // На узких экранах бот мельче, иначе карточкам негде разойтись по бокам.
  const stageRatio = width <= 680 ? 0.42 : BOT_STAGE_HEIGHT_RATIO;
  const targetBotPx = Math.max(stageBounds.height * stageRatio, 1);
  const halfHeight = (botHeight * height) / (2 * targetBotPx);
  const halfWidth = halfHeight * camera.aspect;
  camera.position.z = halfHeight / Math.tan(halfFov);

  // Камера сдвигается так, чтобы центр бота попал в центр сцены.
  const focusX = stageBounds.left + stageBounds.width / 2 - heroBounds.left;
  const focusY = stageBounds.top + stageBounds.height * BOT_STAGE_FOCUS_Y - heroBounds.top;
  const ndcX = (focusX / width) * 2 - 1;
  const ndcY = -((focusY / height) * 2 - 1);

  camera.position.x = -ndcX * halfWidth;
  camera.position.y = botCenterY - ndcY * halfHeight;
  camera.lookAt(camera.position.x, camera.position.y, 0);

  // Разворот в покое: сначала гасим перспективный «полуоборот», затем добавляем
  // наклон к текстовой колонке — она есть только в двухколоночной раскладке.
  const perspectiveTurn = Math.atan2(-camera.position.x, camera.position.z);
  botNeutralYaw = -perspectiveTurn - (width > 1080 ? BOT_LEAN_TO_COPY : 0);

  // Орбита тоже привязана к ширине сцены, а не к брейкпоинтам.
  const pxPerUnit = height / (2 * halfHeight);
  const stageWidthWorld = stageBounds.width / pxPerUnit;
  orbitGroup.position.y = botCenterY;
  orbitGroup.visible = width > 680;
  orbitGroup.scale.setScalar(THREE.MathUtils.clamp(
    (stageWidthWorld * ORBIT_STAGE_WIDTH_RATIO) / (2 * ORBIT_BASE_RADIUS),
    0.5,
    1.15,
  ));

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  cacheFlowElementCenters();

  if (width > 1080) closeMobileMenu();
}

// Высота текстовой колонки зависит от переносов и загрузки шрифтов,
// поэтому пересчитываем кадр при любом изменении размеров сцены.
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => resize()).observe(stage);
}

window.addEventListener('resize', resize, { passive: true });
resize();

function animate() {
  const elapsed = clock.getElapsedTime();
  const motionEnabled = !reducedMotion.matches;
  const trackingEnabled = motionEnabled && finePointer.matches;

  pointer.set(
    trackingEnabled ? pointerTarget.x : 0,
    trackingEnabled ? pointerTarget.y : 0,
  );

  animateFlowScatter();

  if (motionEnabled) {
    orbitGroup.rotation.z = Math.sin(elapsed * 0.32) * 0.006;

    animatedFlowLines.forEach((line) => {
      line.material.opacity = line.userData.baseOpacity * (
        0.88 + Math.sin(elapsed * 0.7 + line.userData.phase) * 0.12
      );
      if (line.material.isLineDashedMaterial) {
        line.material.scale = 1 + Math.sin(elapsed * 0.42 + line.userData.phase) * 0.09;
      }
    });

    connectorSignals.forEach(({ curve, signal, phase }) => {
      const travel = 0.5 + Math.sin(elapsed * 0.72 + phase) * 0.5;
      signal.position.copy(curve.getPoint(travel));
      signal.position.z = 0.018;
    });

    orbitDots.forEach(({ dot, angle, phase }) => {
      const travelAngle = angle + Math.sin(elapsed * 0.36 + phase) * 0.075;
      dot.position.set(Math.cos(travelAngle) * 1.28, Math.sin(travelAngle) * 0.82, 0.01);
    });
  } else {
    orbitGroup.rotation.z = 0;
  }

  if (modelReady) {
    let jumpLift = 0;
    let jumpStretch = 0;
    let jumpTilt = 0;
    let jumpSquint = 0;
    let waveSquint = 0;

    if (jumpActive) {
      let jumpTime = elapsed - jumpStartedAt;

      if (jumpTime >= JUMP_TOTAL) {
        if (jumpQueued) {
          jumpQueued = false;
          jumpStartedAt = elapsed;
          jumpTime = 0;
        } else {
          jumpActive = false;
          jumpTime = -1;
        }
      }

      if (jumpTime >= 0) {
        ({
          lift: jumpLift,
          stretch: jumpStretch,
          tilt: jumpTilt,
          squint: jumpSquint,
        } = sampleJump(jumpTime));
      }
    }

    if (waveArm) {
      const waveTime = elapsed - waveStartedAt;

      if (waveTime >= WAVE_TOTAL) {
        restArm(waveArm);
        waveArm = null;
      } else {
        const wave = sampleWave(Math.max(waveTime, 0));
        waveRotation.setFromAxisAngle(WAVE_AXIS, wave.angle * waveSign);
        waveArm.quaternion.copy(waveRotation).multiply(armRestQuaternions.get(waveArm));
        waveSquint = wave.squint;
      }
    }

    const eyeSquint = Math.max(jumpSquint, waveSquint);

    const idleFloat = motionEnabled && !pointerActive ? Math.sin(elapsed * 1.2) * 0.006 : 0;
    const bodyYaw = botNeutralYaw + pointer.x * BODY_YAW_LIMIT;
    const bodyPitch = bodyNeutralRotation.x - pointer.y * BODY_PITCH_LIMIT;

    bodyTrackedYaw = THREE.MathUtils.lerp(bodyTrackedYaw, bodyYaw, BODY_DAMPING);
    bodyTrackedPitch = THREE.MathUtils.lerp(bodyTrackedPitch, bodyPitch, BODY_DAMPING);
    bodyPivot.rotation.y = bodyTrackedYaw;
    bodyPivot.rotation.x = bodyTrackedPitch + jumpTilt;

    const scaleY = 1 + jumpStretch;
    const scaleXZ = 1 - jumpStretch * JUMP_SQUASH_LATERAL;
    bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);

    // Компенсация pivot'а: при сжатии/растяжении бот остаётся стоять на полу.
    bodyPivot.position.y = bodyNeutralPosition.y
      + idleFloat
      + jumpLift
      + bodyFootOffset * (scaleY - 1);

    // Тень: в воздухе — светлее и шире, при сжатии — плотнее и чуть шире.
    const airborne = THREE.MathUtils.clamp(jumpLift / jumpHeight, 0, 1);
    const squash = Math.max(-jumpStretch, 0);

    wideContactShadow.material.opacity = 0.11 * (1 - airborne * 0.78 + squash * 1.2);
    coreContactShadow.material.opacity = 0.19 * (1 - airborne * 0.9 + squash * 1.4);
    contactShadows.scale.setScalar(1 + airborne * 0.2 + squash * 0.28);

    for (const [eyePivot, neutralPosition] of [
      [eyeLeftPivot, eyeLeftNeutralPosition],
      [eyeRightPivot, eyeRightNeutralPosition],
    ]) {
      eyePivot.position.x = THREE.MathUtils.lerp(
        eyePivot.position.x,
        neutralPosition.x + pointer.x * EYE_X_LIMIT,
        EYE_DAMPING,
      );
      eyePivot.position.y = THREE.MathUtils.lerp(
        eyePivot.position.y,
        neutralPosition.y + pointer.y * EYE_Y_LIMIT,
        EYE_DAMPING,
      );

      eyePivot.scale.set(
        1 + eyeSquint * EYE_SQUINT_X,
        1 - eyeSquint * EYE_SQUINT_Y,
        1,
      );
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
